// v31_fm_core.js — Football Manager 26/27 Mechanical Suite for Tribuna
// 100% compatible with Owner role, 526 clubs, 13,078 players, Zhdanov, v2.5/v3.0 systems & legacy saves.

const FM_FORMATIONS_IN = ['4-3-3', '4-2-3-1', '3-4-2-1', '4-4-2', '3-5-2', '5-3-2'];
const FM_SHAPES_OUT = ['4-4-2', '4-5-1', '5-4-1', '4-1-4-1', '5-3-2'];
const FM_MENTALITIES = ['Осторожный', 'Сбалансированный', 'Позитивный', 'Атакующий'];
const FM_PASSING = ['Короткий', 'Смешанный', 'Прямой'];
const FM_TEMPO = ['Медленный', 'Стандарт', 'Высокий'];
const FM_WIDTH = ['Узко', 'Стандарт', 'Широко'];
const FM_CREATIVE = ['Дисциплина', 'Сбалансировано', 'Свобода'];
const FM_LINES = ['Низкий блок', 'Средний блок', 'Высокий блок'];
const FM_PRESSING = ['Откат', 'Стандарт', 'Контрпрессинг'];
const FM_TACKLING = ['Осторожно', 'Стандарт', 'Жёстко'];
const FM_CORNERS = ['Ближняя штанга', 'Дальняя штанга', 'Короткий розыгрыш', 'Центр штрафной'];
const FM_FREEKICKS = ['Прямой удар', 'Подача в штрафную', 'Розыгрыш'];
const FM_MARKING = ['Зональная', 'Персональная', 'Гибрид'];
const FM_SHOUTS = ['Нет', 'Ободрить', 'Требовать большего', 'Сконцентрироваться', 'Успокоить', 'Вперёд в атаку!'];
const FM_DUTIES = ['Оборона', 'Поддержка', 'Атака'];

const FM_ROLES_BY_POS = {
  'в': ['Вратарь', 'Вратарь-чистильщик'],
  'з': ['Центральный защитник', 'Бол-плейинг ЦЗ', 'Крайний защитник', 'Инвертированный фулбек', 'Вингбек'],
  'п': ['Опорник-разрушитель', 'Глубокий плеймейкер', 'Бокс-ту-бокс', 'Меццала', 'Плеймейкер', 'Инсайд'],
  'н': ['Выдвинутый форвард', 'Прессингующий форвард', 'Таргетмен', 'Ложная девятка', 'Инсайд']
};

const FM_DEFAULT_ROLES = [
  { slot: 0, pos: 'в', label: 'ВРТ', role: 'Вратарь-чистильщик', duty: 'Оборона' },
  { slot: 1, pos: 'з', label: 'ПЗ', role: 'Инвертированный фулбек', duty: 'Поддержка' },
  { slot: 2, pos: 'з', label: 'ЦЗ', role: 'Бол-плейинг ЦЗ', duty: 'Оборона' },
  { slot: 3, pos: 'з', label: 'ЦЗ', role: 'Центральный защитник', duty: 'Оборона' },
  { slot: 4, pos: 'з', label: 'ЛЗ', role: 'Крайний защитник', duty: 'Поддержка' },
  { slot: 5, pos: 'п', label: 'ОП', role: 'Опорник-разрушитель', duty: 'Оборона' },
  { slot: 6, pos: 'п', label: 'ЦП', role: 'Меццала', duty: 'Поддержка' },
  { slot: 7, pos: 'п', label: 'АП', role: 'Плеймейкер', duty: 'Атака' },
  { slot: 8, pos: 'п', label: 'ПВ', role: 'Инсайд', duty: 'Атака' },
  { slot: 9, pos: 'п', label: 'ЛВ', role: 'Инсайд', duty: 'Поддержка' },
  { slot: 10, pos: 'н', label: 'ФРВ', role: 'Прессингующий форвард', duty: 'Атака' }
];

