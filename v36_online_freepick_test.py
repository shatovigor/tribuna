"""v36_online_freepick_test.py — End-to-end test for Online Free-Pick Invite (friend chooses name & club)."""
import json, urllib.request, urllib.error
from room import room

def post_turn(payload):
    data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    req = urllib.request.Request('http://127.0.0.1:18747/turn', data=data, headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode('utf-8') or '{}')

catalog = [
    {'clubId': 0,  'clubName': 'Зенит',   'league': 'РПЛ',     'lg': 0, 'mode': 'net', 'profile': {'id': 0,  'mode': 'net', 'ready': False, 'name': '', 'cash': 25.0}},
    {'clubId': 25, 'clubName': 'Арсенал', 'league': 'АПЛ',     'lg': 1, 'mode': 'net', 'profile': {'id': 25, 'mode': 'net', 'ready': False, 'name': '', 'cash': 40.0}},
    {'clubId': 45, 'clubName': 'Барселона','league': 'Ла Лига', 'lg': 2, 'mode': 'net', 'profile': {'id': 45, 'mode': 'net', 'ready': False, 'name': '', 'cash': 38.0}},
]

try:
    opened = room({
        'op': 'open',
        'freePick': True,
        'catalog': catalog,
        'blocked': [],
        'roster': [],
        'board': {'title': 'ФК «Темза»', 'facts': 'Свободный вход', 'fields': []},
        'snapshot': {'year': 2024, 'week': 0, 'activeLeagues': [0], 'hostId': 19, 'clubs': []},
        'meta': {'hostClubId': 19, 'hostClubName': 'ФК «Темза»', 'week': 0, 'done': False, 'mpSettings': {'maxPlayers': 6, 'allowMidSeasonJoin': True}},
        'settings': {'maxPlayers': 6, 'allowMidSeasonJoin': True},
    })
    code = opened['code']
    assert code and len(code) >= 10, 'Room code missing'

    # 1) Lobby query
    st, lb = post_turn({'code': code, 'lobby': True})
    assert st == 200 and lb.get('pick') is True, f'Expected pick lobby, got {st} {lb}'
    assert len(lb['lobby']) == 3 and all(not x['occupied'] for x in lb['lobby'])

    # 2) Validation rejections
    st, err = post_turn({'code': code, 'pick': 0, 'name': 'A'})
    assert st == 409 and 'Имя' in err.get('error', ''), f'Short name should fail: {st} {err}'
    st, err = post_turn({'code': code, 'pick': 19, 'name': 'Игрок Один'})
    assert st == 409, f'Host club pick should fail: {st} {err}'

    # 3) Friend #1 joins with custom name & club 0 (Zenit)
    st, f1 = post_turn({'code': code, 'pick': 0, 'name': 'Алексей Соколов'})
    assert st == 200, f'Friend 1 join failed: {st} {f1}'
    assert f1['slotId'] == 1 and f1.get('seat'), 'Friend 1 slot/seat missing'
    assert f1['snapshot']['second']['id'] == 0 and f1['snapshot']['second']['name'] == 'Алексей Соколов'

    # 4) Duplicate club pick rejected (409)
    st, dup_club = post_turn({'code': code, 'pick': 0, 'name': 'Дмитрий Орлов'})
    assert st == 409 and 'занят' in dup_club.get('error', ''), f'Duplicate club not rejected: {st} {dup_club}'

    # 5) Duplicate owner name (case-insensitive) rejected (409)
    st, dup_name = post_turn({'code': code, 'pick': 25, 'name': 'алексей соколов'})
    assert st == 409 and 'имя' in dup_name.get('error', '').lower(), f'Duplicate name not rejected: {st} {dup_name}'

    # 6) Friend #2 joins with custom name & club 25 (Arsenal, lg=1)
    st, f2 = post_turn({'code': code, 'pick': 25, 'name': 'Дмитрий Орлов'})
    assert st == 200, f'Friend 2 join failed: {st} {f2}'
    assert f2['slotId'] == 2 and f2.get('seat')
    assert 1 in f2['snapshot']['activeLeagues'], 'Picked club league must be added to activeLeagues'

    # 7) Lobby now marks clubs 0 and 25 as occupied, 45 as free
    st, lb2 = post_turn({'code': code, 'lobby': True})
    occ = {x['clubId']: x['occupied'] for x in lb2['lobby']}
    assert occ == {0: True, 25: True, 45: False}, f'Unexpected occupancy: {occ}'

    # 8) Host polls & receives both picks
    polled = room({'op': 'poll', 'known': []})
    assert len(polled.get('picks', [])) == 2, f'Host should receive 2 new picks: {polled.get("picks")}'
    assert {p['clubId'] for p in polled['picks']} == {0, 25}

    # 9) Both friends submit commits
    st1, r1 = post_turn({'code': code, 'slotId': 1, 'seat': f1['seat'], 'turn': f1['turn'], 'commit': {'clubId': 0, 'profile': {'id': 0, 'ready': True}, 'squad': []}})
    st2, r2 = post_turn({'code': code, 'slotId': 2, 'seat': f2['seat'], 'turn': f2['turn'], 'commit': {'clubId': 25, 'profile': {'id': 25, 'ready': True}, 'squad': []}})
    assert st1 == 200 and r1.get('ready') is True, f'Friend 1 commit failed: {st1} {r1}'
    assert st2 == 200 and r2.get('ready') is True, f'Friend 2 commit failed: {st2} {r2}'

    polled2 = room({'op': 'poll', 'known': [1, 2]})
    assert len(polled2.get('picks', [])) == 0, 'Known picks should not repeat'
    assert '1' in polled2['commits'] and '2' in polled2['commits'], 'Host must receive both commits'

    print('v36_online_freepick_test ALL PASSED! (2 friends picked custom names & clubs, 409 conflicts verified, commits synced)')
finally:
    room({'op': 'close'})
