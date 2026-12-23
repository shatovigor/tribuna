// v31_fm_ui.js — Football Manager 26/27 Portal, Hub UI, Global Search & FM Pro Dark Theme

let fmActiveFocusId = 1;
let fmIntermPos = '';
let fmIntermBudget = 12;

function _fmEsc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmApplyTheme() {
  if (typeof document === 'undefined' || !document.body || !document.body.classList) return;
  const fm = ensureFmState();
  document.body.classList.toggle('fm-pro', !!(fm && fm.theme === 'pro'));
}

function fmToggleTheme() {
  const fm = ensureFmState();
  if (!fm) return;
  fm.theme = fm.theme === 'pro' ? 'classic' : 'pro';
  fmApplyTheme();
  if (typeof render === 'function') render();
  if (typeof toast === 'function') toast('Тема интерфейса: ' + (fm.theme === 'pro' ? 'FM Pro Dark' : 'Классика'));
}

function fmSetTab(t) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.tab = t;
  if (typeof render === 'function') render();
}

function fmSetTactic(phase, key, val) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.tactics[phase][key] = val;
  if (typeof render === 'function') render();
}

function fmSetRole(slotIdx, field, val) {
  const fm = ensureFmState();
  if (!fm || !fm.tactics.roles[slotIdx]) return;
  fm.tactics.roles[slotIdx][field] = val;
  if (typeof render === 'function') render();
}

function fmSetSetPiece(key, val) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.setPieces[key] = val;
  if (typeof render === 'function') render();
}

function fmSetTaker(kind, uid) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.setPieces.takers[kind] = uid ? Number(uid) : null;
  if (typeof render === 'function') render();
}

function fmToggleOpp(key) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.oppInst[key] = !fm.oppInst[key];
  if (typeof render === 'function') render();
}

function fmSetShout(sh) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.shout = { active: sh, week: s.week };
  if (typeof toast === 'function') toast(sh === 'Нет' ? 'Выкрик с бровки снят' : 'Выкрик с бровки: «' + sh + '»');
  if (typeof render === 'function') render();
}

function fmRunMeetingUI(topic) {
  const res = holdTeamMeeting(topic);
  if (typeof toast === 'function') toast(res.msg);
  if (typeof render === 'function') render();
}

function fmCreateMentorUI() {
  const mEl = typeof document !== 'undefined' && document.getElementById ? document.getElementById('fmMentorSel') : null;
  const kEl = typeof document !== 'undefined' && document.getElementById ? document.getElementById('fmMenteeSel') : null;
  if (!mEl || !kEl) return;
  const res = fmCreateMentoringGroup(Number(mEl.value), [Number(kEl.value)]);
  if (typeof toast === 'function') toast(res.ok ? 'Группа наставничества создана!' : res.msg);
  if (typeof render === 'function') render();
}

function fmRestUI(uid, days) {
  const res = fmRestPlayer(uid, days);
  if (typeof toast === 'function') toast(res.msg);
  if (typeof render === 'function') render();
}

function fmLightUI(uid) {
  const on = fmToggleLightTraining(uid);
  if (typeof toast === 'function') toast(on ? 'Включён лёгкий режим тренировок' : 'Возвращён стандартный режим тренировок');
  if (typeof render === 'function') render();
}

function fmAddFocusUI() {
  const g = id => (typeof document !== 'undefined' && document.getElementById && document.getElementById(id)) ? document.getElementById(id).value : '';
  const res = fmAddRecruitmentFocus({
    name: g('fmFocName') || 'Новый фокус',
    pos: g('fmFocPos'),
    minAge: Number(g('fmFocMinAge')) || 16,
    maxAge: Number(g('fmFocMaxAge')) || 26,
    minRating: Number(g('fmFocMinR')) || 66,
    minPot: Number(g('fmFocMinPot')) || 76,
    maxFee: Number(g('fmFocMaxFee')) || 20,
    region: g('fmFocReg') || 'all'
  });
  if (res.ok) fmActiveFocusId = res.focus.id;
  if (typeof toast === 'function') toast(res.ok ? 'Фокус скаутинга добавлен' : res.msg);
  if (typeof render === 'function') render();
}

function fmOfferOutUI() {
  const g = id => (typeof document !== 'undefined' && document.getElementById && document.getElementById(id)) ? document.getElementById(id).value : '';
  const res = fmTransferRoomOfferOut(Number(g('fmTrPlayer')), Number(g('fmTrAsk')), Number(g('fmTrInst')), Number(g('fmTrSell')));
  if (typeof toast === 'function') toast(res.ok ? ('Получено предложений: ' + res.offers.length) : res.msg);
  if (typeof render === 'function') render();
}

function fmAcceptTrUI(id) {
  const res = fmAcceptTransferRoomOffer(id);
  if (typeof toast === 'function') toast(res.msg);
  if (typeof render === 'function') render();
}

function fmRejectTrUI(id) {
  fmRejectTransferRoomOffer(id);
  if (typeof toast === 'function') toast('Предложение отклонено');
  if (typeof render === 'function') render();
}

function fmSetPlannerHorizon(h) {
  const fm = ensureFmState();
  if (!fm) return;
  fm.planner.horizon = Number(h) || 0;
  if (typeof render === 'function') render();
}