function _fmClip(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function _fmAttrs(p, clubId) {
  if (!p) return null;
  if (typeof ensurePlayerAttrs === 'function') ensurePlayerAttrs(p, clubId);
  return p.attrs || null;
}

function ensureFmState() {
  if (typeof s === 'undefined' || !s) return null;
  if (!s.fm || typeof s.fm !== 'object') s.fm = {};
  const fm = s.fm;
  if (!fm.theme) fm.theme = 'classic';
  if (!fm.tab) fm.tab = 'portal';
  if (!fm.tactics) {
    fm.tactics = {
      inPoss: {
        formation: '4-3-3',
        mentality: 'Позитивный',
        passing: 'Смешанный',
        tempo: 'Стандарт',
        width: 'Стандарт',
        creative: 'Сбалансировано'
      },
      outPoss: {
        shape: '4-4-2',
        line: 'Средний блок',
        pressing: 'Контрпрессинг',
        tackling: 'Стандарт',
        offsideTrap: false
      },
      roles: FM_DEFAULT_ROLES.map(r => Object.assign({}, r))
    };
  }
  if (!Array.isArray(fm.tactics.roles) || fm.tactics.roles.length !== 11) {
    fm.tactics.roles = FM_DEFAULT_ROLES.map(r => Object.assign({}, r));
  }
  if (!fm.setPieces) {
    fm.setPieces = {
      corner: 'Ближняя штанга',
      freeKick: 'Прямой удар',
      marking: 'Гибрид',
      takers: { pen: null, fk: null, corner: null }
    };
  }
  if (!fm.setPieces.takers) fm.setPieces.takers = { pen: null, fk: null, corner: null };
  if (!fm.oppInst) {
    fm.oppInst = { tightScorer: false, hardPlaymaker: false, weakerFoot: false, pressGk: false };
  }
  if (!fm.shout) fm.shout = { active: 'Нет', week: -1 };
  if (!fm.dynamics) {
    fm.dynamics = {
      cohesion: 68,
      atmosphere: 74,
      support: 78,
      lastMeetingWeek: -99,
      meetingLog: []
    };
  }
  if (!Array.isArray(fm.dynamics.meetingLog)) fm.dynamics.meetingLog = [];
  if (!Array.isArray(fm.mentoring)) fm.mentoring = [];
  if (!fm.medical) fm.medical = { rested: {}, light: {} };
  if (!fm.medical.rested) fm.medical.rested = {};
  if (!fm.medical.light) fm.medical.light = {};
  if (!fm.recruitment) {
    fm.recruitment = {
      nextId: 2,
      focuses: [
        { id: 1, name: 'Молодые таланты', pos: '', minAge: 16, maxAge: 22, minRating: 66, minPot: 78, maxFee: 15, region: 'all' }
      ]
    };
  }
  if (!Array.isArray(fm.recruitment.focuses)) fm.recruitment.focuses = [];
  if (!fm.planner) fm.planner = { horizon: 0 };
  if (!fm.transferRoom) {
    fm.transferRoom = { nextId: 1, offers: [], installments: [], sellOns: [] };
  }
  if (!Array.isArray(fm.transferRoom.offers)) fm.transferRoom.offers = [];
  if (!Array.isArray(fm.transferRoom.installments)) fm.transferRoom.installments = [];
  if (!Array.isArray(fm.transferRoom.sellOns)) fm.transferRoom.sellOns = [];
  if (!fm.vision) {
    fm.vision = {
      yearStart: s.year || 2024,
      supporters: [
        { id: 'ultras', name: 'Хардкор / Ультрас', share: 28, mood: 78, driver: 'дерби, прессинг и голы' },
        { id: 'family', name: 'Семейный сектор', share: 26, mood: 74, driver: 'комфорт арены и доступные билеты' },
        { id: 'core', name: 'Постоянные болельщики', share: 32, mood: 80, driver: 'стабильность и воспитанники' },
        { id: 'corp', name: 'Корпоративные', share: 14, mood: 72, driver: 'еврокубки и статус клуба' }
      ]
    };
  }
  return fm;
}

function fmBestTaker(club, kind) {
  if (!club || !club.players || !club.players.length) return null;
  const fm = ensureFmState();
  const savedUid = fm && club.i === s.id ? fm.setPieces.takers[kind] : null;
  if (savedUid != null) {
    const found = club.players.find(p => p.uid === savedUid && !p.inj);
    if (found) return found;
  }
  const score = p => {
    const a = _fmAttrs(p, club.i);
    if (kind === 'pen') return (a ? (a.finishing || a.shooting || p.r) * 0.55 + a.composure * 0.45 : p.r) + (p.p === 'н' ? 5 : 0);
    if (kind === 'fk') return (a ? a.setPieces * 0.65 + (a.finishing || a.shooting || p.r) * 0.35 : p.r);
    return (a ? a.setPieces * 0.55 + a.passing * 0.45 : p.r);
  };
  return club.players.filter(p => p.p !== 'в' && !p.inj).sort((a, b) => score(b) - score(a))[0] || club.players[0];
}

// 1. REAL MECHANICAL MATCH MODIFIERS (Dual-Phase Tactics + Roles + Set Pieces + OppInst + Shouts + Dynamics)
function fmMatchModifiers(clubId, oppId, minute = 45, meta = null) {
  const neutral = { att: 0, def: 0, mid: 0, setPiece: 0, fatigueMult: 1, cardMult: 1, xgMult: 1, summary: '' };
  if (typeof s === 'undefined' || !s || clubId !== s.id) return neutral;
  const fm = ensureFmState();
  if (!fm) return neutral;

  let att = 0, def = 0, mid = 0, setPiece = 0, fatigueMult = 1, cardMult = 1, xgMult = 1;
  const ip = fm.tactics.inPoss;
  const op = fm.tactics.outPoss;

  const formMap = {
    '4-3-3': [0.85, 0.55, -0.25],
    '4-2-3-1': [0.45, 1.10, 0.15],
    '3-4-2-1': [1.05, 0.85, -0.60],
    '4-4-2': [0.90, 0.15, 0.50],
    '3-5-2': [0.55, 1.30, 0.35],
    '5-3-2': [-0.75, 0.25, 1.85]
  };
  const fMod = formMap[ip.formation] || [0, 0, 0];
  att += fMod[0]; mid += fMod[1]; def += fMod[2];

  if (ip.mentality === 'Осторожный') { def += 1.8; att -= 1.35; xgMult -= 0.05; }
  else if (ip.mentality === 'Позитивный') { att += 1.05; mid += 0.65; def -= 0.45; xgMult += 0.03; }
  else if (ip.mentality === 'Атакующий') { att += 2.35; mid += 0.55; def -= 1.65; xgMult += 0.09; fatigueMult += 0.04; }

  if (ip.passing === 'Короткий') { mid += 0.85; att += 0.15; }
  else if (ip.passing === 'Прямой') { att += 0.75; mid -= 0.30; }

  if (ip.tempo === 'Высокий') { att += 0.90; mid += 0.35; fatigueMult += 0.09; }
  else if (ip.tempo === 'Медленный') { mid += 0.55; def += 0.30; fatigueMult -= 0.07; }

  if (ip.width === 'Широко') { att += 0.55; def -= 0.25; }
  else if (ip.width === 'Узко') { def += 0.55; mid += 0.35; att -= 0.20; }

  if (ip.creative === 'Свобода') { att += 0.65; def -= 0.40; xgMult += 0.03; }
  else if (ip.creative === 'Дисциплина') { def += 0.60; mid += 0.25; att -= 0.25; }

  const shapeMap = {
    '4-4-2': [0.1, 0.35, 0.45],
    '4-5-1': [-0.35, 0.95, 0.75],
    '5-4-1': [-0.95, 0.40, 1.65],
    '4-1-4-1': [-0.20, 0.80, 0.85],
    '5-3-2': [-0.55, 0.25, 1.45]
  };
  const sMod = shapeMap[op.shape] || [0, 0, 0];
  att += sMod[0]; mid += sMod[1]; def += sMod[2];

  if (op.line === 'Высокий блок') { mid += 0.85; att += 0.55; def -= 0.70; fatigueMult += 0.06; }
  else if (op.line === 'Низкий блок') { def += 1.45; att -= 0.65; fatigueMult -= 0.05; }

  if (op.pressing === 'Контрпрессинг') { mid += 1.15; att += 0.80; fatigueMult += 0.10; cardMult += 0.06; }
  else if (op.pressing === 'Откат') { def += 0.95; att -= 0.30; fatigueMult -= 0.07; }

  if (op.tackling === 'Жёстко') { def += 0.90; mid += 0.30; cardMult += 0.28; }
  else if (op.tackling === 'Осторожно') { def -= 0.45; cardMult -= 0.22; }

  if (op.offsideTrap) { def += 0.65; if (minute > 75) def -= 0.25; }

  let atkDuties = 0, supDuties = 0, defDuties = 0;
  for (const r of fm.tactics.roles) {
    if (r.duty === 'Атака') atkDuties++;
    else if (r.duty === 'Поддержка') supDuties++;
    else defDuties++;
  }
  att += (atkDuties - 3) * 0.28;
  mid += (supDuties - 4) * 0.24;
  def += (defDuties - 4) * 0.28;

  const c = typeof team === 'function' ? team(clubId) : null;
  const fkTaker = fmBestTaker(c, 'fk');
  const crTaker = fmBestTaker(c, 'corner');
  const spSkill = ((fkTaker && fkTaker.attrs ? fkTaker.attrs.setPieces : 70) + (crTaker && crTaker.attrs ? crTaker.attrs.setPieces : 70)) / 2;
  setPiece += (spSkill - 65) * 0.04;
  if (fm.setPieces.corner === 'Ближняя штанга') setPiece += 0.55;
  else if (fm.setPieces.corner === 'Дальняя штанга') setPiece += 0.50;
  else if (fm.setPieces.corner === 'Короткий розыгрыш') { mid += 0.35; setPiece += 0.25; }
  else setPiece += 0.45;

  if (fm.setPieces.freeKick === 'Прямой удар') setPiece += 0.55;
  else if (fm.setPieces.freeKick === 'Подача в штрафную') setPiece += 0.45;
  else { mid += 0.30; setPiece += 0.25; }

  if (fm.setPieces.marking === 'Гибрид') def += 0.45;
  else if (fm.setPieces.marking === 'Зональная') def += 0.30;
  else { def += 0.35; cardMult += 0.04; }

  att += setPiece * 0.35;

  if (fm.oppInst.tightScorer) { def += 0.80; cardMult += 0.08; }
  if (fm.oppInst.hardPlaymaker) { mid += 0.70; def += 0.35; cardMult += 0.14; }
  if (fm.oppInst.weakerFoot) { def += 0.45; }
  if (fm.oppInst.pressGk) { att += 0.60; fatigueMult += 0.05; }

  const sh = fm.shout ? fm.shout.active : 'Нет';
  if (sh === 'Ободрить') { mid += 0.85; att += 0.55; }
  else if (sh === 'Требовать большего') { att += 1.15; mid += 0.70; fatigueMult += 0.05; }
  else if (sh === 'Сконцентрироваться') { def += 1.25; mid += 0.30; }
  else if (sh === 'Успокоить') { def += 0.70; cardMult -= 0.14; }
  else if (sh === 'Вперёд в атаку!') { att += 1.85; def -= 1.05; xgMult += 0.08; fatigueMult += 0.06; }

  const dyn = fm.dynamics;
  const cohBonus = ((dyn.cohesion || 68) - 65) * 0.05;
  const atmBonus = ((dyn.atmosphere || 74) - 65) * 0.04;
  att += cohBonus * 0.9 + atmBonus;
  mid += cohBonus * 1.1 + atmBonus * 0.8;
  def += cohBonus * 1.0 + atmBonus * 0.5;

  return {
    att: Math.round(att * 100) / 100,
    def: Math.round(def * 100) / 100,
    mid: Math.round(mid * 100) / 100,
    setPiece: Math.round(setPiece * 100) / 100,
    fatigueMult: _fmClip(Math.round(fatigueMult * 100) / 100, 0.75, 1.38),
    cardMult: _fmClip(Math.round(cardMult * 100) / 100, 0.65, 1.55),
    xgMult: _fmClip(Math.round(xgMult * 100) / 100, 0.85, 1.25),
    summary: ip.formation + ' / ' + op.shape + ' · ' + ip.mentality + (sh !== 'Нет' ? ' · ' + sh : '')
  };
}

function fmPostMatchUpdate(a, b, sides, meta) {
  if (typeof s === 'undefined' || !s) return;
  if (a !== s.id && b !== s.id) return;
  const fm = ensureFmState();
  if (!fm) return;
  const idx = a === s.id ? 0 : 1;
  const myScore = sides[idx].score;
  const oppScore = sides[1 - idx].score;
  const diff = myScore - oppScore;
  const dyn = fm.dynamics;

  if (diff > 0) {
    dyn.cohesion = _fmClip(dyn.cohesion + (diff >= 2 ? 2.5 : 1.5), 20, 100);
    dyn.atmosphere = _fmClip(dyn.atmosphere + (diff >= 2 ? 4 : 2.5), 15, 100);
    dyn.support = _fmClip(dyn.support + 2, 15, 100);
  } else if (diff === 0) {
    dyn.cohesion = _fmClip(dyn.cohesion + 0.6, 20, 100);
    dyn.atmosphere = _fmClip(dyn.atmosphere + 0.2, 15, 100);
  } else {
    dyn.cohesion = _fmClip(dyn.cohesion - 0.8, 20, 100);
    dyn.atmosphere = _fmClip(dyn.atmosphere - (diff <= -2 ? 4.5 : 2.5), 15, 100);
    dyn.support = _fmClip(dyn.support - (diff <= -2 ? 3 : 1.5), 15, 100);
  }
  dyn.cohesion = Math.round(dyn.cohesion);
  dyn.atmosphere = Math.round(dyn.atmosphere);
  dyn.support = Math.round(dyn.support);

  for (const g of fm.vision.supporters) {
    let delta = diff > 0 ? 2 : diff < 0 ? -2 : 0;
    if (g.id === 'ultras' && myScore >= 2) delta += 1;
    if (g.id === 'family' && s.ticket <= 24) delta += 1;
    if (g.id === 'family' && s.ticket >= 38) delta -= 1;
    if (g.id === 'core' && (s.gradApps && s.gradApps.length >= 2)) delta += 1;
    g.mood = _fmClip(Math.round(g.mood + delta), 15, 100);
  }
}

// 2. DRESSING ROOM DYNAMICS, HIERARCHY, PLAYING TIME & MENTORING
function fmHierarchy(clubId) {
  const c = typeof team === 'function' ? team(clubId) : null;
  if (!c) return { leaders: [], influential: [], core: [], newcomers: [] };
  const scored = c.players.map(p => {
    const a = _fmAttrs(p, clubId);
    const lead = a ? a.leadership : 60;
    const isCap = (clubId === s.id && s.roles && s.roles.cap === p.uid) ? 22 : 0;
    const ageBonus = p.age >= 28 ? 16 : p.age >= 24 ? 8 : p.age <= 19 ? -14 : 0;
    const acadBonus = p.academy ? 6 : 0;
    const influence = Math.round(lead * 0.45 + p.r * 0.45 + ageBonus + isCap + acadBonus);
    return { p, influence };
  }).sort((a, b) => b.influence - a.influence);

  const leaders = scored.slice(0, 3);
  const influential = scored.slice(3, 9);
  const newcomers = scored.slice(9).filter(x => x.p.age <= 20 || (x.p.st && x.p.st[0] === 0 && s.week >= 4));
  const newSet = new Set(newcomers.map(x => x.p.uid));
  const core = scored.slice(9).filter(x => !newSet.has(x.p.uid));
  return { leaders, influential, core, newcomers };
}

function fmPlayingTimeReport(clubId) {
  const c = typeof team === 'function' ? team(clubId) : null;
  if (!c) return [];
  const sorted = [...c.players].sort((a, b) => b.r - a.r);
  const maxMins = Math.max(90, (s.week || 1) * 90);
  return sorted.map((p, idx) => {
    let tier = 'Ротация', expPct = 35;
    if (idx < 3) { tier = 'Звезда'; expPct = 78; }
    else if (idx < 8) { tier = 'Важный игрок'; expPct = 65; }
    else if (idx < 13) { tier = 'Основа'; expPct = 50; }
    else if (p.age <= 20) { tier = 'Молодёжь'; expPct = 15; }
    else if (idx < 18) { tier = 'Ротация'; expPct = 30; }
    else { tier = 'Джокер'; expPct = 18; }
    const mins = p.st ? (p.st[1] || 0) : 0;
    const actualPct = Math.round(Math.min(100, (mins / maxMins) * 100));
    let status = 'Доволен', cls = 'green';
    if (s.week >= 3 && actualPct < expPct - 24) { status = 'Недоволен'; cls = 'red'; }
    else if (s.week >= 3 && actualPct < expPct - 10) { status = 'Ждёт минут'; cls = 'muted'; }
    return { p, tier, expPct, actualPct, mins, status, cls };
  });
}

function holdTeamMeeting(topic = 'big_match') {
  const fm = ensureFmState();
  if (!fm) return { ok: false, msg: 'Нет активной карьеры' };
  const dyn = fm.dynamics;
  if (s.week - dyn.lastMeetingWeek < 1) {
    return { ok: false, msg: 'Командное собрание уже проводилось на этой неделе. Подождите следующий тур.' };
  }
  const topics = {
    big_match: { title: 'Настрой на важный матч', atm: 6, coh: 3, sup: 2, morale: 4 },
    slump: { title: 'Разбор спада и сплочение', atm: 5, coh: 5, sup: 3, morale: 3 },
    title: { title: 'Борьба за медали и цели', atm: 7, coh: 3, sup: 4, morale: 5 },
    praise: { title: 'Похвала команде за прогресс', atm: 6, coh: 4, sup: 5, morale: 4 }
  };
  const cfg = topics[topic] || topics.big_match;
  dyn.lastMeetingWeek = s.week;
  dyn.atmosphere = _fmClip(dyn.atmosphere + cfg.atm, 15, 100);
  dyn.cohesion = _fmClip(dyn.cohesion + cfg.coh, 20, 100);
  dyn.support = _fmClip(dyn.support + cfg.sup, 15, 100);
  const c = typeof mine === 'function' ? mine() : null;
  if (c) {
    for (const p of c.players) {
      p.morale = _fmClip((p.morale ?? 76) + cfg.morale, 35, 99);
    }
  }
  const entry = 'Тур ' + (s.week + 1) + ': ' + cfg.title + ' (Атмосфера +' + cfg.atm + ', Сыгранность +' + cfg.coh + ')';
  dyn.meetingLog.unshift(entry);
  dyn.meetingLog.length = Math.min(12, dyn.meetingLog.length);
  if (typeof note === 'function') note('Собрание раздевалки • ' + cfg.title);
  return { ok: true, msg: entry, atm: dyn.atmosphere, coh: dyn.cohesion, sup: dyn.support };
}

function fmCreateMentoringGroup(mentorUid, menteeUids, name = '') {
  const fm = ensureFmState();
  const c = typeof mine === 'function' ? mine() : null;
  if (!fm || !c) return { ok: false, msg: 'Клуб не найден' };
  if (fm.mentoring.length >= 3) return { ok: false, msg: 'Максимум 3 группы наставничества.' };
  const mentor = c.players.find(p => p.uid === Number(mentorUid));
  if (!mentor || mentor.age < 26) return { ok: false, msg: 'Наставник должен быть в составе и не моложе 26 лет.' };
  const validMentees = (Array.isArray(menteeUids) ? menteeUids : [menteeUids])
    .map(Number)
    .filter(u => u !== mentor.uid)
    .map(u => c.players.find(p => p.uid === u && p.age <= 22))
    .filter(Boolean)
    .slice(0, 3);
  if (!validMentees.length) return { ok: false, msg: 'Выберите хотя бы одного молодого игрока (до 22 лет).' };
  const id = Date.now() % 1000000 + fm.mentoring.length + 1;
  const grp = {
    id,
    name: name || ('Группа «' + mentor.n.split(' ')[0] + '»'),
    mentorUid: mentor.uid,
    menteeUids: validMentees.map(p => p.uid),
    weeks: 0,
    gains: 0
  };
  fm.mentoring.push(grp);
  if (typeof note === 'function') note('Наставничество • ' + mentor.n + ' взял шефство над ' + validMentees.length + ' игроками');
  return { ok: true, group: grp };
}

function fmDeleteMentoringGroup(groupId) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.mentoring = fm.mentoring.filter(g => g.id !== Number(groupId));
}

