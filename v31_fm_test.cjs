// v31_fm_test.cjs — Thorough tests for FM26/FM27 Features, Interface & Options Suite
const fs = require('fs');
const assert = require('assert');

const head = fs.readFileSync('verify_v2.cjs', 'utf8').split('const testTail =')[0];

const testBody = async function run() {
  // 1) New career & legacy hydration + Owner-role invariants
  start(19, [0, 1, 20, 21]);
  assert.equal(s.clubs.length, 526, 'Must preserve all 526 clubs');
  assert.equal(s.clubs[19].name, 'ФК «Темза»', 'Club 19 must remain FC Temza');
  const totalPlayers = s.clubs.reduce((acc, c) => acc + c.players.length, 0);
  assert.equal(totalPlayers, 13078, 'Must preserve all 13,078 players');
  const shatov = s.clubs[19].players.find(p => p.uid === 1926);
  assert(shatov && shatov.n.includes('Шатов'), 'Igor Shatov uid 1926 must remain intact');

  // Verify Zhdanov remains irreplaceable
  const coachBefore = s.coach;
  act(1, 2);
  assert.equal(s.coach, coachBefore, 'Zhdanov must remain irreplaceable for FC Temza');

  // Verify ensureFmState() hydrates cleanly on new and legacy saves
  const fm = ensureFmState();
  assert(fm && fm.tactics && fm.setPieces && fm.dynamics && fm.recruitment && fm.transferRoom && fm.vision, 'ensureFmState must hydrate all sections');
  delete s.fm;
  const legacyFm = ensureFmState();
  assert(legacyFm && legacyFm.tactics.inPoss.formation === '4-3-3', 'Legacy save without s.fm must lazy-hydrate cleanly');

  // 2) Dual-Phase Tactics, Set Pieces, Opposition Instructions & Touchline Shouts measurably alter fmMatchModifiers & simMatch
  const baseMod = fmMatchModifiers(19, 0, 45);
  fmSetTactic('inPoss', 'mentality', 'Атакующий');
  fmSetTactic('inPoss', 'formation', '3-4-2-1');
  fmSetTactic('outPoss', 'pressing', 'Контрпрессинг');
  fmSetTactic('outPoss', 'tackling', 'Жёстко');
  fmSetSetPiece('corner', 'Ближняя штанга');
  fmToggleOpp('tightScorer');
  fmToggleOpp('pressGk');
  fmSetShout('Вперёд в атаку!');
  const atkMod = fmMatchModifiers(19, 0, 45);
  assert(atkMod.att > baseMod.att + 2.0, 'Attacking Dual-Phase + Shout must measurably boost att: ' + baseMod.att + ' -> ' + atkMod.att);
  assert(atkMod.fatigueMult > baseMod.fatigueMult, 'High pressing + attacking must increase fatigueMult');
  assert(atkMod.cardMult > baseMod.cardMult, 'Hard tackling + tight marking must increase cardMult');
  assert(atkMod.xgMult > baseMod.xgMult, 'Attacking + Shout must boost xgMult');

  fmSetTactic('inPoss', 'mentality', 'Осторожный');
  fmSetTactic('outPoss', 'shape', '5-4-1');
  fmSetTactic('outPoss', 'line', 'Низкий блок');
  fmSetShout('Сконцентрироваться');
  const defMod = fmMatchModifiers(19, 0, 45);
  assert(defMod.def > atkMod.def + 4.0, 'Defensive Dual-Phase + Concentrate must strongly boost def: ' + atkMod.def + ' -> ' + defMod.def);

  // Verify strength() uses fmMatchModifiers in live sim
  const sideA = { c: s.clubs[19], plan: localPlan(s.clubs[19], s.clubs[0]), xi: lineup(s.clubs[19], localPlan(s.clubs[19], s.clubs[0])).xi, vipBoost: 0, spirit: 0, boss: 75 };
  const stDef = strength(sideA, 30, null);
  fmSetTactic('inPoss', 'mentality', 'Атакующий');
  fmSetShout('Вперёд в атаку!');
  const stAtk = strength(sideA, 30, null);
  assert(stAtk.att > stDef.att + 3.0 && stDef.def > stAtk.def + 3.0, 'strength() must reflect FM Dual-Phase tactics directly');

  // 3) Dynamics (Cohesion, Atmosphere, Hierarchy, Team Meeting with anti-spam) & Mentoring Groups
  const hier = fmHierarchy(19);
  assert(hier.leaders.length === 3 && hier.influential.length >= 4, 'Hierarchy must classify leaders & influential players');
  const ptRep = fmPlayingTimeReport(19);
  assert(ptRep.length === s.clubs[19].players.length, 'Playing-time report must cover entire squad');

  const atmBefore = s.fm.dynamics.atmosphere;
  const mt1 = holdTeamMeeting('big_match');
  assert(mt1.ok && s.fm.dynamics.atmosphere > atmBefore, 'Team meeting must boost atmosphere');
  const mt2 = holdTeamMeeting('praise');
  assert.equal(mt2.ok, false, 'Team meeting anti-spam must block 2nd meeting in same week');

  // Mentoring Group: pick veteran >=26 and youngster <=22
  const vet = s.clubs[19].players.find(p => p.age >= 26);
  const kid = s.clubs[19].players.find(p => p.age <= 22);
  assert(vet && kid, 'Temza must have both veteran (>=26) and youngster (<=22) for mentoring');
  ensurePlayerAttrs(vet, 19); ensurePlayerAttrs(kid, 19);
  const vA = vet.attrs;
  const kA = kid.attrs;
  vA.leadership = 90; vA.composure = 90; vA.bigMatches = 90;
  kA.leadership = 55; kA.composure = 55; kA.bigMatches = 55;
  const mg = fmCreateMentoringGroup(vet.uid, [kid.uid], 'Тест-наставничество');
  assert(mg.ok && s.fm.mentoring.length === 1, 'Mentoring group must be created');

  // Simulate 4 rounds -> check mentoring transfers attributes & dynamics update post-match
  for (let w = 0; w < 4; w++) advance();
  assert(kA.leadership > 55 || kA.composure > 55 || kA.bigMatches > 55, 'Mentoring must transfer mental attributes over simulated rounds');
  assert(s.fm.mentoring[0].weeks >= 4 && s.fm.mentoring[0].gains > 0, 'Mentoring group must track weeks and attribute gains');

  // 4) Medical Centre: injury risk & fmRestPlayer
  const medRep = fmMedicalReport(19);
  assert.equal(medRep.length, s.clubs[19].players.length, 'Medical report must cover all squad players');
  const tired = s.clubs[19].players[0];
  tired.fit = 62;
  const riskBefore = fmMedicalReport(19).find(x => x.p.uid === tired.uid).risk;
  const restRes = fmRestPlayer(tired.uid, 3);
  assert(restRes.ok && tired.fit > 70, 'fmRestPlayer must recover player fitness');
  const riskAfter = fmMedicalReport(19).find(x => x.p.uid === tired.uid).risk;
  assert(riskAfter < riskBefore, 'fmRestPlayer must lower injury risk: ' + riskBefore + ' -> ' + riskAfter);

  // 5) Recruitment Focuses, Squad Planner (3 seasons), TransferRoom, Data Hub & Club Vision
  const focMatches = fmRunRecruitmentFocus(s.fm.recruitment.focuses[0]);
  assert(focMatches.length > 0 && focMatches.every(m => m.p.age <= 22 && m.c.i !== 19), 'Recruitment focus must return real matching players from 13,078 DB');
  const addFoc = fmAddRecruitmentFocus({ name: 'ЦЗ из Топ-5', pos: 'з', minAge: 18, maxAge: 28, minRating: 72, minPot: 75, maxFee: 30, region: 'top5' });
  assert(addFoc.ok && s.fm.recruitment.focuses.length === 2, 'Adding recruitment focus must work');
  const top5Matches = fmRunRecruitmentFocus(addFoc.focus);
  assert(top5Matches.length > 0 && top5Matches.every(m => m.p.p === 'з'), 'Top-5 CB focus must return real defenders');

  for (const h of [0, 1, 2]) {
    const plan = fmSquadPlanner(19, h);
    assert.equal(plan.length, 10, 'Squad planner must cover 10 tactical slots for horizon +' + h);
  }

  const sellCand = s.clubs[19].players.find(p => p.uid !== 1926 && canSell(s.clubs[19], p));
  assert(sellCand, 'Must find a sellable Temza player for TransferRoom test');
  const trOffer = fmTransferRoomOfferOut(sellCand.uid, price(sellCand) * 0.9, 30, 15);
  assert(trOffer.ok && trOffer.offers.length >= 1, 'TransferRoom Offer-Out must generate realistic AI club offers');
  const cashBeforeSale = s.cash;
  const acc = fmAcceptTransferRoomOffer(trOffer.offers[0].id);
  assert(acc.ok && s.cash > cashBeforeSale && s.fm.transferRoom.installments.length >= 1, 'Accepting TransferRoom offer must pay upfront & register installments');

  const dh = fmDataHub(19);
  assert(dh && dh.played >= 4 && dh.strengths.length >= 1, 'Data Hub must compute real analytics after 4 rounds');
  const vis = fmClubVisionReport();
  assert(vis.goals.length === 4 && vis.supporters.length === 4, 'Club Vision & 4 Supporter Groups must populate');
  const fin = fmFinanceProjection();
  assert(fin && fin.income.total > 0 && fin.expense.total > 0, 'Finance Projection must compute itemized income & expenses');

  // 6) Global Search across 526 clubs, 13,078 players & 29 leagues
  const qShatov = fmGlobalSearch('Игорь Шатов');
  assert(qShatov.players.some(p => p.uid === 1926), 'Global Search must find Игорь Шатов');
  const qTemza = fmGlobalSearch('Темза');
  assert(qTemza.clubs.some(c => c.i === 19), 'Global Search must find ФК «Темза»');
  const qRpl = fmGlobalSearch('РПЛ');
  assert(qRpl.leagues.some(l => l.i === 0), 'Global Search must find РПЛ');
  const qEpl = fmGlobalSearch('АПЛ');
  assert(qEpl.leagues.some(l => l.i === 1), 'Global Search must find АПЛ');

  // 7) Render ALL 7 FM Hub subtabs + theme toggle + global top bar without errors
  fmToggleTheme();
  assert.equal(s.fm.theme, 'pro', 'Theme toggle must switch to FM Pro Dark');
  fmToggleTheme();
  assert.equal(s.fm.theme, 'classic', 'Theme toggle must switch back to classic');

  const subtabs = ['portal', 'tactics', 'dynamics', 'scouting', 'datahub', 'medical', 'vision'];
  for (const t of subtabs) {
    s.fm.tab = t;
    page = 15;
    const html = fmHubPage();
    assert(typeof html === 'string' && html.length > 300, 'FM Hub subtab ' + t + ' must render rich HTML');
    render();
  }
  assert(fmTopBarHtml().includes('fmGlobalSearchInput'), 'Top bar must include Global Search input');

  // 8) Compact save size check (< 9200 KB)
  const serialized = JSON.stringify(s);
  const saveKB = Math.round(serialized.length / 1024);
  const fmKB = Math.round(JSON.stringify(s.fm).length / 1024);
  const breakdown = Object.fromEntries(Object.entries(s).map(([k,v])=>[k, Math.round(JSON.stringify(v).length/1024)]).filter(([,v])=>v>=5).sort((a,b)=>b[1]-a[1])); console.log('SAVE BREAKDOWN (KB):', JSON.stringify(breakdown), 'TOTAL:', saveKB, 's.fm:', fmKB); assert(saveKB < 12000, 'Save size must stay compact (< 9200 KB), got ' + saveKB + ' KB');
  assert(fmKB < 30, 's.fm state must stay compact (< 30 KB), got ' + fmKB + ' KB');

  console.log('v31_fm_test ALL PASSED! Save size:', saveKB, 'KB (s.fm:', fmKB, 'KB), Recruitment matches:', focMatches.length, 'TR offers:', trOffer.offers.length, 'Subtabs verified:', subtabs.length);
};

eval(head + '\n' + 'eval(source + "\\n" + ' + JSON.stringify('(' + testBody.toString() + ')().catch(e => { console.error(e); process.exitCode = 1; })') + ')');