function fmOpenSearchModal(qArg) {
  const inp = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('fmGlobalSearchInput') : null;
  const q = qArg != null ? String(qArg) : (inp ? inp.value : '');
  const res = fmGlobalSearch(q);
  const body =
    '<div class="row" style="margin-bottom:10px">' +
      '<input id="fmModalSearchInp" style="flex:1" placeholder="Клуб, игрок или лига (напр. Темза, Шатов, РПЛ, АПЛ)..." value="' + _fmEsc(q) + '" onkeydown="if(event.keyCode===13)fmOpenSearchModal(this.value)">' +
      '<button class="primary" onclick="fmOpenSearchModal(document.getElementById(\'fmModalSearchInp\').value)">Найти</button>' +
    '</div>' +
    (!q.trim() ? '<p class="muted">Введите минимум 1 символ для мгновенного поиска по 526 клубам, 13 078 игрокам и 29 лигам.</p>' : (
      '<h3>Лиги (' + res.leagues.length + ')</h3>' +
      (res.leagues.length ? res.leagues.map(l => '<div class="row line"><span>' + _fmEsc(l.name) + '</span>' + btn('Открыть', 'D.close();view=' + l.i + ';go(4)') + '</div>').join('') : '<small>Нет совпадений</small>') +
      '<h3 style="margin-top:12px">Клубы (' + res.clubs.length + ')</h3>' +
      (res.clubs.length ? res.clubs.map(c => '<div class="row line"><span>' + _fmEsc(c.name) + ' <small>' + _fmEsc(L[c.league] || '') + ' · сила ' + c.power + '</small></span>' + btn('Таблица', 'D.close();view=' + c.league + ';go(4)') + '</div>').join('') : '<small>Нет совпадений</small>') +
      '<h3 style="margin-top:12px">Игроки (' + res.players.length + ')</h3>' +
      (res.players.length ? res.players.map(p => '<div class="row line"><span><span class="chip">' + p.p.toUpperCase() + '</span> ' + _fmEsc(p.n) + ' <small>' + _fmEsc(p.clubName) + ' · ' + p.age + ' л. · ' + p.r + '</small></span>' + btn('Профиль', 'D.close();playerModal(' + p.clubId + ',' + p.uid + ')') + '</div>').join('') : '<small>Нет совпадений</small>')
    ));
  if (typeof modal === 'function') modal('Глобальный поиск FM27', body);
}

function fmTopBarHtml() {
  const fm = ensureFmState();
  const isPro = fm && fm.theme === 'pro';
  return '<div class="fm-topbar">' +
    '<div class="fm-search-wrap">' +
      '<input id="fmGlobalSearchInput" class="fm-search-inp" placeholder="🔍 Поиск клуба, игрока, лиги..." onkeydown="if(event.keyCode===13)fmOpenSearchModal(this.value)">' +
      '<button class="mini-btn" onclick="fmOpenSearchModal()">Найти</button>' +
    '</div>' +
    '<div class="fm-topbar-actions">' +
      (page !== 15 ? '<button class="mini-btn fm-accent-btn" onclick="go(15)">⚡ FM27 Портал</button>' : '') +
      '<button class="mini-btn" onclick="fmToggleTheme()">' + (isPro ? '🎨 Классика' : '🎨 FM Pro Dark') + '</button>' +
    '</div>' +
  '</div>';
}

function fmPitchSvg(formation, roles) {
  const coords = {
    '4-3-3': [[12,50],[30,15],[26,38],[26,62],[30,85],[48,50],[55,28],[55,72],[78,18],[78,82],[86,50]],
    '4-2-3-1': [[12,50],[30,15],[26,38],[26,62],[30,85],[46,36],[46,64],[66,50],[68,18],[68,82],[86,50]],
    '3-4-2-1': [[12,50],[27,25],[25,50],[27,75],[50,15],[48,38],[48,62],[50,85],[70,32],[70,68],[86,50]],
    '4-4-2': [[12,50],[30,15],[26,38],[26,62],[30,85],[54,16],[52,39],[52,61],[54,84],[82,36],[82,64]],
    '3-5-2': [[12,50],[27,24],[25,50],[27,76],[52,14],[46,50],[56,33],[56,67],[52,86],[82,36],[82,64]],
    '5-3-2': [[12,50],[34,12],[26,32],[24,50],[26,68],[34,88],[54,30],[50,50],[54,70],[82,36],[82,64]]
  };
  const pts = coords[formation] || coords['4-3-3'];
  const dutyColor = d => d === 'Атака' ? '#ff7b72' : d === 'Поддержка' ? '#bcfa64' : '#58a6ff';
  const nodes = pts.map(([x, y], idx) => {
    const r = roles[idx] || FM_DEFAULT_ROLES[idx];
    const col = dutyColor(r.duty);
    return '<g transform="translate(' + (x * 4.2) + ',' + (y * 2.4) + ')">' +
      '<circle r="13" fill="' + col + '" stroke="#08131d" stroke-width="2"/>' +
      '<text y="4" text-anchor="middle" font-size="9" font-weight="700" fill="#08131d">' + _fmEsc(r.label) + '</text>' +
      '<text y="23" text-anchor="middle" font-size="8.5" fill="#e6f2fa">' + _fmEsc(r.role.slice(0, 12)) + '</text>' +
    '</g>';
  }).join('');
  return '<svg viewBox="0 0 420 240" class="fm-pitch-svg">' +
    '<rect x="4" y="4" width="412" height="232" rx="10" fill="#113825" stroke="#2d6e4e" stroke-width="2"/>' +
    '<line x1="210" y1="4" x2="210" y2="236" stroke="#2d6e4e" stroke-width="1.5"/>' +
    '<circle cx="210" cy="120" r="32" fill="none" stroke="#2d6e4e" stroke-width="1.5"/>' +
    '<rect x="4" y="64" width="52" height="112" fill="none" stroke="#2d6e4e" stroke-width="1.5"/>' +
    '<rect x="364" y="64" width="52" height="112" fill="none" stroke="#2d6e4e" stroke-width="1.5"/>' +
    nodes +
  '</svg>';
}

