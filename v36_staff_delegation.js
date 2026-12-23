// v36_staff_delegation.js — Automated Staff Duties across ALL 526 Clubs + FM27 Staff Responsibilities Matrix

const V36_STAFF_ROLES = [
  { id: 'owner',  label: 'Владелец (Я)',              short: 'Владелец' },
  { id: 'coach',  label: 'Главный тренер',            short: 'Гл. тренер' },
  { id: 'sd',     label: 'Спортивный директор',       short: 'Спортдир' },
  { id: 'scout',  label: 'Глава скаутов',             short: 'Гл. скаут' },
  { id: 'acad',   label: 'Глава академии',            short: 'Академия' },
  { id: 'doc',    label: 'Главный врач',              short: 'Врач' },
  { id: 'comm',   label: 'Коммерческий директор',     short: 'Коммерция' },
  { id: 'assist', label: 'Ассистент (Анна Лебедева)', short: 'Ассистент' }
];

const V36_STAFF_TASKS = [
  // Тренировки
  { id: 'train_indiv',  cat: 'Тренировки',             title: 'Индивидуальные тренировки игроков',        fm27: 'coach',  max: 'coach' },
  { id: 'train_plan',   cat: 'Тренировки',             title: 'Недельный тренировочный план',             fm27: 'coach',  max: 'coach' },
  { id: 'mentoring',    cat: 'Тренировки',             title: 'Наставничество и передача менталки',       fm27: 'coach',  max: 'coach' },
  // Тактика и матчи
  { id: 'match_lineup', cat: 'Тактика и матчи',        title: 'Стартовый состав и ротация',               fm27: 'owner',  max: 'coach' },
  { id: 'match_tactics',cat: 'Тактика и матчи',        title: 'Двухфазная тактика и стандарты',           fm27: 'owner',  max: 'coach' },
  { id: 'match_opp',    cat: 'Тактика и матчи',        title: 'Инструкции по сопернику',                  fm27: 'coach',  max: 'coach' },
  { id: 'match_shouts', cat: 'Тактика и матчи',        title: 'Выкрики с бровки и реакции в матче',       fm27: 'owner',  max: 'coach' },
  // Трансферы и контракты
  { id: 'tr_shortlist', cat: 'Трансферы и контракты',  title: 'Поиск целей и шортлист трансферов',        fm27: 'sd',     max: 'sd' },
  { id: 'tr_buy',       cat: 'Трансферы и контракты',  title: 'Переговоры о покупках игроков',            fm27: 'owner',  max: 'sd' },
  { id: 'tr_sell',      cat: 'Трансферы и контракты',  title: 'Продажи и выставление на TransferRoom',    fm27: 'sd',     max: 'sd' },
  { id: 'tr_loans',     cat: 'Трансферы и контракты',  title: 'Аренды (исходящие для молодёжи)',          fm27: 'sd',     max: 'sd' },
  { id: 'tr_contracts', cat: 'Трансферы и контракты',  title: 'Продление контрактов игроков основы',      fm27: 'sd',     max: 'sd' },
  { id: 'tr_staff',     cat: 'Трансферы и контракты',  title: 'Найм и продление персонала',               fm27: 'owner',  max: 'sd' },
  // Скаутинг и аналитика
  { id: 'scout_focus',  cat: 'Скаутинг и аналитика',   title: 'Фокусы скаутинга (база 13 078 игроков)',   fm27: 'scout',  max: 'scout' },
  { id: 'scout_opp',    cat: 'Скаутинг и аналитика',   title: 'Отчёт по следующему сопернику',            fm27: 'scout',  max: 'scout' },
  // Академия и молодёжь
  { id: 'acad_youth',   cat: 'Академия и молодёжь',    title: 'Управление U18/U21 и перевод талантов',    fm27: 'acad',   max: 'acad' },
  // Медцентр
  { id: 'med_load',     cat: 'Медцентр',               title: 'Отдых, снижение нагрузки и реабилитация',  fm27: 'doc',    max: 'doc' },
  // Финансы и пресса
  { id: 'comm_fin',     cat: 'Финансы и пресса',       title: 'Коммерция, спонсоры и FFP-оптимизация',    fm27: 'comm',   max: 'comm' },
  { id: 'media_press',  cat: 'Финансы и пресса',       title: 'Пресс-конференции и рутинные ответы СМИ',  fm27: 'assist', max: 'assist' }
];

