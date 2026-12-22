// v30_personas.js — Universal Character Backstory, Personality & Persistent AI Dialogue Memory
'use strict';

const V30_MANNER_LABELS = {
  formal: 'Деловой',
  direct: 'Прямолинейный',
  warm: 'Тёплый и открытый',
  fiery: 'Эмоциональный',
  analytical: 'Аналитический'
};

const V30_DIM_LABELS = [
  ['ambition', 'Амбициозность'],
  ['loyalty', 'Лояльность'],
  ['professionalism', 'Профессионализм'],
  ['temperament', 'Темперамент'],
  ['mediaStyle', 'Медийность']
];

const V30_PERSONA_ORIGINS = [
  'Начинал во дворовом футболе, где научился не бояться жёстких стыков',
  'Прошёл суровую школу регионального интерната и привык всего добиваться трудом',
  'С детства выделялся нестандартным мышлением на поле и любовью к комбинационной игре',
  'Вырос в спортивной семье, где дисциплина и режим всегда стояли на первом месте',
  'Рано пробился в основу взрослой команды и быстро обрёл характер бойца',
  'После тяжёлой юношеской травмы переосмыслил подход к тренировкам и стал ещё сильнее',
  'Долго ждал своего шанса на скамейке, поэтому ценит каждую минуту на газоне',
  'Всегда был капитаном в юношеских командах и привык брать ответственность в концовках'
];

const V30_PERSONA_DREAMS = [
  'Мечтает поднять трофей с командой и доказать, что способен играть на высшем уровне.',
  'Хочет стать опорой клуба на долгие годы и заслужить уважение трибун.',
  'Стремится прогрессировать каждый сезон и попасть в расширенный список сборной.',
  'Ценит честный разговор с руководством и ясные спортивные задачи.',
  'Ставит во главу угла командный результат, но не терпит равнодушия на тренировках.',
  'Ориентируется на стабильность, системную работу и доверие тренерского штаба.'
];

const V30_STAFF_ORIGINS = {
  coach: [
    'Прошёл путь от детского тренера до наставника взрослой команды, выстраивая игру от дисциплины и прессинга.',
    'Бывший полузащитник с аналитическим складом ума, изучавший европейские методики подготовки.',
    'Известен умением зажечь раздевалку и выжать максимум из ограниченного ресурса.'
  ],
  manager: [
    'Системный тактик, который любит чёткий недельный цикл и контролирует каждую деталь подготовки.',
    'Умеет сочетать развитие молодёжи с прагматичным набором очков в ключевых матчах.'
  ],
  sd: [
    'Много лет работал на трансферном рынке, выстраивая сеть контактов от академий до топ-лиг.',
    'Прагматичный переговорщик, умеющий находить недооценённых игроков и вовремя разгружать ведомость.'
  ],
  scout: [
    'Объездил десятки юношеских турниров, замечая талант по первому касанию и движению без мяча.',
    'Опирается на сочетание живого просмотра и продвинутой статистики.'
  ],
  doc: [
    'Специалист по спортивной медицине и восстановлению, снижающий мышечные травмы за счёт профилактики.',
    'Работал с ведущими атлетами и настаивает на научном контроле нагрузок.'
  ],
  acad: [
    'Посвятил карьеру воспитанию юниоров, веря, что свои воспитанники — сердце любого большого клуба.',
    'Выстроил методику плавного перехода талантов из молодёжки в первую команду.'
  ],
  comm: [
    'Опытный коммерческий директор, превращающий матчдэй и бренд клуба в устойчивый доход.',
    'Умеет договариваться со спонсорами и выстраивать тёплые отношения с болельщиками.'
  ]
};

function _v30HashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function _v30Clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function _v30PickArchetype(dims, isStaff) {
  if (dims.loyalty >= 82 && dims.professionalism >= 75) return isStaff ? 'Верный архитектор клуба' : 'Предан клубу';
  if (dims.ambition >= 84 && dims.temperament >= 70) return 'Амбициозная звезда';
  if (dims.temperament >= 80) return 'Горячая голова';
  if (dims.professionalism >= 84 && dims.ambition >= 72) return 'Упрямый перфекционист';
  if (dims.loyalty >= 76 && dims.mediaStyle >= 70) return 'Лидер раздевалки';
  if (dims.professionalism >= 78 && dims.mediaStyle <= 52) return 'Тихий трудяга';
  if (dims.mediaStyle >= 80) return 'Любимец публики';
  if (dims.ambition >= 76) return isStaff ? 'Хладнокровный тактик' : 'Голодный талант';
  return isStaff ? 'Опытный специалист' : 'Командный игрок';
}

function _v30PickManner(dims, seed) {
  if (dims.temperament >= 78) return 'fiery';
  if (dims.professionalism >= 80 && dims.mediaStyle <= 62) return 'analytical';
  if (dims.loyalty >= 76 && dims.mediaStyle >= 62) return 'warm';
  if (dims.ambition >= 76 && dims.mediaStyle <= 58) return 'direct';
  const list = ['formal', 'direct', 'warm', 'analytical'];
  return list[seed % list.length];
}

function _v30PickTraits(dims, isAcademy) {
  const out = [];
  if (dims.loyalty >= 76) out.push('Предан делу');
  if (dims.ambition >= 78) out.push('Высокие амбиции');
  if (dims.professionalism >= 78) out.push('Железный режим');
  if (dims.temperament >= 76) out.push('Взрывной характер');
  else if (dims.temperament <= 38) out.push('Хладнокровие');
  if (dims.mediaStyle >= 76) out.push('Харизма в медиа');
  if (isAcademy) out.push('Свой воспитанник');
  if (out.length < 2) out.push(dims.professionalism >= 60 ? 'Надёжный партнёр' : 'Ищет стабильность');
  if (out.length < 2) out.push(dims.ambition >= 60 ? 'Нацелен на рост' : 'Командный дух');
  return out.slice(0, 3);
}

