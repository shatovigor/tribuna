"""Multi-owner room server (up to 10 human owners: Host + 9 Guests, universal pause & H2H confirm).
This server has no game, filesystem or AI configuration routes."""
import gzip, hmac, json, secrets, socket, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

LOCK = threading.RLock()
SERVER = None
STATE = {}
ROOT = Path(__file__).resolve().parent
MAX_POST_BYTES = 12_000_000
MAX_GUEST_SLOTS = 9
_HTML_CACHE = {'mtime': None, 'raw': None, 'gz': None}


def valid(choice):
    spec = {
        'formation': ['4-3-3', '4-4-2', '3-5-2', '5-3-2'],
        'style': ['control', 'press', 'balance', 'counter'],
        'rotation': [0, 1, 2],
        'load': [0, 1, 2],
        'ticket': [16, 24, 32, 40, 48],
        'academy': [0, 1],
    }
    return (
        isinstance(choice, dict)
        and set(choice) == set(spec)
        and all(type(choice[k]) is type(opts[0]) and choice[k] in opts for k, opts in spec.items())
    )


def valid_commit(commit):
    return (
        isinstance(commit, dict)
        and isinstance(commit.get('clubId'), int)
        and isinstance(commit.get('profile'), dict)
        and isinstance(commit.get('squad'), list)
    )


def guest_html_bytes():
    owner = ROOT / 'Owner.html'
    target = owner if owner.exists() else (ROOT / 'friend.html')
    mtime = target.stat().st_mtime
    if _HTML_CACHE['mtime'] != mtime or _HTML_CACHE['raw'] is None:
        raw_text = target.read_text(encoding='utf-8')
        inject = '<script>window.__TRIBUNA_GUEST__=true;</script>'
        marker = '<script id="data"'
        if marker in raw_text:
            raw_text = raw_text.replace(marker, inject + marker, 1)
        elif '<script>' in raw_text:
            raw_text = raw_text.replace('<script>', inject + '<script>', 1)
        else:
            raw_text = inject + raw_text
        raw = raw_text.encode('utf-8')
        _HTML_CACHE['mtime'] = mtime
        _HTML_CACHE['raw'] = raw
        _HTML_CACHE['gz'] = gzip.compress(raw, compresslevel=5)
    return _HTML_CACHE['raw'], _HTML_CACHE['gz']


def _slots_summary():
    slots = STATE.get('slots') or {}
    out = {}
    for k, v in slots.items():
        out[str(k)] = {
            'slotId': v['slotId'],
            'name': v.get('name', f'Владелец #{k}'),
            'clubId': v.get('clubId'),
            'ready': bool(v.get('commit') or v.get('choice')),
            'h2hReady': bool(v.get('h2hReady')),
        }
    return out