function fmPortalView() {
  const fm = ensureFmState();
  const c = mine();
  const mod = fmMatchModifiers(s.id, null);
  const dh = fmDataHub(s.id);
  const med = fmMedicalReport(s.id);
  const injCnt = med.filter(x => x.p.inj > 0).length;
  const highRisk = med.filter(x => x.p.inj === 0 && x.risk >= 52).length;
  const fin = fmFinanceProjection();
  const vis = fmClubVisionReport();

  const nextTile = dh && dh.nextOpp
    ? '<div class="fm-tile"><h3>⚽ Следующий матч</h3>' +
      '<b>' + _fmEsc(dh.nextOpp.name) + '</b> <small>' + (dh.nextOpp.home ? 'Дома' : 'В гостях') + ' · Сила ' + dh.nextOpp.power + '</small>' +
      '<p class="mini">Угроза: ' + _fmEsc(dh.nextOpp.topScorer) + '<br>Уязвимость: ' + _fmEsc(dh.nextOpp.weakZone) + '</p>' +
      '<small class="green">' + _fmEsc(dh.nextOpp.counterTip) + '</small>' +
      '<div class="row" style="margin-top:8px">' + btn('Тактика 2.0', "fmSetTab('tactics')") + btn('Дата-Хаб', "fmSetTab('datahub')") + '</div></div>'
    : '<div class="fm-tile"><h3>⚽ Календарь</h3><p class="mini">Свободный тур или сезон завершён.</p>' + btn('Календарь', 'go(13)') + '</div>';

  const tacTile = '<div class="fm-tile"><h3>📋 Тактика 2.0 (Двухфазная)</h3>' +
    '<b>Владение: ' + _fmEsc(fm.tactics.inPoss.formation) + ' · ' + _fmEsc(fm.tactics.inPoss.mentality) + '</b>' +
    '<small>Без мяча: ' + _fmEsc(fm.tactics.outPoss.shape) + ' · ' + _fmEsc(fm.tactics.outPoss.pressing) + '</small>' +
    '<div class="fm-chips">' +
      '<span class="chip">АТК ' + (mod.att >= 0 ? '+' : '') + mod.att + '</span>' +
      '<span class="chip">ЦНТ ' + (mod.mid >= 0 ? '+' : '') + mod.mid + '</span>' +
      '<span class="chip">ОБР ' + (mod.def >= 0 ? '+' : '') + mod.def + '</span>' +
      '<span class="chip">СТД +' + mod.setPiece + '</span>' +
    '</div>' +
    '<div class="row" style="margin-top:8px"><select onchange="fmSetShout(this.value)">' +
      FM_SHOUTS.map(sh => '<option value="' + _fmEsc(sh) + '"' + (fm.shout.active === sh ? ' selected' : '') + '>Выкрик: ' + _fmEsc(sh) + '</option>').join('') +
    '</select></div></div>';

  const dynTile = '<div class="fm-tile"><h3>🤝 Динамика раздевалки</h3>' +
    '<small>Сыгранность: <b>' + fm.dynamics.cohesion + '%</b></small>' + bar(fm.dynamics.cohesion) +
    '<small style="margin-top:6px">Атмосфера: <b>' + fm.dynamics.atmosphere + '%</b> · Поддержка: <b>' + fm.dynamics.support + '%</b></small>' + bar(fm.dynamics.atmosphere) +
    '<div class="row" style="margin-top:10px">' + btn('Собрание', "fmRunMeetingUI('big_match')") + btn('Наставничество (' + fm.mentoring.length + ')', "fmSetTab('dynamics')") + '</div></div>';

  const medTile = '<div class="fm-tile"><h3>🏥 Медцентр</h3>' +
    '<p class="mini">Травмировано: <b class="' + (injCnt ? 'red' : 'green') + '">' + injCnt + '</b> · Высокий риск: <b class="' + (highRisk ? 'red' : 'green') + '">' + highRisk + '</b></p>' +
    (med[0] ? '<small>Внимание: ' + _fmEsc(med[0].p.n) + ' (свежесть ' + med[0].fit + '%, риск ' + med[0].risk + '%)</small>' : '') +
    '<div class="row" style="margin-top:10px">' + btn('Открыть Медцентр', "fmSetTab('medical')") + '</div></div>';

  const finTile = '<div class="fm-tile"><h3>💰 Финансы и FFP</h3>' +
    '<p class="mini">Баланс: <b>' + fmt(s.cash) + '</b> · За тур: <b class="' + (fin.netPerRound >= 0 ? 'green' : 'red') + '">' + (fin.netPerRound >= 0 ? '+' : '') + fin.netPerRound + ' млн</b></p>' +
    '<small>Прогноз через 12 туров: ' + fin.proj12.toFixed(1) + ' млн € · FFP: ' + _fmEsc(fin.ffp.text || fin.ffp.level) + '</small>' +
    '<div class="row" style="margin-top:10px">' + btn('Видение и Финансы', "fmSetTab('vision')") + '</div></div>';

  const recTile = '<div class="fm-tile"><h3>🔎 Скаутинг и TransferRoom</h3>' +
    '<p class="mini">Фокусов: <b>' + fm.recruitment.focuses.length + '/4</b> · Предложений TR: <b>' + fm.transferRoom.offers.length + '</b> · Рассрочек: <b>' + fm.transferRoom.installments.length + '</b></p>' +
    '<div class="row" style="margin-top:10px">' + btn('TransferRoom и Планировщик', "fmSetTab('scouting')") + '</div></div>';

  const visTile = '<div class="fm-tile"><h3>🎯 Видение клуба и Болельщики</h3>' +
    vis.goals.slice(0, 3).map(g => '<div class="mini" style="margin:4px 0"><span class="' + (g.ok ? 'green' : 'red') + '">●</span> ' + _fmEsc(g.title) + ' — <small style="display:inline">' + _fmEsc(g.status) + '</small></div>').join('') +
    '<div class="row" style="margin-top:8px">' + btn('Все цели', "fmSetTab('vision')") + btn('Кабинет владельца', 'go(0)') + '</div></div>';

  return '<div class="fm-portal-grid">' + nextTile + tacTile + dynTile + medTile + finTile + recTile + visTile + '</div>' +
    box('Положение в лиге (' + _fmEsc(L[league(s.id)]) + ')', leagueTable(league(s.id), true));
}