function ensureDialogueMemory() {
  if (!s) return {};
  if (!s.dialogueMemory || typeof s.dialogueMemory !== 'object') s.dialogueMemory = {};
  return s.dialogueMemory;
}

function getDialogueMem(charId, createIfMissing) {
  const store = ensureDialogueMemory();
  if (!store[charId]) {
    if (!createIfMissing) {
      return { trust: 55, respect: 55, mood: 0, summary: '', lastTalkWeek: -1, lastTalkYear: 0, weekDeltas: 0, promises: [], history: [] };
    }
    store[charId] = { trust: 55, respect: 55, mood: 0, summary: '', lastTalkWeek: -1, lastTalkYear: 0, weekDeltas: 0, promises: [], history: [] };
  }
  const m = store[charId];
  if (!Array.isArray(m.history)) m.history = [];
  if (!Array.isArray(m.promises)) m.promises = [];
  if (typeof m.trust !== 'number') m.trust = 55;
  if (typeof m.respect !== 'number') m.respect = 55;
  if (typeof m.mood !== 'number') m.mood = 0;
  if (typeof m.summary !== 'string') m.summary = '';
  return m;
}

// ============================================================
// UNIVERSAL CHARACTER PERSONA (LAZY, DETERMINISTIC, ZERO SAVE BLOAT)
// ============================================================