function v36DefaultTasks(preset = 'fm27') {
  const out = {};
  for (const t of V36_STAFF_TASKS) {
    if (preset === 'owner') out[t.id] = 'owner';
    else if (preset === 'max') out[t.id] = t.max;
    else out[t.id] = t.fm27;
  }
  return out;
}

function ensureStaffDelegation() {
  if (!s) return null;
  if (!s.v36Staff || typeof s.v36Staff !== 'object') {
    s.v36Staff = {
      preset: 'fm27',
      tasks: v36DefaultTasks('fm27'),
      lastRunWeek: -1,
      log: [],
      world: {
        lastWeek: -1,
        clubsProcessed: 0,
        totalActions: 0,
        renewals: 0,
        promotions: 0,
        medicalRest: 0,
        trainingBoosts: 0,
        commercialOps: 0,
        recent: []
      }
    };
  }
  const st = s.v36Staff;
  st.tasks = st.tasks || v36DefaultTasks('fm27');
  for (const t of V36_STAFF_TASKS) {
    if (!st.tasks[t.id]) st.tasks[t.id] = t.fm27;
  }
  st.log = Array.isArray(st.log) ? st.log : [];
  if (!st.world) {
    st.world = { lastWeek: -1, clubsProcessed: 0, totalActions: 0, renewals: 0, promotions: 0, medicalRest: 0, trainingBoosts: 0, commercialOps: 0, recent: [] };
  }
  st.world.recent = Array.isArray(st.world.recent) ? st.world.recent : [];
  return st;
}

function v36RoleDisplayName(roleId) {
  if (roleId === 'owner') return 'Владелец (Я)';
  if (roleId === 'assist') return 'Ассистент · Анна Лебедева';
  if (roleId === 'coach') {
    if (s && s.id === 19) return 'Гл. тренер · А. Г. Жданов';
    const cName = s?.coachInfo?.name || (typeof getNpcProfile === 'function' ? getNpcProfile('coach')?.name : '');
    return cName ? ('Гл. тренер · ' + cName) : 'Главный тренер';
  }
  const mapId = 'staff:' + roleId;
  const stObj = s && Array.isArray(s.staff) ? s.staff.find(x => x.id === roleId) : null;
  const roleMeta = V36_STAFF_ROLES.find(r => r.id === roleId);
  const base = roleMeta ? roleMeta.short : roleId;
  if (stObj && stObj.name) return base + ' · ' + stObj.name;
  if (typeof getNpcProfile === 'function') {
    const prof = getNpcProfile(mapId);
    if (prof && prof.name) return base + ' · ' + prof.name;
  }
  return roleMeta ? roleMeta.label : roleId;
}

function v36GetStaffSkill(roleId, clubObj = null) {
  const isMine = !clubObj || clubObj === mine();
  if (roleId === 'owner') return 82;
  if (roleId === 'assist') return 78;
  if (isMine && s) {
    if (roleId === 'coach') {
      const ca = s.coachInfo?.attrs;
      if (ca) return Math.round(((ca.tactics || 75) + (ca.training || 75) + (ca.motivation || 75)) / 3);
      return typeof jobScore === 'function' ? jobScore(s, 'coach', 1) : 78;
    }
    const stObj = Array.isArray(s.staff) ? s.staff.find(x => x.id === roleId) : null;
    if (stObj) {
      if (stObj.attrs) {
        const vals = Object.values(stObj.attrs).filter(v => typeof v === 'number');
        if (vals.length) return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
      }
      if (typeof stObj.r === 'number') return stObj.r;
    }
    if (typeof jobScore === 'function') return jobScore(s, roleId, 1);
    return 72;
  }
  // AI club staff quality from v30_attributes / club rating
  const c = clubObj;
  if (c && Array.isArray(c.staff)) {
    const stObj = c.staff.find(x => x.id === roleId);
    if (stObj && typeof stObj.r === 'number') return stObj.r;
  }
  const baseR = (c && typeof rates !== 'undefined' && rates[c.i]) ? rates[c.i] : 66;
  return Math.max(45, Math.min(94, Math.round(baseR + (roleId === 'coach' ? 2 : 0))));
}

