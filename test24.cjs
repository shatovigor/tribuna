const fs24=require('fs')
const head=fs24.readFileSync('verify_v2.cjs','utf8').split('const testTail =')[0]
eval(head+'\n'+ 'eval(source+"\\n("+test.toString()+")()")')
function test(){global.confirm=()=>true;
 const move={formation:'4-3-3',style:'press',rotation:1,ticket:32,load:2,academy:0}
 for(const mode of Object.keys(ownerModes)){
   start(19,[0])
   const [a,b]=fixture(),opp=a===19?b:a
   addOwner(mode,opp)
   if(mode!=='ai')acceptMove(move)
   const estimate=interest(a,b)
   assert(interest(a,b,'Финал').heat>interest(a,b,'Четвертьфинал').heat)
   const other=team(opp),shared=s.second.id===19
   if(shared){assert.equal(s.plan.style,'press');assert.equal(s.ticket,32)}
   advance()
   assert.equal(s.week,1)
   assert.equal(s.last.crowd,estimate.crowd)
   assert.equal(teams(1)[0].form.length,0)
   assert.equal(other.form.length,1)
   assert.equal(mine().form.length,1)
   assert(!s.second.ready)
   assert(Number.isFinite(s.second.cash))
   assert(s.second.last.includes(mine().name))
   assert(JSON.parse(store[key]).second.mode===mode)
 }
 for(const id of ['staff:doc','staff:manager','staff:scout','coach','staff:acad','staff:comm','press','fans','p:19:1926']){
   const p=getNpcProfile(id)
   const answer=localNpcReply(p,'Передаю трансферы и аренды')
   assert.equal(answer.action,'none')
   assert(!roleActions(p).includes('delegate_transfers_manager'))
   assert(!specialistFacts(p,buildClubContext()).finances)
 }

 // Sequential League -> UCL / Domestic Cup live match flow (no parallel matches!)
 // Irreplaceable manager of FC Temza: Александр Геннадьевич Жданов
 start(19)
 assert.equal(s.staff.find(x=>x.id==='manager').name,'Александр Геннадьевич Жданов')
 assert.equal(s.staff.find(x=>x.id==='manager').locked,true)
 assert.equal(s.coachInfo.name,'Александр Геннадьевич Жданов')
 assert.equal(getNpcProfile('coach').name,'Александр Геннадьевич Жданов')
 assert.equal(getNpcProfile('staff:manager').name,'Александр Геннадьевич Жданов')
 assert(manage().includes('Александр Геннадьевич Жданов')&&manage().includes('незаменимый'))
 const cashBeforeCoach=s.cash,coachBefore=s.coach
 act(1,2)
 assert.equal(s.coach,coachBefore,'Must not replace Temza manager/coach')
 assert.equal(s.cash,cashBeforeCoach,'Blocked coach replacement must not spend cash')
 assert.equal(s.coachInfo.name,'Александр Геннадьевич Жданов')
 // Migration restores Жданов on existing Temza saves
 s.staff.find(x=>x.id==='manager').name='Роман Крылов'
 s.coachInfo.name='Клубный тренер'
 ensureV2()
 assert.equal(s.staff.find(x=>x.id==='manager').name,'Александр Геннадьевич Жданов')
 assert.equal(s.coachInfo.name,'Александр Геннадьевич Жданов')
 console.log('Irreplaceable Temza manager (Александр Геннадьевич Жданов) OK')

 // Sequential League -> UCL / Domestic Cup live match flow (no parallel matches!)
 initCups()
 const uclClub=s.cups.find(c=>c.id==='ucl').participants.find(id=>league(id)===0)
 start(uclClub)
 initCups()
 s.autoLive=true
 const uclCup=s.cups.find(c=>c.id==='ucl')
 const domCup=s.cups.find(c=>c.id==='dom_0')
 assert(uclCup&&uclCup.participants.includes(s.id),'Club should be in UCL')
 assert(domCup&&domCup.participants.includes(s.id),'Club should be in Domestic Cup')
 D.showModal=function(){this.open=true}
 D.close=function(){if(!this.open)return;this.open=false;if(this.onclose)this.onclose()}
 // Week 1: League only
 beginFixtures()
 assert(D.open&&!s.last.cup&&s.last.round===1,'Week 1 should open League live match first')
 D.close()
 assert.equal(roundFlow,null)
 assert(!livePlaying&&!liveTimer,'Live timer must stop after closing Match-Center')
 assert.equal(uclCup.stages.length,0)
 assert.equal(domCup.stages.length,0)
 // Week 2: League -> close -> UCL preview -> continue -> UCL live -> close (no Domestic Cup collision!)
 beginFixtures()
 assert(D.open&&!s.last.cup&&s.last.round===2,'Week 2 must show League match BEFORE UCL')
 assert.equal(uclCup.stages.length,0,'UCL must not run in parallel with League match')
 D.close()
 assert(roundFlow&&D.open&&D.innerHTML.includes('Лига чемпионов УЕФА'),'UCL preview must open only after League Match-Center closes')
 assert(!livePlaying,'No live match may run while UCL preview is open')
 continueFixtures({disabled:false},{detail:1})
 assert(D.open&&s.last.cup&&s.last.title.includes('Лига чемпионов УЕФА')&&s.last.events.length>0&&s.last.crowd>0,'UCL must open its own Match-Center')
 D.close()
 assert.equal(roundFlow,null)
 assert(!livePlaying&&!liveTimer)
 assert.equal(uclCup.stages.length,1)
 assert.equal(domCup.stages.length,0,'Domestic Cup must not collide with UCL week 2')
 // Week 3: League -> close -> Domestic Cup preview -> continue -> Domestic Cup live -> close (no UCL collision!)
 // Ensure our club is in the first-round preliminary pair of the 20-team domestic cup (not on a bye)
 const domIdx=domCup.active.indexOf(s.id)
 if(domIdx>0){const tmp=domCup.active[0];domCup.active[0]=s.id;domCup.active[domIdx]=tmp}
 beginFixtures()
 assert(D.open&&!s.last.cup&&s.last.round===3,'Week 3 must show League match BEFORE Domestic Cup')
 assert.equal(domCup.stages.length,0,'Domestic Cup must not run in parallel with League match')
 D.close()
 assert(roundFlow&&D.open&&D.innerHTML.includes('Кубок страны'),'Domestic Cup preview must open only after League Match-Center closes')
 assert(!livePlaying,'No live match may run while Domestic Cup preview is open')
 continueFixtures({disabled:false},{detail:1})
 assert(D.open&&s.last.cup&&s.last.title.includes('Кубок страны')&&s.last.events.length>0&&s.last.crowd>0,'Domestic Cup must open its own Match-Center')
 D.close()
 assert.equal(roundFlow,null)
 assert(!livePlaying&&!liveTimer)
 assert.equal(domCup.stages.length,1)
 assert.equal(uclCup.stages.length,1,'UCL must not collide with Domestic Cup week 3')
 console.log('Sequential League/UCL/Cup live flow & non-overlapping schedule OK')

 // Full 2nd Owner Guest-to-Host Sync, District, Transfers, Conflict Refund & Match-Center Replay
 start(19,[0])
 const [ha,hb]=fixture(),oppId=ha===19?hb:ha
 addOwner('net',oppId)
 const thirdClub=teams(0).find(c=>c.i!==19&&c.i!==oppId)
 const targetPlayer=thirdClub.players.find(p=>price(p)<10&&canSell(thirdClub,p))
 const conflictPlayer=thirdClub.players.find(p=>p.uid!==targetPlayer.uid&&price(p)<10&&canSell(thirdClub,p))
 assert(targetPlayer&&conflictPlayer,'Need two affordable players for transfer & conflict test')
 const hostSaved=JSON.parse(JSON.stringify(s))
 const snap24=buildGuestSnapshot(),meta24=buildGuestMeta()
 // Simulate Guest session hydrating snapshot
 hydrateGuestState({turn:'turn_1',ready:false,snapshot:snap24,meta:meta24},false)
 assert.equal(s.id,oppId,'Guest should control 2nd owner club')
 assert.equal(s.second,null,'Guest should not see host multiplayer setup')
 s.cash=120;s.cap=20;s.limit=80
 s.ticket=32
 s.load=2
 s.plan={formation:'3-5-2',style:'press',rotation:2,source:'Guest',reason:'Test'}
 const emptyIdx=s.district.findIndex(t=>!t.type||t.type==='empty')
 assert(emptyIdx>=0,'Need empty district tile')
 buildTile(emptyIdx,'commercial')
 assert.equal(s.district[emptyIdx].type,'commercial')
 const buildLeftInitial=s.district[emptyIdx].buildLeft
 deal(thirdClub.i,targetPlayer.uid)
 deal(thirdClub.i,conflictPlayer.uid)
 assert(mine().players.some(p=>p.uid===targetPlayer.uid),'Guest bought targetPlayer')
 const guestCommit=buildGuestCommit()
 assert.equal(guestCommit.transfers.bought.length,2)
 // Restore Host state and simulate Host also buying conflictPlayer before merging Guest commit
 s=hostSaved
 const cfIdx=team(thirdClub.i).players.findIndex(p=>p.uid===conflictPlayer.uid)
 const cfObj=team(thirdClub.i).players.splice(cfIdx,1)[0]
 mine().players.push(cfObj)
 const cashBeforeMerge=guestCommit.profile.cash
 acceptCommit(guestCommit)
 assert.equal(s.second.ready,true,'Host accepted guest commit')
 assert.equal(s.second.ticket,32)
 assert.equal(s.second.district[emptyIdx].type,'commercial')
 assert(team(oppId).players.some(p=>p.uid===targetPlayer.uid),'Non-conflicting transfer applied to Owner 2')
 assert(!team(thirdClub.i).players.some(p=>p.uid===targetPlayer.uid),'Bought player removed from seller club')
 assert(!team(oppId).players.some(p=>p.uid===conflictPlayer.uid),'Conflicting player NOT duplicated to Owner 2')
 assert(mine().players.some(p=>p.uid===conflictPlayer.uid),'Host kept conflicting player')
 assert(s.second.cash>cashBeforeMerge,'Owner 2 refunded for conflicting transfer')
 // Host plays round -> Owner 2 gets full Match-Center replay & district construction ticks!
 advance()
 assert.equal(s.week,1)
 assert.equal(s.second.ready,false)
 assert(s.second.lastMatch&&Array.isArray(s.second.lastMatch.events)&&s.second.lastMatch.events.length>0,'Owner 2 must have full Match-Center replay')
 assert(s.second.lastMatch.ratings[0].length>=11&&s.second.lastMatch.motm?.name,'Owner 2 replay must have ratings & MOTM')
 if(buildLeftInitial>0)assert.equal(s.second.district[emptyIdx].buildLeft,buildLeftInitial-1,'Owner 2 district buildLeft must tick')
 console.log('Full 2nd Owner Guest-to-Host Sync, Transfers, Conflict Refund & Match-Center Replay OK')

 // Autonomous guest-driven turns (s.second.autoAdvance = true)
 start(19,[0])
 const [aa,ab]=fixture(),h2hOppId=aa===19?ab:aa,autoOppId=teams(0).find(c=>c.i!==19&&c.i!==h2hOppId).i
 addOwner('net',autoOppId)
 s.second.autoAdvance=true
 s.autoLive=true
 assert.equal(buildGuestMeta().autoAdvance,true,'meta must expose autoAdvance=true')
 assert(ownerDesk().includes('Автономные туры: ВКЛ'),'Host desk must show autoAdvance toggle ON')
 D.open=false
 const autoHost1=JSON.parse(JSON.stringify(s))
 hydrateGuestState({turn:'auto_t1',ready:false,snapshot:buildGuestSnapshot(),meta:buildGuestMeta()},false)
 assert.equal(guestState.meta.autoAdvance,true)
 s.ticket=32
 const autoCommit1=buildGuestCommit()
 s=autoHost1
 acceptCommit(autoCommit1)
 assert.equal(s.week,1,'Auto-advance must advance week automatically on guest commit')
 assert.equal(D.open,false,'Auto-advance must NOT block on Host preview or live Match-Center modal')
 assert.equal(s.autoLive,true,'Auto-advance must restore Host autoLive setting')
 assert.equal(s.second.ready,false,'Auto-advance must reset s.second.ready for next consecutive turn')
 assert(s.second.lastMatch&&Array.isArray(s.second.lastMatch.events)&&s.second.lastMatch.events.length>0,'Auto-advance must populate s.second.lastMatch with full events')
 // Second consecutive autonomous turn!
 const autoHost2=JSON.parse(JSON.stringify(s))
 hydrateGuestState({turn:'auto_t2',ready:false,snapshot:buildGuestSnapshot(),meta:buildGuestMeta()},true)
 const autoCommit2=buildGuestCommit()
 s=autoHost2
 acceptCommit(autoCommit2)
 assert.equal(s.week,2,'Second consecutive autonomous turn must advance to week 2')
 assert.equal(s.second.ready,false,'Ready must reset after 2nd autonomous turn too')
 assert.equal(s.second.lastMatch.round,2,'2nd autonomous turn must update lastMatch to round 2')
 console.log('Autonomous guest-driven turns (s.second.autoAdvance) OK')


 // Pillar 7: Universal Pause + Head-to-Head (очный) Match Preview Stop
 start(19,[0])
 const [h2a,h2b]=fixture(),h2hId=h2a===19?h2b:h2a
 addOwner('net',h2hId)
 s.second.autoAdvance=true
 // 7a. Pause blocks nextRound & runAutoAdvanceRound
 toggleSimPause('Гость',true)
 assert.equal(isSimPaused(),true,'Simulation must be paused')
 assert(ownerDesk().includes('Симуляция остановлена'),'Banner must show paused state')
 const pausedRun=runAutoAdvanceRound()
 assert.equal(pausedRun,false,'Paused simulation must block autoAdvance')
 toggleSimPause('Ведущий',false)
 assert.equal(isSimPaused(),false,'Simulation resumed')
 // 7b. Head-to-Head match automatically overrides autoAdvance and stops at preview!
 const h2hDetected=detectHeadToHeadMatch()
 assert(h2hDetected&&((h2hDetected.a===19&&h2hDetected.b===h2hId)||(h2hDetected.a===h2hId&&h2hDetected.b===19)),'H2H match must be detected')
 const h2hHostSnap=JSON.parse(JSON.stringify(s))
 hydrateGuestState({turn:'h2h_t1',ready:false,snapshot:buildGuestSnapshot(),meta:buildGuestMeta()},false)
 const h2hCommit=buildGuestCommit()
 s=h2hHostSnap
 acceptCommit(h2hCommit)
 assert.equal(s.week,0,'H2H match MUST override autoAdvance and stop before advancing week')
 assert(D.open&&D.innerHTML.includes('Очный матч владельцев'),'H2H preview modal must open automatically')
 // Confirm both owners -> now kickoff proceeds!
 assert.equal(confirmH2HReady('host'),false,'Single confirmation must not unlock H2H yet')
 assert.equal(confirmH2HReady('guest'),true,'Both confirmations unlock H2H')
 assert.equal(runAutoAdvanceRound(),true,'After both confirm, match advances cleanly')
 assert.equal(s.week,1,'Week advanced after H2H confirmation')
 console.log('Pillar 7: Universal Pause & Head-to-Head Preview Stop OK')

 // Pillar 8: Up to 10 Human Owners in One Online Game
 start(19,[0,1,20])
 const c1=teams(0).find(c=>c.i!==19).i
 const c2=teams(1)[0].i
 const c3=teams(20)[0].i
 addExtraOwner('Игрок 2',c1,'net')
 addExtraOwner('Игрок 3',c2,'net')
 addExtraOwner('Игрок 4',c3,'net')
 assert.equal(getAllHumanOwners().length,3,'3 guest owners added (4 human owners total)')
 const rs=getReadinessSummary()
 assert.equal(rs.total,4,'Readiness summary tracks all 4 owners')
 console.log('Pillar 8: Multi-owner (up to 10 human owners) OK')

 // Pillar 9: Multi-Club Ownership Holding across different countries & leagues
 start(19,[0,20,22])
 s.wallet=150
 const champClub=teams(22)[0].i
 const pflClub=teams(21)[0].i
 buyClubForHolding(champClub)
 buyClubForHolding(pflClub)
 assert.equal(s.holding.ownedClubs.length,3,'Owner now holds 3 clubs across Russia & England')
 switchActiveClub(champClub)
 assert.equal(s.id,champClub,'Instant switcher switched to Championship club')
 switchActiveClub(19)
 assert.equal(s.id,19,'Switched back to FC Temza')
 console.log('Pillar 9: Multi-Club Ownership Holding across countries/leagues OK')

 console.log('Five owner modes, fixture and staff checks OK')
}

