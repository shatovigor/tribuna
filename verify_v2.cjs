const fs = require('fs');
const assert = require('assert');

const html = fs.readFileSync(process.argv[2] || 'Owner.html', 'utf8');
const dataMatch = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
assert(dataMatch, 'Missing data script');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
assert(scripts.length >= 1, 'Missing main script');
const source = scripts.join('\n');

const store = {};
global.localStorage = {
  getItem: k => store[k] || null,
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
const noop = () => {};
let ops = 0;
const ctx2d = new Proxy({}, {
  get: (_, prop) => {
    if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => ({ addColorStop: noop });
    return (...args) => { ops++; };
  }
});
const makeEl = (id = '') => ({
  id, innerHTML: '', textContent: '', value: '', className: '', style: {},
  width: 640, height: 360,
  getContext: () => ctx2d,
  showModal: noop, close: noop, focus: noop,
  querySelector: sel => { const k = sel.replace(/^#/, ''); if (!els.has(k)) els.set(k, makeEl(k)); return els.get(k); },
  querySelectorAll: () => [],
  addEventListener: noop,
  classList: { add: noop, remove: noop, toggle: noop }
});
const els = new Map();
global.document = {
  getElementById: id => { if (!els.has(id)) els.set(id, makeEl(id)); return els.get(id); },
  querySelector: sel => { const k = sel.replace(/^#/, ''); if (!els.has(k)) els.set(k, makeEl(k)); return els.get(k); },
  querySelectorAll: () => [],
  createElement: () => makeEl(),
  addEventListener: noop,
  body: makeEl('body')
};
els.set('data', { textContent: dataMatch[1] });
global.data = els.get('data');
global.window = { scrollTo: noop, addEventListener: noop };
global.location = { protocol: 'file:', href: 'file:///Owner.html' };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = noop;
global.cancelAnimationFrame = noop;
global.D = makeEl('D');
global.T = makeEl('T');
global.M = makeEl('M');
global.N = makeEl('N');
global.H = makeEl('H');
global.A = makeEl('A');
global.B = makeEl('B');
global.S = makeEl('S');
global.C = makeEl('C');

const testTail = [
  "assert.equal(hub.hidden,false);assert(!hasCareer);assert(!store[key]);assert(hub.innerHTML.includes('Начать за'));showInitialSquad();assert(D.innerHTML.includes('Игорь Шатов'));assert(D.innerHTML.includes('Иван Медведев'));assert(D.innerHTML.includes('saveAges'));choose();assert($('#clubPick').innerHTML.includes('Темза'));start(19);assert(hub.hidden&&hasCareer);enterHub();assert(hub.innerHTML.includes('Продолжить'));global.confirm=()=>false;start(0);assert.equal(s.id,19);resumeGame();global.confirm=()=>true;",
  "assert.deepEqual(mine().players.map(p=>p.age),defaultAges);assert.deepEqual(mine().players.map(p=>p.r),[89,84,90,89,88,83,85,84,87,79,76,91,89,88,86,85,84,83,82,76,77,79,88,87,86,75,92,82,91,89,88,85,83,81]);",
  "const oldAge=mine().players[0].age;const editedAge=oldAge===22?23:22;defaultAges.forEach((a,i)=>$('#age'+i).value=i?a:editedAge);saveAges({preventDefault:noop});assert.equal(mine().players[0].age,oldAge);assert.equal(JSON.parse(store[agesKey])[0],editedAge);start(19);assert.equal(mine().players[0].age,editedAge);startAges=defaultAges.slice();start(19);",
  "assert.equal(s.clubs.length, 526, 'Expected 526 clubs (372 original + 154 lower-division)');",
  "assert.equal(L.length, 29, 'Expected 29 leagues (20 original + 9 Top-8 lower divisions)');",
  "assert.equal(s.id, 19, 'Expected default club index 19 (Temza)');",
  "const shatov = mine().players.find(p => p.uid === 1926);",
  "assert(shatov && shatov.n === 'Игорь Шатов' && shatov.r === 92, 'Shatov invariant failed');",

  "// 1. Player Biographies, Age, Contracts, Focus & Set-Piece Roles",
  "assert.equal(shatov.age,19);assert(shatov.pot>92);assert.equal(shirt(0),20);assert.equal(shirt(19),35);assert.equal(potentialText(shatov),'Скрыт');assert(devPanel(shatov).includes('Текущие характеристики'));assert.equal(new Set(defaultAges.map((a,i)=>shirt(i))).size,34);",
  "assert(players(false).includes('№20 Иван Медведев'));assert(players(false).includes('№35 Егор Митин'));assert(players(true).includes('playerModal('));",
  "const bio = playerBio(shatov, 19);",
  "assert(bio.city.includes('Юрга') && bio.traits.length >= 2 && bio.career.length >= 2 && bio.bio.length > 40, 'Shatov bio failed');",
  "assert(shatov.contract >= s.year + 1 && shatov.focus === 'all', 'Player dynamic fields missing');",
  "setPlayerFocus(shatov.uid, 'pass'); assert.equal(shatov.focus, 'pass');",
  "ensureRoles(); assert(s.roles.cap && s.roles.pen && s.roles.fk && s.roles.ck, 'Tactical roles missing');",
  "playerModal(19, shatov.uid); const dlgHtml = D.innerHTML || els.get('dialog')?.innerHTML || ''; assert(dlgHtml.includes('Юрга') && dlgHtml.includes('Фокус тренировок'), 'playerModal missing bio/focus');",

  "assert.equal(leagueRun().length,5);assert.equal(forecast().length,5);const originalPrice=s.ticket;forecast(48);assert.equal(s.ticket,originalPrice);assert(weekDesk().includes('Календарь'));",
  "toggleWatch(1926);assert.equal(compareList().split('<th>').length,compareList().split('<td>').length);assert(compareList().includes('Скрыт'));assert.deepEqual(JSON.parse(store[key]).shortlist,[1926]);",
  "pickSponsor(3);pickSponsor(1);assert.equal(s.sponsor,3);assert.equal(sponsorAward(1),0);s.gradApps=[1,2];assert.equal(sponsorAward(10),7);s.gradApps=[];",
  "shatov.fit=75;planLoad(1);applyLoad();assert.equal(shatov.fit,83);applyLoad();assert.equal(shatov.fit,83);planLoad(2);applyLoad();assert.equal(shatov.playXP,35);assert.equal(shatov.fit,76);assert.equal(s.load,0);",
  "// 2. Grounded buildClubContext + Anti-Hallucination NPC + Delegation",
  "orderStudy(1926);const duration=shatov.watch;for(let n=0;n<100;n++)orderStudy(1926);assert.equal(shatov.watch,duration);assert.equal(JSON.parse(store[key]).clubs[19].players.find(x=>x.uid===1926).watch,duration);npcSel='staff:scout';giveJob();cancelJob({detail:2});giveJob();assert.equal(s.jobs[npcSel].uids.length,3);npcSel='p:19:1926';giveJob();assert.equal(s.jobs[npcSel].left,3);npcSel='coach';giveJob();",
  "advance();assert(!shatov.studied);assert(s.jobs.coach.result);assert(s.last && s.last.teams[0].bigChances !== undefined && s.last.teams[0].tackles !== undefined, 'Detailed v2.5 match stats present');",
  "const ctx = buildClubContext();",
  "assert(ctx.last_match.includes('ПОБЕДА') || ctx.last_match.includes('НИЧЬЯ') || ctx.last_match.includes('ПОРАЖЕНИЕ'), 'last_match must have explicit outcome');",
  "assert(ctx.squad_summary.includes('активных игроков'), 'squad_summary missing');",
  "const sdProf = getNpcProfile('staff:sd');",
  "const npcRes = localNpcReply(sdProf, 'Думаю нам стоит активно принять участие в трансферном рынке, у нас много игроков, аренда или трансфер выбирает директор');",
  "assert.equal(npcRes.action, 'delegate_transfers_manager', 'Expected delegate_transfers_manager action');",
  "assert(!npcRes.reply.toLowerCase().includes('поражение от'), 'NPC hallucinated defeat!');",
  "applyNpcEffect(sdProf, npcRes);",
  "assert.equal(s.delegation, 'manager', 'Delegation must switch to manager');",
  "console.log('NPC grounding & delegation OK:', npcRes.reply.slice(0, 90));",

  "// 3. Loans Out & Interactive Mechanics (Inbox, Press, Negotiations, Activity, Trial Day)",
  "const loanCand = mine().players.find(p => p.uid !== 1926);",
  "loanOutPlayer(loanCand.uid);",
  "assert(loanCand.loan && loanCand.loan.to !== s.id, 'Loan out failed');",
  "const ev = generateBetweenMatchEvent();",
  "assert(ev && ev.choices.length >= 2, 'Between-match event failed');",
  "resolveInboxEvent(ev.id, 0); assert(ev.resolved === true, 'Inbox resolve failed');",
  "openPressConference(); assert(pressState && pressState.questions.length >= 2); answerPress(0);",
  "openNegotiation('contract', 19, shatov.uid); assert(negState && negState.patience === 100);",
  "openClubActivity(); runClubActivity('talk', 0, 1, 4, 2, 0);",
  "openYouthTrialDay(); assert(trialPool.length === 5); signTrialist(0);",
  "console.log('Interactive mechanics OK: inbox, press, negotiation, club activity, youth trial day');",

  "// 4. In-Season International & Cup Matches visible by round 8 and round 16!",
  "npcSel='staff:doc';giveJob();npcSel='staff:comm';giveJob();npcSel='staff:acad';giveJob();npcSel='coach';",
  "while (s.week < 16) advance();assert(shatov.studied);assert.equal(potentialText(shatov),String(shatov.pot));for(const id of ['staff:doc','staff:comm','staff:acad','staff:scout'])assert(s.jobs[id].result);assert(s.jobs['p:19:1926'].result);",
  "const activeCups = s.cups.filter(c => c.stages.length > 0);",
  "assert(activeCups.length >= 8, 'Expected at least 8 cups with played stages by round 16, got ' + activeCups.length);",
  "const ucl = s.cups.find(c => c.id === 'ucl');",
  "assert(ucl && ucl.stats.matches > 0 && Object.keys(ucl.stats.scorers).length > 0, 'UCL stats/scorers missing by round 16');",
  "const euroNat = s.cups.find(c => c.id === 'euro_nat');",
  "assert(euroNat && euroNat.stages.flat().join(' ').includes('Россия'), 'Russia national team matches must be visible in-season');",
  "console.log('In-season international cups OK by round 16: active=' + activeCups.length + ', UCL matches=' + ucl.stats.matches + ', news=' + s.worldNews.length);",

  "// 5. Render all 13 UI pages + 4 stats subtabs + cup categories",
  "for (let p = 0; p < tabs.length; p++) { page = p; render(); }",
  "for (let st = 0; st < 5; st++) { statsSub = st; page = 11; render(); }",
  "for (const cat of ['all','euro','world','national','domestic']) { cupCat = cat; page = 5; render(); }",
  "console.log('All 14 UI pages, 5 stats subtabs, and 5 cup categories rendered cleanly.');",

  "// 6. Full season + Offseason progression + v1.1/v2.0 -> v2.1 migration",
  "const s1LeagueDraw = JSON.stringify(s.draw[league(s.id)]);",
  "const s1UclDraw = JSON.stringify(ucl.schedule);",
  "while (!s.done) advance();",
  "// Verify UEFA 2024/25+ 36-team single-table format for UCL, UEL, UECL",
  "assert.equal(ucl.format, 'uefa_league', 'UCL must use uefa_league single-table format');",
  "assert.equal(ucl.table.length, 36, 'UCL must have 36 teams in a single table');",
  "assert.equal(ucl.pots.length, 4, 'UCL must have 4 seeding pots');",
  "assert(ucl.table.every(t => t.n === 8), 'Every UCL club must play 8 League Phase matches');",
  "for (const id of ucl.participants) { const opps = ucl.opponents[id]; assert.equal(opps.length, 8); assert.equal(new Set(opps.map(o => o.opp)).size, 8, '8 unique opponents'); assert(!opps.some(o => o.opp === id), 'No self-match'); assert.equal(opps.filter(o => o.home).length, 4, '4 home matches'); }",
  "assert.equal(ucl.knockout.top8.length, 8, 'Top 8 direct to R16');",
  "assert.equal(ucl.knockout.playoffs.length, 8, '9-24 play 8 two-legged play-off ties');",
  "assert.equal(ucl.knockout.eliminated.length, 12, '25-36 eliminated');",
  "assert.equal(ucl.stages.length, 17, 'UCL 8 league + 2 PO + 2 R16 + 2 QF + 2 SF + 1 Final = 17 stages');",
  "assert.equal(ucl.stats.matches, 189, 'UCL total matches = 144 + 16 + 16 + 8 + 4 + 1 = 189');",
  "assert(ucl.done && ucl.win, 'UCL must finish with a winner');",
  "const uecl = s.cups.find(c => c.id === 'uecl');",
  "assert.equal(uecl.table.length, 36); assert.equal(uecl.leagueRounds, 6); assert.equal(uecl.stages.length, 15); assert.equal(uecl.stats.matches, 153);",
  "assert(s.past[0].awards.length>=6);const finalCash=s.cash;finish();assert.equal(s.cash,finalCash);assert.equal(s.paidAward,sponsorAward(rank()));assert.equal(forecast().length,0);assert(shatov.r>92&&shatov.r<=shatov.pot);",
  "assert(Number.isFinite(s.cash), 'Cash must stay finite');",
  "assert(s.hallOfFame.length >= 10, 'Hall of Fame should populate');",
  "const ageBefore = shatov.age; advance();",
  "assert.equal(s.year, 2025); assert.equal(shatov.age, ageBefore + 1);",
  "// Verify fresh randomized per-season draws (Season 2 differs from Season 1)",
  "const uclS2 = s.cups.find(c => c.id === 'ucl');",
  "assert(JSON.stringify(uclS2.schedule) !== s1UclDraw, 'Season 2 UCL draw must differ from Season 1');",
  "assert(JSON.stringify(s.draw[league(s.id)]) !== s1LeagueDraw, 'Season 2 domestic league draw must differ from Season 1');",
  "const oldSave = JSON.parse(store[key]);",
  "delete oldSave.shortlist;delete oldSave.gradApps;delete oldSave.load;delete oldSave.v21; delete oldSave.delegation; delete oldSave.inbox; delete oldSave.roles; delete oldSave.worldNews;",
  "s = oldSave; ensureV2();assert.deepEqual(s.shortlist,[]);assert.equal(s.load,0);assert(Array.isArray(s.gradApps));",
  "assert(s.v21 && s.delegation === 'owner' && Array.isArray(s.inbox) && s.roles.cap, 'v2.0 -> v2.1 migration failed');",

  "assert(PYRAMIDS.length === 8, 'Expected 8 country pyramids');",
  "assert.deepEqual(PYRAMIDS[0].tiers, [0, 20, 21], 'Russia must have 3 tiers: RPL, FNL, PFL');",
  "assert(L[20].includes('ФНЛ') && L[21].includes('ПФЛ'), 'Russia FNL and PFL names');",
  "assert(s.clubs[19].name.includes('Темза'), 'Club 19 must remain FC Temza');",
  "assert(s.v25 && s.facilities && s.facilities.base === 1, 'v2.5 facilities initialized');",
  "setBudgetSplit(65); assert.equal(s.budgetSplit, 65);",
  "takeCredit(10); assert(s.credit.debt > 10); repayCredit(5); assert(s.credit.debt > 0);",
  "const baseLvlBefore = v25FacilityLevel('base'); s.cash += 20; upgradeFacility('base'); assert.equal(v25FacilityLevel('base'), baseLvlBefore + 1);",
  "assert(['ok','warn','breach'].includes(ffpStatus().level), 'FFP status works');",
  "assert(buildCalendarEvents().length > 10 && calendarPage().includes('Единый календарь'), 'Unified Calendar works');",
  "assert(s.seasonArchive.length >= 1, 'Season archive populated after seasonProgression');",
  "assert(s.clubs[19].players.some(p => p.career && p.career.length >= 1), 'Player career history recorded');",
  "console.log('v2.5 Pillars (Pyramids, Finances/FFP/Facilities, Careers, Calendar, Detailed Stats) ALL OK!');",

  "// Verify Multiplayer Menu & Settings + Reputation/Economy Chain + GPT Bug Fixes",
  "assert(tabs.includes('Сетевая игра') && multiplayerPage().includes('Настройки сетевой игры'), 'Multiplayer menu & settings rendered');",
  "updateMpSetting('maxPlayers', 6); updateMpSetting('pausePermission', 'host'); assert.equal(s.mpSettings.maxPlayers, 6); assert.equal(s.mpSettings.pausePermission, 'host');",
  "const eplTop = teams(1).slice().sort((a,b) => power(b) - power(a))[0].i;",
  "const rplMid = teams(0).slice().sort((a,b) => power(b) - power(a))[8].i;",
  "const fnlClub = teams(20)[0].i;",
  "const pflClub = teams(21)[0].i;",
  "assert(clubReputation(eplTop) > clubReputation(rplMid) && clubReputation(rplMid) > clubReputation(fnlClub) && clubReputation(fnlClub) > clubReputation(pflClub), 'Reputation must scale monotonically EPL > RPL > FNL > PFL');",
  "assert(tvRightsByTier(eplTop) > tvRightsByTier(rplMid) && tvRightsByTier(rplMid) > tvRightsByTier(fnlClub) && tvRightsByTier(fnlClub) > tvRightsByTier(pflClub), 'TV rights must scale monotonically EPL > RPL > FNL > PFL');",
  "assert(clubValuation(eplTop) > clubValuation(fnlClub) && clubValuation(fnlClub) > clubValuation(pflClub), 'Club valuation must scale with tier & reputation');",
  "assert.equal(transferWillingness({r:90}, pflClub).willing, false, '90-rated superstar must refuse low-rep PFL club');",
  "// GPT Bug #3: 3x JSON save/load must never duplicate human owner slots",
  "addOwner('net', 0); addExtraOwner('Гость 3', 1, 'net');",
  "for (let cyc = 0; cyc < 3; cyc++) { s = JSON.parse(JSON.stringify(s)); ensureV2(); ensureV25(); assert.deepEqual(getAllHumanOwners().map(o => o.slotId), [1, 2], 'No duplicate slots after save/load cycle ' + cyc); }",
  "// GPT Bug #4 + Double Relegation: Temza relegating in [0,20,21] moves to 20 (NOT 21), and in [0] activates league 20",
  "start(19, [0, 20, 21]); mine().l = 38; mine().a = 999; applyPromotionsAndRelegations(); assert.equal(league(19), 20, 'Must relegate only 1 tier RPL->FNL, never double-relegate to PFL');",
  "start(19, [0]); mine().l = 38; mine().a = 999; applyPromotionsAndRelegations(); assert.equal(league(19), 20); assert.equal(activeLeague(20), true, 'Destination league 20 must be activated when human club relegates');",
  "console.log('Full season, UEFA 36-table, draws, MP settings, economy chain & regression fixes ALL PASSED! Save size:', Math.round(store[key].length / 1024), 'KB');"
].join('\n');

eval(source + '\n' + testTail);