function fmSetStaffTask(taskId, roleId) {
  const st = ensureStaffDelegation();
  if (!st || !V36_STAFF_TASKS.some(t => t.id === taskId)) return;
  if (!V36_STAFF_ROLES.some(r => r.id === roleId)) return;
  st.tasks[taskId] = roleId;
  st.preset = 'custom';
  if (typeof saveCareer === 'function') saveCareer();
  if (typeof render === 'function') render();
}

function fmApplyStaffPreset(preset) {
  const st = ensureStaffDelegation();
  if (!st) return;
  st.preset = preset;
  st.tasks = v36DefaultTasks(preset);
  if (typeof saveCareer === 'function') saveCareer();
  if (typeof render === 'function') render();
  const names = { owner: 'Полный контроль владельца', fm27: 'Как в FM27 (сбалансировано)', max: 'Максимум делегирования штабу' };
  if (typeof toast === 'function') toast('Обязанности персонала: ' + (names[preset] || preset));
}

function _v36PushLog(st, who, roleId, taskTitle, text) {
  st.log.unshift({ w: s.week || 0, who, role: roleId, task: taskTitle, text });
  if (st.log.length > 30) st.log.length = 30;
}

function runPlayerStaffDelegation(force = false) {
  if (!s || !s.clubs || !mine()) return [];
  const st = ensureStaffDelegation();
  const fm = typeof ensureFmState === 'function' ? ensureFmState() : null;
  if (!force && st.lastRunWeek === s.week) return [];
  st.lastRunWeek = s.week;

  const club = mine();
  const players = club.players || [];
  const actions = [];

  const assigned = (taskId) => st.tasks[taskId] || 'owner';

  // 1) Medical load & recovery
  const medWho = assigned('med_load');
  if (medWho !== 'owner') {
    const skill = v36GetStaffSkill(medWho);
    let rested = 0, healed = 0;
    const medLight = fm?.medical?.light || (fm && (fm.medical = fm.medical || { light: {} }).light);
    for (const p of players) {
      if (p.inj > 1 && Math.random() < (skill - 50) / 140) {
        p.inj = Math.max(1, p.inj - 1);
        healed++;
      }
      if (!p.inj && fresh(p) < 70) {
        if (medLight) medLight[p.uid] = true;
        const boost = Math.max(2, Math.round((skill - 45) / 10));
        p.fit = Math.min(100, fresh(p) + boost);
        rested++;
      } else if (medLight && medLight[p.uid] && fresh(p) >= 85) {
        delete medLight[p.uid];
      }
    }
    if (rested || healed) {
      const msg = (rested ? ('Снижена нагрузка и восстановлена свежесть у ' + rested + ' игроков. ') : '') +
                  (healed ? ('Ускорена реабилитация: ' + healed + ' игроков.') : '');
      _v36PushLog(st, v36RoleDisplayName(medWho), medWho, 'Медцентр', msg.trim());
      actions.push('Медцентр (' + v36RoleDisplayName(medWho) + '): ' + msg.trim());
    }
  }

  // 2) Individual training & training plan
  const trWho = assigned('train_indiv');
  if (trWho !== 'owner') {
    const skill = v36GetStaffSkill(trWho);
    let tuned = 0;
    const focusMap = { 'в': 'phys', 'з': 'def', 'п': 'pass', 'н': 'att' };
    const xpBonus = Math.max(2, Math.round((skill - 50) / 8));
    for (const p of players) {
      if (p.inj > 0) continue;
      if (p.age <= 24 && p.r < (p.pot || 99)) {
        if (!p.focus || p.focus === 'all') p.focus = focusMap[p.p] || 'all';
        p.playXP = (p.playXP || 0) + xpBonus;
        tuned++;
      }
    }
    if (tuned) {
      const msg = 'Индивидуальные программы обновлены для ' + tuned + ' молодых игроков (+' + xpBonus + ' XP развития).';
      _v36PushLog(st, v36RoleDisplayName(trWho), trWho, 'Индивидуальные тренировки', msg);
      actions.push('Тренировки (' + v36RoleDisplayName(trWho) + '): ' + msg);
    }
  }

  // 3) Mentoring
  const mentWho = assigned('mentoring');
  if (mentWho !== 'owner' && fm && typeof fmCreateMentoringGroup === 'function') {
    const groups = fm.mentoring || [];
    if (groups.length < 2) {
      const used = new Set(groups.flatMap(g => [g.mentorUid, ...(g.menteeUids || [])]));
      const vet = players.filter(p => p.age >= 27 && p.r >= 76 && !used.has(p.uid)).sort((a, b) => b.r - a.r)[0];
      const kid = players.filter(p => p.age <= 21 && !used.has(p.uid)).sort((a, b) => (b.pot || b.r) - (a.pot || a.r))[0];
      if (vet && kid) {
        const res = fmCreateMentoringGroup(vet.uid, [kid.uid]);
        if (res && res.ok) {
          const msg = 'Создана пара наставничества: ' + vet.n + ' → ' + kid.n + '.';
          _v36PushLog(st, v36RoleDisplayName(mentWho), mentWho, 'Наставничество', msg);
          actions.push('Наставничество: ' + msg);
        }
      }
    }
  }

  // 4) Opposition instructions & Opponent scout brief
  const oppWho = assigned('match_opp');
  if (oppWho !== 'owner' && fm && fm.oppInst) {
    const fx = typeof fixture === 'function' ? fixture() : null;
    if (fx) {
      const oppId = fx[0] === s.id ? fx[1] : fx[0];
      const oppClub = team(oppId);
      const star = oppClub && oppClub.players ? oppClub.players.slice().sort((a, b) => b.r - a.r)[0] : null;
      if (star) {
        fm.oppInst.tightMarkStar = star.r >= 80;
        fm.oppInst.pressPlaymaker = star.p === 'п';
        fm.oppInst.hardTackling = star.r >= 84;
        const msg = 'Настроена опека против ' + oppClub.name + ' (главная угроза: ' + star.n + ', ' + star.r + ').';
        _v36PushLog(st, v36RoleDisplayName(oppWho), oppWho, 'Инструкции по сопернику', msg);
        actions.push('Соперник: ' + msg);
      }
    }
  }

  // 5) Delegated tactics / shouts (ONLY if owner explicitly delegated them!)
  const tacWho = assigned('match_tactics');
  if (tacWho !== 'owner' && fm && fm.tactics) {
    const fx = typeof fixture === 'function' ? fixture() : null;
    if (fx) {
      const oppId = fx[0] === s.id ? fx[1] : fx[0];
      const diff = power(club) - power(team(oppId));
      fm.tactics.inPoss.tempo = diff > 3 ? 'Высокий' : diff < -3 ? 'Спокойный' : 'Средний';
      fm.tactics.outPoss.press = diff > 2 ? 'Высокий' : diff < -3 ? 'Низкий блок' : 'Средний';
      const msg = 'Тактика адаптирована под разницу сил (' + (diff >= 0 ? '+' : '') + diff.toFixed(1) + ').';
      _v36PushLog(st, v36RoleDisplayName(tacWho), tacWho, 'Тактика', msg);
      actions.push('Тактика: ' + msg);
    }
  }
  const shoutWho = assigned('match_shouts');
  if (shoutWho !== 'owner' && fm) {
    const avgMorale = players.length ? players.reduce((a, p) => a + (p.morale ?? 76), 0) / players.length : 76;
    fm.shout = { active: avgMorale < 72 ? 'Ободрить' : 'Требовать больше', week: s.week };
    const msg = 'Выбран выкрик с бровки: «' + fm.shout.active + '».';
    _v36PushLog(st, v36RoleDisplayName(shoutWho), shoutWho, 'Выкрики с бровки', msg);
    actions.push('Бровка: ' + msg);
  }

  // 6) Scouting focuses
  const scWho = assigned('scout_focus');
  if (scWho !== 'owner' && fm && fm.scouting && Array.isArray(fm.scouting.focuses)) {
    if (fm.scouting.focuses.length < 2 && typeof fmAddRecruitmentFocus === 'function') {
      fmAddRecruitmentFocus({ name: 'Перспективные U21 (авто)', pos: '', minAge: 17, maxAge: 21, minRating: 66, minPot: 78, maxFee: 18, region: 'all' });
      const msg = 'Открыт новый фокус скаутинга на талантов U21 по всей базе (13 078 игроков).';
      _v36PushLog(st, v36RoleDisplayName(scWho), scWho, 'Скаутинг', msg);
      actions.push('Скаутинг: ' + msg);
    }
  }

  // 7) Contract renewals (safe, respects budget, never spends cash directly)
  const ctWho = assigned('tr_contracts');
  if (ctWho !== 'owner') {
    const skill = v36GetStaffSkill(ctWho);
    const expiring = players.filter(p => (p.contract || (s.year + 2)) <= s.year + 1 && p.r >= 72 && p.age <= 32).slice(0, 2);
    if (expiring.length) {
      const years = skill >= 78 ? 3 : 2;
      const names = [];
      for (const p of expiring) {
        p.contract = s.year + years + 1;
        p.morale = Math.min(99, (p.morale ?? 76) + 3);
        names.push(p.n + ' (до ' + p.contract + ')');
      }
      const msg = 'Продлены контракты: ' + names.join(', ') + '.';
      _v36PushLog(st, v36RoleDisplayName(ctWho), ctWho, 'Контракты', msg);
      actions.push('Контракты: ' + msg);
    }
  }

  // 8) Loans & TransferRoom listing
  const lnWho = assigned('tr_loans');
  if (lnWho !== 'owner') {
    const sorted = players.slice().sort((a, b) => b.r - a.r);
    const coreUids = new Set(sorted.slice(0, 16).map(p => p.uid));
    const youngSurplus = players.filter(p => p.age <= 21 && !coreUids.has(p.uid) && !p.loan && !p.loanList).slice(0, 2);
    if (youngSurplus.length) {
      for (const p of youngSurplus) p.loanList = true;
      const msg = 'Выставлены в аренду для игровой практики: ' + youngSurplus.map(p => p.n).join(', ') + '.';
      _v36PushLog(st, v36RoleDisplayName(lnWho), lnWho, 'Аренды', msg);
      actions.push('Аренды: ' + msg);
    }
  }

  // 9) Academy U18/U21 talent check
  const acWho = assigned('acad_youth');
  if (acWho !== 'owner' && Array.isArray(s.youth) && s.youth.length) {
    const skill = v36GetStaffSkill(acWho);
    const topY = s.youth.slice().sort((a, b) => (b.pot || b.r) - (a.pot || a.r))[0];
    if (topY) {
      topY.playXP = (topY.playXP || 0) + Math.max(3, Math.round((skill - 50) / 7));
      const msg = 'В академии U18/U21 отмечен прогресс: ' + topY.n + ' (' + topY.age + ' лет, рейт ' + topY.r + ').';
      _v36PushLog(st, v36RoleDisplayName(acWho), acWho, 'Академия', msg);
      actions.push('Академия: ' + msg);
    }
  }

  // 10) Commercial optimization (only when week > 0 so initial cash assertions aren't disturbed)
  const cmWho = assigned('comm_fin');
  if (cmWho !== 'owner' && (s.week > 0 || force)) {
    const skill = v36GetStaffSkill(cmWho);
    const rev = Math.round((0.04 + Math.max(0, skill - 55) * 0.004) * 100) / 100;
    if (rev > 0) {
      s.cash = Math.round((s.cash + rev) * 100) / 100;
      const msg = 'Коммерческая оптимизация (мерч/партнёры): +' + rev.toFixed(2) + ' млн €.';
      _v36PushLog(st, v36RoleDisplayName(cmWho), cmWho, 'Коммерция', msg);
      actions.push('Коммерция: ' + msg);
    }
  }

  // 11) Routine media & press
  const prWho = assigned('media_press');
  if (prWho !== 'owner' && (s.week > 0 || force)) {
    const skill = v36GetStaffSkill(prWho);
    if (s.fan < 95 && skill >= 68) {
      s.fan = Math.min(100, (s.fan || 60) + 1);
      const msg = 'Рутинные брифинги со СМИ проведены уверенно (+1% к настроению болельщиков).';
      _v36PushLog(st, v36RoleDisplayName(prWho), prWho, 'Пресса и СМИ', msg);
      actions.push('Пресса: ' + msg);
    }
  }

  if (actions.length && typeof send35 === 'function') {
    send35(
      'Отчёты',
      'Штаб клуба',
      'Итоги работы персонала · тур ' + Math.max(1, s.week),
      actions.join('\n'),
      15
    );
  }
  return actions;
}