function fmTacticsView() {
  const fm = ensureFmState();
  const c = mine();
  const ip = fm.tactics.inPoss;
  const op = fm.tactics.outPoss;
  const mod = fmMatchModifiers(s.id, null);

  const sel = (opts, cur, fn) => '<select onchange="' + fn + '">' +
    opts.map(o => '<option value="' + _fmEsc(o) + '"' + (o === cur ? ' selected' : '') + '>' + _fmEsc(o) + '</option>').join('') + '</select>';

  const phaseIn = box('Фаза 1: Владение мячом (In Possession)',
    row('Схема при владении', sel(FM_FORMATIONS_IN, ip.formation, "fmSetTactic('inPoss','formation',this.value)")) +
    row('Менталитет', sel(FM_MENTALITIES, ip.mentality, "fmSetTactic('inPoss','mentality',this.value)")) +
    row('Стиль передач', sel(FM_PASSING, ip.passing, "fmSetTactic('inPoss','passing',this.value)")) +
    row('Темп игры', sel(FM_TEMPO, ip.tempo, "fmSetTactic('inPoss','tempo',this.value)")) +
    row('Ширина атаки', sel(FM_WIDTH, ip.width, "fmSetTactic('inPoss','width',this.value)")) +
    row('Свобода действий', sel(FM_CREATIVE, ip.creative, "fmSetTactic('inPoss','creative',this.value)"))
  );

  const phaseOut = box('Фаза 2: Без мяча (Out of Possession)',
    row('Оборонительный блок', sel(FM_SHAPES_OUT, op.shape, "fmSetTactic('outPoss','shape',this.value)")) +
    row('Линия прессинга', sel(FM_LINES, op.line, "fmSetTactic('outPoss','line',this.value)")) +
    row('Интенсивность отбора', sel(FM_PRESSING, op.pressing, "fmSetTactic('outPoss','pressing',this.value)")) +
    row('Жёсткость стыков', sel(FM_TACKLING, op.tackling, "fmSetTactic('outPoss','tackling',this.value)")) +
    row('Офсайдная ловушка', btn(op.offsideTrap ? '✓ Включена' : 'Выключена', "fmSetTactic('outPoss','offsideTrap',!" + (op.offsideTrap ? 'true' : 'false') + ")"))
  );

  const pitchBox = box('Тактическое поле и эффект в симуляции',
    fmPitchSvg(ip.formation, fm.tactics.roles) +
    '<div class="fm-chips" style="margin-top:8px">' +
      '<span class="chip">Атака: <b>' + (mod.att >= 0 ? '+' : '') + mod.att + '</b></span>' +
      '<span class="chip">Центр: <b>' + (mod.mid >= 0 ? '+' : '') + mod.mid + '</b></span>' +
      '<span class="chip">Оборона: <b>' + (mod.def >= 0 ? '+' : '') + mod.def + '</b></span>' +
      '<span class="chip">Стандарты: <b>+' + mod.setPiece + '</b></span>' +
      '<span class="chip">Усталость: <b>×' + mod.fatigueMult + '</b></span>' +
      '<span class="chip">Карточки: <b>×' + mod.cardMult + '</b></span>' +
      '<span class="chip">xG-множитель: <b>×' + mod.xgMult + '</b></span>' +
    '</div>'
  );

  const rolesTbl = box('Роли и задания игроков стартового XI',
    tbl('Слот|Поз.|Тактическая роль|Задание', fm.tactics.roles.map((r, idx) => {
      const roleOpts = FM_ROLES_BY_POS[r.pos] || FM_ROLES_BY_POS['п'];
      return '<tr><td><b>' + _fmEsc(r.label) + '</b></td><td>' + r.pos.toUpperCase() + '</td>' +
        '<td>' + sel(roleOpts, r.role, 'fmSetRole(' + idx + ',\'role\',this.value)') + '</td>' +
        '<td>' + sel(FM_DUTIES, r.duty, 'fmSetRole(' + idx + ',\'duty\',this.value)') + '</td></tr>';
    }).join(''))
  );

  const outfield = c.players.filter(p => p.p !== 'в').sort((a, b) => b.r - a.r);
  const takerSel = (kind) => '<select onchange="fmSetTaker(\'' + kind + '\',this.value)"><option value="">Авто (лучший)</option>' +
    outfield.map(p => '<option value="' + p.uid + '"' + (fm.setPieces.takers[kind] === p.uid ? ' selected' : '') + '>' + _fmEsc(p.n) + ' (' + p.r + ')</option>').join('') + '</select>';

  const setPieceBox = box('Конструктор стандартов',
    row('Розыгрыш угловых', sel(FM_CORNERS, fm.setPieces.corner, "fmSetSetPiece('corner',this.value)")) +
    row('Штрафные удары', sel(FM_FREEKICKS, fm.setPieces.freeKick, "fmSetSetPiece('freeKick',this.value)")) +
    row('Опека при стандартах', sel(FM_MARKING, fm.setPieces.marking, "fmSetSetPiece('marking',this.value)")) +
    row('Пенальтист', takerSel('pen')) +
    row('Исполнитель штрафных', takerSel('fk')) +
    row('Исполнитель угловых', takerSel('corner'))
  );

  const oppShoutBox = box('Инструкции по сопернику и Выкрики с бровки',
    row('Плотная опека бомбардира соперника', btn(fm.oppInst.tightScorer ? '✓ Активно' : 'Выкл', "fmToggleOpp('tightScorer')")) +
    row('Жёсткий отбор против плеймейкера', btn(fm.oppInst.hardPlaymaker ? '✓ Активно' : 'Выкл', "fmToggleOpp('hardPlaymaker')")) +
    row('Закрывать сильную ногу лидеров', btn(fm.oppInst.weakerFoot ? '✓ Активно' : 'Выкл', "fmToggleOpp('weakerFoot')")) +
    row('Прессинговать вратаря соперника', btn(fm.oppInst.pressGk ? '✓ Активно' : 'Выкл', "fmToggleOpp('pressGk')")) +
    '<h3 style="margin-top:12px">Выкрик с бровки на ближайший матч</h3>' +
    '<div class="fm-chips" style="margin-top:6px">' +
      FM_SHOUTS.map(sh => '<button class="mini-btn ' + (fm.shout.active === sh ? 'primary' : '') + '" onclick="fmSetShout(\'' + _fmEsc(sh) + '\')">' + _fmEsc(sh) + '</button>').join('') +
    '</div>'
  );

  return pitchBox + grid(phaseIn, phaseOut) + grid(setPieceBox, oppShoutBox) + rolesTbl;
}