class Guest(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(30)

    def log_message(self, *args):
        pass

    def _wants_gzip(self):
        return 'gzip' in (self.headers.get('Accept-Encoding') or '').lower()

    def send(self, data, status=200, pre_gz=None):
        html = isinstance(data, bytes)
        body = data if html else json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        use_gz = self._wants_gzip() and len(body) > 1024
        if use_gz:
            body = pre_gz if (pre_gz is not None) else gzip.compress(body, compresslevel=5)
        self.send_response(status)
        self.send_header('Content-Type', ('text/html' if html else 'application/json') + '; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        if use_gz:
            self.send_header('Content-Encoding', 'gzip')
            self.send_header('Vary', 'Accept-Encoding')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path != '/':
            return self.send({}, 404)
        raw, gz = guest_html_bytes()
        self.send(raw, 200, pre_gz=gz)

    def do_POST(self):
        try:
            path = urlsplit(self.path).path
            n = int(self.headers.get('Content-Length', '0'))
            if path != '/turn' or not 0 < n <= MAX_POST_BYTES:
                return self.send({}, 400)
            data = json.loads(self.rfile.read(n).decode('utf-8'))
            if not isinstance(data, dict):
                return self.send({}, 400)
            with LOCK:
                code = STATE.get('code')
                if not code or time.time() > STATE['expires'] or not hmac.compare_digest(str(data.get('code', '')), code):
                    return self.send({}, 403)
                slots = STATE.setdefault('slots', {})
                meta = STATE.setdefault('meta', {})
                if not isinstance(meta, dict):
                    meta = {}
                    STATE['meta'] = meta

                # Universal pause toggle from any guest (respects pausePermission setting)
                mp_cfg = STATE.get('settings') or meta.get('mpSettings') or {}
                if 'pause' in data and isinstance(data['pause'], dict):
                    if mp_cfg.get('pausePermission') == 'host':
                        return self.send({'error': 'Пауза доступна только ведущему'}, 403)
                    meta['simPaused'] = bool(data['pause'].get('paused'))
                    meta['pausedBy'] = str(data['pause'].get('by') or 'Гость') if meta['simPaused'] else ''

                # Join multi-owner slot (slots 1..9)
                slot_id = data.get('slotId')
                if 'join' in data and isinstance(data['join'], dict):
                    req_club = data['join'].get('clubId')
                    req_name = str(data['join'].get('name') or 'Владелец').strip()[:40] or 'Владелец'
                    host_club = meta.get('hostClubId')
                    if not isinstance(req_club, int) or req_club == host_club:
                        return self.send({'error': 'Клуб занят ведущим'}, 409)
                    # Check if already taken by another slot
                    existing_slot = None
                    for sid, sv in slots.items():
                        if sv.get('clubId') == req_club:
                            if slot_id == sid:
                                existing_slot = sid
                            else:
                                return self.send({'error': 'Клуб уже занят другим игроком'}, 409)
                    if existing_slot is None:
                        if mp_cfg.get('allowMidSeasonJoin') is False and int(meta.get('week') or 0) > 0:
                            return self.send({'error': 'Подключение в середине сезона запрещено настройками'}, 403)
                        max_pl = max(2, min(10, int(mp_cfg.get('maxPlayers') or 10)))
                        max_guests = min(MAX_GUEST_SLOTS, max_pl - 1)
                        if len(slots) >= max_guests:
                            return self.send({'error': f'Комната заполнена (лимит {max_pl} игроков)'}, 409)
                        if isinstance(slot_id, int) and 1 <= slot_id <= max_guests and slot_id not in slots:
                            chosen = slot_id
                        else:
                            chosen = next((i for i in range(1, max_guests + 1) if i not in slots), None)
                        if chosen is None:
                            return self.send({'error': f'Комната заполнена (лимит {max_pl} игроков)'}, 409)
                        slot_id = chosen
                        slots[slot_id] = {
                            'slotId': slot_id,
                            'name': req_name,
                            'clubId': req_club,
                            'commit': None,
                            'choice': None,
                            'h2hReady': False,
                        }
                    else:
                        slot_id = existing_slot
                        slots[slot_id]['name'] = req_name

                if not isinstance(slot_id, int) or not (1 <= slot_id <= MAX_GUEST_SLOTS):
                    slot_id = 1

                slot_obj = slots.get(slot_id)
                if data.get('h2hConfirm') and slot_obj is not None:
                    slot_obj['h2hReady'] = True

                already = bool((slot_obj and (slot_obj.get('choice') or slot_obj.get('commit'))) or (slot_id == 1 and (STATE.get('choice') or STATE.get('commit'))))

                if 'choice' in data:
                    if already or data.get('turn') != STATE['turn'] or not valid(data['choice']):
                        return self.send({}, 409)
                    if slot_obj is not None:
                        slot_obj['choice'] = data['choice']
                    if slot_id == 1:
                        STATE['choice'] = data['choice']
                    already = True
                elif 'commit' in data:
                    if already or data.get('turn') != STATE['turn'] or not valid_commit(data['commit']):
                        return self.send({}, 409)
                    if slot_obj is None:
                        slot_obj = {
                            'slotId': slot_id,
                            'name': str(data['commit'].get('ownerName') or f'Владелец #{slot_id}'),
                            'clubId': data['commit']['clubId'],
                            'commit': None,
                            'choice': None,
                            'h2hReady': False,
                        }
                        slots[slot_id] = slot_obj
                    slot_obj['commit'] = data['commit']
                    if slot_id == 1:
                        STATE['commit'] = data['commit']
                    already = True

                reply = {
                    'board': STATE['board'],
                    'turn': STATE['turn'],
                    'ready': already,
                    'slotId': slot_id,
                    'slots': _slots_summary(),
                    'serverNow': int(time.time()*1000),
                    'meta': STATE.get('meta'),
                    'settings': STATE.get('settings') or (STATE.get('meta') or {}).get('mpSettings') or {},
                }
                if not data.get('pollOnly') and 'commit' not in data and 'choice' not in data:
                    if STATE.get('snapshot') is not None:
                        reply['snapshot'] = STATE['snapshot']
            self.send(reply)
        except (TypeError, ValueError, KeyError, UnicodeDecodeError):
            self.send({}, 400)


def room(command):
    global SERVER
    with LOCK:
        op = command.get('op')
        if op == 'close':
            STATE.clear()
            if SERVER:
                SERVER.shutdown()
                SERVER.server_close()
                SERVER = None
            return {}
        if op == 'poll':
            slots = STATE.get('slots') or {}
            commits = {str(k): v['commit'] for k, v in slots.items() if v.get('commit') is not None}
            choices = {str(k): v['choice'] for k, v in slots.items() if v.get('choice') is not None}
            return {
                'choice': STATE.get('choice'),
                'commit': STATE.get('commit'),
                'commits': commits,
                'choices': choices,
                'slots': _slots_summary(),
                'meta': STATE.get('meta'),
                'settings': STATE.get('settings') or (STATE.get('meta') or {}).get('mpSettings') or {},
                'turn': STATE.get('turn'),
            }
        if op == 'pause':
            if STATE.get('code'):
                meta = STATE.setdefault('meta', {})
                if not isinstance(meta, dict):
                    meta = {}
                    STATE['meta'] = meta
                meta['simPaused'] = bool(command.get('paused'))
                meta['pausedBy'] = str(command.get('by') or 'Ведущий') if meta['simPaused'] else ''
            return {'turn': STATE.get('turn'), 'meta': STATE.get('meta')}
        if op == 'settings':
            if STATE.get('code') and isinstance(command.get('settings'), dict):
                STATE['settings'] = dict(command['settings'])
                meta_obj = STATE.setdefault('meta', {})
                if isinstance(meta_obj, dict):
                    meta_obj['mpSettings'] = dict(command['settings'])
            return {'settings': STATE.get('settings') or {}, 'meta': STATE.get('meta')}
        if op == 'kick':
            sid = command.get('slotId')
            slots = STATE.get('slots') or {}
            if isinstance(sid, int) and sid in slots:
                slots.pop(sid, None)
                if sid == 1:
                    STATE.pop('commit', None)
                    STATE.pop('choice', None)
            return {'slots': _slots_summary()}
        if op == 'reset_ready':
            slots = STATE.get('slots') or {}
            for v in slots.values():
                v['commit'] = None
                v['choice'] = None
                v['h2hReady'] = False
            STATE.pop('commit', None)
            STATE.pop('choice', None)
            return {'slots': _slots_summary()}
        if op == 'meta':
            if STATE.get('code') and isinstance(command.get('meta'), dict):
                prev_paused = STATE.get('meta', {}).get('simPaused') if isinstance(STATE.get('meta'), dict) else False
                prev_by = STATE.get('meta', {}).get('pausedBy') if isinstance(STATE.get('meta'), dict) else ''
                new_meta = dict(command['meta'])
                if 'simPaused' not in new_meta and prev_paused:
                    new_meta['simPaused'] = prev_paused
                    new_meta['pausedBy'] = prev_by
                STATE['meta'] = new_meta
            return {'turn': STATE.get('turn'), 'meta': STATE.get('meta')}
        if op != 'open' or not isinstance(command.get('board'), dict):
            raise ValueError('Некорректный запрос')
        if not SERVER:
            SERVER = ThreadingHTTPServer(('0.0.0.0', 18747), Guest)
            threading.Thread(target=SERVER.serve_forever, daemon=True).start()
        code = STATE.get('code') or secrets.token_hex(10)
        prev_slots = {} if command.get('resetSlots') else (STATE.get('slots') or {})
        kept_slots = {}
        for k, v in prev_slots.items():
            kept_slots[k] = {
                'slotId': v['slotId'],
                'name': v.get('name', f'Владелец #{k}'),
                'clubId': v.get('clubId'),
                'commit': None,
                'choice': None,
                'h2hReady': False,
            }
        STATE.clear()
        STATE.update(
            code=code,
            board=command['board'],
            snapshot=command.get('snapshot'),
            meta=command.get('meta') if isinstance(command.get('meta'), dict) else {},
            settings=(command.get('settings') if isinstance(command.get('settings'), dict) else ((command.get('meta') or {}).get('mpSettings') if isinstance(command.get('meta'), dict) else {})),
            slots=kept_slots,
            turn=secrets.token_hex(8),
            expires=time.time() + 14400,
        )
        ips = [x for x in socket.gethostbyname_ex(socket.gethostname())[2] if not x.startswith('127.')]
        return {'turn': STATE['turn'], 'code': code, 'ips': ips}
