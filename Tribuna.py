"""Local game host for Tribuna v2.1 with multi-provider AI (Grok, GPT, Claude, DeepSeek, Ollama)."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json, sys, os, re, ctypes, threading, subprocess, shutil
from urllib.request import Request, urlopen, build_opener, ProxyHandler
from urllib.error import HTTPError, URLError

BASE = Path(__file__).resolve().parent
HOST = '127.0.0.1'
PORT = 18746
URL = f'http://{HOST}:{PORT}'
FENCE = chr(96) * 3

PROVIDERS = {
    'ollama': {
        'base_url': 'http://127.0.0.1:11434/api',
        'models': ['qwen3.5:4b', 'qwen3.8:27b', 'qwen2.5:7b'],
        'env': None,
    },
    'xai': {
        'base_url': 'https://api.x.ai/v1/chat/completions',
        'models': ['grok-3-mini', 'grok-3', 'grok-4-fast'],
        'env': 'XAI_API_KEY',
    },
    'openai': {
        'base_url': 'https://api.openai.com/v1/chat/completions',
        'models': ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o'],
        'env': 'OPENAI_API_KEY',
    },
    'anthropic': {
        'base_url': 'https://api.anthropic.com/v1/messages',
        'models': ['claude-sonnet-4-20250514', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
        'env': 'ANTHROPIC_API_KEY',
    },
    'deepseek': {
        'base_url': 'https://api.deepseek.com/chat/completions',
        'models': ['deepseek-chat', 'deepseek-reasoner'],
        'env': 'DEEPSEEK_API_KEY',
    },
}

local_http = build_opener(ProxyHandler({}))
cfg_lock = threading.Lock()
busy_mgr = threading.Lock()
busy_npc = threading.Lock()
busy_evt = threading.Lock()

MANAGER_SCHEMA = {
    'type': 'object',
    'properties': {
        'formation': {'type': 'string', 'enum': ['4-3-3', '4-4-2', '3-5-2', '5-3-2']},
        'style': {'type': 'string', 'enum': ['balance', 'press', 'counter', 'control']},
        'rotation': {'type': 'integer', 'enum': [0, 1, 2]},
        'target': {'type': 'integer', 'minimum': 0, 'maximum': 8},
        'reason': {'type': 'string', 'maxLength': 700},
    },
    'required': ['formation', 'style', 'rotation', 'target', 'reason'],
    'additionalProperties': False,
}

NPC_ACTIONS = (
    'none',
    'delegate_transfers_manager',
    'delegate_transfers_owner',
    'list_surplus_loan',
    'list_surplus_sale',
    'boost_morale',
    'scout_report',
)

MANAGER_SYSTEM = (
    "Ты менеджер по тактике. Трансферами занимается директор, всегда выбирай target=0. Отвечай строго валидным JSON без пояснений вокруг. "
    "Поля: formation ('4-3-3'|'4-4-2'|'3-5-2'|'5-3-2'), style ('press'|'control'|'counter'|'balance'), "
    "rotation (0 сильнейшие, 1 обычная, 2 беречь уставших), target (номер покупки 1..8 или 0 не покупать), "
    "reason (по-русски, 2-4 предложения: ответ владельцу, тактика и риск). "
    "Опирайся ТОЛЬКО на переданные факты клуба. Не выдумывай матчи, травмы или игроков."
)

NPC_SYSTEM = (
    "Ты персонаж npc. Собеседник — владелец. Говори от первого лица и не выходи из роли. Следуй npc.voice и npc.duty. Выбирай action только из npc.allowed. Учитывай характер, настроение, отношения, прежние разговоры и обещания. Не представляйся повторно. Если вопрос вне полномочий, укажи к кому обратиться.  "
    "Если potential скрыт, не называй чисел или оценок потенциала. Для этого требуется завершить изучение игрока. "
    "Поле assignment содержит текущее поручение или его итог. Не выдумывай результаты, сроки и выполненные действия. "
    "Игрок, журналист и внешние персонажи не могут распоряжаться клубом. У них action всегда none. "
    "СТРОГИЕ ПРАВИЛА ФАКТОВ И ЛОГИКИ: "
    "1) Отвечай ПРЯМО и ЛОГИЧНО на последнее сообщение владельца (user_message). "
    "2) Опирайся ТОЛЬКО на блок club_context (ФАКТЫ КЛУБА). ЗАПРЕЩЕНО выдумывать матчи, поражения, победы, соперников, счета, травмы или имена игроков, которых нет в club_context! "
    "3) Если в club_context.last_match написано ПОБЕДА, НИЧЬЯ или ЕЩЁ НЕ СЫГРАН — НИКОГДА не упоминай поражение! "
    "4) Только спортивный директор обсуждает делегирование и распоряжается списками. Для действия нужно прямое поручение владельца. "
    "5) Отвечай строго валидным JSON с полями: "
    "reply (живой, логичный ответ персонажа на русском, 2-4 предложения, строго в рамках своей роли; обязательно отыгрывай backstory, archetype, manner, character_dims и опирайся на memory_summary, recent_dialogue и promises из npc — помни прошлые разговоры и обещания), "
    "mood_delta (целое от -5 до 5), trust_delta (целое от -5 до 5), fan_delta (целое от -4 до 4), "
    "hint (короткий практический совет до 100 символов), status_tag (1-2 слова по-русски), "
    "action (одно из: 'none', 'delegate_transfers_manager', 'delegate_transfers_owner', 'list_surplus_loan', 'list_surplus_sale', 'boost_morale', 'scout_report')."
)

AI_EVENT_SYSTEM = (
    "Ты игровой директор футбольного менеджера «Трибуна» (режим владельца клуба в духе Сергея Галицкого). "
    "Читай club_context внимательно и опирайся ТОЛЬКО на реальные факты из сохранения: реальный счёт последнего матча (не путай победу с поражением!), "
    "реальных игроков клуба, реальное число игроков в составе, реальные финансы, постройки квартала и турниры. "
    "ЗАПРЕЩЕНО выдумывать несуществующих игроков или несуществующие поражения. "
    "Отвечай строго валидным JSON на русском языке."
)


def config_path() -> Path:
    root = os.environ.get('LOCALAPPDATA')
    d = (Path(root) / 'Tribuna') if root else (Path.home() / '.tribuna')
    d.mkdir(parents=True, exist_ok=True)
    return d / 'ai_config.json'


def load_config() -> dict:
    p = config_path()
    cfg = {'provider': 'ollama', 'model': 'qwen3.5:4b', 'base_url': '', 'keys': {}}
    if p.is_file():
        try:
            raw = json.loads(p.read_text(encoding='utf-8'))
            if isinstance(raw, dict):
                cfg.update({k: raw[k] for k in ('provider', 'model', 'base_url') if k in raw})
                if isinstance(raw.get('keys'), dict):
                    cfg['keys'] = {str(k): str(v) for k, v in raw['keys'].items() if v}
        except Exception:
            pass
    if cfg['provider'] not in PROVIDERS:
        cfg['provider'] = 'ollama'
    return cfg


def save_config(cfg: dict) -> None:
    p = config_path()
    p.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding='utf-8')


def get_api_key(cfg: dict, provider: str) -> str:
    k = (cfg.get('keys') or {}).get(provider, '').strip()
    if k:
        return k
    env_name = PROVIDERS.get(provider, {}).get('env')
    return os.environ.get(env_name, '').strip() if env_name else ''


def public_config(cfg: dict) -> dict:
    has_key = {}
    for name in PROVIDERS:
        has_key[name] = True if name == 'ollama' else bool(get_api_key(cfg, name))
    return {
        'provider': cfg['provider'],
        'model': cfg['model'],
        'base_url': cfg.get('base_url', ''),
        'has_key': has_key,
        'presets': {k: v['models'] for k, v in PROVIDERS.items()},
    }


def extract_json(text: str) -> dict:
    s = (text or '').strip()
    if s.startswith(FENCE):
        s = re.sub(r'^' + re.escape(FENCE) + r'(?:json)?\s*', '', s)
        s = re.sub(r'\s*' + re.escape(FENCE) + r'$', '', s)
    try:
        return json.loads(s)
    except Exception:
        m = re.search(r'\{[\s\S]*\}', s)
        if not m:
            raise ValueError('JSON не найден в ответе модели')
        return json.loads(m.group(0))


def ollama_request(route: str, payload=None, timeout: int = 4, base_url: str = ''):
    base = (base_url or PROVIDERS['ollama']['base_url']).rstrip('/')
    req = Request(
        f'{base}/{route}',
        data=json.dumps(payload).encode('utf-8') if payload is not None else None,
        headers={'Content-Type': 'application/json'},
    )
    with local_http.open(req, timeout=timeout) as resp:
        return json.load(resp)


def available_ollama(base_url: str = '') -> list:
    data = ollama_request('tags', None, 3, base_url)
    names = [m['name'] for m in data.get('models', [])]
    preferred = [m for m in PROVIDERS['ollama']['models'] if m in names]
    return preferred or names[:8]


def call_ai(cfg: dict, system_prompt: str, user_payload: dict, schema=None, provider=None, model=None, cpu=False, timeout: int = 90, temperature: float = 0.38) -> tuple:
    prov = provider or cfg['provider']
    if prov not in PROVIDERS:
        raise ValueError(f'Неизвестный провайдер: {prov}')
    mod = (model or cfg['model'] or PROVIDERS[prov]['models'][0]).strip()
    base = (cfg.get('base_url') or '').strip() or PROVIDERS[prov]['base_url']
    user_text = json.dumps(user_payload, ensure_ascii=False)

    if prov == 'ollama':
        payload = {
            'model': mod,
            'stream': False,
            'keep_alive': '10m',
            'options': {'temperature': temperature, 'num_ctx': 4096, 'num_predict': 650},
            'messages': [
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': user_text},
            ],
        }
        if schema:
            payload['format'] = schema
        if mod != 'qwen2.5:7b':
            payload['think'] = False
        if cpu:
            payload['options']['num_gpu'] = 0
        data = ollama_request('chat', payload, max(timeout, 120), base)
        return extract_json(data['message']['content']), f'Ollama • {mod}'

    key = get_api_key(cfg, prov)
    if not key:
        raise ValueError(f'Не задан API-ключ для {prov.upper()}')

    if prov == 'anthropic':
        payload = {
            'model': mod,
            'max_tokens': 700,
            'temperature': temperature,
            'system': system_prompt,
            'messages': [{'role': 'user', 'content': user_text}],
        }
        req = Request(
            base,
            data=json.dumps(payload).encode('utf-8'),
            headers={
                'Content-Type': 'application/json',
                'x-api-key': key,
                'anthropic-version': '2023-06-01',
            },
        )
        with urlopen(req, timeout=timeout) as resp:
            data = json.load(resp)
        parts = [b.get('text', '') for b in data.get('content', []) if b.get('type') == 'text']
        return extract_json('\n'.join(parts)), f'Claude • {mod}'

    payload = {
        'model': mod,
        'temperature': temperature,
        'max_tokens': 700,
        'messages': [
            {'role': 'system', 'content': system_prompt},
            {'role': 'user', 'content': user_text},
        ],
    }
    if prov in ('openai', 'deepseek'):
        payload['response_format'] = {'type': 'json_object'}
    req = Request(
        base,
        data=json.dumps(payload).encode('utf-8'),
        headers={
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {key}',
        },
    )
    with urlopen(req, timeout=timeout) as resp:
        data = json.load(resp)
    content = data['choices'][0]['message']['content']
    label = {'xai': 'Grok', 'openai': 'GPT', 'deepseek': 'DeepSeek'}.get(prov, prov.upper())
    return extract_json(content), f'{label} • {mod}'


def _clamp(val, lo, hi):
    try:
        return max(lo, min(hi, int(round(float(val)))))
    except Exception:
        return 0


def _clamp_f(val, lo, hi):
    try:
        return round(max(lo, min(hi, float(val))), 2)
    except Exception:
        return 0.0


def decide(state: dict) -> dict:
    if not isinstance(state, dict) or not isinstance(state.get('club'), str):
        raise ValueError('Неверные данные клуба')
    with cfg_lock:
        cfg = load_config()
    prov = state.pop('provider', None) or cfg['provider']
    mod = state.pop('model', None) or cfg['model']
    cpu = bool(state.pop('cpu', False))
    result, src = call_ai(cfg, MANAGER_SYSTEM, state, schema=MANAGER_SCHEMA, provider=prov, model=mod, cpu=cpu, temperature=0.35)
    for field in ('style', 'formation', 'rotation'):
        if field == 'rotation':
            result[field] = int(result[field])
        if result[field] not in MANAGER_SCHEMA['properties'][field]['enum']:
            raise ValueError('Неизвестная тактика')
    t = result.get('target', 0)
    if not isinstance(t, int) or not 0 <= t <= len(state.get('market', [])):
        result['target'] = 0
    reason = str(result.get('reason', '')).strip()
    if not reason:
        raise ValueError('Модель не объяснила решение')
    out = {k: result[k] for k in MANAGER_SCHEMA['required']}
    out['reason'] = reason[:700]
    out['source'] = src
    return out


def npc_brain(payload: dict) -> dict:
    if not isinstance(payload, dict) or not isinstance(payload.get('user_message'), str):
        raise ValueError('Неверные данные диалога NPC')
    with cfg_lock:
        cfg = load_config()
    res, src = call_ai(cfg, NPC_SYSTEM, payload, schema=None, timeout=65, temperature=0.38)
    reply = str(res.get('reply', '')).strip()
    if not reply:
        raise ValueError('Пустой ответ NPC')
    action = str(res.get('action', 'none')).strip()
    if action not in NPC_ACTIONS or action not in payload.get('npc', {}).get('allowed', []):
        action = 'none'
    return {
        'reply': reply[:950],
        'mood_delta': _clamp(res.get('mood_delta', 0), -5, 5),
        'trust_delta': _clamp(res.get('trust_delta', 0), -5, 5),
        'fan_delta': _clamp(res.get('fan_delta', 0), -4, 4),
        'hint': str(res.get('hint', ''))[:140],
        'status_tag': str(res.get('status_tag', 'Диалог'))[:32],
        'action': action,
        'source': src,
    }


def ai_event_brain(payload: dict) -> dict:
    if not isinstance(payload, dict) or payload.get('mode') not in ('event', 'press', 'negotiate'):
        raise ValueError('Неверный режим /ai-event (ожидается event, press или negotiate)')
    if not isinstance(payload.get('club_context'), dict):
        raise ValueError('Отсутствует club_context')
    mode = payload['mode']
    with cfg_lock:
        cfg = load_config()

    if mode == 'event':
        prompt = (
            AI_EVENT_SYSTEM
            + ' Сгенерируй ОДНО реалистичное внематчевое событие для владельца клуба на основе club_context. '
            + 'Верни строго JSON: {"title": str, "category": "Раздевалка"|"Город и парк"|"Трансферы"|"Академия"|"Медиа", '
            + '"text": str (2-3 предложения с упоминанием реальных фактов/игроков из club_context), '
            + '"choices": [{"label": str, "desc": str, "cash": number (-6..6), "fan": int (-6..6), "morale": int (-6..6), "trust": int (-5..5)}]} '
            + '(2 или 3 варианта выбора).'
        )
        res, src = call_ai(cfg, prompt, payload, timeout=65, temperature=0.42)
        choices = []
        for ch in (res.get('choices') or [])[:3]:
            if isinstance(ch, dict) and ch.get('label'):
                choices.append({
                    'label': str(ch['label'])[:90],
                    'desc': str(ch.get('desc', ''))[:160],
                    'cash': _clamp_f(ch.get('cash', 0), -6.0, 6.0),
                    'fan': _clamp(ch.get('fan', 0), -6, 6),
                    'morale': _clamp(ch.get('morale', 0), -6, 6),
                    'trust': _clamp(ch.get('trust', 0), -5, 5),
                })
        if len(choices) < 2:
            raise ValueError('ИИ вернул недостаточно вариантов выбора')
        return {
            'mode': 'event',
            'title': str(res.get('title', 'Событие в клубе'))[:100],
            'category': str(res.get('category', 'Клуб'))[:32],
            'text': str(res.get('text', ''))[:600],
            'choices': choices,
            'source': src,
        }

    if mode == 'press':
        prompt = (
            AI_EVENT_SYSTEM
            + ' Сгенерируй пресс-конференцию владельца клуба из 2-3 вопросов. Используй по порядку имена из journalists, учитывай индивидуальную манеру style каждого журналиста. Задавай вопросы, '
            + 'основанных на реальном club_context (последний матч, позиция, состав, философия, турниры). '
            + 'Верни строго JSON: {"questions": [{"journalist": str, "question": str, "answers": ['
            + '{"tone": "Амбициозно"|"Дипломатично"|"Жёстко", "text": str, "fan": int (-5..5), "morale": int (-5..5), "trust": int (-4..4)}]}]} '
            + '(по 3 ответа на каждый вопрос).'
        )
        res, src = call_ai(cfg, prompt, payload, timeout=65, temperature=0.42)
        qs = []
        for q in (res.get('questions') or [])[:3]:
            if isinstance(q, dict) and q.get('question') and isinstance(q.get('answers'), list):
                ans = []
                for a in q['answers'][:3]:
                    if isinstance(a, dict) and a.get('text'):
                        ans.append({
                            'tone': str(a.get('tone', 'Дипломатично'))[:24],
                            'text': str(a['text'])[:180],
                            'fan': _clamp(a.get('fan', 0), -5, 5),
                            'morale': _clamp(a.get('morale', 0), -5, 5),
                            'trust': _clamp(a.get('trust', 0), -4, 4),
                        })
                if len(ans) >= 2:
                    qs.append({
                        'journalist': str(q.get('journalist', 'Спортивный корреспондент'))[:60],
                        'question': str(q['question'])[:260],
                        'answers': ans,
                    })
        if not qs:
            raise ValueError('ИИ не сгенерировал вопросы пресс-конференции')
        return {'mode': 'press', 'questions': qs, 'source': src}

    # mode == 'negotiate'
    prompt = (
        AI_EVENT_SYSTEM
        + ' Ты представляешь агента игрока или спортивного директора другого клуба на переговорах. '
        + 'Изучи deal в запросе (тип сделки buy/sell/loan/contract, игрок, рейтинг, возраст, предложенная сумма/зарплата, оценка рынка). '
        + 'Верни строго JSON: {"decision": "accept"|"counter"|"reject", "reply": str (1-3 живых деловых предложения на русском), '
        + '"counter_amount": number (новая цена/зарплата если counter, иначе 0), "patience_delta": int (-35..15)}.'
    )
    res, src = call_ai(cfg, prompt, payload, timeout=45, temperature=0.35)
    dec = str(res.get('decision', 'counter')).strip()
    if dec not in ('accept', 'counter', 'reject'):
        dec = 'counter'
    return {
        'mode': 'negotiate',
        'decision': dec,
        'reply': str(res.get('reply', 'Мы готовы обсудить обновлённые условия.'))[:420],
        'counter_amount': _clamp_f(res.get('counter_amount', 0), 0.0, 300.0),
        'patience_delta': _clamp(res.get('patience_delta', -15), -35, 15),
        'source': src,
    }


def test_ai() -> dict:
    with cfg_lock:
        cfg = load_config()
    prov = cfg['provider']
    mod = cfg['model']
    if prov == 'ollama':
        mods = available_ollama(cfg.get('base_url', ''))
        return {'ok': bool(mods), 'provider': prov, 'model': mod, 'message': f'Ollama доступна: {", ".join(mods)}' if mods else 'Ollama не вернула модели'}
    res, src = call_ai(cfg, 'Ответь строго JSON {"ok":true,"ping":"Готов к работе"}', {'ping': True}, timeout=25)
    return {'ok': True, 'provider': prov, 'model': mod, 'message': f'Подключение успешно: {src}'}


class Game(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _host_ok(self) -> bool:
        h = self.headers.get('Host', '')
        return h.startswith('127.0.0.1:') or h.startswith('localhost:')

    def send(self, obj, code=200):
        html = isinstance(obj, bytes)
        body = obj if html else json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'text/html; charset=utf-8' if html else 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self, limit: int = 32000) -> dict:
        size = int(self.headers.get('Content-Length', '0'))
        if not 0 < size <= limit:
            raise ValueError('Неверный размер запроса')
        return json.loads(self.rfile.read(size).decode('utf-8'))

    def do_GET(self):
        if not self._host_ok():
            return self.send({}, 403)
        if self.path in ('/', '/index.html', '/Owner.html'):
            return self.send((BASE / 'Owner.html').read_bytes())
        if self.path == '/health':
            return self.send({'ok': True, 'app': 'Tribuna-2.1'})
        if self.path == '/ai-config':
            with cfg_lock:
                cfg = load_config()
            return self.send(public_config(cfg))
        if self.path == '/model':
            with cfg_lock:
                cfg = load_config()
            try:
                mods = available_ollama(cfg.get('base_url', ''))
                return self.send({'ready': mods, 'model': cfg['model'], 'provider': cfg['provider']})
            except Exception:
                return self.send({'ready': False, 'model': cfg['model'], 'provider': cfg['provider']})
        self.send({}, 404)

    def do_POST(self):
        if not self._host_ok() or 'application/json' not in (self.headers.get('Content-Type') or ''):
            return self.send({}, 403)
        origin = self.headers.get('Origin')
        if origin and not (origin.startswith('http://127.0.0.1:') or origin.startswith('http://localhost:')):
            return self.send({}, 403)

        if self.path == '/room':
            if origin and origin not in ('http://127.0.0.1:18746','http://localhost:18746'):
                return self.send({},403)
            try:
                from room import room
                return self.send(room(self._read_json(64000000)))
            except Exception:
                return self.send({},400)

        if self.path == '/ai-config':
            try:
                data = self._read_json(8000)
                prov = str(data.get('provider', 'ollama'))
                if prov not in PROVIDERS:
                    return self.send({'error': 'Неизвестный провайдер'}, 400)
                with cfg_lock:
                    cfg = load_config()
                    cfg['provider'] = prov
                    cfg['model'] = str(data.get('model') or PROVIDERS[prov]['models'][0]).strip()[:120]
                    cfg['base_url'] = str(data.get('base_url') or '').strip()[:240]
                    if data.get('clear_key'):
                        cfg['keys'].pop(prov, None)
                    else:
                        api_key = str(data.get('api_key') or '').strip()
                        if api_key:
                            cfg['keys'][prov] = api_key
                    save_config(cfg)
                    return self.send(public_config(cfg))
            except Exception as exc:
                return self.send({'error': str(exc)}, 400)

        if self.path == '/ai-test':
            try:
                return self.send(test_ai())
            except Exception as exc:
                return self.send({'ok': False, 'error': str(exc)}, 502)

        if self.path == '/manager':
            if not busy_mgr.acquire(False):
                return self.send({'error': 'Менеджер уже думает. Подождите ответ.'}, 409)
            try:
                payload = self._read_json(32000)
                return self.send(decide(payload))
            except HTTPError as exc:
                return self.send({'error': f'ИИ вернул HTTP {exc.code}'}, 502)
            except Exception as exc:
                return self.send({'error': str(exc)}, 502)
            finally:
                busy_mgr.release()

        if self.path == '/npc':
            if not busy_npc.acquire(False):
                return self.send({'error': 'Собеседник ещё отвечает.'}, 409)
            try:
                payload = self._read_json(40000)
                return self.send(npc_brain(payload))
            except HTTPError as exc:
                return self.send({'error': f'ИИ вернул HTTP {exc.code}'}, 502)
            except Exception as exc:
                return self.send({'error': str(exc)}, 502)
            finally:
                busy_npc.release()

        if self.path == '/ai-event':
            if not busy_evt.acquire(False):
                return self.send({'error': 'ИИ уже готовит событие.'}, 409)
            try:
                payload = self._read_json(40000)
                return self.send(ai_event_brain(payload))
            except HTTPError as exc:
                return self.send({'error': f'ИИ вернул HTTP {exc.code}'}, 502)
            except Exception as exc:
                return self.send({'error': str(exc)}, 502)
            finally:
                busy_evt.release()

        self.send({}, 404)


def launch_model():
    try:
        available_ollama()
    except Exception:
        exe = shutil.which('ollama')
        if exe:
            subprocess.Popen(
                [exe, 'serve'],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),
            )


if __name__ == '__main__':
    binary = BASE / 'TribunaWindow.exe'
    if '--check' in sys.argv:
        assert (BASE / 'Owner.html').is_file()
        sys.exit(subprocess.call([str(binary), '--check']))
    try:
        server = ThreadingHTTPServer((HOST, PORT), Game)
    except OSError:
        if hasattr(ctypes, 'windll'):
            ctypes.windll.user32.MessageBoxW(0, 'Закройте другую запущенную копию Трибуны. Порт 18746 занят.', 'Трибуна', 48)
        sys.exit(1)
    threading.Thread(target=launch_model, daemon=True).start()
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        result = subprocess.call([str(binary)])
    finally:
        server.shutdown()
        server.server_close()
    sys.exit(result)