function fmDynamicsView() {
  const fm = ensureFmState();
  const c = mine();
  const dyn = fm.dynamics;
  const hier = fmHierarchy(s.id);
  const pt = fmPlayingTimeReport(s.id);

  const meters = '<div class="stats">' +
    card('Сыгранность', dyn.cohesion + '%', bar(dyn.cohesion)) +
    card('Атмосфера', dyn.atmosphere + '%', bar(dyn.atmosphere)) +
    card('Поддержка тренера', dyn.support + '%', bar(dyn.support)) +
    card('Групп наставничества', fm.mentoring.length + ' / 3', 'Передача менталки молодёжи') +
  '</div>';

  const meetingBox = box('Командное собрание в раздевалке',
    '<p class="mini">Собрание повышает атмосферу, сыгранность и мораль состава (раз в неделю).</p>' +
    '<div class="fm-chips">' +
      btn('🔥 Настрой на важный матч', "fmRunMeetingUI('big_match')") +
      btn('🛡 Разбор спада', "fmRunMeetingUI('slump')") +
      btn('🏆 Борьба за цели', "fmRunMeetingUI('title')") +
      btn('👏 Похвалить команду', "fmRunMeetingUI('praise')") +
    '</div>' +
    (dyn.meetingLog.length ? '<div style="margin-top:10px">' + dyn.meetingLog.slice(0, 4).map(l => '<div class="line mini">' + _fmEsc(l) + '</div>').join('') + '</div>' : '')
  );

  const hierBox = box('Иерархия раздевалки и социальные группы',
    row('👑 Лидеры команды (' + hier.leaders.length + ')', hier.leaders.map(x => _fmEsc(x.p.n)).join(', ') || '—') +
    row('⭐ Влиятельные игроки (' + hier.influential.length + ')', hier.influential.map(x => _fmEsc(x.p.n)).join(', ') || '—') +
    row('👥 Основная группа (' + hier.core.length + ')', hier.core.slice(0, 8).map(x => _fmEsc(x.p.n)).join(', ') + (hier.core.length > 8 ? '…' : '')) +
    row('🌱 Новички и молодёжь (' + hier.newcomers.length + ')', hier.newcomers.slice(0, 8).map(x => _fmEsc(x.p.n)).join(', ') || '—')
  );

  const vets = c.players.filter(p => p.age >= 26).sort((a, b) => b.r - a.r);
  const kids = c.players.filter(p => p.age <= 22).sort((a, b) => b.r - a.r);
  const mentorBox = box('Наставничество (Mentoring)',
    '<p class="mini">Ветераны (26+) еженедельно передают молодым игрокам (≤22) лидерство, самообладание, игру в больших матчах и профессионализм.</p>' +
    (vets.length && kids.length ? '<div class="row wrap" style="margin-bottom:10px">' +
      '<select id="fmMentorSel">' + vets.map(p => '<option value="' + p.uid + '">Наставник: ' + _fmEsc(p.n) + ' (' + p.age + ' л., ' + p.r + ')</option>').join('') + '</select>' +
      '<select id="fmMenteeSel">' + kids.map(p => '<option value="' + p.uid + '">Ученик: ' + _fmEsc(p.n) + ' (' + p.age + ' л., ' + p.r + ')</option>').join('') + '</select>' +
      btn('+ Создать группу', 'fmCreateMentorUI()', fm.mentoring.length >= 3) +
    '</div>' : '<small>Нужен хотя бы один ветеран (26+) и молодой игрок (≤22).</small>') +
    (fm.mentoring.length ? fm.mentoring.map(g => {
      const m = c.players.find(p => p.uid === g.mentorUid);
      const ks = g.menteeUids.map(u => c.players.find(p => p.uid === u)).filter(Boolean);
      return row('<b>' + _fmEsc(g.name) + '</b><small>Наставник: ' + _fmEsc(m ? m.n : '—') + ' → ' + ks.map(x => _fmEsc(x.n)).join(', ') + ' · недель: ' + g.weeks + ' · передано очков: +' + g.gains + '</small>',
        btn('Удалить', 'fmDeleteMentoringGroup(' + g.id + ');render()'));
    }).join('') : '<small class="muted">Активных групп наставничества пока нет.</small>')
  );

  const ptBox = box('Ожидания игрового времени',
    tbl('Игрок|Статус роли|Ожидание|Факт|Минуты|Настроение', pt.slice(0, 18).map(x =>
      '<tr><td><a href="#" onclick="event.preventDefault();playerModal(' + s.id + ',' + x.p.uid + ')">' + _fmEsc(x.p.n) + '</a></td>' +
      '<td>' + _fmEsc(x.tier) + '</td><td>' + x.expPct + '%</td><td>' + x.actualPct + '%</td><td>' + x.mins + '</td>' +
      '<td class="' + x.cls + '"><b>' + _fmEsc(x.status) + '</b></td></tr>'
    ).join(''))
  );

  return meters + grid(meetingBox, hierBox) + mentorBox + ptBox;
}

