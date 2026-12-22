from pathlib import Path
p=Path('verify_v2.cjs')
t=p.read_text(encoding='utf8').replace('  "// 2. Grounded', '''  "assert.equal(leagueRun().length,5);assert.equal(forecast().length,5);const originalPrice=s.ticket;forecast(48);assert.equal(s.ticket,originalPrice);assert(weekDesk().includes('Календарь'));",
  "toggleWatch(1926);assert(compareList().includes('Скрыт'));assert.deepEqual(JSON.parse(store[key]).shortlist,[1926]);",
  "pickSponsor(3);pickSponsor(1);assert.equal(s.sponsor,3);assert.equal(sponsorAward(1),0);s.gradApps=[1,2];assert.equal(sponsorAward(10),7);s.gradApps=[];",
  "shatov.fit=75;planLoad(1);applyLoad();assert.equal(shatov.fit,83);applyLoad();assert.equal(shatov.fit,83);planLoad(2);applyLoad();assert.equal(shatov.playXP,35);assert.equal(shatov.fit,76);assert.equal(s.load,0);",
  "// 2. Grounded''').replace('while (!s.done) advance();','while (!s.done) advance();const finalCash=s.cash;finish();assert.equal(s.cash,finalCash);assert.equal(s.paidAward,sponsorAward(rank()));assert.equal(forecast().length,0);').replace('delete oldSave.v21;', 'delete oldSave.shortlist;delete oldSave.gradApps;delete oldSave.load;delete oldSave.v21;').replace('s = oldSave; ensureV2();','s = oldSave; ensureV2();assert.deepEqual(s.shortlist,[]);assert.equal(s.load,0);assert(Array.isArray(s.gradApps));')
p.write_text(t,encoding='utf8')