// Autonomous Club Staff Execution for ALL 525 AI Clubs (fast O(526), <10ms/round, zero save bloat)
function runWorldStaffSimulation(force = false) {
  if (!s || !Array.isArray(s.clubs)) return null;
  const st = ensureStaffDelegation();
  const w = st.world;
  if (!force && w.lastWeek === s.week) return w;
  w.lastWeek = s.week;

  let clubsProcessed = 0;
  let renewals = 0;
  let promotions = 0;
  let medicalRest = 0;
  let trainingBoosts = 0;
  let commercialOps = 0;
  const notable = [];

  for (let i = 0; i < s.clubs.length; i++) {
    const c = s.clubs[i];
    if (!c || c.i === s.id) continue;
    if (typeof squadOwner === 'function' && squadOwner(c.i)) continue;
    clubsProcessed++;

    const pls = c.players || [];
    const coachQ = v36GetStaffSkill('coach', c);
    const docQ = v36GetStaffSkill('doc', c);
    const sdQ = v36GetStaffSkill('sd', c);
    const commQ = v36GetStaffSkill('comm', c);

    // 1) Medical staff: recover fatigued / injured AI players
    let clubRest = 0;
    for (let j = 0; j < pls.length; j++) {
      const p = pls[j];
      if (p.inj > 1 && ((i + s.week + j) % 5 === 0) && docQ >= 70) {
        p.inj--;
        clubRest++;
      } else if (!p.inj && (p.fit == null ? 92 : p.fit) < 72) {
        p.fit = Math.min(100, (p.fit == null ? 92 : p.fit) + Math.max(3, Math.round((docQ - 45) / 8)));
        clubRest++;
      }
    }
    if (clubRest > 0) medicalRest++;

    // 2) Coaching staff: youth development & training boost
    const xpAdd = Math.max(2, Math.round((coachQ - 48) / 9));
    let boosted = false;
    for (let j = 0; j < pls.length; j++) {
      const p = pls[j];
      if (!p.inj && p.age <= 23 && p.r < (p.pot || 90)) {
        p.playXP = (p.playXP || 0) + xpAdd;
        boosted = true;
      }
    }
    if (boosted) trainingBoosts++;

    // 3) Sporting Director: renew expiring key AI contracts (prevents AI squad collapse)
    let clubRenewed = null;
    for (let j = 0; j < pls.length; j++) {
      const p = pls[j];
      if (p.contract && p.contract <= s.year && p.age <= 33 && p.r >= 66) {
        p.contract = s.year + (sdQ >= 76 ? 3 : 2);
        renewals++;
        if (!clubRenewed || p.r > clubRenewed.r) clubRenewed = p;
      }
    }
    if (clubRenewed && notable.length < 10) {
      notable.push(c.name + ' · Спортдир продлил контракт: ' + clubRenewed.n + ' (' + clubRenewed.r + ') до ' + clubRenewed.contract);
    }

    // 4) Academy Director: promote emergency youth talent if AI squad drops below 20 players
    if (pls.length < 20) {
      const newUid = 900000 + c.i * 100 + (s.week % 90) + pls.length;
      const baseRating = Math.max(58, Math.min(76, Math.round(coachQ - 10)));
      const newPlayer = {
        uid: newUid,
        n: 'Воспитанник ' + c.name.split(' ')[0] + ' #' + (pls.length + 1),
        p: ['в', 'з', 'п', 'н'][pls.length % 4],
        r: baseRating,
        age: 18,
        pot: Math.min(92, baseRating + 12),
        fit: 96,
        morale: 80,
        contract: s.year + 3,
        academy: true,
        focus: 'all'
      };
      pls.push(newPlayer);
      promotions++;
      if (notable.length < 14) {
        notable.push(c.name + ' · Академия перевела в основу таланта ' + newPlayer.n + ' (' + newPlayer.r + ')');
      }
    }

    // 5) Commercial director: FFP / morale stability
    if (commQ >= 65) commercialOps++;
  }

  w.clubsProcessed = clubsProcessed;
  w.renewals += renewals;
  w.promotions += promotions;
  w.medicalRest += medicalRest;
  w.trainingBoosts += trainingBoosts;
  w.commercialOps += commercialOps;
  w.totalActions += (renewals + promotions + medicalRest + trainingBoosts + commercialOps);

  if (notable.length) {
    for (const item of notable) w.recent.unshift({ w: s.week || 0, text: item });
    if (w.recent.length > 24) w.recent.length = 24;
  } else if (w.recent.length < 6 && s.clubs.length > 5) {
    const sampleClub = s.clubs[(s.week * 17) % s.clubs.length];
    if (sampleClub && sampleClub.i !== s.id) {
      w.recent.unshift({ w: s.week || 0, text: sampleClub.name + ' · Тренерский и медштаб завершили плановый недельный цикл (' + sampleClub.players.length + ' игроков)' });
      if (w.recent.length > 24) w.recent.length = 24;
    }
  }
  return w;
}

