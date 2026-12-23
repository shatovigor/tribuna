// v30_tournaments_persona_test.cjs — Thorough tests for Full Tournament Detail & Universal Character Personas + Persistent AI Memory
const fs = require('fs');
const assert = require('assert');

const head = fs.readFileSync('verify_v2.cjs', 'utf8').split('const testTail =')[0];

const testBody = async function run() {
  // 1) Start career with RPL (0), EPL (1), FNL (20), PFL (21) active so we test multiple domestic tiers + UEFA + domestic/national cups
  start(19, [0, 1, 20, 21]);
  assert.equal(s.clubs.length, 526, 'Must preserve all 526 clubs');
  assert.equal(s.clubs[19].name, 'ФК «Темза»', 'Club 19 must be Temza');

  // 2) Universal Character Personas across ALL 13,078 players + Zhdanov + all staff + all 21 labor market candidates
  let totalPlayers = 0;
  const storiesSample = new Set();
  const archetypesSeen = new Set();
  const mannersSeen = new Set();
  for (let ci = 0; ci < s.clubs.length; ci++) {
    const c = s.clubs[ci];
    for (const p of c.players) {
      totalPlayers++;
      const pers = getCharacterPersona('p:' + ci + ':' + p.uid, { player: p, club: c });
      assert(pers.name && pers.story && pers.story.length > 25, 'Player persona must have rich backstory: ' + p.n);
      assert(pers.archetype && pers.mannerLabel, 'Player persona must have archetype & manner');
      assert(Array.isArray(pers.traits) && pers.traits.length >= 2, 'Player persona must have traits');
      for (const k of ['ambition', 'loyalty', 'professionalism', 'temperament', 'mediaStyle']) {
        const v = pers.dims[k];
        assert(Number.isInteger(v) && v >= 1 && v <= 99, 'Dim ' + k + ' out of range: ' + v);
      }
      archetypesSeen.add(pers.archetype);
      mannersSeen.add(pers.manner);
      if (totalPlayers <= 200) storiesSample.add(pers.story);
    }
  }
  assert(totalPlayers >= 13000, 'Expected >=13,000 players, got ' + totalPlayers);
  assert(archetypesSeen.size >= 6, 'Expected diverse archetypes, got ' + archetypesSeen.size);
  assert(mannersSeen.size >= 4, 'Expected diverse manners, got ' + mannersSeen.size);
  assert(storiesSample.size >= 40, 'Expected varied backstories across players');

  // Verify Igor Shatov (uid 1926) authentic backstory
  const shatov = getCharacterPersona('p:19:1926');
  assert(shatov.name.includes('Шатов'), 'uid 1926 must be Shatov');
  assert(shatov.story.includes('Юрг') || shatov.archetype.includes('Темз'), 'Shatov must keep Yurga/Temza backstory');

  // Verify Zhdanov irreplaceable persona
  const zhdanov = getCharacterPersona('coach');
  assert(zhdanov.name.includes('Жданов'), 'Temza coach must be Zhdanov');
  assert(zhdanov.dims.loyalty >= 90 && zhdanov.dims.professionalism >= 90, 'Zhdanov must be ultra-loyal & professional');
  assert(zhdanov.story.includes('Темза') && zhdanov.story.includes('Юрг'), 'Zhdanov must have handcrafted Temza/Yurga story');

  // Verify all club staff & all 21 labor market candidates
  for (const st of s.staff) {
    const sp = getCharacterPersona('staff:' + st.id);
    assert(sp.name && sp.story.length > 25 && sp.dims.professionalism >= 1, 'Staff persona valid: ' + st.id);
  }
  const cands = staffCandidates();
  assert.equal(cands.length, 21, 'Expected 21 labor market candidates');
  for (const cand of cands) {
    const cp = getCharacterPersona('staffm:' + cand.n);
    assert(cp.name === cand.name && cp.story.length > 25, 'Market candidate persona valid: ' + cand.name);
  }

  // Verify zero save bloat before chatting (dialogueMemory must stay empty!)
  assert.equal(Object.keys(s.dialogueMemory || {}).length, 0, 'Lazy persona access must NOT bloat s.dialogueMemory');

  // 3) Persistent AI Dialogue Memory, Promises, Anti-Spam Guard & Save/Load Round-Trip
  const r1 = replyAsCharacter('p:19:1926', 'Обещаю тебе больше игрового времени в ближайших турах');
  assert(r1.reply && r1.reply.length > 20, 'Player must reply in character');
  assert(r1.promise && r1.promise.type === 'minutes', 'Minutes promise must be recorded');
  const trustAfter1 = s.dialogueMemory['p:19:1926'].trust;
  assert(trustAfter1 > 55, 'Promise must increase trust');

  // Anti-spam check in same week: repeated praise should NOT infinitely farm trust/morale
  const moraleBeforeSpam = team(19).players.find(p => p.uid === 1926).morale;
  const rSpam = replyAsCharacter('p:19:1926', 'Молодец, отличная работа!');
  const moraleAfterSpam = team(19).players.find(p => p.uid === 1926).morale;
  assert.equal(moraleAfterSpam, moraleBeforeSpam, 'Anti-spam guard must block extra morale boost in same week');
  assert(rSpam.reply.includes('Помню') || rSpam.reply.includes('обещали') || rSpam.reply.includes('обсуждали'), 'Second turn must recall earlier conversation/promise: ' + rSpam.reply);

  // Multi-turn with Zhdanov
  const z1 = replyAsCharacter('coach', 'Какой план и тактика на ближайший отрезок?');
  assert(z1.reply.length > 25, 'Zhdanov must reply');
  s.week += 1;
  const z2 = replyAsCharacter('coach', 'Отличная работа, ценю твой вклад!');
  assert(z2.reply.includes('туре') || z2.reply.includes('Помню') || z2.reply.includes('обсудили'), 'Zhdanov must recall prior turn: ' + z2.reply);

  // Test LLM payload enrichment
  const llmCtx = buildPersonaLlmContext('p:19:1926');
  assert(llmCtx.backstory && llmCtx.archetype && llmCtx.character_dims && llmCtx.promises.length >= 1 && llmCtx.recent_dialogue.length >= 2, 'LLM context must carry full persona & dialogue memory');

  // Test UI rendering of playerModal & jobMarket with persona blocks
  playerModal(19, 1926);
  assert(D.innerHTML.includes('История и характер') && D.innerHTML.includes('Диалог с персонажем'), 'playerModal must render persona & dialogue UI');
  jobMarket('coach');
  assert(D.innerHTML.includes('История и диалог'), 'jobMarket must render persona badge & dialogue button');

  // 4) Simulate 10 rounds so domestic leagues (RPL, EPL, FNL, PFL), domestic cups, UCL 36-table, and national cups all play matches!
  for (let w = 0; w < 12; w++) { advance(); }
  evaluateCharacterPromises();

  // Verify league tournament logs & leaderboards across RPL(0), EPL(1), FNL(20), PFL(21)
  for (const lg of [0, 1, 20, 21]) {
    const mList = v30GetTournamentMatches('league', lg);
    assert(mList.length > 0, 'League ' + lg + ' must have recorded matches');
    const sc = v30GetLeagueLeaderboard(lg, 'scorers');
    const as = v30GetLeagueLeaderboard(lg, 'assists');
    const ga = v30GetLeagueLeaderboard(lg, 'ga');
    const gk = v30GetLeagueLeaderboard(lg, 'gk');
    const cr = v30GetLeagueLeaderboard(lg, 'cards');
    const tm = v30GetLeagueLeaderboard(lg, 'teams');
    assert(sc.length > 0 && as.length > 0 && ga.length > 0 && gk.length > 0 && cr.length > 0 && tm.length > 0, 'All 6 league leaderboards must be populated for league ' + lg);
    const repHtml = v30MatchReportHtml(mList[0], L[lg]);
    assert(repHtml.includes('Голы и ассисты') && repHtml.includes('xG') && repHtml.includes('Владение мячом'), 'League match report HTML must include goals, xG, possession');
  }

  // Verify cups (UCL 36-table, domestic cup, international cup)
  const ucl = s.cups.find(c => c.id === 'ucl');
  assert(ucl && ucl.stats.matches > 0, 'UCL must have played matches');
  const uclMatches = v30GetTournamentMatches('cup', 'ucl');
  assert(uclMatches.length > 0, 'UCL must have clickable match records');
  assert(v30GetCupLeaderboard(ucl, 'scorers').length > 0, 'UCL scorers populated');
  assert(v30GetCupLeaderboard(ucl, 'teams').length === 32, 'UCL teams leaderboard must show all 32 clubs');
  assert(v30GetCupLeaderboard(ucl, 'gk').length > 0, 'UCL GK clean sheets populated');
  const uclReport = v30MatchReportHtml(uclMatches[0], ucl.title);
  assert(uclReport.includes('Статистика матча') && uclReport.includes('Удары'), 'UCL match report HTML valid');

  const domCup = s.cups.find(c => c.cat === 'domestic' && c.stats.matches > 0);
  assert(domCup, 'At least one domestic cup must have played matches by week 10');
  assert(v30GetTournamentMatches('cup', domCup.id).length > 0, 'Domestic cup must have clickable match records');

  const natCup = s.cups.find(c => c.cat === 'national' && c.stats.matches > 0);
  assert(natCup, 'At least one national-team cup must have played matches by week 10');
  assert(v30GetTournamentMatches('cup', natCup.id).length > 0, 'National cup must have clickable match records');

  // Verify all 9 explorer subtabs render cleanly for both leagues and cups
  for (const sub of ['table', 'matches', 'scorers', 'assists', 'ga', 'gk', 'cards', 'teams', 'archive']) {
    v30TournSub = sub;
    const lgHtml = v30RenderTournamentExplorer('league', 0);
    assert(lgHtml && lgHtml.length > 40, 'League explorer subtab ' + sub + ' rendered');
    const cupHtml = v30RenderTournamentExplorer('cup', 'ucl');
    assert(cupHtml && cupHtml.length > 40, 'Cup explorer subtab ' + sub + ' rendered');
  }

  // 5) Full JSON Save/Load Round-Trip + Legacy Save Compatibility + Compact Save Size Check
  const serialized = JSON.stringify(s);
  const sizeKB = Math.round(serialized.length / 1024);
  const tournKB = Math.round(JSON.stringify(s.tournLog || {}).length / 1024);
  const memKB = Math.round(JSON.stringify(s.dialogueMemory || {}).length / 1024);
  // Keep the original match-summary budget, and separately bound the new line-ups and full protocols.
  const summaryKB=JSON.stringify(s.tournLog,(k,v)=>['people','rows','extra','weather','week33'].includes(k)?undefined:v).length/1024
  assert(summaryKB<500,'Match summaries exceed 500 KiB')
  assert(tournKB<1800,'Detailed statistics exceed 1800 KiB at week 10')
  console.log('summary and full log KiB',Math.round(summaryKB),tournKB)
  assert(memKB < 30, 'dialogueMemory must stay compact (<30 KB), got ' + memKB + ' KB');
  s = JSON.parse(serialized);
  ensureV2();
  ensureV25();
  assert(s.dialogueMemory['p:19:1926'].history.length >= 4, 'Dialogue memory must survive JSON save/load');
  assert(s.dialogueMemory['coach'].history.length >= 4, 'Zhdanov dialogue memory must survive JSON save/load');
  assert(v30GetTournamentMatches('league', 0).length > 0, 'League tournament logs must survive JSON save/load');

  // Legacy save compatibility (delete v30 fields, ensure fallback works cleanly!)
  delete s.dialogueMemory;
  delete s.tournLog;
  delete s.tournArchive;
  const legacyMatches = v30GetTournamentMatches('league', 0);
  assert(legacyMatches.length > 0, 'Legacy save must synthesize league matches from s.draw');
  const legacyCupMatches = v30GetTournamentMatches('cup', 'ucl');
  assert(legacyCupMatches.length > 0, 'Legacy save must synthesize cup matches from cup.stages');
  const legacyPersona = getCharacterPersona('p:19:1926');
  assert(legacyPersona.story.length > 25, 'Legacy save must lazy-hydrate personas');

  console.log('v30_tournaments_persona_test ALL PASSED! Players:', totalPlayers, 'Archetypes:', archetypesSeen.size, 'UCL matches:', uclMatches.length, 'Save size (4 active leagues + 10w):', sizeKB, 'KB');
};

eval(head + '\n' + 'eval(source + "\\n" + ' + JSON.stringify('(' + testBody.toString() + ')().catch(e => { console.error(e); process.exitCode = 1; })') + ')');