function fmTickMentoring() {
  const fm = ensureFmState();
  const c = typeof mine === 'function' ? mine() : null;
  if (!fm || !c || !fm.mentoring.length) return 0;
  let totalGains = 0;
  for (const g of fm.mentoring) {
    const mentor = c.players.find(p => p.uid === g.mentorUid);
    if (!mentor) continue;
    const mA = _fmAttrs(mentor, c.i);
    if (!mA) continue;
    g.weeks++;
    for (const uid of g.menteeUids) {
      const kid = c.players.find(p => p.uid === uid);
      if (!kid) continue;
      const kA = _fmAttrs(kid, c.i);
      const keys = ['leadership', 'composure', 'bigMatches', 'vision'];
      for (const k of keys) {
        if ((mA[k] || 60) > (kA[k] || 50) + 2) {
          const step = Math.min(2, Math.max(1, Math.round((mA[k] - kA[k]) * 0.08)));
          kA[k] = _fmClip((kA[k] || 50) + step, 15, 99);
          g.gains += step;
          totalGains += step;
        }
      }
      if (typeof getCharacterPersona === 'function') {
        const mp = getCharacterPersona('p:' + c.i + ':' + mentor.uid, { player: mentor, club: c });
        const kp = getCharacterPersona('p:' + c.i + ':' + kid.uid, { player: kid, club: c });
        if (mp && kp && mp.dims && kp.dims && mp.dims.professionalism > kp.dims.professionalism + 3) {
          kp.dims.professionalism = _fmClip(kp.dims.professionalism + 1, 1, 99);
          totalGains++;
          g.gains++;
        }
      }
    }
  }
  return totalGains;
}