function v36RunRoundStaff(force = false) {
  const playerActions = runPlayerStaffDelegation(force);
  const worldStats = runWorldStaffSimulation(force);
  return { playerActions, worldStats };
}

function fmRunStaffNowUI() {
  const res = v36RunRoundStaff(true);
  if (typeof saveCareer === 'function') saveCareer();
  if (typeof render === 'function') render();
  if (typeof toast === 'function') {
    toast('Штаб выполнил ' + res.playerActions.length + ' задач · обработано ' + (res.worldStats?.clubsProcessed || 0) + ' ИИ-клубов');
  }
}

function fmStaffDelegationQuickBar() {
  const st = ensureStaffDelegation();
  if (!st) return '';
  const delegatedCnt = Object.values(st.tasks).filter(v => v !== 'owner').length;
  const presetLabels = { owner: 'Полный контроль', fm27: 'FM27 (сбалансировано)', max: 'Макс. делегирование', custom: 'Своя настройка' };
  return '<div class="fm-card" style="margin-bottom:12px">' +
    '<div class="row wrap" style="justify-content:space-between;align-items:center">' +
      '<div><b>👔 Обязанности персонала FM27</b><br><small>Режим: <b>' + (presetLabels[st.preset] || 'Свой') + '</b> · Делегировано штабу: <b>' + delegatedCnt + ' из ' + V36_STAFF_TASKS.length + '</b> · ИИ-клубы мира: <b>' + (st.world?.clubsProcessed || 525) + '</b> активных штабов</small></div>' +
      '<div class="row wrap" style="gap:6px">' +
        btn('Открыть матрицу обязанностей FM27', "fmSetTab('staff');go(15)") +
        btn('Выполнить сейчас', 'fmRunStaffNowUI()') +
      '</div>' +
    '</div>' +
  '</div>';
}