function getCharacterPersona(charId, ctx) {
  const id = String(charId || 'coach');
  const mem = getDialogueMem(id, false);

  // 1) Coach / Temza irreplaceable Zhdanov
  if (id === 'coach' || (id === 'staff:manager' && s?.id === 19)) {
    const isTemzaZhdanov = (s?.id === 19) || String(s?.coachInfo?.name || '').includes('Жданов');
    if (isTemzaZhdanov) {
      const name = typeof TEMZA_MANAGER !== 'undefined' ? TEMZA_MANAGER : 'Александр Геннадьевич Жданов';
      const dims = { ambition: 86, loyalty: 98, professionalism: 95, temperament: 62, mediaStyle: 72 };
      return {
        id, kind: 'coach', name,
        role: 'Менеджер и главный тренер ФК «Темза» (незаменим)',
        dims, archetype: 'Незаменимый архитектор клуба',
        manner: 'analytical', mannerLabel: V30_MANNER_LABELS.analytical,
        traits: ['Верность «Темзе»', 'Тактический перфекционист', 'Наставник молодёжи'],
        story: 'Коренной сибирский специалист, посвятивший годы построению ФК «Темза» в Юрге с нуля. Лично курирует академию и основную команду, сочетая строгую игровую дисциплину с доверием к своим воспитанникам. Не мыслит себя вне «Темзы» и ждёт от владельца системного взгляда на развитие клуба.',
        trust: mem.trust, respect: mem.respect, mood: mem.mood, promises: mem.promises
      };
    }
    const cname = s?.coachInfo?.name || (typeof coaches !== 'undefined' && coaches[s?.coach]?.[0]) || 'Главный тренер';
    const h = _v30HashStr('coach:' + cname);
    const dims = {
      ambition: _v30Clamp(62 + (h % 32), 20, 96),
      loyalty: _v30Clamp(54 + ((h >>> 5) % 36), 20, 96),
      professionalism: _v30Clamp(64 + ((h >>> 10) % 30), 25, 97),
      temperament: _v30Clamp(35 + ((h >>> 15) % 52), 18, 94),
      mediaStyle: _v30Clamp(42 + ((h >>> 20) % 45), 18, 94)
    };
    const manner = _v30PickManner(dims, h);
    return {
      id, kind: 'coach', name: cname, role: 'Главный тренер',
      dims, archetype: _v30PickArchetype(dims, true),
      manner, mannerLabel: V30_MANNER_LABELS[manner],
      traits: _v30PickTraits(dims, false),
      story: V30_STAFF_ORIGINS.coach[h % V30_STAFF_ORIGINS.coach.length] + ' ' + V30_PERSONA_DREAMS[(h >>> 4) % V30_PERSONA_DREAMS.length],
      trust: mem.trust, respect: mem.respect, mood: mem.mood, promises: mem.promises
    };
  }

  // 2) Club staff member (staff:<roleId>)
  if (id.startsWith('staff:')) {
    const rid = id.slice(6);
    const st = (s?.staff || []).find(x => x.id === rid) || ctx?.ref;
    const nm = st?.name || 'Специалист клуба';
    const rl = st?.role || 'Тренерский штаб';
    const h = _v30HashStr('staff:' + rid + ':' + nm);
    const dims = {
      ambition: _v30Clamp(52 + (h % 38), 18, 95),
      loyalty: _v30Clamp(55 + ((h >>> 5) % 36) + (st?.locked ? 12 : 0), 20, 98),
      professionalism: _v30Clamp(60 + ((h >>> 10) % 34), 25, 97),
      temperament: _v30Clamp(28 + ((h >>> 15) % 54), 15, 92),
      mediaStyle: _v30Clamp(35 + ((h >>> 20) % 50), 15, 92)
    };
    const manner = _v30PickManner(dims, h);
    const pool = V30_STAFF_ORIGINS[rid] || V30_STAFF_ORIGINS.coach;
    return {
      id, kind: 'staff', name: nm, role: rl + (st?.lvl ? ' (ур. ' + st.lvl + ')' : ''),
      dims, archetype: _v30PickArchetype(dims, true),
      manner, mannerLabel: V30_MANNER_LABELS[manner],
      traits: _v30PickTraits(dims, false),
      story: pool[h % pool.length] + (st?.trait ? ' Отличается чертой: ' + st.trait.toLowerCase() + '.' : '') + ' ' + V30_PERSONA_DREAMS[(h >>> 6) % V30_PERSONA_DREAMS.length],
      trust: mem.trust, respect: mem.respect, mood: mem.mood, promises: mem.promises, ref: st
    };
  }

  // 3) Staff Labor Market candidate (staffm:<n>)
  if (id.startsWith('staffm:')) {
    const idx = +id.slice(7);
    const cands = typeof staffCandidates === 'function' ? staffCandidates() : [];
    const cand = cands.find(x => x.n === idx) || cands[0] || ctx?.ref;
    const nm = cand?.name || ('Кандидат #' + idx);
    const rid = cand?.id || 'coach';
    const roleNm = rid === 'coach' ? 'Главный тренер (рынок труда)' : (((s?.staff || []).find(x => x.id === rid)?.role || 'Специалист') + ' (рынок труда)');
    const h = _v30HashStr('staffm:' + nm + ':' + rid + ':' + idx);
    const dims = {
      ambition: _v30Clamp(58 + (h % 35), 20, 96),
      loyalty: _v30Clamp(44 + ((h >>> 5) % 42), 18, 92),
      professionalism: _v30Clamp(58 + ((h >>> 10) % 35), 25, 96),
      temperament: _v30Clamp(30 + ((h >>> 15) % 56), 15, 93),
      mediaStyle: _v30Clamp(36 + ((h >>> 20) % 52), 15, 93)
    };
    const manner = _v30PickManner(dims, h);
    const pool = V30_STAFF_ORIGINS[rid] || V30_STAFF_ORIGINS.coach;
    return {
      id, kind: 'staff_market', name: nm, role: roleNm,
      dims, archetype: _v30PickArchetype(dims, true),
      manner, mannerLabel: V30_MANNER_LABELS[manner],
      traits: _v30PickTraits(dims, false),
      story: pool[h % pool.length] + ' Сейчас открыт к новому вызову и внимательно оценивает амбиции потенциального работодателя.',
      trust: mem.trust, respect: mem.respect, mood: mem.mood, promises: mem.promises, ref: cand
    };
  }

  // 4) Any of the 13,078 players (p:<clubIdx>:<uid>)
  if (id.startsWith('p:')) {
    const parts = id.split(':');
    const ci = +parts[1], uid = +parts[2];
    const c = (typeof team === 'function' ? team(ci) : null) || ctx?.club;
    const p = c?.players?.find(x => x.uid === uid) || ctx?.player;
    if (p) {
      const bio = typeof playerBio === 'function' ? playerBio(p, ci) : { city: 'Россия', nationality: 'Россия', archetype: 'Универсал', bio: '' };
      // Handcrafted Igor Shatov (uid 1926)
      if (p.uid === 1926) {
        const dims = { ambition: 88, loyalty: 97, professionalism: 91, temperament: 54, mediaStyle: 78 };
        return {
          id, kind: 'player', name: p.n,
          role: 'Игрок (' + p.p.toUpperCase() + ', ' + p.age + ' л., рейт. ' + p.r + ') • ' + (c?.name || 'ФК «Темза»'),
          dims, archetype: 'Символ и душа «Темзы»',
          manner: 'warm', mannerLabel: V30_MANNER_LABELS.warm,
          traits: ['Сердце Юрги', 'Лидер раздевалки', 'Предан клубу'],
          story: (bio.bio || 'Воспитанник Юрги и символ ФК «Темза».') + ' Всегда поддерживает молодых партнёров, держит микроклимат в раздевалке и мечтает довести родную команду до больших трофеев.',
          trust: mem.trust, respect: mem.respect, mood: mem.mood, promises: mem.promises, ref: p, clubIdx: ci
        };
      }
      const seed = (Math.imul(p.uid || 1, 2654435761) ^ Math.imul((ci + 1), 40503)) >>> 0;
      const a = p.attrs || {};
      const dims = {
        ambition: _v30Clamp(42 + (seed % 46) + (p.r >= 80 ? 10 : 0) + (p.age <= 22 ? 6 : 0), 15, 98),
        loyalty: _v30Clamp(38 + ((seed >>> 5) % 48) + (p.academy ? 14 : 0) + (p.age >= 30 ? 6 : 0), 15, 98),
        professionalism: _v30Clamp(44 + ((seed >>> 10) % 44) + ((a.workrate || a.composure || 65) - 65) * 0.25, 18, 98),
        temperament: _v30Clamp(24 + ((seed >>> 15) % 62) + ((a.aggression || 60) - 60) * 0.2, 12, 96),
        mediaStyle: _v30Clamp(28 + ((seed >>> 20) % 58) + (p.r >= 82 ? 8 : 0), 14, 96)
      };
      const manner = _v30PickManner(dims, seed);
      const origin = V30_PERSONA_ORIGINS[seed % V30_PERSONA_ORIGINS.length];
      const dream = V30_PERSONA_DREAMS[(seed >>> 7) % V30_PERSONA_DREAMS.length];
      const cityStr = bio.city ? ('Родом из ' + bio.city + '. ') : '';
      const acadStr = p.academy ? ('Воспитанник академии «' + (c?.name || 'клуба') + '». ') : '';
      return {
        id, kind: 'player', name: p.n,
        role: 'Игрок (' + p.p.toUpperCase() + ', ' + p.age + ' л., рейт. ' + p.r + ') • ' + (c?.name || ''),
        dims, archetype: _v30PickArchetype(dims, false),
        manner, mannerLabel: V30_MANNER_LABELS[manner],
        traits: _v30PickTraits(dims, !!p.academy),
        story: cityStr + acadStr + origin + '. ' + dream,
        trust: mem.trust, respect: mem.respect, mood: mem.mood, promises: mem.promises, ref: p, clubIdx: ci
      };
    }
  }

  // 5) Rival club president (club:<clubIdx>)
  if (id.startsWith('club:')) {
    const ci = +id.slice(5);
    const c = typeof team === 'function' ? team(ci) : null;
    const h = _v30HashStr('club:' + ci + ':' + (c?.name || ''));
    const dims = {
      ambition: _v30Clamp(60 + (h % 34), 25, 97),
      loyalty: _v30Clamp(58 + ((h >>> 5) % 32), 25, 95),
      professionalism: _v30Clamp(62 + ((h >>> 10) % 30), 30, 96),
      temperament: _v30Clamp(35 + ((h >>> 15) % 50), 18, 92),
      mediaStyle: _v30Clamp(52 + ((h >>> 20) % 40), 22, 96)
    };
    const manner = _v30PickManner(dims, h);
    return {
      id, kind: 'rival', name: 'Президент ФК «' + (c?.name || 'Соперник') + '»',
      role: 'Руководитель клуба-соперника',
      dims, archetype: 'Деловой функционер',
      manner, mannerLabel: V30_MANNER_LABELS[manner],
      traits: ['Жёсткий переговорщик', 'Защищает интересы клуба'],
      story: 'Управляет ФК «' + (c?.name || 'клубом') + '» и внимательно следит за балансом бюджета и турнирными амбициями.',
      trust: mem.trust, respect: mem.respect, mood: mem.mood, promises: mem.promises, ref: c
    };
  }

  // 6) External / Club NPCs (press, city, fans, npc:<id>)
  const npcDefs = {
    press: {
      name: 'Алексей Смирнов', role: 'Спортивный журналист',
      dims: { ambition: 78, loyalty: 48, professionalism: 76, temperament: 64, mediaStyle: 95 },
      archetype: 'Острый обозреватель', manner: 'direct',
      traits: ['Ищет громкий заголовок', 'Знает инсайды лиги'],
      story: 'Ведущий футбольный журналист, 12 лет освещает РПЛ и еврокубки. Ценит откровенных владельцев и яркий атакующий футбол.'
    },
    city: {
      name: 'Виктор Белов', role: 'Представитель администрации г. Юрги',
      dims: { ambition: 66, loyalty: 84, professionalism: 82, temperament: 34, mediaStyle: 70 },
      archetype: 'Хозяйственный дипломат', manner: 'formal',
      traits: ['Развитие города', 'Долгосрочное партнёрство'],
      story: 'Курирует спортивную и городскую инфраструктуру Юрги. Видит в клубе и парке точку притяжения для жителей.'
    },
    fans: {
      name: 'Максим «Юрга»', role: 'Лидер фан-движения',
      dims: { ambition: 82, loyalty: 96, professionalism: 55, temperament: 86, mediaStyle: 80 },
      archetype: 'Голос трибун', manner: 'fiery',
      traits: ['Страсть на секторе', 'За своих воспитанников'],
      story: 'Не пропустил ни одного домашнего матча за последние десять лет. Говорит прямо от лица активных болельщиков.'
    }
  };
  const key = id.startsWith('npc:') ? id.slice(4) : id;
  const def = npcDefs[key] || npcDefs.press;
  return {
    id, kind: key, name: def.name, role: def.role,
    dims: def.dims, archetype: def.archetype,
    manner: def.manner, mannerLabel: V30_MANNER_LABELS[def.manner],
    traits: def.traits, story: def.story,
    trust: mem.trust, respect: mem.respect, mood: mem.mood, promises: mem.promises
  };
}