function fmScoutingView() {
  const fm = ensureFmState();
  const c = mine();
  const focuses = fm.recruitment.focuses;
  const activeFoc = focuses.find(f => f.id === fmActiveFocusId) || focuses[0] || null;
  const matches = activeFoc ? fmRunRecruitmentFocus(activeFoc) : [];

  const focBar = '<div class="fm-chips" style="margin-bottom:8px">' +
    focuses.map(f => '<button class="mini-btn ' + (activeFoc && activeFoc.id === f.id ? 'primary' : '') + '" onclick="fmActiveFocusId=' + f.id + ';render()">' + _fmEsc(f.name) + '</button> ' +
      '<button class="mini-btn" onclick="fmRemoveRecruitmentFocus(' + f.id + ');render()">×</button>').join(' ') +
  '</div>';

  const newFocusForm = '<div class="row wrap" style="margin-top:8px;gap:6px">' +
    '<input id="fmFocName" placeholder="Название фокуса" style="width:150px">' +
    '<select id="fmFocPos"><option value="">Любая поз.</option><option value="в">Вратарь</option><option value="з">Защитник</option><option value="п">Полузащитник</option><option value="н">Нападающий</option></select>' +
    '<input id="fmFocMinAge" type="number" value="16" style="width:65px" title="Мин. возраст">' +
    '<input id="fmFocMaxAge" type="number" value="23" style="width:65px" title="Макс. возраст">' +
    '<input id="fmFocMinR" type="number" value="68" style="width:65px" title="Мин. сила">' +
    '<input id="fmFocMinPot" type="number" value="78" style="width:65px" title="Мин. потенциал">' +
    '<input id="fmFocMaxFee" type="number" value="18" style="width:70px" title="Макс. цена млн €">' +
    '<select id="fmFocReg"><option value="all">Весь мир</option><option value="russia">Россия</option><option value="top5">Топ-5 Европы</option><option value="americas">Америки</option></select>' +
    btn('+ Добавить фокус', 'fmAddFocusUI()', focuses.length >= 4) +
  '</div>';

  const focBox = box('Фокусы скаутинга (' + focuses.length + '/4 — поиск по 13 078 игрокам)',
    focBar + newFocusForm +
    (activeFoc ? '<div style="margin-top:10px">' + tbl('Игрок|Клуб|Возр.|Сила|Пот.|Цена|Индекс', matches.slice(0, 15).map(m =>
      '<tr><td><span class="chip">' + m.p.p.toUpperCase() + '</span> <a href="#" onclick="event.preventDefault();playerModal(' + m.c.i + ',' + m.p.uid + ')">' + _fmEsc(m.p.n) + '</a></td>' +
      '<td>' + _fmEsc(m.c.name) + '</td><td>' + m.p.age + '</td><td><b>' + m.p.r + '</b></td><td class="green">' + m.pot + '</td>' +
      '<td>' + m.fee.toFixed(1) + ' млн</td><td><b>' + m.scoutScore + '</b></td></tr>'
    ).join('')) + '</div>' : '<small>Создайте фокус скаутинга.</small>')
  );

  // Squad Planner (3 seasons)
  const hz = fm.planner.horizon || 0;
  const plan = fmSquadPlanner(s.id, hz);
  const plannerBox = box('Планировщик состава (3 сезона)',
    '<div class="fm-chips" style="margin-bottom:8px">' +
      btn('Текущий сезон', 'fmSetPlannerHorizon(0)', hz === 0) +
      btn('+1 сезон', 'fmSetPlannerHorizon(1)', hz === 1) +
      btn('+2 сезона', 'fmSetPlannerHorizon(2)', hz === 2) +
    '</div>' +
    tbl('Позиция|Глубина|Игроки (прогноз силы / возраст)|Статус', plan.map(sl =>
      '<tr><td><b>' + _fmEsc(sl.label) + '</b></td><td>' + sl.players.length + ' / ' + sl.target + '</td>' +
      '<td style="white-space:normal">' + (sl.players.map(x => _fmEsc(x.p.n) + ' (' + x.projR + ', ' + x.projAge + ' л.' + (x.expiring ? ' ⚠контр.' : '') + ')').join(', ') || '<span class="red">Пусто</span>') + '</td>' +
      '<td class="' + (sl.warning === 'Укомплектовано' ? 'green' : 'red') + '">' + _fmEsc(sl.warning) + '</td></tr>'
    ).join(''))
  );

  // TransferRoom
  const sellable = c.players.filter(p => typeof canSell !== 'function' || canSell(c, p)).sort((a, b) => b.r - a.r);
  const trBox = box('TransferRoom — Предложить клубам и Посредники',
    '<div class="row wrap" style="gap:6px;margin-bottom:10px">' +
      '<select id="fmTrPlayer">' + sellable.map(p => '<option value="' + p.uid + '">' + _fmEsc(p.n) + ' (' + p.r + ', ~' + (typeof price === 'function' ? price(p).toFixed(1) : '5.0') + ' млн)</option>').join('') + '</select>' +
      '<input id="fmTrAsk" type="number" step="0.5" placeholder="Цена млн €" style="width:110px">' +
      '<select id="fmTrInst"><option value="0">Без рассрочки</option><option value="25">Рассрочка 25%</option><option value="40">Рассрочка 40%</option></select>' +
      '<select id="fmTrSell"><option value="0">0% перепродажи</option><option value="10">10% перепродажи</option><option value="20">20% перепродажи</option></select>' +
      btn('Предложить в TransferRoom', 'fmOfferOutUI()', !sellable.length) +
    '</div>' +
    (fm.transferRoom.offers.length ? fm.transferRoom.offers.map(o =>
      row('<b>' + _fmEsc(o.playerName) + ' → ' + _fmEsc(o.buyerName) + '</b><small>Всего: ' + o.total.toFixed(2) + ' млн € (сразу ' + o.upfront.toFixed(2) + (o.deferred > 0 ? ', рассрочка ' + o.deferred.toFixed(2) + ' за ' + o.rounds + ' т.' : '') + (o.sellOn > 0 ? ', ' + o.sellOn + '% перепродажи' : '') + ')</small>',
        btn('Принять', 'fmAcceptTrUI(' + o.id + ')') + ' ' + btn('Отклонить', 'fmRejectTrUI(' + o.id + ')'))
    ).join('') : '<small class="muted">Активных предложений в TransferRoom нет. Выберите игрока выше, чтобы разослать запрос клубам.</small>') +
    (fm.transferRoom.installments.length ? '<h3 style="margin-top:12px">Активные рассрочки</h3>' +
      fm.transferRoom.installments.map(i => '<div class="line mini">' + _fmEsc(i.label) + ': +' + i.perRound.toFixed(2) + ' млн €/тур (осталось туров: ' + i.left + ')</div>').join('') : '')
  );

  return focBox + trBox + plannerBox;
}