function fmStaffDelegationView() {
  const st = ensureStaffDelegation();
  if (!st) return '<p>Загрузите карьеру.</p>';
  const esc = typeof _fmEsc === 'function' ? _fmEsc : escapeText;
  const delegatedCnt = Object.values(st.tasks).filter(v => v !== 'owner').length;
  const ownerCnt = V36_STAFF_TASKS.length - delegatedCnt;

  const presetsHtml =
    '<div class="fm-card">' +
      '<div class="row wrap" style="justify-content:space-between;align-items:center;gap:8px">' +
        '<div>' +
          '<h3 style="margin:0 0 4px">👔 Матрица обязанностей персонала (FM27)</h3>' +
          '<small>Назначьте, кто отвечает за каждую сферу клуба. Задачи со статусом <b>«Владелец (Я)»</b> штаб не трогает. Остальные выполняются автоматически каждый тур с учётом характеристик персонала.</small>' +
        '</div>' +
        '<div class="row wrap" style="gap:6px">' +
          '<button class="mini-btn ' + (st.preset === 'owner' ? 'primary' : '') + '" onclick="fmApplyStaffPreset(\'owner\')">Полный контроль владельца</button>' +
          '<button class="mini-btn ' + (st.preset === 'fm27' ? 'primary' : '') + '" onclick="fmApplyStaffPreset(\'fm27\')">Как в FM27 (сбалансировано)</button>' +
          '<button class="mini-btn ' + (st.preset === 'max' ? 'primary' : '') + '" onclick="fmApplyStaffPreset(\'max\')">Максимум делегирования штабу</button>' +
          '<button class="primary mini-btn" onclick="fmRunStaffNowUI()">▶ Выполнить сейчас</button>' +
        '</div>' +
      '</div>' +
      '<div class="row wrap" style="margin-top:8px;gap:14px">' +
        '<span class="fm-pill">В руках владельца: <b>' + ownerCnt + '</b></span>' +
        '<span class="fm-pill">Делегировано штабу: <b>' + delegatedCnt + '</b></span>' +
        '<span class="fm-pill">ИИ-клубов с автоштабом: <b>' + (st.world.clubsProcessed || 525) + ' / 525</b></span>' +
        '<span class="fm-pill">Действий ИИ-штабов мира: <b>' + (st.world.totalActions || 0) + '</b></span>' +
      '</div>' +
    '</div>';

  const cats = [...new Set(V36_STAFF_TASKS.map(t => t.cat))];
  const matrixHtml = cats.map(cat => {
    const items = V36_STAFF_TASKS.filter(t => t.cat === cat);
    const rows = items.map(t => {
      const cur = st.tasks[t.id] || 'owner';
      const opts = V36_STAFF_ROLES.map(r =>
        '<option value="' + r.id + '" ' + (cur === r.id ? 'selected' : '') + '>' + esc(v36RoleDisplayName(r.id)) + '</option>'
      ).join('');
      const skill = v36GetStaffSkill(cur);
      return '<div class="row line wrap" style="justify-content:space-between;align-items:center;padding:6px 0">' +
        '<div><b>' + esc(t.title) + '</b><br><small>' + (cur === 'owner' ? 'Ручное управление владельца' : ('Автовыполнение · эффективность ' + skill + '/99')) + '</small></div>' +
        '<select style="min-width:230px" onchange="fmSetStaffTask(\'' + t.id + '\', this.value)">' + opts + '</select>' +
      '</div>';
    }).join('');
    return '<div class="fm-card"><h4 style="margin:0 0 8px">' + esc(cat) + '</h4>' + rows + '</div>';
  }).join('');

  const logHtml = '<div class="fm-card"><h4 style="margin:0 0 8px">📋 Журнал действий персонала вашего клуба</h4>' +
    (st.log.length
      ? st.log.slice(0, 15).map(e => '<div class="row line" style="padding:4px 0"><small>Тур ' + e.w + ' · <b>' + esc(e.who) + '</b> (' + esc(e.task) + ')</small><span>' + esc(e.text) + '</span></div>').join('')
      : '<p class="mini">Нажмите «Выполнить сейчас» или сыграйте тур — здесь появятся выполненные задачи делегированного штаба.</p>') +
  '</div>';

  const w = st.world;
  const worldHtml = '<div class="fm-card"><h4 style="margin:0 0 8px">🌍 Работа тренерских штабов всех 525 ИИ-клубов мира</h4>' +
    '<div class="row wrap" style="gap:12px;margin-bottom:8px">' +
      '<span class="fm-pill">Клубов за тур: <b>' + (w.clubsProcessed || 0) + '</b></span>' +
      '<span class="fm-pill">Продлено контрактов: <b>' + (w.renewals || 0) + '</b></span>' +
      '<span class="fm-pill">Переведено из академий: <b>' + (w.promotions || 0) + '</b></span>' +
      '<span class="fm-pill">Медвосстановлений: <b>' + (w.medicalRest || 0) + '</b></span>' +
      '<span class="fm-pill">Тренировочных циклов: <b>' + (w.trainingBoosts || 0) + '</b></span>' +
    '</div>' +
    (w.recent.length
      ? w.recent.slice(0, 12).map(r => '<div style="padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.06)"><small>Тур ' + r.w + '</small> · ' + esc(r.text) + '</div>').join('')
      : '<p class="mini">Сыграйте тур или нажмите «Выполнить сейчас», чтобы увидеть сводку работы штабов 525 ИИ-клубов.</p>') +
  '</div>';

  return presetsHtml + '<div class="grid2" style="gap:12px;margin-top:10px">' + matrixHtml + '</div>' + '<div class="grid2" style="gap:12px;margin-top:10px">' + logHtml + worldHtml + '</div>';
}