// 3. MEDICAL CENTRE & SPORTS SCIENCE
function fmMedicalReport(clubId) {
  const c = typeof team === 'function' ? team(clubId) : null;
  if (!c) return [];
  const fm = ensureFmState();
  const docStaff = (clubId === s.id && s.staff) ? s.staff.find(x => x.id === 'doc') : null;
  const docMed = (docStaff && docStaff.skills && docStaff.skills.medicine) ? docStaff.skills.medicine : (docStaff ? 55 + docStaff.lvl * 10 : 65);
  const medFac = (clubId === s.id && typeof v25FacilityLevel === 'function') ? v25FacilityLevel('med') : 1;

  return c.players.map(p => {
    const a = _fmAttrs(p, clubId);
    const fit = Math.round(typeof fresh === 'function' ? fresh(p) : (p.fit ?? 100));
    const prone = a ? (a.injuryProne || 35) : 35;
    const mins = p.st ? (p.st[1] || 0) : 0;
    const loadPct = Math.round(Math.min(100, mins / Math.max(90, (s.week || 1) * 90) * 100));
    const restedRecently = fm && fm.medical.rested[p.uid] === s.week;
    const lightMode = fm && !!fm.medical.light[p.uid];
    let risk = (100 - fit) * 0.95 + prone * 0.42 + loadPct * 0.22 - (docMed - 60) * 0.28 - (medFac - 1) * 4;
    if (restedRecently) risk -= 18;
    if (lightMode) risk -= 10;
    risk = _fmClip(Math.round(risk), 4, 98);
    let level = 'Низкий', cls = 'green';
    if (p.inj > 0) { level = 'Травма (' + p.inj + ' т.)'; cls = 'red'; }
    else if (risk >= 72) { level = 'Критический'; cls = 'red'; }
    else if (risk >= 52) { level = 'Высокий'; cls = 'red'; }
    else if (risk >= 32) { level = 'Средний'; cls = 'muted'; }
    return { p, fit, prone, loadPct, risk, level, cls, restedRecently, lightMode };
  }).sort((a, b) => (b.p.inj > 0 ? 1000 : b.risk) - (a.p.inj > 0 ? 1000 : a.risk));
}

