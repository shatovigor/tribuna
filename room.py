"""Second seat. This server has no game, filesystem or AI configuration routes."""
import gzip, hmac, json, secrets, socket, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

LOCK = threading.RLock()
SERVER = None
STATE = {}
ROOT = Path(__file__).resolve().parent
MAX_POST_BYTES = 12_000_000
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
                already = bool(STATE.get('choice') or STATE.get('commit'))
                if 'choice' in data:
                    if already or data.get('turn') != STATE['turn'] or not valid(data['choice']):
                        return self.send({}, 409)
                    STATE['choice'] = data['choice']
                    already = True
                elif 'commit' in data:
                    if already or data.get('turn') != STATE['turn'] or not valid_commit(data['commit']):
                        return self.send({}, 409)
                    STATE['commit'] = data['commit']
                    already = True
                reply = {
                    'board': STATE['board'],
                    'turn': STATE['turn'],
                    'ready': already,
                    'meta': STATE.get('meta'),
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
            return {
                'choice': STATE.get('choice'),
                'commit': STATE.get('commit'),
                'turn': STATE.get('turn'),
            }
        if op == 'meta':
            if STATE.get('code') and isinstance(command.get('meta'), dict):
                STATE['meta'] = command['meta']
            return {'turn': STATE.get('turn'), 'meta': STATE.get('meta')}
        if op != 'open' or not isinstance(command.get('board'), dict):
            raise ValueError('Некорректный запрос')
        if not SERVER:
            SERVER = ThreadingHTTPServer(('0.0.0.0', 18747), Guest)
            threading.Thread(target=SERVER.serve_forever, daemon=True).start()
        code = STATE.get('code') or secrets.token_hex(10)
        STATE.clear()
        STATE.update(
            code=code,
            board=command['board'],
            snapshot=command.get('snapshot'),
            meta=command.get('meta'),
            turn=secrets.token_hex(8),
            expires=time.time() + 14400,
        )
        ips = [x for x in socket.gethostbyname_ex(socket.gethostname())[2] if not x.startswith('127.')]
        return {'turn': STATE['turn'], 'code': code, 'ips': ips}