// ============================================================
// PROMISE EVALUATION & NEGOTIATION INTEGRATION
// ============================================================

function _v30AddPromise(mem, type, label, durationWeeks) {
  const curW = s?.week || 1, curY = s?.year || 2026;
  const existing = mem.promises.find(pr => pr.type === type && pr.status === 'active');
  if (existing) {
    existing.deadlineWeek = curW + (durationWeeks || 6);
    existing.deadlineYear = curY;
    return existing;
  }
  const pr = {
    id: type + '_' + curY + '_' + curW,
    type, label,
    madeWeek: curW, madeYear: curY,
    deadlineWeek: curW + (durationWeeks || 6),
    deadlineYear: curY,
    status: 'active'
  };
  mem.promises.push(pr);
  if (mem.promises.length > 8) mem.promises = mem.promises.slice(-8);
  return pr;
}

function evaluateCharacterPromises() {
  if (!s || !s.dialogueMemory) return;
  const curW = s.week || 0, curY = s.year || 2026;
  for (const [charId, mem] of Object.entries(s.dialogueMemory)) {
    if (!mem || !Array.isArray(mem.promises)) continue;
    const persona = getCharacterPersona(charId);
    for (const pr of mem.promises) {
      if (pr.status !== 'active') continue;
      const expired = (curY > pr.deadlineYear) || (curY === pr.deadlineYear && curW >= pr.deadlineWeek);
      if (!expired) continue;
      let kept = false;
      if (persona.kind === 'player' && persona.ref) {
        const p = persona.ref;
        const st = typeof pst === 'function' ? pst(p) : { mins: 0 };
        if (pr.type === 'minutes') kept = (st.mins || 0) >= 180;
        else if (pr.type === 'contract') kept = (p.contract || 0) >= curY + 2;
        else if (pr.type === 'transfer') kept = p.onList === 'sale' || (persona.clubIdx !== s.id);
        else kept = true;
      } else if (pr.type === 'reinforce') {
        kept = (s.transfersMade || 0) > 0 || (mine()?.players?.length || 0) >= 22;
      } else {
        kept = true;
      }
      pr.status = kept ? 'kept' : 'broken';
      mem.trust = _v30Clamp(mem.trust + (kept ? 7 : -11), 0, 100);
      mem.respect = _v30Clamp(mem.respect + (kept ? 5 : -8), 0, 100);
      if (persona.kind === 'player' && persona.ref) {
        persona.ref.morale = _v30Clamp((persona.ref.morale ?? 76) + (kept ? 5 : -8), 25, 99);
      }
    }
  }
}