function fmRestPlayer(uid, days = 2) {
  const fm = ensureFmState();
  const c = typeof mine === 'function' ? mine() : null;
  if (!fm || !c) return { ok: false, msg: 'Клуб не найден' };
  const p = c.players.find(x => x.uid === Number(uid));
  if (!p) return { ok: false, msg: 'Игрок не найден' };
  if (fm.medical.rested[p.uid] === s.week) return { ok: false, msg: p.n + ' уже получил отдых на этой неделе.' };
  const gain = _fmClip(days * 6 + 4, 8, 22);
  p.fit = _fmClip((typeof fresh === 'function' ? fresh(p) : (p.fit ?? 80)) + gain, 46, 100);
  p.morale = _fmClip((p.morale ?? 76) + 2, 35, 99);
  fm.medical.rested[p.uid] = s.week;
  if (typeof note === 'function') note('Медцентр • ' + p.n + ' получил отдых (' + days + ' дн.), свежесть ' + Math.round(p.fit) + '%');
  return { ok: true, fit: Math.round(p.fit), msg: p.n + ': свежесть +' + gain + '% → ' + Math.round(p.fit) + '%' };
}

function fmToggleLightTraining(uid) {
  const fm = ensureFmState();
  if (!fm) return false;
  const k = Number(uid);
  fm.medical.light[k] = !fm.medical.light[k];
  return fm.medical.light[k];
}

// 4. RECRUITMENT HUB, SQUAD PLANNER & TRANSFERROOM
function fmLeagueRegion(lgIdx) {
  if (lgIdx === 0 || lgIdx === 20 || lgIdx === 21) return 'russia';
  if (lgIdx >= 1 && lgIdx <= 5) return 'top5';
  if ([10, 11, 12, 19].includes(lgIdx)) return 'americas';
  return 'other';
}

function fmRunRecruitmentFocus(focus) {
  if (typeof s === 'undefined' || !s || !s.clubs) return [];
  const res = [];
  const f = focus || {};
  for (const c of s.clubs) {
    if (c.i === s.id) continue;
    const lg = typeof league === 'function' ? league(c.i) : 0;
    if (f.region && f.region !== 'all' && fmLeagueRegion(lg) !== f.region) continue;
    for (const p of c.players) {
      if (f.pos && p.p !== f.pos) continue;
      if (f.minAge && p.age < f.minAge) continue;
      if (f.maxAge && p.age > f.maxAge) continue;
      if (f.minRating && p.r < f.minRating) continue;
      const pot = p.pot || Math.min(95, p.r + Math.max(0, 24 - p.age));
      if (f.minPot && pot < f.minPot) continue;
      const fee = typeof price === 'function' ? price(p) : 5;
      if (f.maxFee && fee > f.maxFee) continue;
      const scoutScore = Math.round(p.r * 0.55 + pot * 0.45 - fee * 0.15);
      res.push({ c, p, lg, pot, fee, scoutScore });
    }
  }
  return res.sort((a, b) => b.scoutScore - a.scoutScore).slice(0, 25);
}

function fmAddRecruitmentFocus(cfg) {
  const fm = ensureFmState();
  if (!fm) return { ok: false, msg: 'Нет карьеры' };
  if (fm.recruitment.focuses.length >= 4) return { ok: false, msg: 'Максимум 4 активных фокуса скаутинга.' };
  const id = (fm.recruitment.nextId || 2);
  fm.recruitment.nextId = id + 1;
  const f = {
    id,
    name: (cfg && cfg.name) || ('Фокус #' + id),
    pos: (cfg && cfg.pos) || '',
    minAge: Number(cfg && cfg.minAge) || 16,
    maxAge: Number(cfg && cfg.maxAge) || 28,
    minRating: Number(cfg && cfg.minRating) || 65,
    minPot: Number(cfg && cfg.minPot) || 72,
    maxFee: Number(cfg && cfg.maxFee) || 25,
    region: (cfg && cfg.region) || 'all'
  };
  fm.recruitment.focuses.push(f);
  return { ok: true, focus: f };
}

function fmRemoveRecruitmentFocus(id) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.recruitment.focuses = fm.recruitment.focuses.filter(f => f.id !== Number(id));
}

