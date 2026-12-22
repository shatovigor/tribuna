import gzip, http.client, json, room, threading
from http.server import ThreadingHTTPServer
from unittest.mock import patch


def bind_local(addr, handler):
    return ThreadingHTTPServer(('127.0.0.1', 0), handler)


def req(path='/', data=None, headers=None):
    conn = http.client.HTTPConnection('127.0.0.1', room.SERVER.server_port, timeout=6)
    hdrs = dict(headers or {})
    body = None
    if data is not None:
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        hdrs.setdefault('Content-Type', 'application/json')
    conn.request('GET' if data is None else 'POST', path, body, hdrs)
    res = conn.getresponse()
    raw = res.read()
    enc = res.getheader('Content-Encoding')
    conn.close()
    if enc == 'gzip':
        raw = gzip.decompress(raw)
    return res.status, raw, enc


with patch.object(room, 'ThreadingHTTPServer', bind_local):
    try:
        # 1. Legacy choice protocol + security checks + full Owner.html + gzip
        big_snap = {'year': 2024, 'week': 0, 'clubs': [{'i': i, 'name': f'Club {i}', 'players': [{'uid': i*100+k, 'n': f'P{k}', 'r': 75} for k in range(25)]} for i in range(60)]}
        meta = {'week': 0, 'year': 2024, 'mode': 'net', 'clubId': 0, 'clubName': 'Краснодар', 'hostClubName': 'ФК «Темза»', 'done': False}
        r = room.room(dict(op='open', board={'title': 'Test'}, snapshot=big_snap, meta=meta))

        st_html, body_html, enc_html = req('/', headers={'Accept-Encoding': 'gzip'})
        assert st_html == 200 and enc_html == 'gzip'
        html_txt = body_html.decode('utf-8')
        assert 'window.__TRIBUNA_GUEST__=true' in html_txt and 'ТРИБУНА' in html_txt

        for forbidden in ('/ai-config', '/npc', '/ai-event', '/manager', '/room'):
            assert req(forbidden)[0] == 404, f'{forbidden} must be 404'
        assert req('/turn', {})[0] == 403
        assert req('/turn', {'code': 'wrong-code'})[0] == 403

        # 2. Full snapshot fetch + pollOnly omission + full guest commit
        st_full, raw_full, enc_full = req('/turn', {'code': r['code']}, headers={'Accept-Encoding': 'gzip'})
        assert st_full == 200 and enc_full == 'gzip'
        d_full = json.loads(raw_full.decode('utf-8'))
        assert d_full['turn'] == r['turn'] and not d_full['ready']
        assert len(d_full['snapshot']['clubs']) == 60
        assert d_full['meta']['clubName'] == 'Краснодар'

        st_poll, raw_poll, _ = req('/turn', {'code': r['code'], 'pollOnly': True})
        assert st_poll == 200
        d_poll = json.loads(raw_poll.decode('utf-8'))
        assert 'snapshot' not in d_poll and d_poll['turn'] == r['turn']

        full_commit = {
            'version': 2,
            'clubId': 0,
            'mode': 'net',
            'profile': {'cash': 42.5, 'ticket': 32, 'load': 2, 'district': []},
            'squad': [{'uid': 1, 'n': 'Test Player', 'r': 82}],
            'transfers': {'bought': [], 'sold': [], 'added': []},
            'move': {'formation': '3-5-2', 'style': 'press', 'rotation': 2, 'load': 2, 'ticket': 32, 'academy': 0},
        }
        assert req('/turn', {'code': r['code'], 'turn': r['turn'], 'commit': full_commit})[0] == 200
        assert req('/turn', {'code': r['code'], 'turn': r['turn'], 'commit': full_commit})[0] == 409
        polled = room.room(dict(op='poll'))
        assert polled['commit']['profile']['ticket'] == 32 and polled['commit']['clubId'] == 0

        # 2b. Meta update (autoAdvance toggle) preserves turn token
        meta_upd = dict(meta, autoAdvance=True)
        mr = room.room(dict(op='meta', meta=meta_upd))
        assert mr['turn'] == r['turn'] and mr['meta']['autoAdvance'] is True

        # 3. Next round opens with same code, new turn, legacy choice still supported
        second = room.room(dict(op='open', board={'title': 'B'}, snapshot=big_snap, meta=meta))
        assert r['code'] == second['code'] and second['turn'] != r['turn']
        move = dict(formation='4-3-3', style='control', rotation=1, load=1, ticket=24, academy=0)
        token = dict(code=second['code'], turn=second['turn'])
        assert req('/turn', dict(**token, choice=dict(move, ticket=99)))[0] == 409
        assert req('/turn', dict(**token, choice=move))[0] == 200
        assert req('/turn', dict(**token, choice=move))[0] == 409
        assert room.room(dict(op='poll'))['choice'] == move
        print('Full Guest Owner + Legacy two-client protocol OK (gzip & 404 isolation verified)')
    finally:
        room.room(dict(op='close'))