function v30PersonaNegotiationBonus(charId) {
  const mem = getDialogueMem(charId, false);
  const broken = (mem.promises || []).filter(p => p.status === 'broken').length;
  const kept = (mem.promises || []).filter(p => p.status === 'kept').length;
  return _v30Clamp(Math.round((mem.trust - 55) * 0.25 + (mem.respect - 55) * 0.15 + kept * 4 - broken * 9), -20, 20);
}

// ============================================================
// OFFLINE DETERMINISTIC ROLEPLAY AI ENGINE + MEMORY COMPRESSION
// ============================================================

function _v30DetectIntent(text) {
  const low = String(text || '').toLowerCase();
  if (/обеща|гарантир|дам.*врем|будешь играт|в основу|больше минут/.test(low)) return 'promise_minutes';
  if (/контракт|продл|зарплат|повыш.*оклад|нов.*соглашен/.test(low)) return 'promise_contract';
  if (/отпущ|трансфер|топ-клуб|продаж|уйти/.test(low)) return 'promise_transfer';
  if (/усил|бюджет|купим|подпиш|инвестиц/.test(low)) return 'promise_reinforce';
  if (/молодец|браво|хвал|отличн|доволен|горжус|спасибо|красав/.test(low)) return 'praise';
  if (/критик|слаб|плох|недоволен|разочар|ошибк|провал|соберис/.test(low)) return 'criticism';
  if (/мотив|вперёд|побед|верю в теб|нужен результат|настрой/.test(low)) return 'motivate';
  if (/дисциплин|штраф|режим|нарушен|строг/.test(low)) return 'discipline';
  if (/извин|прости|был не прав|погорячил/.test(low)) return 'apologize';
  if (/тактик|схем|план|соперник|трениров/.test(low)) return 'ask_tactics';
  if (/форм|состоян|самочувств|готов|устал|статистик/.test(low)) return 'ask_form';
  if (/настроен|дела|как ты|раздевалк|морал/.test(low)) return 'ask_mood';
  return 'chat';
}

function _v30PushMemoryTurn(mem, role, text, intent, moodDelta) {
  mem.history.push({
    week: s?.week || 1,
    year: s?.year || 2026,
    role, text: String(text || '').slice(0, 420),
    intent: intent || 'chat',
    moodDelta: moodDelta || 0
  });
  if (mem.history.length > 30) {
    const dropped = mem.history.splice(0, mem.history.length - 30);
    const notes = dropped.filter(x => x.role === 'owner' && x.intent !== 'chat').map(x => 'тур ' + x.week + ': ' + x.intent);
    if (notes.length) {
      mem.summary = ((mem.summary ? mem.summary + '; ' : '') + notes.slice(-4).join(', ')).slice(-240);
    }
  }
}

function _v30MemoryRecallPrefix(mem, intent) {
  const activePr = (mem.promises || []).find(p => p.status === 'active');
  const brokenPr = (mem.promises || []).find(p => p.status === 'broken');
  const prevOwner = [...(mem.history || [])].reverse().find(h => h.role === 'owner');
  if (brokenPr) {
    return 'Не забуду, что в ' + brokenPr.madeYear + ' г. (тур ' + brokenPr.madeWeek + ') обещание («' + brokenPr.label + '») так и не было выполнено. ';
  }
  if (activePr && (intent === 'promise_minutes' || intent === 'promise_contract' || intent === 'ask_mood' || intent === 'criticism' || intent === 'chat')) {
    return 'Помню наш разговор (тур ' + activePr.madeWeek + '), где вы обещали: «' + activePr.label + '». ';
  }
  if (prevOwner) {
    const map = {
      praise: 'Помню вашу поддержку на прошлом разговоре (тур ' + prevOwner.week + ') — это придало уверенности. ',
      criticism: 'После вашей прошлой критики (тур ' + prevOwner.week + ') я пересмотрел свою работу. ',
      motivate: 'С прошлого разговора (тур ' + prevOwner.week + ') держу в голове ваш настрой на результат. ',
      ask_form: 'Как мы и обсуждали в туре ' + prevOwner.week + ', внимательно слежу за своей формой. ',
      ask_tactics: 'Продолжаю работать по тем тактическим акцентам, что мы обсудили в туре ' + prevOwner.week + '. '
    };
    if (map[prevOwner.intent]) return map[prevOwner.intent];
    if (mem.history.length >= 2) return 'Помню наш прошлый разговор в туре ' + prevOwner.week + '. ';
  }
  if (mem.summary) return 'Помню историю наших прежних разговоров. ';
  return '';
}