function fmSquadPlanner(clubId, horizon = 0) {
  const c = typeof team === 'function' ? team(clubId) : null;
  if (!c) return [];
  const h = Number(horizon) || 0;
  const slots = [
    { key: 'GK', label: 'Вратарь (GK)', pos: 'в', target: 2 },
    { key: 'RB', label: 'Правый защ. (RB)', pos: 'з', mod: 0, target: 2 },
    { key: 'CB', label: 'Центр. защ. (CB)', pos: 'з', mod: 1, target: 4 },
    { key: 'LB', label: 'Левый защ. (LB)', pos: 'з', mod: 2, target: 2 },
    { key: 'CDM', label: 'Опорный (CDM)', pos: 'п', mod: 0, target: 2 },
    { key: 'CM', label: 'Центр. ПЗ (CM)', pos: 'п', mod: 1, target: 3 },
    { key: 'CAM', label: 'Атак. ПЗ (CAM)', pos: 'п', mod: 2, target: 2 },
    { key: 'RW', label: 'Правый вингер (RW)', pos: 'п', mod: 3, target: 2 },
    { key: 'LW', label: 'Левый вингер (LW)', pos: 'н', mod: 0, target: 2 },
    { key: 'ST', label: 'Форвард (ST)', pos: 'н', mod: 1, target: 3 }
  ];
  const byPos = { 'в': [], 'з': [], 'п': [], 'н': [] };
  for (const p of c.players) {
    const projAge = p.age + h;
    const pot = p.pot || Math.min(95, p.r + Math.max(0, 24 - p.age));
    let projR = p.r;
    if (h > 0) {
      if (p.age <= 22) projR = Math.min(pot, p.r + h * 2);
      else if (p.age >= 32) projR = Math.max(55, p.r - h * 2);
      else if (p.age >= 30) projR = Math.max(58, p.r - h);
    }
    const contractYrs = (p.contract && p.contract.years != null) ? p.contract.years : (1 + (p.uid % 4));
    const expiring = contractYrs <= h + 1;
    const aging = projAge >= 33;
    (byPos[p.p] || byPos['п']).push({ p, projAge, projR, expiring, aging });
  }
  for (const k of Object.keys(byPos)) byPos[k].sort((a, b) => b.projR - a.projR);

  return slots.map(sl => {
    const pool = byPos[sl.pos] || [];
    let list;
    if (sl.mod == null) list = pool;
    else {
      const denom = sl.pos === 'з' ? 3 : sl.pos === 'п' ? 4 : 2;
      list = pool.filter((_, idx) => idx % denom === sl.mod);
    }
    const warning = list.length < sl.target ? 'Нужно усиление' : list.some(x => x.expiring) ? 'Истекает контракт' : list.every(x => x.aging) ? 'Возрастная зона' : 'Укомплектовано';
    return { key: sl.key, label: sl.label, target: sl.target, players: list, warning };
  });
}

function fmTransferRoomOfferOut(uid, askPrice, installments = 0, sellOn = 0) {
  const fm = ensureFmState();
  const c = typeof mine === 'function' ? mine() : null;
  if (!fm || !c) return { ok: false, msg: 'Клуб не найден' };
  const p = c.players.find(x => x.uid === Number(uid));
  if (!p) return { ok: false, msg: 'Игрок не найден в составе' };
  if (typeof canSell === 'function' && !canSell(c, p)) return { ok: false, msg: 'Нельзя выставить: минимальная глубина позиции.' };

  const baseVal = typeof price === 'function' ? price(p) : 5;
  const ask = Math.max(0.2, Number(askPrice) || +(baseVal * 0.95).toFixed(2));
  const instPct = _fmClip(Number(installments) || 0, 0, 50);
  const sellPct = _fmClip(Number(sellOn) || 0, 0, 30);

  const ratio = ask / Math.max(0.3, baseVal);
  const candidates = s.clubs
    .filter(cl => cl.i !== s.id && cl.players.length < 32)
    .map(cl => {
      const rep = (typeof clubRep === 'function') ? clubRep(cl.i) : (rates[cl.i] || 70);
      const fitScore = Math.abs(rep - p.r) + (ratio > 1.35 ? 25 : 0);
      return { cl, rep, fitScore };
    })
    .filter(x => x.rep >= p.r - 12 && x.rep <= p.r + 16)
    .sort((a, b) => a.fitScore - b.fitScore)
    .slice(0, ratio > 1.3 ? 1 : 3);

  if (!candidates.length) {
    return { ok: false, msg: 'В TransferRoom пока нет спроса по цене ' + ask.toFixed(2) + ' млн €. Снизьте запрос или добавьте рассрочку.' };
  }

  const created = [];
  for (const cand of candidates) {
    const id = fm.transferRoom.nextId++;
    const mult = _fmClip(0.84 + Math.random() * 0.26 - sellPct * 0.004, 0.72, 1.18);
    const total = +(Math.min(ask * 1.05, baseVal * mult)).toFixed(2);
    const deferred = +(total * (instPct / 100)).toFixed(2);
    const upfront = +(total - deferred).toFixed(2);
    const offer = {
      id,
      uid: p.uid,
      playerName: p.n,
      buyerId: cand.cl.i,
      buyerName: cand.cl.name,
      total,
      upfront,
      deferred,
      rounds: deferred > 0 ? 6 : 0,
      sellOn: sellPct,
      week: s.week
    };
    fm.transferRoom.offers.unshift(offer);
    created.push(offer);
  }
  fm.transferRoom.offers = fm.transferRoom.offers.slice(0, 12);
  if (typeof note === 'function') note('TransferRoom • По ' + p.n + ' поступило предложений: ' + created.length);
  return { ok: true, offers: created };
}

function fmAcceptTransferRoomOffer(offerId) {
  const fm = ensureFmState();
  const c = typeof mine === 'function' ? mine() : null;
  if (!fm || !c) return { ok: false, msg: 'Нет карьеры' };
  const idx = fm.transferRoom.offers.findIndex(o => o.id === Number(offerId));
  if (idx < 0) return { ok: false, msg: 'Предложение не найдено' };
  const o = fm.transferRoom.offers[idx];
  const p = c.players.find(x => x.uid === o.uid);
  const buyer = typeof team === 'function' ? team(o.buyerId) : null;
  if (!p || !buyer) { fm.transferRoom.offers.splice(idx, 1); return { ok: false, msg: 'Игрок или клуб недоступны' }; }
  if (typeof canSell === 'function' && !canSell(c, p)) return { ok: false, msg: 'Нельзя продать: нехватка игроков на позиции.' };

  c.players.splice(c.players.indexOf(p), 1);
  buyer.players.push(p);
  if (typeof money === 'function') money(o.upfront, 'TransferRoom: ' + p.n + ' → ' + buyer.name);
  else s.cash += o.upfront;

  if (o.deferred > 0 && o.rounds > 0) {
    fm.transferRoom.installments.push({
      id: o.id,
      label: p.n + ' (' + buyer.name + ')',
      remainingUnits: Math.round(o.deferred * 100),
      perRound: Math.ceil(Math.round(o.deferred * 100) / o.rounds) / 100,
      left: o.rounds
    });
  }
  if (o.sellOn > 0) {
    fm.transferRoom.sellOns.push({ uid: p.uid, name: p.n, club: buyer.name, clubId: buyer.i, pct: o.sellOn });
  }
  fm.transferRoom.offers = fm.transferRoom.offers.filter(x => x.uid !== p.uid);
  s.plan = null;
  return { ok: true, msg: p.n + ' продан в ' + buyer.name + ' за ' + o.total.toFixed(2) + ' млн € (сразу ' + o.upfront.toFixed(2) + ' млн €)' };
}