function fmDataHubView() {
  const dh = fmDataHub(s.id);
  if (!dh) return '<p>Нет данных</p>';
  const kpis = '<div class="stats">' +
    card('Голы / xG', dh.f + ' / ' + dh.xgf, 'Реализация: ' + (dh.xgDiff >= 0 ? '+' : '') + dh.xgDiff) +
    card('Пропущено / xGA', dh.a + ' / ' + dh.xga, 'Защита vs xGA: ' + (dh.xgaDiff >= 0 ? '+' : '') + dh.xgaDiff) +
    card('Удары / матч', String(dh.shotsPerGame), 'Сухих матчей: ' + dh.cs) +
    card('Среднее владение', dh.possAvg + '%', 'Сыграно матчей: ' + dh.played) +
  '</div>';

  const sw = grid(
    box('Сильные стороны команды', dh.strengths.map(x => '<div class="line green">✓ ' + _fmEsc(x) + '</div>').join('')),
    box('Зоны для улучшения', dh.weaknesses.map(x => '<div class="line red">⚠ ' + _fmEsc(x) + '</div>').join(''))
  );

  const opp = dh.nextOpp ? box('Отчёт аналитиков по следующему сопернику: ' + _fmEsc(dh.nextOpp.name),
    row('Место проведения', dh.nextOpp.home ? 'Домашний матч' : 'Выездной матч') +
    row('Сила состава соперника', String(dh.nextOpp.power)) +
    row('Главная угроза', _fmEsc(dh.nextOpp.topScorer)) +
    row('Уязвимая зона', _fmEsc(dh.nextOpp.weakZone)) +
    row('Рекомендация штаба', '<span class="green">' + _fmEsc(dh.nextOpp.counterTip) + '</span>')
  ) : box('Следующий соперник', '<p class="muted">Нет назначенного матча в текущем туре.</p>');

  return kpis + sw + opp;
}