function replyAsCharacter(charId, ownerText, opts) {
  const persona = getCharacterPersona(charId, opts);
  const mem = getDialogueMem(charId, true);
  const text = String(ownerText || '').trim();
  const intent = _v30DetectIntent(text);
  const recall = _v30MemoryRecallPrefix(mem, intent);
  const d = persona.dims;

  // Anti-spam weekly guard: at most 1 positive mechanical boost per character per week
  const curW = s?.week || 0, curY = s?.year || 2026;
  const sameWeek = (mem.lastTalkWeek === curW && mem.lastTalkYear === curY);
  if (!sameWeek) { mem.lastTalkWeek = curW; mem.lastTalkYear = curY; mem.weekDeltas = 0; }
  const canBoost = mem.weekDeltas < 1;

  let trustD = 0, respectD = 0, moodD = 0, moraleD = 0;
  let promiseMade = null;
  let replyBody = '';

  const opener = persona.manner === 'fiery' ? 'Скажу прямо: '
    : persona.manner === 'analytical' ? 'Если смотреть по фактам, '
    : persona.manner === 'warm' ? 'Рад нашему разговору. '
    : persona.manner === 'direct' ? 'Коротко и по делу: '
    : 'Благодарю за внимание. ';

  if (intent === 'promise_minutes') {
    promiseMade = _v30AddPromise(mem, 'minutes', 'больше игрового времени', 6);
    trustD = canBoost ? 5 : 0; respectD = canBoost ? 3 : 0; moodD = 1; moraleD = canBoost ? 4 : 0;
    replyBody = persona.kind === 'player'
      ? (d.ambition >= 75 ? 'Отлично, я зафиксировал ваше слово — дайте мне минуты, и я докажу на поле, что достоин основы.' : 'Спасибо за доверие, буду готов выйти в любой момент и отработать на максимум.')
      : 'Принял. Распределим игровое время и ротацию так, чтобы каждый заслуживший получил свой шанс.';
  } else if (intent === 'promise_contract') {
    promiseMade = _v30AddPromise(mem, 'contract', 'пересмотр и продление контракта', 8);
    trustD = canBoost ? 6 : 0; respectD = canBoost ? 4 : 0; moodD = 1; moraleD = canBoost ? 4 : 0;
    replyBody = d.loyalty >= 75
      ? 'Я хочу остаться здесь надолго. Если клуб готов продлить соглашение, мы быстро найдём общий язык.'
      : 'Хороший сигнал. Жду конкретного предложения по условиям — мои амбиции должны соответствовать статусу.';
  } else if (intent === 'promise_transfer') {
    promiseMade = _v30AddPromise(mem, 'transfer', 'рассмотреть трансфер при достойном предложении', 8);
    trustD = canBoost ? 4 : 0; moodD = 0;
    replyBody = d.loyalty >= 80
      ? 'Мне тяжело думать об уходе, но ценю вашу честность. Пока я здесь — выложусь полностью.'
      : 'Спасибо за открытость. Если поступит сильное предложение, надеюсь, клуб сдержит слово.';
  } else if (intent === 'promise_reinforce') {
    promiseMade = _v30AddPromise(mem, 'reinforce', 'усиление состава и поддержка бюджета', 8);
    trustD = canBoost ? 5 : 0; respectD = canBoost ? 4 : 0; moodD = 1; moraleD = canBoost ? 3 : 0;
    replyBody = persona.kind === 'coach'
      ? 'Точечное усиление добавит конкуренции на тренировках. Подготовлю список приоритетных позиций.'
      : 'Это именно то, что нужно команде для борьбы за высокие места. Конкуренция сделает нас сильнее.';
  } else if (intent === 'praise') {
    if (canBoost) { trustD = 4; respectD = 3; moodD = 1; moraleD = 3; }
    else { replyBody = 'Спасибо, мы уже обсуждали это на этой неделе — теперь важнее подтвердить слова делом на поле.'; }
    if (!replyBody) {
      replyBody = d.professionalism >= 78
        ? 'Ценю высокую оценку, но расслабляться рано — впереди ещё много работы на тренировках.'
        : d.temperament >= 75
          ? 'Вот это разговор! Когда чувствую такую поддержку, готов свернуть горы!'
          : 'Приятно слышать такие слова от владельца. Буду держать планку.';
    }
  } else if (intent === 'criticism') {
    if (d.temperament >= 75 && d.ambition >= 70) {
      trustD = -5; respectD = -2; moodD = -1; moraleD = -3;
      replyBody = 'Считаю такую оценку слишком резкой! Я выкладываюсь в каждом эпизоде, и мне нужно доверие, а не упрёки.';
    } else if (d.professionalism >= 74) {
      trustD = -1; respectD = canBoost ? 3 : 0; moodD = 0; moraleD = -1;
      replyBody = 'Принимаю критику профессионально. Разберу ошибки на видео и прибавлю уже в ближайшем туре.';
    } else {
      trustD = -3; moodD = -1; moraleD = -2;
      replyBody = 'Понимаю ваше недовольство. Постараюсь быстрее вернуть уверенность и исправить ситуацию.';
    }
  } else if (intent === 'motivate') {
    if (canBoost) { trustD = 3; respectD = 3; moodD = 1; moraleD = 3; }
    replyBody = persona.name.includes('Жданов')
      ? 'В «Темзе» иначе и не бывает: дисциплина, характер и уважение к болельщикам Юрги. Команда готова биться.'
      : (d.ambition >= 75 ? 'Мотивации у меня хоть отбавляй — дайте задачу, и я её выполню.' : 'Заряжен на работу, вместе добьёмся нужного результата.');
  } else if (intent === 'discipline') {
    if (d.professionalism >= 72) {
      respectD = canBoost ? 3 : 0; moodD = 0;
      replyBody = 'Порядок в коллективе — основа побед. Полностью поддерживаю строгий режим.';
    } else {
      trustD = -4; moodD = -1; moraleD = -2;
      replyBody = 'Понял ваш посыл, хотя не считаю, что перегнул палку. Буду внимательнее к требованиям.';
    }
  } else if (intent === 'apologize') {
    trustD = canBoost ? 5 : 1; respectD = canBoost ? 4 : 0; moodD = 1; moraleD = canBoost ? 2 : 0;
    replyBody = 'Ценю, что вы сказали это лично. Закроем тему и сосредоточимся на ближайших матчах.';
  } else if (intent === 'ask_form') {
    if (persona.kind === 'player' && persona.ref) {
      const p = persona.ref, st = typeof pst === 'function' ? pst(p) : { apps: 0, g: 0, a: 0 };
      const fm = Math.round(p.form ?? 60);
      replyBody = 'Текущая форма — ' + fm + '/100, в этом сезоне ' + st.apps + ' матчей (' + st.g + ' г., ' + st.a + ' п.). ' +
        (p.attrNote ? 'По динамике: ' + p.attrNote + '.' : 'Готов прибавлять в следующих турах.');
    } else {
      replyBody = 'Держу рабочий тонус и полностью сфокусирован на задачах клуба на этом отрезке сезона.';
    }
  } else if (intent === 'ask_tactics') {
    replyBody = persona.name.includes('Жданов')
      ? 'Держим компактность между линиями и активный переход из обороны в атаку. Молодёжь подтягиваем дозированно, без потери баланса.'
      : 'Готов выполнять любой тактический план штаба — главное, чтобы вся команда действовала синхронно.';
  } else if (intent === 'ask_mood') {
    replyBody = 'Отношение к проекту — доверие ' + mem.trust + '/100. ' +
      (mem.trust >= 70 ? 'Чувствую себя на своём месте и верю в наш курс.' : mem.trust <= 40 ? 'Есть напряжение — нам важно наладить взаимопонимание.' : 'Рабочий настрой, всё зависит от наших результатов и выполнения договорённостей.');
  } else {
    replyBody = persona.kind === 'staff_market'
      ? 'Изучил ваш проект: ' + (d.ambition >= 75 ? 'мне интересны серьёзные турнирные цели и свобода в работе.' : 'вижу здесь потенциал для планомерного роста.') + ' Готов обсудить назначение.'
      : (d.loyalty >= 78 ? 'Всегда на связи ради интересов клуба. Назовите приоритетную задачу — займусь сразу.' : 'Слушаю вас внимательно. Конкретика и честные ориентиры помогают нам двигаться быстрее.');
  }

  if (canBoost && (trustD > 0 || respectD > 0 || moraleD > 0)) mem.weekDeltas++;

  mem.trust = _v30Clamp(mem.trust + trustD, 0, 100);
  mem.respect = _v30Clamp(mem.respect + respectD, 0, 100);
  mem.mood = _v30Clamp(mem.mood + moodD, -2, 2);

  // Apply bounded mechanical effect to underlying entity
  if (persona.kind === 'player' && persona.ref && moraleD) {
    persona.ref.morale = _v30Clamp((persona.ref.morale ?? 76) + moraleD, 25, 99);
  } else if (persona.kind === 'coach' && s?.coachInfo) {
    s.coachInfo.trust = _v30Clamp((s.coachInfo.trust ?? 74) + Math.round(trustD * 0.6), 20, 100);
    s.coachInfo.mood = _v30Clamp((s.coachInfo.mood ?? 76) + moodD * 2, 20, 100);
  } else if (persona.kind === 'staff' && persona.ref) {
    persona.ref.loyalty = _v30Clamp((persona.ref.loyalty ?? 74) + Math.round(trustD * 0.6), 20, 100);
    persona.ref.mood = _v30Clamp((persona.ref.mood ?? 75) + moodD * 2, 20, 100);
  }

  const fullReply = (recall + opener + replyBody).trim();
  _v30PushMemoryTurn(mem, 'owner', text, intent, 0);
  _v30PushMemoryTurn(mem, 'char', fullReply, intent, moodD);

  return {
    reply: fullReply,
    intent,
    trust_delta: trustD,
    mood_delta: moodD,
    respect_delta: respectD,
    promise: promiseMade,
    status_tag: persona.archetype,
    source: 'Характер ИИ • без нейросети',
    action: 'none'
  };
}

