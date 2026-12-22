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