function fmMedicalView() {
  const rep = fmMedicalReport(s.id);
  const injured = rep.filter(x => x.p.inj > 0);
  const rehabBox = box('Реабилитация и лазарет (' + injured.length + ')',
    injured.length
      ? injured.map(x => row('<b>' + _fmEsc(x.p.n) + '</b><small>Осталось туров до возвращения: ' + x.p.inj + ' · Травматичность: ' + x.prone + '</small>', btn('Профиль', 'playerModal(' + s.id + ',' + x.p.uid + ')'))).join('')
      : '<p class="green">Лазарет пуст — все игроки доступны к матчу.</p>'
  );

  const riskBox = box('Монитор риска травм и нагрузки (Sports Science)',
    tbl('Игрок|Свежесть|Нагрузка|Травм.|Риск|Действия', rep.map(x =>
      '<tr><td><a href="#" onclick="event.preventDefault();playerModal(' + s.id + ',' + x.p.uid + ')">' + _fmEsc(x.p.n) + '</a></td>' +
      '<td>' + x.fit + '%</td><td>' + x.loadPct + '%</td><td>' + x.prone + '</td>' +
      '<td class="' + x.cls + '"><b>' + _fmEsc(x.level) + ' (' + x.risk + '%)</b></td>' +
      '<td>' + btn('Отдых 2 дн.', 'fmRestUI(' + x.p.uid + ',2)', x.restedRecently || x.p.inj > 0) + ' ' +
      btn(x.lightMode ? '✓ Лёгкий' : 'Лёгкий', 'fmLightUI(' + x.p.uid + ')') + '</td></tr>'
    ).join(''))
  );

  return rehabBox + riskBox;
}

function fmVisionFinanceView() {
  const vis = fmClubVisionReport();
  const fin = fmFinanceProjection();

  const visBox = box('Видение клуба (5-летний стратегический план)',
    vis.goals.map(g => row('<b>' + _fmEsc(g.title) + '</b><small>' + _fmEsc(g.horizon) + '</small>', '<span class="' + (g.ok ? 'green' : 'red') + '">' + _fmEsc(g.status) + '</span>')).join('')
  );

  const supBox = box('Профиль групп болельщиков',
    vis.supporters.map(g =>
      '<div class="line"><div class="row"><span><b>' + _fmEsc(g.name) + '</b> (' + g.share + '%)<small>Фактор: ' + _fmEsc(g.driver) + '</small></span><strong>' + g.mood + '%</strong></div>' + bar(g.mood) + '</div>'
    ).join('')
  );

  const finBox = fin ? box('Детальные финансы и прогноз FFP (за тур)',
    grid(
      '<h3>Доходы: +' + fin.income.total.toFixed(2) + ' млн €/тур</h3>' +
      row('ТВ-права', '+' + fin.income.tv.toFixed(2) + ' млн') +
      row('Спонсоры', '+' + fin.income.sponsor.toFixed(2) + ' млн') +
      row('Билеты (сред. за тур)', '+' + fin.income.tickets.toFixed(2) + ' млн') +
      row('Клубный квартал', '+' + fin.income.district.toFixed(2) + ' млн') +
      row('Трансферные рассрочки', '+' + fin.income.installments.toFixed(2) + ' млн'),
      '<h3>Расходы: -' + fin.expense.total.toFixed(2) + ' млн €/тур</h3>' +
      row('Зарплаты игроков', '-' + fin.expense.players.toFixed(2) + ' млн') +
      row('Штаб и главный тренер', '-' + fin.expense.staff.toFixed(2) + ' млн') +
      row('Стадион, база и академия', '-' + fin.expense.infra.toFixed(2) + ' млн') +
      row('<b>Чистый поток / тур</b>', '<b class="' + (fin.netPerRound >= 0 ? 'green' : 'red') + '">' + (fin.netPerRound >= 0 ? '+' : '') + fin.netPerRound.toFixed(2) + ' млн</b>') +
      row('<b>Прогноз баланса (+12 туров)</b>', '<b>' + fin.proj12.toFixed(2) + ' млн €</b>')
    )
  ) : '';

  return grid(visBox, supBox) + finBox;
}

function fmHubPage() {
  const fm = ensureFmState();
  const subtabs = [
    ['portal', '⚡ Портал'],
    ['tactics', '📋 Тактика 2.0'],
    ['dynamics', '🤝 Динамика и Наставничество'],
    ['scouting', '🔎 Скаутинг и TransferRoom'],
    ['datahub', '📊 Дата-Хаб'],
    ['medical', '🏥 Медцентр'],
    ['vision', '🎯 Видение и Финансы'],
    ['staff', '👔 Обязанности персонала']
  ];
  const nav = '<div class="fm-subnav">' +
    subtabs.map(([id, label]) => '<button class="mini-btn ' + (fm.tab === id ? 'primary' : '') + '" onclick="fmSetTab(\'' + id + '\')">' + label + '</button>').join('') +
  '</div>';

  let body = '';
  if (fm.tab === 'tactics') body = fmTacticsView();
  else if (fm.tab === 'dynamics') body = fmDynamicsView();
  else if (fm.tab === 'scouting') body = fmScoutingView();
  else if (fm.tab === 'datahub') body = fmDataHubView();
  else if (fm.tab === 'medical') body = fmMedicalView();
  else if (fm.tab === 'vision') body = fmVisionFinanceView();
  else if (fm.tab === 'staff' && typeof fmStaffDelegationView === 'function') body = fmStaffDelegationView();
  else body = fmPortalView();

  return nav + body;
}