function buildPersonaLlmContext(charId) {
  const persona = getCharacterPersona(charId);
  const mem = getDialogueMem(charId, false);
  return {
    backstory: persona.story,
    archetype: persona.archetype,
    manner: persona.mannerLabel,
    traits: persona.traits,
    character_dims: persona.dims,
    trust: mem.trust,
    respect: mem.respect,
    promises: (mem.promises || []).slice(-5).map(p => p.label + ' [' + p.status + ', до тура ' + p.deadlineWeek + ']'),
    memory_summary: mem.summary || '',
    recent_dialogue: (mem.history || []).slice(-8).map(h => ({ role: h.role, week: h.week, text: h.text }))
  };
}

// ============================================================
// UNIVERSAL CHARACTER CARD & DIALOGUE UI
// ============================================================

function v30CompactPersonaBadge(charId) {
  const p = getCharacterPersona(charId);
  const mem = getDialogueMem(charId, false);
  const activePr = (mem.promises || []).filter(x => x.status === 'active').length;
  return '<div class="v30-pbadge">' +
    '<span><b>' + escapeText(p.archetype) + '</b> · ' + escapeText(p.mannerLabel) + ' · Доверие ' + mem.trust + '%' + (activePr ? ' · Обещаний: ' + activePr : '') + '</span>' +
    '<button class="mini-btn" onclick="event.stopPropagation();v30OpenStaffPersonaModal(' + JSON.stringify(charId) + ')">История и диалог</button>' +
  '</div>';
}