function fmRejectTransferRoomOffer(offerId) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.transferRoom.offers = fm.transferRoom.offers.filter(o => o.id !== Number(offerId));
}

function fmIntermediarySearch(pos = '', maxBudget = 12) {
  return fmRunRecruitmentFocus({
    pos,
    minAge: 18,
    maxAge: 31,
    minRating: 66,
    minPot: 70,
    maxFee: Math.max(1, Number(maxBudget) || 12),
    region: 'all'
  }).slice(0, 12);
}

// 5. DATA HUB & OPPONENT SCOUT REPORT
function fmDataHub(clubId) {
  const c = typeof team === 'function' ? team(clubId) : null;
  if (!c) return null;
  const cs = typeof ensureClubSt === 'function' ? ensureClubSt(c) : { xgf: 0, xga: 0, shf: 0, sha: 0, poss: 0, pl: 0, cs: 0 };
  const pl = Math.max(1, cs.pl || (c.w + c.d + c.l) || 1);
  const played = cs.pl || (c.w + c.d + c.l);
  const xgf = +(cs.xgf || 0).toFixed(2);
  const xga = +(cs.xga || 0).toFixed(2);
  const xgDiff = +(c.f - xgf).toFixed(2);
  const xgaDiff = +(xga - c.a).toFixed(2);
  const shotsPerGame = +((cs.shf || 0) / pl).toFixed(1);
  const possAvg = played ? Math.round((cs.poss || 0) / pl) : 50;

  const strengths = [];
  const weaknesses = [];
  if (xgDiff >= 0.8) strengths.push('Высокая реализация моментов (+' + xgDiff + ' к xG)');
  else if (played >= 2 && xgDiff <= -1.0) weaknesses.push('Слабая реализация (' + xgDiff + ' к xG)');
  if (possAvg >= 54) strengths.push('Контроль мяча (' + possAvg + '% владения)');
  else if (played >= 2 && possAvg <= 45) weaknesses.push('Низкое владение (' + possAvg + '%)');
  if (cs.cs >= Math.max(1, Math.floor(pl * 0.35))) strengths.push('Надёжная оборона (' + cs.cs + ' сухих матчей)');
  if (played >= 2 && xga / pl >= 1.55) weaknesses.push('Много допущенных моментов (' + (xga / pl).toFixed(2) + ' xGA/матч)');

  const fm = ensureFmState();
  if (fm && fm.dynamics.cohesion >= 75) strengths.push('Высокая сыгранность состава (' + fm.dynamics.cohesion + '%)');
  if (fm && fm.dynamics.cohesion < 58) weaknesses.push('Низкая сыгранность (' + fm.dynamics.cohesion + '%)');
  if (!strengths.length) strengths.push('Сбалансированный состав (сила ' + (typeof power === 'function' ? power(c).toFixed(1) : '75.0') + ')');
  if (!weaknesses.length) weaknesses.push('Явных статистических провалов не выявлено');

  let nextOpp = null;
  const fix = (clubId === s.id && typeof fixture === 'function') ? fixture() : null;
  if (fix) {
    const oppId = fix[0] === s.id ? fix[1] : fix[0];
    const oc = team(oppId);
    if (oc) {
      const topScorer = [...oc.players].sort((a, b) => (b.goals - a.goals) || (b.r - a.r))[0];
      const byPos = p => {
        const arr = oc.players.filter(x => x.p === p);
        return arr.length ? Math.round(arr.reduce((sum, x) => sum + x.r, 0) / arr.length) : 65;
      };
      const defAvg = byPos('з'), midAvg = byPos('п'), attAvg = byPos('н');
      const weakZone = defAvg <= midAvg && defAvg <= attAvg ? 'Оборона (' + defAvg + ')' : midAvg <= attAvg ? 'Центр поля (' + midAvg + ')' : 'Атака (' + attAvg + ')';
      const counterTip = attAvg > defAvg + 3 ? 'Рекомендуем «Средний блок» + плотную опеку бомбардира' : defAvg < 72 ? 'Рекомендуем «Позитивный» + «Контрпрессинг» и широкий темп' : 'Рекомендуем «4-2-3-1» и короткий контроль центра';
      nextOpp = {
        id: oppId,
        name: oc.name,
        home: fix[0] === s.id,
        power: typeof power === 'function' ? +power(oc).toFixed(1) : 70,
        topScorer: topScorer ? (topScorer.n + ' (' + topScorer.r + ', ' + (topScorer.goals || 0) + ' гол.)') : '—',
        weakZone,
        counterTip
      };
    }
  }

  return { played, f: c.f, a: c.a, xgf, xga, xgDiff, xgaDiff, shotsPerGame, possAvg, cs: cs.cs || 0, strengths, weaknesses, nextOpp };
}

// 6. CLUB VISION, SUPPORTERS & DETAILED FINANCES / FFP PROJECTION
function fmClubVisionReport() {
  const fm = ensureFmState();
  const c = typeof mine === 'function' ? mine() : null;
  if (!fm || !c) return { goals: [], supporters: [] };
  const rk = typeof rank === 'function' ? rank() : 1;
  const ffp = typeof ffpStatus === 'function' ? ffpStatus() : { level: 'ok', text: 'В норме' };
  const gradCount = (s.gradApps && s.gradApps.length) || 0;
  const goals = [
    {
      horizon: 'Текущий сезон',
      title: 'Финишировать в топ-' + s.goal + ' чемпионата',
      status: s.week === 0 ? 'В процессе' : (rk <= s.goal ? 'Выполняется (' + rk + '-е место)' : 'В зоне риска (' + rk + '-е место)'),
      ok: s.week === 0 || rk <= s.goal
    },
    {
      horizon: '2–3 года',
      title: 'Интеграция воспитанников академии (минимум 2 в основе)',
      status: gradCount >= 2 ? 'Выполнено (' + gradCount + ' воспит.)' : 'В процессе (' + gradCount + '/2)',
      ok: gradCount >= 1
    },
    {
      horizon: 'Финансы / FFP',
      title: 'Соблюдение финансового фэйр-плей и положительный баланс',
      status: ffp.level === 'ok' ? 'Выполняется' : ffp.level === 'warn' ? 'Внимание (FFP)' : 'В зоне риска',
      ok: ffp.level === 'ok'
    },
    {
      horizon: '5-летний план',
      title: 'Атакующий стиль и рост репутации клуба (еврокубки)',
      status: (fm.tactics.inPoss.mentality === 'Позитивный' || fm.tactics.inPoss.mentality === 'Атакующий') ? 'Соответствует ДНК' : 'Осторожный уклон',
      ok: fm.tactics.inPoss.mentality !== 'Осторожный'
    }
  ];
  return { goals, supporters: fm.vision.supporters };
}

