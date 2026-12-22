// ===================== TRIBUNA v3.0 STAGE 1: LIVING PLAYER & STAFF ATTRIBUTES =====================
// Granular attributes for all 13,078 players & every coaching staff member (including irreplaceable Жданов
// and Staff Labor Market), with form/multi-factor dynamic growth & degradation wired into match sim,
// training, scouting, transfers, and UI. 100% backward-compatible with v2.4/v2.5/v2.6 saves.

const V30_PLAYER_GROUPS = [
  {
    id: 'tech',
    title: 'Техника',
    keys: [
      ['finishing', 'Удар'],
      ['passing', 'Пас'],
      ['dribbling', 'Дриблинг'],
      ['tackling', 'Отбор'],
      ['heading', 'Игра головой'],
      ['setPieces', 'Стандарты'],
      ['goalkeeping', 'Вратарские']
    ]
  },
  {
    id: 'phys',
    title: 'Физика',
    keys: [
      ['pace', 'Скорость'],
      ['stamina', 'Выносливость'],
      ['strength', 'Сила'],
      ['injuryProne', 'Травматичность', true] // true = inverted (lower is healthier)
    ]
  },
  {
    id: 'ment',
    title: 'Менталка',
    keys: [
      ['vision', 'Видение поля'],
      ['composure', 'Самообладание'],
      ['leadership', 'Лидерство'],
      ['workRate', 'Работоспособность'],
      ['bigMatches', 'Большие матчи']
    ]
  }
];

const V30_PLAYER_ATTR_KEYS = V30_PLAYER_GROUPS.flatMap(g => g.keys.map(k => k[0]));
const V30_PLAYER_PERF_KEYS = V30_PLAYER_ATTR_KEYS.filter(k => k !== 'injuryProne');

const V30_POS_OFFSETS = {
  'в': {
    finishing: -36, passing: -9, dribbling: -24, tackling: -22, heading: -16, setPieces: -28, goalkeeping: 5,
    pace: -14, stamina: -4, strength: 1, injuryProne: -8,
    vision: -5, composure: 3, leadership: 2, workRate: -3, bigMatches: 2
  },
  'з': {
    finishing: -20, passing: -4, dribbling: -10, tackling: 5, heading: 4, setPieces: -10, goalkeeping: -48,
    pace: -1, stamina: 2, strength: 4, injuryProne: 0,
    vision: -4, composure: 1, leadership: 2, workRate: 2, bigMatches: 1
  },
  'п': {
    finishing: -5, passing: 5, dribbling: 3, tackling: -4, heading: -8, setPieces: 2, goalkeeping: -50,
    pace: 1, stamina: 4, strength: -3, injuryProne: 1,
    vision: 5, composure: 2, leadership: 0, workRate: 4, bigMatches: 1
  },
  'н': {
    finishing: 6, passing: -4, dribbling: 4, tackling: -22, heading: 1, setPieces: -3, goalkeeping: -52,
    pace: 4, stamina: -1, strength: 0, injuryProne: 2,
    vision: -1, composure: 4, leadership: -2, workRate: 0, bigMatches: 3
  }
};

const V30_POS_WEIGHTS = {
  'в': {
    goalkeeping: 0.44, composure: 0.14, vision: 0.08, passing: 0.07, leadership: 0.07,
    bigMatches: 0.07, strength: 0.05, stamina: 0.04, pace: 0.04
  },
  'з': {
    tackling: 0.22, heading: 0.14, strength: 0.13, pace: 0.11, stamina: 0.09,
    composure: 0.09, passing: 0.07, workRate: 0.06, leadership: 0.05, bigMatches: 0.04
  },
  'п': {
    passing: 0.18, vision: 0.16, dribbling: 0.12, stamina: 0.11, workRate: 0.10,
    composure: 0.09, tackling: 0.07, pace: 0.06, finishing: 0.05, setPieces: 0.03, bigMatches: 0.03
  },
  'н': {
    finishing: 0.24, pace: 0.14, dribbling: 0.14, composure: 0.12, heading: 0.09,
    passing: 0.07, vision: 0.06, strength: 0.05, bigMatches: 0.05, workRate: 0.04
  }
};

const V30_STAFF_ATTRS = [
  ['tactics', 'Тактика'],
  ['attackCoach', 'Атака'],
  ['defenseCoach', 'Оборона'],
  ['youthDev', 'Молодёжь'],
  ['fitness', 'Физподготовка'],
  ['medicine', 'Медицина'],
  ['motivation', 'Мотивация'],
  ['judgeAbility', 'Оценка силы'],
  ['judgePotential', 'Оценка пот.'],
  ['negotiation', 'Переговоры']
];

const V30_STAFF_ROLE_KEYS = {
  manager: ['tactics', 'attackCoach', 'defenseCoach', 'motivation', 'judgeAbility'],
  coach: ['attackCoach', 'defenseCoach', 'youthDev', 'fitness', 'motivation'],
  doc: ['medicine', 'fitness', 'motivation'],
  acad: ['youthDev', 'judgePotential', 'judgeAbility', 'motivation'],
  sd: ['negotiation', 'judgeAbility', 'judgePotential', 'tactics'],
  scout: ['judgeAbility', 'judgePotential', 'tactics'],
  comm: ['negotiation', 'motivation', 'judgeAbility']
};