# Multi-owner (up to 10) & universal pause protocol verification
with patch.object(room, 'ThreadingHTTPServer', bind_local):
    try:
        info2 = room.room({'op': 'open', 'board': {'title': 'Multi', 'facts': '', 'fields': []}, 'meta': {'hostClubId': 19, 'simPaused': False}, 'resetSlots': True})
        c2 = info2['code']
        t2 = info2['turn']
        st1, raw1, _ = req('/turn', {'code': c2, 'join': {'name': 'Гость 1', 'clubId': 10}, 'pollOnly': True})
        st2, raw2, _ = req('/turn', {'code': c2, 'join': {'name': 'Гость 2', 'clubId': 25}, 'pollOnly': True})
        st3, raw3, _ = req('/turn', {'code': c2, 'join': {'name': 'Гость 3', 'clubId': 380}, 'pollOnly': True})
        assert st1 == 200 and st2 == 200 and st3 == 200
        j1, j2, j3 = json.loads(raw1), json.loads(raw2), json.loads(raw3)
        assert j1['slotId'] == 1 and j2['slotId'] == 2 and j3['slotId'] == 3, (j1, j2, j3)
        assert len(j3['slots']) == 3
        # Guest 2 pauses simulation
        stp, rawp, _ = req('/turn', {'code': c2, 'slotId': 2, 'pollOnly': True, 'pause': {'paused': True, 'by': 'Гость 2'}})
        assert stp == 200
        p_res = json.loads(rawp)
        assert p_res['meta']['simPaused'] is True and p_res['meta']['pausedBy'] == 'Гость 2'
        # Host resumes via op:'pause'
        r_res = room.room({'op': 'pause', 'paused': False, 'by': 'Ведущий'})
        assert r_res['meta']['simPaused'] is False
        # All 3 guests submit commits independently
        for sid, cid in [(1, 10), (2, 25), (3, 380)]:
            cm = {'clubId': cid, 'profile': {'cash': 10}, 'squad': []}
            stc, rawc, _ = req('/turn', {'code': c2, 'turn': t2, 'slotId': sid, 'commit': cm})
            assert stc == 200 and json.loads(rawc)['ready'] is True
        pol = room.room({'op': 'poll'})
        assert len(pol['commits']) == 3
        print('Multi-owner (up to 10) & universal pause room protocol OK')
    finally:
        room.room({'op': 'close'})

    # Verify guest_html_bytes() has valid <script id="data"> for HTMLParser + MP settings sync/enforcement
    from html.parser import HTMLParser
    class DataTagParser(HTMLParser):
        def __init__(self):
            super().__init__()
            self.found_data = False
        def handle_starttag(self, tag, attrs):
            if tag == 'script' and dict(attrs).get('id') == 'data':
                self.found_data = True
    raw_html, _ = room.guest_html_bytes()
    p = DataTagParser()
    p.feed(raw_html.decode('utf-8'))
    assert p.found_data, 'guest_html_bytes() must expose valid <script id="data"> tag to HTMLParser'

    try:
        cfg_init = {'maxPlayers': 3, 'pausePermission': 'host', 'allowMidSeasonJoin': False, 'autoStopH2H': True}
        info3 = room.room({'op': 'open', 'board': {'title': 'Cfg', 'facts': '', 'fields': []}, 'meta': {'hostClubId': 19, 'week': 0, 'mpSettings': cfg_init}, 'settings': cfg_init, 'resetSlots': True})
        c3, t3 = info3['code'], info3['turn']
        s1, r1, _ = req('/turn', {'code': c3, 'join': {'name': 'G1', 'clubId': 10}, 'pollOnly': True})
        s2, r2, _ = req('/turn', {'code': c3, 'join': {'name': 'G2', 'clubId': 25}, 'pollOnly': True})
        s3, r3, _ = req('/turn', {'code': c3, 'join': {'name': 'G3', 'clubId': 30}, 'pollOnly': True})
        assert s1 == 200 and s2 == 200 and s3 == 409, f'Expected maxPlayers=3 to block 3rd guest, got {(s1, s2, s3)}'
        assert json.loads(r1)['settings']['maxPlayers'] == 3
        # Guest pause must be blocked when pausePermission == host
        sp_blk, _, _ = req('/turn', {'code': c3, 'slotId': 1, 'pollOnly': True, 'pause': {'paused': True, 'by': 'G1'}})
        assert sp_blk == 403, f'Expected 403 for guest pause under host-only setting, got {sp_blk}'
        # Host updates settings live via op:'settings'
        upd = room.room({'op': 'settings', 'settings': {'maxPlayers': 5, 'pausePermission': 'any', 'allowMidSeasonJoin': True}})
        assert upd['settings']['maxPlayers'] == 5
        # Host kicks slot 2 & resets ready
        k_res = room.room({'op': 'kick', 'slotId': 2})
        assert '2' not in k_res['slots']
        rr_res = room.room({'op': 'reset_ready'})
        assert all(not v['ready'] for v in rr_res['slots'].values())
        print('HTMLParser guest HTML + MP settings sync/enforcement/kick/reset_ready OK')
    finally:
        room.room({'op': 'close'})