function fmFinanceProjection() {
  const fm = ensureFmState();
  const c = typeof mine === 'function' ? mine() : null;
  if (!fm || !c) return null;
  const commMult = 1 + ((s.staff && s.staff.find(x => x.id === 'comm')?.lvl || 1) - 1) * 0.1;
  const tvPerRound = +(typeof tvRightsByTier === 'function' ? tvRightsByTier(s.id) : 0.45) * commMult;
  const spObj = (typeof SPONSORS !== 'undefined' && s.sponsor) ? SPONSORS.find(z => z.id === s.sponsor) : null;
  const sponsorPerRound = +((spObj ? spObj.perRound : 0.25) * commMult).toFixed(2);
  const crowdEst = typeof ticketCrowd === 'function' ? ticketCrowd(s.ticket) : Math.round(s.seat * 600);
  const ticketsPerRound = +((crowdEst * s.ticket / 1e6) * 0.5).toFixed(2);
  const distIncome = +(typeof districtEffects === 'function' ? districtEffects().income * commMult : 0).toFixed(2);
  const instPerRound = +fm.transferRoom.installments.reduce((acc, x) => acc + (x.left > 0 ? x.perRound : 0), 0).toFixed(2);
  const totalIn = +(tvPerRound + sponsorPerRound + ticketsPerRound + distIncome + instPerRound).toFixed(2);

  const playerWages = +c.players.reduce((acc, p) => acc + (typeof wage === 'function' ? wage(p) : 0.05), 0).toFixed(2);
  const staffWages = +((s.staff ? s.staff.reduce((acc, x) => acc + (x.wage || 0), 0) : 0) + (typeof coaches !== 'undefined' ? coaches[s.coach][2] : 0.1)).toFixed(2);
  const stadiumMaint = +(0.12 + s.seat * 0.005 + (typeof districtEffects === 'function' ? districtEffects().maint : 0) + (typeof v25FacilityUpkeep === 'function' ? v25FacilityUpkeep() : 0)).toFixed(2);
  const totalOut = +(playerWages + staffWages + stadiumMaint).toFixed(2);
  const netPerRound = +(totalIn - totalOut).toFixed(2);
  const scheduled12 = fm.transferRoom.installments.reduce((total, x) =>
    total + (Number.isInteger(x.remainingUnits) && x.left <= 12 ? x.remainingUnits / 100 : Math.min(12, x.left) * x.perRound), 0);
  const proj12 = +(s.cash + (netPerRound - instPerRound) * 12 + scheduled12).toFixed(2);
  const ffp = typeof ffpStatus === 'function' ? ffpStatus() : { level: 'ok', text: 'В норме' };

  return {
    income: { tv: +tvPerRound.toFixed(2), sponsor: sponsorPerRound, tickets: ticketsPerRound, district: distIncome, installments: instPerRound, total: totalIn },
    expense: { players: playerWages, staff: staffWages, infra: stadiumMaint, total: totalOut },
    netPerRound,
    proj12,
    ffp
  };
}

// 7. WEEKLY / ROUND TICK (Mentoring + Installments + Shout decay)
function fmProgressRound() {
  const fm = ensureFmState();
  if (!fm) return;
  fmTickMentoring();
  if (fm.transferRoom.installments.length) {
    for (const inst of fm.transferRoom.installments) {
      if (inst.left > 0) {
        if (Number.isInteger(inst.remainingUnits)) {
          const units = Math.ceil(inst.remainingUnits / inst.left);
          inst.perRound = units / 100;
          inst.remainingUnits -= units;
        }
        inst.left--;
        if (typeof money === 'function') money(inst.perRound, 'Рассрочка TransferRoom: ' + inst.label);
        else s.cash += inst.perRound;
        if (inst.left && Number.isInteger(inst.remainingUnits)) inst.perRound = Math.ceil(inst.remainingUnits / inst.left) / 100;
      }
    }
    fm.transferRoom.installments = fm.transferRoom.installments.filter(x => x.left > 0);
  }
  if (fm.shout && fm.shout.week >= 0 && s.week > fm.shout.week) {
    fm.shout.active = 'Нет';
  }
}

// 8. GLOBAL SEARCH (526 clubs, 13,078 players, 29 leagues)
const FM_LEAGUE_ALIASES = {
  'рпл': 0, 'rpl': 0,
  'апл': 1, 'epl': 1, 'премьер-лига': 1,
  'ла лига': 2, 'laliga': 2,
  'серия а': 3, 'serie a': 3,
  'бундеслига': 4, 'bundesliga': 4,
  'лига 1': 5, 'ligue 1': 5,
  'фнл': 20, 'пфл': 21
};

function fmGlobalSearch(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q || typeof s === 'undefined' || !s) return { clubs: [], players: [], leagues: [] };

  const leagues = [];
  const seenLg = new Set();
  if (typeof L !== 'undefined') {
    for (const [alias, idx] of Object.entries(FM_LEAGUE_ALIASES)) {
      if ((alias.includes(q) || q.includes(alias)) && L[idx] && !seenLg.has(idx)) {
        seenLg.add(idx);
        leagues.push({ i: idx, name: L[idx] });
      }
    }
    for (let i = 0; i < L.length; i++) {
      if (!seenLg.has(i) && L[i].toLowerCase().includes(q)) {
        seenLg.add(i);
        leagues.push({ i, name: L[i] });
      }
    }
  }

  const clubs = [];
  const players = [];
  for (const c of s.clubs) {
    if (c.name.toLowerCase().includes(q)) {
      clubs.push({ i: c.i, name: c.name, league: typeof league === 'function' ? league(c.i) : 0, power: typeof power === 'function' ? +power(c).toFixed(1) : 70 });
    }
    if (players.length < 30) {
      for (const p of c.players) {
        if (p.n.toLowerCase().includes(q)) {
          players.push({ clubId: c.i, clubName: c.name, uid: p.uid, n: p.n, p: p.p, r: p.r, age: p.age });
          if (players.length >= 30) break;
        }
      }
    }
  }

  return {
    leagues: leagues.slice(0, 8),
    clubs: clubs.slice(0, 12),
    players: players.sort((a, b) => b.r - a.r).slice(0, 15)
  };
}