function _v30Clip(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function _v30Hash(x) {
  if (typeof _hashU === 'function') return _hashU(x);
  let h = (x >>> 0);
  h = ((h >> 16) ^ h) * 0x45d9f3b;
  h = ((h >> 16) ^ h) * 0x45d9f3b;
  return ((h >> 16) ^ h) >>> 0;
}

function _v30StrHash(str) {
  let h = 2166136261 >>> 0;
  const txt = String(str || '');
  for (let i = 0; i < txt.length; i++) {
    h ^= txt.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function v30PlayerOvr(p) {
  if (!p || !p.attrs) return p?.r ?? 60;
  const w = V30_POS_WEIGHTS[p.p] || V30_POS_WEIGHTS['п'];
  let sum = 0, wSum = 0;
  for (const k in w) {
    const val = p.attrs[k];
    if (typeof val === 'number' && !Number.isNaN(val)) {
      sum += val * w[k];
      wSum += w[k];
    }
  }
  return wSum > 0 ? sum / wSum : (p.r ?? 60);
}

function v30ClassifyPlayerStyle(p) {
  const a = p.attrs || {};
  if (p.p === 'в') {
    if ((a.passing || 50) >= (a.goalkeeping || 60) - 8 && (a.vision || 50) >= 60) return 'Свипер-кипер';
    if ((a.leadership || 50) >= (a.composure || 50) + 2) return 'Командир штрафной';
    return 'Линейный вратарь';
  }
  if (p.p === 'з') {
    if ((a.pace || 50) >= (a.strength || 50) + 4 && (a.dribbling || 50) >= 58) return 'Фланговый защитник';
    if ((a.passing || 50) >= (a.tackling || 60) - 4 && (a.vision || 50) >= 62) return 'Разыгрывающий ЦЗ';
    if ((a.strength || 50) >= (a.pace || 50) + 3 && (a.heading || 50) >= 62) return 'Стоппер';
    return 'Универсальный защитник';
  }
  if (p.p === 'п') {
    if ((a.tackling || 50) >= (a.dribbling || 50) + 3 && (a.strength || 50) >= 60) return 'Опорник';
    if ((a.pace || 50) >= 68 && (a.dribbling || 50) >= (a.passing || 50)) return 'Вингер';
    if ((a.vision || 50) >= 66 && (a.passing || 50) >= (a.stamina || 50) + 2) return 'Плеймейкер';
    if ((a.stamina || 50) >= 66 && (a.workRate || 50) >= 65) return 'Бокс-ту-бокс';
    return 'Диспетчер';
  }
  if ((a.heading || 50) >= 66 && (a.strength || 50) >= (a.pace || 50) + 2) return 'Таргетмен';
  if ((a.pace || 50) >= (a.finishing || 60) + 1 && (a.dribbling || 50) >= 64) return 'Скоростной форвард';
  if ((a.dribbling || 50) >= (a.finishing || 60) && (a.passing || 50) >= 60) return 'Техничный форвард';
  return 'Бомбардир';
}

function ensurePlayerAttrs(p, clubIdx) {
  if (!p) return p;
  if (p.form == null || Number.isNaN(p.form)) p.form = 60;
  if (!p.attrDelta || typeof p.attrDelta !== 'object') p.attrDelta = {};
  if (p.attrTrend == null) p.attrTrend = 0;
  if (!p.attrNote) p.attrNote = 'Стабильно: игровой ритм';
  if (p.benchedRounds == null) p.benchedRounds = 0;

  const seed = _v30Hash((p.uid || 1) * 2654435761 ^ _v30StrHash(p.n || 'p'));

  if (!p.foot) {
    const fRoll = seed % 100;
    p.foot = fRoll < 68 ? 'П' : fRoll < 90 ? 'Л' : 'Обе';
  }

  if (!p.attrs || typeof p.attrs !== 'object' || typeof p.attrs.finishing !== 'number' || typeof p.attrs.injuryProne !== 'number') {
    const baseR = _v30Clip(Number(p.r) || 60, 25, 99);
    const age = Number(p.age) || 23;
    const pos = V30_POS_OFFSETS[p.p] ? p.p : 'п';
    const offs = V30_POS_OFFSETS[pos];
    const attrs = {};

    const agePhys = age <= 21 ? 2 : age >= 32 ? -Math.min(10, (age - 31) * 2) : 0;
    const ageMent = age <= 20 ? -3 : age >= 28 ? Math.min(7, Math.floor((age - 26) * 1.1)) : 0;

    for (let i = 0; i < V30_PLAYER_ATTR_KEYS.length; i++) {
      const k = V30_PLAYER_ATTR_KEYS[i];
      const h = _v30Hash(seed + (i + 1) * 7919);
      if (k === 'injuryProne') {
        const ageInj = age >= 31 ? (age - 30) * 2.5 : age <= 20 ? -4 : 0;
        attrs[k] = _v30Clip(Math.round(32 + (h % 39) + (offs[k] || 0) + ageInj), 10, 90);
        continue;
      }
      const jitter = (h % 13) - 6;
      let ageAdj = 0;
      if (k === 'pace' || k === 'stamina') ageAdj = agePhys;
      else if (k === 'leadership' || k === 'composure' || k === 'vision') ageAdj = ageMent;
      attrs[k] = _v30Clip(Math.round(baseR + (offs[k] || 0) + jitter + ageAdj), 12, 99);
    }

    p.attrs = attrs;
    const curOvr = v30PlayerOvr(p);
    const diff = baseR - curOvr;
    if (Math.abs(diff) > 0.35) {
      const w = V30_POS_WEIGHTS[pos];
      for (const k in w) {
        attrs[k] = _v30Clip(Math.round(attrs[k] + diff), 12, 99);
      }
    }
  } else {
    for (const k of V30_PLAYER_ATTR_KEYS) {
      if (typeof p.attrs[k] !== 'number' || Number.isNaN(p.attrs[k])) {
        p.attrs[k] = k === 'injuryProne' ? 40 : _v30Clip(Number(p.r) || 60, 15, 99);
      } else {
        p.attrs[k] = k === 'injuryProne' ? _v30Clip(p.attrs[k], 10, 90) : _v30Clip(p.attrs[k], 1, 99);
      }
    }
  }

  if (!p.style) p.style = v30ClassifyPlayerStyle(p);
  return p;
}

function _v30NudgePlayerAttr(p, key, delta) {
  if (!delta || !p.attrs || typeof p.attrs[key] !== 'number') return 0;
  const lo = 10;
  const hi = key === 'injuryProne' ? 90 : 99;
  const prev = p.attrs[key];
  const next = _v30Clip(prev + delta, lo, hi);
  const actual = next - prev;
  if (Math.abs(actual) < 1e-6) return 0;
  p.attrs[key] = Math.round(next * 100) / 100;
  p.attrDelta ??= {};
  p.attrDelta[key] = Math.round(_v30Clip(((p.attrDelta[key] || 0) * 0.88) + actual, -15, 15) * 100) / 100;
  return actual;
}

function _v30BuildPlayerNote(factorsPos, factorsNeg, trend) {
  if (trend > 0) {
    const list = factorsPos.slice(0, 3).join(', ') || 'тренировки и практика';
    return 'Растёт: ' + list;
  }
  if (trend < 0) {
    const list = factorsNeg.slice(0, 3).join(', ') || 'спад формы';
    return 'Спад: ' + list;
  }
  if (factorsPos.length && factorsNeg.length) {
    return 'Баланс: ' + factorsPos[0] + ', но ' + factorsNeg[0];
  }
  return 'Стабильно: пик формы';
}

function syncPlayerRatingFromAttrs(p, opts) {
  if (!p || !p.attrs) return p?.r ?? 60;
  const rawOvr = v30PlayerOvr(p);
  const pot = p.pot ?? 99;
  const allowGrowth = opts?.allowGrowth !== false;
  const allowDecline = opts?.allowDecline !== false;
  const maxR = Math.min(99, Math.max(p.r, pot));
  let target = Math.round(rawOvr);
  if (target > p.r) {
    if (!allowGrowth) target = p.r;
    else target = Math.min(maxR, p.r + 1);
  } else if (target < p.r) {
    if (!allowDecline || (p.attrTrend >= 0 && (p.r - rawOvr) < 0.75)) target = p.r;
    else target = Math.max(25, p.r - 1);
  }
  p.r = _v30Clip(target, 25, 99);
  p.style = v30ClassifyPlayerStyle(p);
  return p.r;
}

// ===================== COACHING STAFF ATTRIBUTES =====================

function _v30StaffRoleBase(roleId, baseScore, seed) {
  const b = _v30Clip(baseScore || 68, 35, 96);
  const map = {
    manager: { tactics: 6, attackCoach: 2, defenseCoach: 2, youthDev: 0, fitness: -3, medicine: -12, motivation: 4, judgeAbility: 4, judgePotential: 1, negotiation: -2 },
    coach: { tactics: 2, attackCoach: 5, defenseCoach: 5, youthDev: 4, fitness: 3, medicine: -8, motivation: 5, judgeAbility: 1, judgePotential: 2, negotiation: -10 },
    doc: { tactics: -16, attackCoach: -18, defenseCoach: -18, youthDev: -8, fitness: 6, medicine: 9, motivation: 1, judgeAbility: -6, judgePotential: -10, negotiation: -12 },
    acad: { tactics: -4, attackCoach: 1, defenseCoach: 0, youthDev: 9, fitness: 0, medicine: -10, motivation: 4, judgeAbility: 3, judgePotential: 8, negotiation: -6 },
    sd: { tactics: -2, attackCoach: -8, defenseCoach: -8, youthDev: -2, fitness: -12, medicine: -16, motivation: 0, judgeAbility: 6, judgePotential: 5, negotiation: 9 },
    scout: { tactics: 0, attackCoach: -10, defenseCoach: -10, youthDev: 2, fitness: -12, medicine: -16, motivation: -6, judgeAbility: 9, judgePotential: 9, negotiation: -4 },
    comm: { tactics: -16, attackCoach: -18, defenseCoach: -18, youthDev: -12, fitness: -14, medicine: -18, motivation: 3, judgeAbility: -4, judgePotential: -8, negotiation: 8 }
  };
  const offs = map[roleId] || map.manager;
  const attrs = {};
  for (let i = 0; i < V30_STAFF_ATTRS.length; i++) {
    const k = V30_STAFF_ATTRS[i][0];
    const jitter = (_v30Hash(seed + (i + 1) * 3571) % 11) - 5;
    attrs[k] = _v30Clip(Math.round(b + (offs[k] || 0) + jitter), 25, 99);
  }
  return attrs;
}

function ensureStaffAttrs(st, roleId, clubId) {
  if (!st || typeof st !== 'object') return st;
  const rid = roleId || st.id || 'coach';
  const seed = _v30StrHash((st.name || 'Штаб') + ':' + rid + ':' + (clubId ?? 0));
  if (st.age == null) {
    if (typeof TEMZA_MANAGER === 'string' && st.name === TEMZA_MANAGER) st.age = 46;
    else st.age = 36 + (seed % 26);
  }
  if (st.form == null || Number.isNaN(st.form)) st.form = 62;
  if (!st.attrDelta || typeof st.attrDelta !== 'object') st.attrDelta = {};
  if (st.attrTrend == null) st.attrTrend = 0;
  if (!st.attrNote) st.attrNote = 'Стабильная работа штаба';

  if (!st.attrs || typeof st.attrs !== 'object' || typeof st.attrs.tactics !== 'number') {
    const s0 = st.skills?.[0], s1 = st.skills?.[1];
    const baseScore = (typeof s0 === 'number' && typeof s1 === 'number')
      ? Math.round((s0 + s1) / 2)
      : (typeof TEMZA_MANAGER === 'string' && st.name === TEMZA_MANAGER)
        ? 79
        : 62 + (seed % 19) + ((st.lvl || 1) - 1) * 4;
    st.attrs = _v30StaffRoleBase(rid, baseScore, seed);
    if (typeof s0 === 'number') {
      const primary = (V30_STAFF_ROLE_KEYS[rid] || ['tactics'])[0];
      st.attrs[primary] = _v30Clip(Math.round((st.attrs[primary] + s0) / 2), 25, 99);
    }
    if (typeof s1 === 'number') {
      const secondary = (V30_STAFF_ROLE_KEYS[rid] || ['tactics', 'motivation'])[1];
      if (secondary) st.attrs[secondary] = _v30Clip(Math.round((st.attrs[secondary] + s1) / 2), 25, 99);
    }
  } else {
    for (const [k] of V30_STAFF_ATTRS) {
      if (typeof st.attrs[k] !== 'number' || Number.isNaN(st.attrs[k])) st.attrs[k] = 62;
      else st.attrs[k] = _v30Clip(st.attrs[k], 15, 99);
    }
  }
  return st;
}

function staffRoleRating(st, roleId) {
  if (!st) return 65;
  ensureStaffAttrs(st, roleId);
  const keys = V30_STAFF_ROLE_KEYS[roleId || st.id || 'coach'] || ['tactics', 'motivation'];
  let sum = 0;
  for (const k of keys) sum += (st.attrs[k] || 60);
  return Math.round(sum / keys.length);
}

function staffAttr(profile, roleId, attrKey) {
  const person = roleId === 'coach'
    ? profile?.coachInfo
    : profile?.staff?.find(x => x.id === roleId);
  if (person) {
    ensureStaffAttrs(person, roleId, profile?.id);
    const val = person.attrs?.[attrKey];
    if (typeof val === 'number') {
      const formMod = ((person.form ?? 62) - 60) * 0.08;
      const lvlMod = ((person.lvl || 1) - 1) * 3;
      return _v30Clip(Math.round(val + formMod + lvlMod), 15, 99);
    }
  }
  const cid = profile?.id ?? 0;
  const h = _v30Hash(cid * 977 + _v30StrHash(roleId + ':' + attrKey));
  return 58 + (h % 24);
}

function ensureAllV30Attributes() {
  if (typeof s === 'undefined' || !s) return;
  if (Array.isArray(s.clubs)) {
    for (const c of s.clubs) {
      if (!Array.isArray(c.players)) continue;
      for (const p of c.players) ensurePlayerAttrs(p, c.i);
    }
  }
  if (Array.isArray(s.youth)) {
    for (const y of s.youth) ensurePlayerAttrs(y, s.id);
  }
  if (Array.isArray(s.trials)) {
    for (const t of s.trials) if (t?.y) ensurePlayerAttrs(t.y, s.id);
  }
  if (Array.isArray(s.staff)) {
    for (const st of s.staff) ensureStaffAttrs(st, st.id, s.id);
  }
  if (s.coachInfo) ensureStaffAttrs(s.coachInfo, 'coach', s.id);
  if (Array.isArray(s.owners)) {
    for (const o of s.owners) {
      if (Array.isArray(o.staff)) for (const st of o.staff) ensureStaffAttrs(st, st.id, o.id);
      if (o.coachInfo) ensureStaffAttrs(o.coachInfo, 'coach', o.id);
    }
  }
  if (s.second) {
    if (Array.isArray(s.second.staff)) for (const st of s.second.staff) ensureStaffAttrs(st, st.id, s.second.id);
    if (s.second.coachInfo) ensureStaffAttrs(s.second.coachInfo, 'coach', s.second.id);
  }
}

// ===================== DYNAMIC GROWTH & DEGRADATION ENGINE =====================

function _v30TrainingTargetKeys(p, topic) {
  if (p.p === 'в') {
    if (topic === 'Физподготовка' || p.focus === 'phys') return ['goalkeeping', 'strength', 'stamina', 'composure'];
    return ['goalkeeping', 'composure', 'passing', 'vision'];
  }
  const t = String(topic || '');
  if (t.includes('атака') || t.includes('выход') || p.focus === 'att') {
    return ['finishing', 'dribbling', 'passing', 'vision'];
  }
  if (t.includes('Физподготовка') || p.focus === 'phys') {
    return ['pace', 'stamina', 'strength'];
  }
  if (t.includes('Стандарты')) {
    return ['setPieces', 'heading', 'passing', 'composure'];
  }
  if (t.includes('Пас') || p.focus === 'pass') {
    return ['passing', 'vision', 'composure', 'workRate'];
  }
  if (p.focus === 'def') {
    return ['tackling', 'heading', 'strength', 'composure'];
  }
  return p.p === 'з'
    ? ['tackling', 'heading', 'strength', 'composure']
    : p.p === 'н'
      ? ['finishing', 'dribbling', 'pace', 'composure']
      : ['passing', 'vision', 'stamina', 'workRate'];
}

function _v30CoachKeyForTopic(p, topic) {
  const t = String(topic || '');
  if (t.includes('Физподготовка') || p.focus === 'phys') return 'fitness';
  if (t.includes('атака') || p.focus === 'att') return 'attackCoach';
  if (p.focus === 'def' || p.p === 'з') return 'defenseCoach';
  return 'tactics';
}

function updatePlayerAttributesDaily(p, c, owner, topic, opts) {
  ensurePlayerAttrs(p, c?.i);
  if (p.inj > 0) return;

  const age = p.age || 23;
  const ageFactor = age <= 20 ? 1.35 : age <= 23 ? 1.15 : age <= 26 ? 0.72 : age <= 29 ? 0.38 : 0.12;
  const room = Math.max(0, (p.pot ?? p.r) - p.r);
  const workRateMod = 0.7 + (p.attrs.workRate || 60) / 140;
  const moraleMod = _v30Clip(((p.morale ?? 76) - 45) / 55 + 0.45, 0.55, 1.3);
  const formMod = _v30Clip(((p.form ?? 60) - 35) / 65 + 0.5, 0.6, 1.35);

  const coachKey = _v30CoachKeyForTopic(p, topic);
  const coachVal = staffAttr(owner || { id: c?.i ?? 0 }, 'coach', coachKey);
  const youthCoach = age <= 21 ? staffAttr(owner || { id: c?.i ?? 0 }, 'coach', 'youthDev') : coachVal;
  const effCoach = age <= 21 ? (coachVal * 0.55 + youthCoach * 0.45) : coachVal;
  const coachMod = 0.68 + effCoach / 140;

  const isOwn = typeof mine === 'function' && c === mine();
  const baseLvl = (isOwn && typeof v25FacilityLevel === 'function') ? v25FacilityLevel('base', c?.i) : 1;
  const distGrowth = (isOwn && typeof districtEffects === 'function') ? (districtEffects().growth || 0) : 0;
  const facMod = 1 + (baseLvl - 1) * 0.14 + Math.min(0.25, distGrowth * 0.03);

  const light = !!opts?.light;
  const intensity = light ? 0.45 : (opts?.intensity ?? 1);
  const keys = _v30TrainingTargetKeys(p, topic);
  const baseGain = 0.055 * ageFactor * workRateMod * moraleMod * formMod * coachMod * facMod * intensity;

  const potScale = room > 0 ? (room >= 4 ? 1 : 0.65) : 0.15;
  for (const k of keys) {
    const isMental = ['vision', 'composure', 'leadership', 'workRate', 'bigMatches'].includes(k);
    const mult = isMental ? Math.max(0.35, potScale) : potScale;
    _v30NudgePlayerAttr(p, k, baseGain * mult);
  }
}

function updatePlayerAttributesPostMatch(p, mins, rating, t, club, owner, cup) {
  ensurePlayerAttrs(p, club?.i);
  const played = Math.max(0, mins || 0);
  if (played >= 15) {
    p.benchedRounds = 0;
    p._v30PlayedRound = true;
  }

  const goalBonus = (t?.g || 0) * 3.5 + (t?.a || 0) * 2.2 + (t?.sv || 0) * 0.8;
  const cardPen = (t?.red ? 8 : 0) + (t?.yc || 0) * 1.2;
  const targetForm = _v30Clip(52 + ((rating || 6.5) - 6.3) * 18 + goalBonus - cardPen, 15, 99);
  const weight = _v30Clip(played / 90, 0.25, 1) * 0.34;
  p.form = Math.round(_v30Clip((p.form ?? 60) * (1 - weight) + targetForm * weight, 10, 99));

  const age = p.age || 23;
  const room = Math.max(0, (p.pot ?? p.r) - p.r);
  const growthScale = age <= 22 ? 1.25 : age <= 27 ? 0.85 : age <= 30 ? 0.45 : 0.2;

  if (p.form >= 68 && rating >= 6.8) {
    const boost = (0.14 + (p.form - 68) * 0.008 + Math.max(0, rating - 6.8) * 0.12) * growthScale;
    const potMult = room > 0 ? 1 : 0.35;
    _v30NudgePlayerAttr(p, 'composure', boost * 0.9);
    _v30NudgePlayerAttr(p, 'vision', boost * 0.7);
    if (p.p === 'в') {
      _v30NudgePlayerAttr(p, 'goalkeeping', boost * potMult);
    } else if (p.p === 'з') {
      _v30NudgePlayerAttr(p, 'tackling', boost * potMult);
      _v30NudgePlayerAttr(p, 'heading', boost * 0.65 * potMult);
    } else if (p.p === 'п') {
      _v30NudgePlayerAttr(p, 'passing', boost * potMult);
      _v30NudgePlayerAttr(p, 'dribbling', boost * 0.65 * potMult);
    } else {
      _v30NudgePlayerAttr(p, 'finishing', boost * potMult);
      _v30NudgePlayerAttr(p, 'dribbling', boost * 0.65 * potMult);
    }
    if (cup || rating >= 7.8) {
      _v30NudgePlayerAttr(p, 'bigMatches', boost * 0.55);
    }
  } else if (p.form <= 38 || rating <= 5.5) {
    const drop = -(0.16 + Math.max(0, 42 - p.form) * 0.012);
    _v30NudgePlayerAttr(p, 'composure', drop);
    _v30NudgePlayerAttr(p, 'workRate', drop * 0.6);
    if (p.p === 'в') {
      _v30NudgePlayerAttr(p, 'goalkeeping', drop * 0.65);
    } else if (p.p === 'з') {
      _v30NudgePlayerAttr(p, 'tackling', drop * 0.75);
      _v30NudgePlayerAttr(p, 'passing', drop * 0.5);
    } else if (p.p === 'п') {
      _v30NudgePlayerAttr(p, 'passing', drop * 0.75);
      _v30NudgePlayerAttr(p, 'dribbling', drop * 0.7);
    } else {
      _v30NudgePlayerAttr(p, 'finishing', drop * 0.85);
      _v30NudgePlayerAttr(p, 'dribbling', drop * 0.65);
    }
  }
}

function updatePlayerAttributesRound(p, c, owner, opts) {
  ensurePlayerAttrs(p, c?.i);
  const age = p.age || 23;
  const morale = p.morale ?? 76;
  const form = p.form ?? 60;
  const played = !!(opts?.played ?? p._v30PlayedRound);
  delete p._v30PlayedRound;

  const isOwn = typeof mine === 'function' && c === mine();
  const baseLvl = (isOwn && typeof v25FacilityLevel === 'function') ? v25FacilityLevel('base', c?.i) : 1;
  const medLvl = (isOwn && typeof v25FacilityLevel === 'function') ? v25FacilityLevel('med', c?.i) : 1;
  const docMed = staffAttr(owner || { id: c?.i ?? 0 }, 'doc', 'medicine');
  const coachMotiv = staffAttr(owner || { id: c?.i ?? 0 }, 'coach', 'motivation');

  const posReasons = [];
  const negReasons = [];
  let netDelta = 0;

  if (p.inj > 0) {
    const docMitigation = _v30Clip(1.25 - docMed * 0.008 - (medLvl - 1) * 0.08, 0.38, 1.15);
    netDelta += _v30NudgePlayerAttr(p, 'pace', -0.45 * docMitigation);
    netDelta += _v30NudgePlayerAttr(p, 'stamina', -0.50 * docMitigation);
    _v30NudgePlayerAttr(p, 'injuryProne', 0.45 * docMitigation);
    p.form = _v30Clip(form - 3, 15, 99);
    negReasons.push('травма');
  } else if (!played && !opts?.junior) {
    p.benchedRounds = (p.benchedRounds || 0) + 1;
    if (p.benchedRounds >= 2) {
      const benchDrop = age >= 22 && age <= 30 ? -0.26 : -0.16;
      netDelta += _v30NudgePlayerAttr(p, 'composure', benchDrop);
      netDelta += _v30NudgePlayerAttr(p, 'pace', benchDrop * 0.65);
      if (p.p === 'н') netDelta += _v30NudgePlayerAttr(p, 'finishing', benchDrop * 0.85);
      else if (p.p === 'з') netDelta += _v30NudgePlayerAttr(p, 'tackling', benchDrop * 0.8);
      else if (p.p === 'в') netDelta += _v30NudgePlayerAttr(p, 'goalkeeping', benchDrop * 0.7);
      else netDelta += _v30NudgePlayerAttr(p, 'passing', benchDrop * 0.75);
      p.form = _v30Clip(form - 2, 18, 99);
      negReasons.push('мало минут');
    }
  } else if (played) {
    p.benchedRounds = 0;
    if (age <= 24) posReasons.push('игровая практика');
  }

  if (age <= 23 && p.inj === 0) {
    const room = Math.max(0, (p.pot ?? p.r) - p.r);
    if (room > 0 && morale >= 55 && form >= 48) {
      const youthCoach = staffAttr(owner || { id: c?.i ?? 0 }, opts?.junior ? 'acad' : 'coach', 'youthDev');
      const grow = (age <= 20 ? 0.24 : 0.16) * (0.7 + youthCoach / 140) * (1 + (baseLvl - 1) * 0.12) * (played || opts?.junior ? 1.25 : 0.55);
      const keys = _v30TrainingTargetKeys(p, '');
      for (const k of keys) netDelta += _v30NudgePlayerAttr(p, k, grow);
      netDelta += _v30NudgePlayerAttr(p, 'stamina', grow * 0.7);
      if (youthCoach >= 74) posReasons.push('тренер');
      if (baseLvl >= 2) posReasons.push('база');
    }
  } else if (age >= 24 && age <= 29 && p.inj === 0) {
    if (played && form >= 62 && morale >= 65) {
      netDelta += _v30NudgePlayerAttr(p, 'vision', 0.10);
      netDelta += _v30NudgePlayerAttr(p, 'composure', 0.10);
      netDelta += _v30NudgePlayerAttr(p, 'leadership', 0.08);
    }
  } else if (age >= 30) {
    const sev = age >= 35 ? 1.9 : age >= 33 ? 1.35 : age >= 31 ? 0.85 : 0.45;
    const gkFactor = p.p === 'в' ? 0.55 : 1.0;
    const fitMit = _v30Clip(1.15 - staffAttr(owner || { id: c?.i ?? 0 }, 'coach', 'fitness') * 0.005, 0.6, 1.05);
    const physDrop = -0.22 * sev * gkFactor * fitMit;
    netDelta += _v30NudgePlayerAttr(p, 'pace', physDrop * 1.2);
    netDelta += _v30NudgePlayerAttr(p, 'stamina', physDrop * 1.05);
    netDelta += _v30NudgePlayerAttr(p, 'strength', physDrop * 0.65);
    if (played && morale >= 70) {
      _v30NudgePlayerAttr(p, 'leadership', 0.08);
      _v30NudgePlayerAttr(p, 'composure', 0.06);
      _v30NudgePlayerAttr(p, 'vision', 0.05);
    }
    negReasons.push('возраст (' + age + ')');
  }

  if (form >= 68) {
    posReasons.unshift('отличная форма');
    if (p.inj === 0) {
      netDelta += _v30NudgePlayerAttr(p, 'composure', 0.12);
    }
  } else if (form <= 38) {
    negReasons.unshift('спад формы');
    netDelta += _v30NudgePlayerAttr(p, 'composure', -0.18);
    netDelta += _v30NudgePlayerAttr(p, 'workRate', -0.14);
  }

  if (morale < 55) {
    const motivMit = _v30Clip(1.1 - coachMotiv * 0.004, 0.65, 1.0);
    netDelta += _v30NudgePlayerAttr(p, 'workRate', -0.16 * motivMit);
    netDelta += _v30NudgePlayerAttr(p, 'composure', -0.12 * motivMit);
    negReasons.push('низкая мораль');
  } else if (morale >= 82 && p.inj === 0) {
    posReasons.push('высокая мораль');
  }

  for (const k in p.attrDelta) {
    if (Math.abs(p.attrDelta[k]) < 0.04) delete p.attrDelta[k];
  }

  const trend = netDelta > 0.12 ? 1 : netDelta < -0.12 ? -1 : 0;
  p.attrTrend = trend;
  p.attrNote = _v30BuildPlayerNote(posReasons, negReasons, trend);

  const seasonCap = typeof growthLimit === 'function' ? growthLimit(p) : 4;
  const canGrow = (p.r - (p.seasonBase ?? p.r)) < seasonCap && p.r < (p.pot ?? 99);
  syncPlayerRatingFromAttrs(p, { allowGrowth: canGrow, allowDecline: true });
  return p;
}

// ===================== COACHING STAFF DYNAMIC GROWTH & DEGRADATION =====================

function _v30NudgeStaffAttr(st, key, delta) {
  if (!delta || !st.attrs || typeof st.attrs[key] !== 'number') return 0;
  const prev = st.attrs[key];
  const next = _v30Clip(prev + delta, 20, 99);
  const actual = next - prev;
  if (Math.abs(actual) < 1e-6) return 0;
  st.attrs[key] = Math.round(next * 100) / 100;
  st.attrDelta ??= {};
  st.attrDelta[key] = Math.round(_v30Clip(((st.attrDelta[key] || 0) * 0.85) + actual, -15, 15) * 100) / 100;
  return actual;
}

function updateStaffAttributes(profile, club, result) {
  if (!profile) return;
  const r = result || {};
  const list = [];
  if (Array.isArray(profile.staff)) {
    for (const st of profile.staff) list.push({ st, roleId: st.id });
  }
  if (profile.coachInfo) list.push({ st: profile.coachInfo, roleId: 'coach' });

  const isOwn = typeof s !== 'undefined' && profile === s;
  const baseLvl = (isOwn && typeof v25FacilityLevel === 'function') ? v25FacilityLevel('base', club?.i) : 1;
  const avgMorale = club?.players?.length
    ? club.players.reduce((acc, p) => acc + (p.morale ?? 76), 0) / club.players.length
    : 75;

  if (r.won) profile._v30StaffStreak = Math.max(1, (profile._v30StaffStreak || 0) + 1);
  else if (r.lost) profile._v30StaffStreak = Math.min(-1, (profile._v30StaffStreak || 0) - 1);
  else if (r.drew) profile._v30StaffStreak = Math.round((profile._v30StaffStreak || 0) * 0.5);
  const streak = profile._v30StaffStreak || 0;

  for (const { st, roleId } of list) {
    ensureStaffAttrs(st, roleId, club?.i ?? profile.id);
    if (r.seasonEnd) st.age = (st.age || 45) + 1;

    const posReasons = [];
    const negReasons = [];
    let net = 0;

    let formShift = 0;
    if (r.won) { formShift += 3.5; if (streak >= 3) { formShift += 2.5; posReasons.push('серия побед'); } else posReasons.push('победы'); }
    if (r.drew) formShift += 0.5;
    if (r.lost) { formShift -= 3.5; if (streak <= -3) { formShift -= 3; negReasons.push('серия поражений'); } else negReasons.push('поражения'); }
    if (r.trophy) { formShift += 8; posReasons.push('трофей'); }
    if (r.promoted) { formShift += 7; posReasons.push('повышение'); }
    if (r.relegated) { formShift -= 10; negReasons.push('вылет'); }
    if (r.youngDeveloped > 0) { formShift += 2; posReasons.push('рост молодёжи'); }

    st.form = Math.round(_v30Clip((st.form ?? 62) + formShift, 15, 99));

    const roleKeys = V30_STAFF_ROLE_KEYS[roleId] || ['tactics', 'motivation'];
    const facBonus = 1 + (baseLvl - 1) * 0.14;
    const youngMod = (st.age || 45) <= 52 ? 1.15 : (st.age || 45) <= 62 ? 0.85 : 0.45;

    if (r.won || r.trophy || r.promoted || (st.form >= 68 && !r.lost)) {
      const gain = (0.14 + (r.trophy ? 0.45 : 0) + (r.promoted ? 0.38 : 0) + (streak >= 3 ? 0.16 : 0)) * facBonus * youngMod;
      for (const k of roleKeys) net += _v30NudgeStaffAttr(st, k, gain);
      if (baseLvl >= 2) posReasons.push('инфраструктура');
    }

    if (r.youngDeveloped > 0) {
      net += _v30NudgeStaffAttr(st, 'youthDev', 0.22 * Math.min(3, r.youngDeveloped));
      net += _v30NudgeStaffAttr(st, 'judgePotential', 0.15 * Math.min(3, r.youngDeveloped));
    }

    if (r.relegated || streak <= -3 || st.form <= 36) {
      const drop = -(0.18 + (r.relegated ? 0.55 : 0) + (streak <= -3 ? 0.18 : 0));
      for (const k of roleKeys) net += _v30NudgeStaffAttr(st, k, drop);
    }

    if (avgMorale < 52) {
      net += _v30NudgeStaffAttr(st, 'motivation', -0.22);
      negReasons.push('мораль клуба');
    }

    if ((st.age || 45) >= 63) {
      const ageSev = 1 + ((st.age - 63) * 0.25);
      net += _v30NudgeStaffAttr(st, 'fitness', -0.28 * ageSev);
      net += _v30NudgeStaffAttr(st, 'motivation', -0.22 * ageSev);
      net += _v30NudgeStaffAttr(st, 'tactics', -0.09 * ageSev);
      net += _v30NudgeStaffAttr(st, 'judgeAbility', -0.08 * ageSev);
      negReasons.push('возраст (' + st.age + ')');
    }

    if (roleKeys.length >= 2) {
      st.skills = [Math.round(st.attrs[roleKeys[0]]), Math.round(st.attrs[roleKeys[1]])];
    }

    const trend = net > 0.08 ? 1 : net < -0.08 ? -1 : 0;
    st.attrTrend = trend;
    st.attrNote = trend > 0
      ? 'Растёт: ' + (posReasons.slice(0, 3).join(', ') || 'результаты')
      : trend < 0
        ? 'Спад: ' + (negReasons.slice(0, 3).join(', ') || 'серия неудач')
        : 'Стабильная работа (форма ' + st.form + ')';
  }
}

// ===================== REAL MECHANICAL IMPACT HELPERS =====================

function v30TeamMatchProfile(side, m, meta) {
  const owner = side.owner || { id: side.c?.i ?? 0 };
  const tac = staffAttr(owner, 'manager', 'tactics');
  const atkC = staffAttr(owner, 'coach', 'attackCoach');
  const defC = staffAttr(owner, 'coach', 'defenseCoach');
  const motC = staffAttr(owner, 'coach', 'motivation');

  const isBigMatch = !!(meta?.cup || meta?.stage || (meta?.heat && meta.heat >= 75));

  let gkSum = 0, gkN = 0;
  let defSum = 0, defN = 0;
  let midSum = 0, midN = 0;
  let attSum = 0, attN = 0;
  let spMax = 50, leadSum = 0, compSum = 0, bigSum = 0, actN = 0;

  for (const t of side.xi) {
    if (t.red || !t.p) continue;
    ensurePlayerAttrs(t.p, side.c?.i);
    const a = t.p.attrs;
    const formBoost = ((t.p.form ?? 60) - 60) * 0.06;
    const bigBoost = isBigMatch ? ((a.bigMatches - 62) * 0.06) : 0;

    actN++;
    leadSum += a.leadership;
    compSum += a.composure;
    bigSum += a.bigMatches;
    if (a.setPieces > spMax) spMax = a.setPieces;

    if (t.k === 0) {
      gkSum += (a.goalkeeping * 0.72 + a.composure * 0.18 + a.vision * 0.10) - t.p.r + formBoost + bigBoost;
      gkN++;
    } else if (t.k === 1) {
      defSum += (a.tackling * 0.36 + a.heading * 0.22 + a.strength * 0.22 + a.pace * 0.20) - t.p.r + formBoost + bigBoost;
      defN++;
    } else if (t.k === 2) {
      midSum += (a.passing * 0.32 + a.vision * 0.28 + a.dribbling * 0.20 + a.workRate * 0.20) - t.p.r + formBoost + bigBoost;
      midN++;
    } else {
      attSum += (a.finishing * 0.38 + a.pace * 0.22 + a.dribbling * 0.22 + a.composure * 0.18) - t.p.r + formBoost + bigBoost;
      attN++;
    }
  }

  return {
    gkAdj: (gkN ? gkSum / gkN : 0) * 0.28,
    defAdj: (defN ? defSum / defN : 0) * 0.28 + (defC - 68) * 0.045 + (tac - 68) * 0.035,
    midAdj: (midN ? midSum / midN : 0) * 0.28 + (tac - 68) * 0.055 + (motC - 68) * 0.03,
    attAdj: (attN ? attSum / attN : 0) * 0.28 + (atkC - 68) * 0.045 + (tac - 68) * 0.03,
    setPieces: spMax,
    leadership: actN ? leadSum / actN : 60,
    composure: actN ? compSum / actN : 60,
    bigMatches: actN ? bigSum / actN : 60,
    tactics: tac,
    motivation: motC
  };
}

function v30FatigueRate(p) {
  ensurePlayerAttrs(p);
  const stam = p.attrs.stamina || 65;
  const wr = p.attrs.workRate || 65;
  return _v30Clip(1.22 - (stam - 50) * 0.009 + (wr - 65) * 0.0025, 0.68, 1.38);
}

function v30InjuryRiskMult(p, owner) {
  ensurePlayerAttrs(p);
  const prone = p.attrs.injuryProne ?? 42;
  const docMed = staffAttr(owner || { id: 0 }, 'doc', 'medicine');
  const fit = typeof fresh === 'function' ? fresh(p) : (p.fit ?? 90);
  const fatiguePen = fit < 72 ? 1 + (72 - fit) * 0.015 : 1;
  return _v30Clip((0.55 + (prone / 75)) * (1.28 - docMed * 0.0065) * fatiguePen, 0.32, 2.35);
}

function v30HalftimeSpirit(side) {
  const owner = side.owner || { id: side.c?.i ?? 0 };
  const mot = staffAttr(owner, 'coach', 'motivation');
  const tac = staffAttr(owner, 'manager', 'tactics');
  let comp = 0, lead = 0, n = 0;
  for (const t of side.xi) {
    if (t.red || !t.p) continue;
    ensurePlayerAttrs(t.p);
    comp += t.p.attrs.composure;
    lead += t.p.attrs.leadership;
    n++;
  }
  const avgMent = n ? (comp + lead) / (2 * n) : 62;
  return _v30Clip(((mot * 0.55 + tac * 0.45) - 64) * 0.055 + (avgMent - 64) * 0.025, -2.4, 2.8);
}

function v30ShotConversionMod(shooterP, gkP, isSetPiece) {
  ensurePlayerAttrs(shooterP);
  ensurePlayerAttrs(gkP);
  const atkStat = isSetPiece
    ? (shooterP.attrs.setPieces * 0.6 + shooterP.attrs.composure * 0.4)
    : (shooterP.attrs.finishing * 0.65 + shooterP.attrs.composure * 0.35);
  const gkStat = gkP.attrs.goalkeeping * 0.78 + gkP.attrs.composure * 0.22;
  return _v30Clip(1 + (atkStat - gkStat) * 0.0055, 0.72, 1.32);
}

function v30TransferFeeMod(p, buyerProfile, isBuying) {
  ensurePlayerAttrs(p);
  const neg = staffAttr(buyerProfile || (typeof s !== 'undefined' ? s : null), 'sd', 'negotiation');
  const trendMod = p.attrTrend > 0 ? 1.04 : p.attrTrend < 0 ? 0.96 : 1.0;
  const negDiscount = _v30Clip((neg - 68) * 0.0035, -0.06, 0.10);
  return _v30Clip(trendMod * (isBuying ? (1 - negDiscount) : (1 + negDiscount)), 0.85, 1.18);
}

// ===================== UI RENDERING HELPERS =====================

function _v30DeltaBadge(val, inverted) {
  if (typeof val !== 'number' || Math.abs(val) < 0.18) return '';
  const good = inverted ? val < 0 : val > 0;
  const arrow = val > 0 ? '↑' : '↓';
  const cls = good ? 'v30-up' : 'v30-dn';
  const mag = Math.abs(val) >= 0.95 ? Math.round(Math.abs(val)) : '';
  return ' <span class="' + cls + '">' + arrow + mag + '</span>';
}

function _v30BarColor(val, inverted) {
  const eff = inverted ? (100 - val) : val;
  if (eff >= 80) return '#4ade80';
  if (eff >= 68) return '#86efac';
  if (eff >= 54) return '#facc15';
  if (eff >= 40) return '#fb923c';
  return '#f87171';
}

function v30PlayerAttrsPanel(p) {
  ensurePlayerAttrs(p);
  const diff = p.r - (p.seasonBase ?? p.r);
  const stage = p.age <= 22 ? 'Рост (молодёжь)' : p.age <= 29 ? 'Пик карьеры' : 'Ветеран';
  const trendCls = p.attrTrend > 0 ? 'v30-up' : p.attrTrend < 0 ? 'v30-dn' : 'v30-flat';
  const trendArrow = p.attrTrend > 0 ? '↑' : p.attrTrend < 0 ? '↓' : '•';

  const groupsHtml = V30_PLAYER_GROUPS.map(g => {
    const rows = g.keys.map(([k, label, inv]) => {
      const v = Math.round(p.attrs[k] ?? 50);
      const col = _v30BarColor(v, inv);
      const badge = _v30DeltaBadge(p.attrDelta?.[k], inv);
      return '<div class="v30-stat">' +
        '<div class="v30-stat-top"><small>' + label + '</small><b>' + v + badge + '</b></div>' +
        '<div class="v30-bar"><span style="width:' + _v30Clip(v, 2, 100) + '%;background:' + col + '"></span></div>' +
        '</div>';
    }).join('');
    return '<div class="v30-group"><div class="v30-gtitle">' + g.title + '</div><div class="v30-glist">' + rows + '</div></div>';
  }).join('');

  const hist = (p.career && p.career.length) ? ('<div style="margin-top:8px"><small><b>История карьеры по сезонам:</b></small>' +
    tbl('Сезон|Клуб|И|Г|А|Оц.|Рейт.', p.career.slice(-6).reverse().map(h => '<tr><td>' + h.season + '</td><td>' + escapeText(h.club) + '</td><td>' + h.apps + '</td><td>' + h.goals + '</td><td>' + h.assists + '</td><td>' + h.avgRating + '</td><td><b>' + h.ovr + '</b></td></tr>').join('')) + '</div>') : '';
  const valTrend = (p.valHistory && p.valHistory.length > 1) ? '<small>Динамика цены: ' + p.valHistory.slice(-4).map(v => v.season + ': ' + fmt(v.val)).join(' → ') + '</small>' : '';

  return '<section class="devPanel v30-panel">' +
    '<div class="row wrap" style="gap:6px;margin-bottom:6px">' +
      '<b>Текущие характеристики</b>' +
      '<span class="badge-acad">' + stage + '</span>' +
      '<span class="badge-acad">Нога: ' + escapeText(p.foot || 'П') + '</span>' +
      '<span class="badge-acad">' + escapeText(p.style || 'Универсал') + '</span>' +
      '<span class="badge-acad">Форма: ' + Math.round(p.form ?? 60) + '</span>' +
      (typeof scoutControl === 'function' ? scoutControl(p) : '') +
    '</div>' +
    '<div class="v30-note ' + trendCls + '">' + trendArrow + ' ' + escapeText(p.attrNote || 'Стабильно') + '</div>' +
    '<div class="v30-groups">' + groupsHtml + '</div>' +
    '<div class="row wrap" style="margin-top:6px"><small>Рейтинг за сезон ' + (diff > 0 ? '+' : '') + diff + '</small><small>Тренировочный цикл ' + Math.floor((p.xp || 0) / 10) + '%</small></div>' +
    valTrend + hist +
    '</section>';
}

function v30StaffSummaryHtml(st, roleId) {
  if (!st) return '';
  ensureStaffAttrs(st, roleId);
  const rid = roleId || st.id || 'coach';
  const keys = V30_STAFF_ROLE_KEYS[rid] || ['tactics', 'motivation'];
  const labelMap = Object.fromEntries(V30_STAFF_ATTRS);
  const chips = keys.map(k => {
    const v = Math.round(st.attrs[k] ?? 60);
    const badge = _v30DeltaBadge(st.attrDelta?.[k], false);
    return '<span class="v30-schip">' + (labelMap[k] || k) + ' <b>' + v + '</b>' + badge + '</span>';
  }).join(' ');
  const trendCls = st.attrTrend > 0 ? 'v30-up' : st.attrTrend < 0 ? 'v30-dn' : 'v30-flat';
  const trendArrow = st.attrTrend > 0 ? '↑' : st.attrTrend < 0 ? '↓' : '•';
  return '<div class="v30-staff-meta">' +
    '<div class="v30-schips">' + chips + '</div>' +
    '<small class="' + trendCls + '">' + trendArrow + ' ' + escapeText(st.attrNote || 'Стабильно') + ' · Возраст ' + (st.age || 45) + ' · Форма ' + Math.round(st.form ?? 62) + '</small>' +
    '</div>';
}