function v30PersonaPanelHtml(charId, opts) {
  const persona = getCharacterPersona(charId, opts);
  const mem = getDialogueMem(charId, false);
  const reopen = opts?.reopen || 'staff';
  const safeId = JSON.stringify(charId).replace(/"/g, '&quot;');
  const safeReopen = JSON.stringify(reopen).replace(/"/g, '&quot;');

  const barsHtml = V30_DIM_LABELS.map(([k, lbl]) => {
    const val = persona.dims[k] ?? 50;
    return '<div class="v30-dim">' +
      '<div class="row" style="font-size:11px"><span>' + lbl + '</span><b>' + val + '</b></div>' +
      '<div class="v30-dimbar"><span style="width:' + val + '%"></span></div>' +
    '</div>';
  }).join('');

  const prHtml = (mem.promises && mem.promises.length)
    ? '<div class="line" style="margin-top:6px"><label>Обещания и договорённости</label>' +
      mem.promises.slice(-4).map(pr => {
        const badge = pr.status === 'kept' ? '<span class="green">✓ Выполнено</span>' : pr.status === 'broken' ? '<span style="color:#f87171">✗ Нарушено</span>' : '<span style="color:#facc15">⏳ Активно (до тура ' + pr.deadlineWeek + ')</span>';
        return '<div class="mini">• ' + escapeText(pr.label) + ' — ' + badge + '</div>';
      }).join('') + '</div>'
    : '';

  const quickTopics = persona.kind === 'player'
    ? [
        ['Похвалить', 'Отличная работа, я доволен твоим настроем!'],
        ['Форма', 'Расскажи о своей текущей форме и готовности'],
        ['Обещать время', 'Обещаю тебе больше игрового времени в ближайших турах'],
        ['Обещать контракт', 'Готов обсудить и продлить твой контракт'],
        ['Мотивировать', 'Верю в тебя — выходим и побеждаем!'],
        ['Критика', 'Я недоволен последними ошибками, нужно собраться']
      ]
    : [
        ['Похвалить', 'Отличная работа, ценю твой вклад в клуб!'],
        ['Тактика / план', 'Какой план и тактика на ближайший отрезок?'],
        ['Обещать усиление', 'Обещаю поддержать бюджет и усилить состав'],
        ['Мотивировать', 'Нам нужен максимальный настрой и результат'],
        ['Критика', 'Нужно срочно исправлять недочёты в работе']
      ];

  const hist = mem.history || [];
  const logHtml = hist.length
    ? hist.slice(-10).map(h =>
        '<div class="v30-dmsg ' + (h.role === 'owner' ? 'owner' : 'char') + '">' +
          '<small>' + (h.role === 'owner' ? 'Вы' : escapeText(persona.name)) + ' · ' + h.year + ', тур ' + h.week + '</small>' +
          '<div>' + escapeText(h.text) + '</div>' +
        '</div>'
      ).join('')
    : '<p class="mini" style="opacity:.75">История диалогов пуста. Начните разговор — персонаж запомнит ваши слова и обещания.</p>';

  const inputId = 'v30DlgInp_' + _v30HashStr(charId);
  const dialogSection = opts?.hideDialog ? '' : (
    '<div class="v30-dialog-box">' +
      '<label style="display:block;margin-bottom:6px">Диалог с персонажем (ИИ помнит историю)</label>' +
      '<div class="row wrap" style="gap:4px;margin-bottom:6px">' +
        quickTopics.map(([lbl, msg]) => '<button class="mini-btn" onclick="v30SendCharacterDialog(' + safeId + ',' + JSON.stringify(msg).replace(/"/g, '&quot;') + ',' + safeReopen + ')">' + lbl + '</button>').join('') +
      '</div>' +
      '<div class="v30-dlog">' + logHtml + '</div>' +
      '<div class="row" style="gap:6px;margin-top:6px">' +
        '<input id="' + inputId + '" type="text" placeholder="Напишите сообщение персонажу…" style="flex:1" onkeydown="if(event.key===\'Enter\')v30SendCharacterDialog(' + safeId + ',this.value,' + safeReopen + ')">' +
        '<button class="primary mini-btn" onclick="v30SendCharacterDialog(' + safeId + ',document.getElementById(\'' + inputId + '\')?.value,' + safeReopen + ')">Отправить</button>' +
      '</div>' +
    '</div>'
  );

  return '<section class="v30-persona-card">' +
    '<div class="row wrap" style="justify-content:space-between;margin-bottom:6px">' +
      '<div><b>История и характер</b> · <span class="badge-acad">' + escapeText(persona.archetype) + '</span> <span class="badge-acad">' + escapeText(persona.mannerLabel) + '</span></div>' +
      '<small>Доверие <b>' + mem.trust + '%</b> · Уважение <b>' + mem.respect + '%</b></small>' +
    '</div>' +
    '<p class="mini" style="margin:0 0 8px">' + escapeText(persona.story) + '</p>' +
    '<div class="v30-dims-grid">' + barsHtml + '</div>' +
    prHtml +
    dialogSection +
  '</section>';
}

function v30SendCharacterDialog(charId, text, reopen) {
  const msg = String(text || '').trim();
  if (!msg) return;
  const res = replyAsCharacter(charId, msg);
  // Keep s.npcChat synced for unified history
  if (s && s.npcChat) {
    if (!Array.isArray(s.npcChat[charId])) s.npcChat[charId] = [];
    s.npcChat[charId].push({ role: 'user', text: msg, week: s.week });
    s.npcChat[charId].push({ role: 'npc', text: res.reply, source: res.source, tag: res.status_tag, week: s.week });
    if (s.npcChat[charId].length > 20) s.npcChat[charId] = s.npcChat[charId].slice(-20);
  }
  if (typeof saveCareer === 'function') { try { saveCareer(); } catch (e) {} }
  if (reopen === 'player' && charId.startsWith('p:')) {
    const [, ci, uid] = charId.split(':');
    if (typeof playerModal === 'function') playerModal(+ci, +uid);
  } else if (reopen === 'staff') {
    v30OpenStaffPersonaModal(charId);
  } else if (typeof render === 'function') {
    render();
  }
}

function v30OpenStaffPersonaModal(charId) {
  const persona = getCharacterPersona(charId);
  const html = '<div class="mini" style="margin-bottom:8px;opacity:.85">' + escapeText(persona.role) + '</div>' +
    v30PersonaPanelHtml(charId, { reopen: 'staff' });
  modal('Досье и диалог • ' + persona.name, html);
}
