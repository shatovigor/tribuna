// Tribuna v2.5 Core Systems: Pyramids, Finances/FFP/Facilities, AI Market/Offers/Relations, Holding, Calendar, Season Archive

const V25_FACILITIES=[
  {id:'base',name:'Тренировочная база',desc:'Ускоряет рост игроков (XP) и восстановление свежести',baseCost:2.5,upkeep:0.08},
  {id:'med',name:'Медцентр',desc:'Снижает риск травм и ускоряет восстановление',baseCost:2.0,upkeep:0.06},
  {id:'scout',name:'Скаутская сеть',desc:'Ускоряет отчёты скаутов и находит таланты',baseCost:1.8,upkeep:0.05},
  {id:'academy',name:'Академия',desc:'Повышает рейтинг и потенциал выпускников академии',baseCost:2.6,upkeep:0.08},
  {id:'comm',name:'Коммерческий отдел',desc:'Увеличивает доходы от спонсоров и мерча (+12%/ур.)',baseCost:2.2,upkeep:0.06},
  {id:'vip',name:'Стадион и VIP-ложи',desc:'Повышает посещаемость и VIP-выручку в день матча',baseCost:3.0,upkeep:0.09}
]

const V25_DERBIES=[
  ['Спартак','ЦСКА',-70],['Спартак','Зенит',-60],['ЦСКА','Локомотив',-45],['Динамо','Спартак',-65],
  ['ФК «Темза»','Зенит',-35],['ФК «Темза»','Спартак',-30],
  ['Реал Мадрид','Барселона',-85],['Атлетико','Реал Мадрид',-65],
  ['Ливерпуль','Манчестер Юнайтед',-80],['Арсенал','Тоттенхэм',-75],['Манчестер Сити','Манчестер Юнайтед',-70],
  ['Милан','Интер',-80],['Ювентус','Интер',-70],['Рома','Лацио',-75],
  ['Бавария','Боруссия Дортмунд',-65],['ПСЖ','Марсель',-75],['Бенфика','Порту',-75],['Аякс','Фейеноорд',-75]
]

function v25RelKey(a,b){return a<b?a+':'+b:b+':'+a}
function getClubRelation(a,b){
  if(a===b)return 100
  if(s.holding?.ownedClubs?.includes(a)&&s.holding.ownedClubs.includes(b))return 90
  return s.clubRelations?.[v25RelKey(a,b)]||0
}
function adjustClubRelation(a,b,delta){
  if(a===b||!s)return
  s.clubRelations??={}
  let k=v25RelKey(a,b)
  s.clubRelations[k]=clip((s.clubRelations[k]||0)+delta,-100,100)
}
const DEFAULT_MP_SETTINGS={
  maxPlayers:10,
  turnConfirmMode:'all',
  turnTimer:0,
  pausePermission:'any',
  autoStopH2H:true,
  humanTransfers:'allow',
  holdingLimit:0,
  allowMidSeasonJoin:true,
  requireCode:true,
  notifyTurnReady:true,
  notifyTransfer:true,
  notifyH2H:true
}

function ensureMpSettings(){
  if(!s)return {...DEFAULT_MP_SETTINGS}
  if(!s.mpSettings||typeof s.mpSettings!=='object')s.mpSettings={...DEFAULT_MP_SETTINGS}
  for(const [k,def] of Object.entries(DEFAULT_MP_SETTINGS)){
    if(s.mpSettings[k]===undefined)s.mpSettings[k]=def
  }
  s.mpSettings.maxPlayers=clip(Number(s.mpSettings.maxPlayers)||10,2,10)
  return s.mpSettings
}

function v25FacilityLevel(id,clubId=s?.id){
  if(clubId===s?.id)return clip(s?.facilities?.[id]||1,1,5)
  const tier=tierOfLeague(league(clubId))
  const pw=power(team(clubId))
  return clip(Math.round((pw-56)/9)-(tier-1),1,5)
}
function tierOfLeague(l){
  if(typeof PYRAMIDS==='undefined')return 1
  for(const pyr of PYRAMIDS){
    const idx=pyr.tiers.indexOf(l)
    if(idx>=0)return idx+1
  }
  return 1
}
function parentTopLeague(l){
  if(typeof PYRAMIDS!=='undefined'){
    for(const pyr of PYRAMIDS){
      if(pyr.tiers.includes(l))return pyr.tiers[0]
    }
  }
  return l
}
function leaguePrestige(l){
  const top=parentTopLeague(l),tier=tierOfLeague(l)
  const topScore=top===1?42:top===2?40:top===3||top===4?39:top===5?36:top===6?32:top===0||top===7?31:top===8||top===9||top===10||top===11?28:top===14||top===15||top===18?26:24
  return Math.round(tier===1?topScore:tier===2?topScore*0.55:topScore*0.22)
}
function clubEuroStatus(clubId){
  if(!s?.cups)return null
  for(const id of ['ucl','uel','uecl']){
    const c=s.cups.find(x=>x.id===id)
    if(c&&c.participants?.includes(clubId))return id
  }
  return null
}
function clubReputationBreakdown(clubId=s?.id){
  const c=team(clubId)
  if(!c)return {total:30,league:15,squad:10,form:0,euro:0,facilities:0,tier:1,euroCup:null}
  const l=league(clubId),tier=tierOfLeague(l)
  const lgScore=leaguePrestige(l)
  const pw=power(c)
  const sqScore=Math.round(clip((pw-54)*0.72,0,32))
  // Form & League rank
  const tbl=table(l)
  const pos=Math.max(1,tbl.findIndex(x=>x.i===clubId)+1)
  const rankBonus=tbl.length>1?Math.round((1-(pos-1)/(tbl.length-1))*6)-2:0
  const recent=(c.form||[]).slice(-5)
  const formPts=recent.reduce((a,r)=>a+(r==='В'||r===1?1:r==='Н'||r===0?0:-0.7),0)
  const formScore=Math.round(clip(rankBonus*0.5+formPts*0.4,-2,6))
  // Euro & Trophies
  const ec=clubEuroStatus(clubId)
  const ecBonus=ec==='ucl'?6:ec==='uel'?3:ec==='uecl'?1.5:0
  const coefBonus=clip((s?.euroCoef?.[clubId]||0)*0.12,0,4)
  const trophyBonus=clubId===s?.id?clip((s.trophies?.length||0)*1.5,0,4):0
  const euroScore=Math.round(clip(ecBonus+coefBonus+trophyBonus,0,12))
  // Facilities
  const avgFac=V25_FACILITIES.reduce((a,f)=>a+(v25FacilityLevel(f.id,clubId)-1),0)/V25_FACILITIES.length
  const facScore=Math.round(clip(avgFac*1.5,0,6))
  const total=clip(lgScore+sqScore+formScore+euroScore+facScore,5,99)
  return {total,league:lgScore,squad:sqScore,form:formScore,euro:euroScore,facilities:facScore,tier,euroCup:ec,pos,power:pw}
}
function clubReputation(clubId=s?.id){
  return clubReputationBreakdown(clubId).total
}
function facilityUpgradeCost(id,clubId=s?.id){
  const def=V25_FACILITIES.find(x=>x.id===id)
  if(!def)return 3
  const cur=v25FacilityLevel(id,clubId)
  const tier=tierOfLeague(league(clubId))
  const tierScale=tier===1?1.0:tier===2?0.55:0.30
  return Math.round(def.baseCost*cur*(1+(cur-1)*0.35)*tierScale*10)/10
}
function v25FacilityUpkeep(clubId=s?.id){
  if(!s?.facilities)return 0
  const tier=tierOfLeague(league(clubId))
  const tierScale=tier===1?1.0:tier===2?0.60:0.35
  return Math.round(V25_FACILITIES.reduce((acc,f)=>acc+Math.max(0,(s.facilities[f.id]||1)-1)*f.upkeep*tierScale,0)*100)/100
}
function tvRightsByTier(clubId=s?.id){
  const l=league(clubId),top=parentTopLeague(l),tier=tierOfLeague(l)
  const topBase=top===1?1.05:top===2||top===3||top===4?0.80:top===5?0.64:top===0?0.52:top===6||top===7?0.44:0.36
  const tierBase=tier===1?topBase:tier===2?topBase*0.38:topBase*0.14
  const rep=clubReputation(clubId)
  const tbl=table(l)
  const pos=Math.max(1,tbl.findIndex(x=>x.i===clubId)+1)
  const rankMult=tbl.length>1?(1.22-((pos-1)/(tbl.length-1))*0.30):1.0
  const repMult=0.80+rep/220
  return Math.round(tierBase*rankMult*repMult*100)/100
}
function sponsorMerchIncome(clubId=s?.id){
  const c=team(clubId)
  if(!c)return 0.1
  const rep=clubReputation(clubId)
  const commLvl=v25FacilityLevel('comm',clubId)
  const commMult=1+(commLvl-1)*0.15+(clubId===s.id?(jobScore(s,"comm")-70)*.002:0)
  const ec=clubEuroStatus(clubId)
  const euroMult=ec==='ucl'?1.35:ec==='uel'?1.18:ec==='uecl'?1.10:1.0
  const stars=c.players.filter(p=>p.r>=85).length
  const base=(rep/100)*0.48+stars*0.045
  return Math.round(base*commMult*euroMult*100)/100
}
function vipMatchdayBonus(clubId=s?.id){
  const rep=clubReputation(clubId)
  const vipLvl=v25FacilityLevel('vip',clubId)
  const seats=clubId===s?.id?(s.seat||20):Math.round(12+rep*0.55)
  const rate=clip(0.32+rep*0.0055,0.25,0.98)
  return Math.round((seats/30)*rate*(vipLvl-1)*0.18*(0.65+rep/90)*100)/100
}
function estimatedRoundRevenue(clubId=s?.id){
  const tv=tvRightsByTier(clubId)
  const sm=sponsorMerchIncome(clubId)
  const vip=vipMatchdayBonus(clubId)
  const spObj=clubId===s?.id?SPONSORS.find(z=>z.id===s.sponsor):null
  const sp=spObj?spObj.perRound:0
  const dist=clubId===s?.id&&typeof districtEffects==='function'?districtEffects().income:0
  return Math.round((tv+sm+vip+sp+dist)*100)/100
}
function scoutingReach(clubId=s?.id){
  const scoutLvl=v25FacilityLevel('scout',clubId)
  const rep=clubReputation(clubId)
  const score=scoutLvl*18+rep*0.45
  if(score>=95)return {label:'Мировой охват',tier:4,acc:'+20%'}
  if(score>=70)return {label:'Европейский охват',tier:3,acc:'+12%'}
  if(score>=45)return {label:'Национальный охват',tier:2,acc:'+6%'}
  return {label:'Региональный охват',tier:1,acc:'база'}
}
function transferBlockReason(c,p,buy=true){
  if(!c||!p)return 'Игрок недоступен'
  if(p.uid===1926)return 'Игорь Шатов не подлежит продаже или аренде'
  if(p.loan)return 'Действует аренда'
  if(c.players.length<=16)return 'В клубе мин. 16 игроков'
  const need=({в:1,з:3,п:2,н:1}[p.p]||1)
  if(c.players.filter(x=>x.p===p.p).length<=need)return 'Нужен резерв на позицию'
  if(buy){
    const cfg=typeof ensureMpSettings==='function'?ensureMpSettings():null
    const humanSeller=typeof getAllHumanOwners==='function'&&getAllHumanOwners().some(o=>o&&o.id===c.i)
    if(cfg&&cfg.humanTransfers==='forbid'&&humanSeller)return 'Трансферы между игроками отключены в настройках сети'
    if(cfg&&cfg.humanTransfers==='host_approve'&&humanSeller&&typeof IS_GUEST!=='undefined'&&IS_GUEST)return 'Трансферы между игроками только с одобрения ведущего'
    if(typeof transferWillingness==='function'){
      const tw=transferWillingness(p,s.id)
      if(!tw.willing){
        if(tw.reason&&(/репутац|престиж|евро/i.test(tw.reason)))return 'Игрок не готов к переходу (низкая репутация / нет еврокубков)'
        return tw.reason||'Игрок не готов к переходу (низкая репутация / нет еврокубков)'
      }
    }
    if(typeof afford==='function'){ if(!afford(p)) return 'Недостаточно средств' }
    else if(s.cash<price(p)) return 'Недостаточно средств'
  }
  return ''
}
function transferWillingness(p,targetClubId=s?.id){
  const rep=clubReputation(targetClubId)
  const ec=clubEuroStatus(targetClubId)
  const euroBoost=ec==='ucl'?8:ec==='uel'?4:ec==='uecl'?2:0
  const effRep=rep+euroBoost
  const expectedRep=clip((p.r-50)*2.1,10,92)
  const diff=effRep-expectedRep
  // Prevent unrealistic 86+ superstars joining low-reputation lower-tier clubs
  if(p.r>=86&&effRep<40){
    return {willing:false,score:clip(Math.round(40+diff),5,38),wageMult:1.45,reason:'Игрок уровня '+p.r+' хочет выступать в более престижной лиге (нужна репутация ≥ 40, сейчас '+effRep+')'}
  }
  if(p.r>=80&&effRep<28){
    return {willing:false,score:clip(Math.round(45+diff),10,42),wageMult:1.35,reason:'Недостаточная репутация клуба ('+effRep+') для игрока с рейтингом '+p.r}
  }
  const score=clip(Math.round(72+diff*0.85),25,99)
  const wageMult=Math.round(clip(1.0-diff*0.005,0.85,1.35)*100)/100
  const reason=score>=80?'Охотно перейдёт (высокая репутация клуба)':score>=55?'Готов к переговорам':'Потребует повышенную зарплату (×'+wageMult+')'
  return {willing:true,score,wageMult,reason}
}
function creditTerms(clubId=s?.id){
  const rep=clubReputation(clubId)
  const ffp=ffpStatus()
  const revBase=estimatedRoundRevenue(clubId)*30
  const ffpMult=ffp.level==='ok'?1.0:ffp.level==='warn'?0.70:0.40
  const maxLimit=Math.round(clip((8+rep*0.55+revBase*0.35)*ffpMult,5,80))
  const ffpRatePen=ffp.level==='breach'?0.05:ffp.level==='warn'?0.02:0
  const rate=Math.round(clip(0.145-rep*0.0009+ffpRatePen,0.04,0.18)*1000)/1000
  return {maxLimit,rate,ratePct:Math.round(rate*1000)/10}
}

function ensureV25(){
  if(!s)return
  // 1. Migrate old saves (372 clubs -> full db with lower divisions) without touching 0..371
  if(Array.isArray(db)&&s.clubs.length<db.length){
    for(let i=s.clubs.length;i<db.length;i++){
      let [name,pl]=db[i]
      let players=pl.map(([n,p,m,g,rate],k)=>({
        n,p,m,g,r:rate??clip(Math.round(rates[i]-4+(k%5)),48,85),
        uid:i*100+k,goals:0,fit:100,byLeague:{},st:ST_EMPTY()
      }))
      let c={i,name,players,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0,form:[]}
      ensureClubSt(c)
      for(let p of c.players)ensurePlayerV2(p,i)
      s.clubs.push(c)
    }
  }
  // 2. Dynamic league assignment map (enables promotion & relegation while preserving exact club indices 0..N)
  if(!Array.isArray(s.leagueOf)||s.leagueOf.length<s.clubs.length){
    s.leagueOf=leagueIDs.slice()
    while(s.leagueOf.length<s.clubs.length)s.leagueOf.push(leagueIDs[s.leagueOf.length]??0)
  }
  if(!Array.isArray(s.draw)||s.draw.length<L.length){
    s.draw??=[]
    for(let j=s.draw.length;j<L.length;j++)s.draw.push(schedule(j))
  }
  // 3. Facilities (Levels 1-5), Budget Split, Credit Line, FFP
  if(!s.facilities||typeof s.facilities!=='object'){
    s.facilities={base:1,med:1,scout:1,academy:1,comm:1,vip:1}
  }
  for(const f of V25_FACILITIES)s.facilities[f.id]=clip(s.facilities[f.id]||1,1,5)
  if(s.budgetSplit==null)s.budgetSplit=50
  if(!s.credit||typeof s.credit!=='object')s.credit={debt:0,rate:0.08,payment:0}
  if(!Array.isArray(s.ffpHistory))s.ffpHistory=[]
  // 4. Club Relations (derbies)
  if(!s.clubRelations||typeof s.clubRelations!=='object'){
    s.clubRelations={}
    for(const [na,nb,sc] of V25_DERBIES){
      let ca=s.clubs.find(c=>c.name===na),cb=s.clubs.find(c=>c.name===nb)
      if(ca&&cb)s.clubRelations[v25RelKey(ca.i,cb.i)]=sc
    }
  }
  // 5. Transfers & Incoming Offers
  if(!Array.isArray(s.incomingOffers))s.incomingOffers=[]
  if(!Array.isArray(s.transferFeed))s.transferFeed=[]
  if(!Array.isArray(s.seasonArchive))s.seasonArchive=[]
  // 6. Multi-Club Holding
  if(!s.holding||typeof s.holding!=='object')s.holding={ownedClubs:[s.id],clubCash:{}}
  if(!Array.isArray(s.holding.ownedClubs)||!s.holding.ownedClubs.length)s.holding.ownedClubs=[s.id]
  if(!s.holding.ownedClubs.includes(s.id))s.holding.ownedClubs.unshift(s.id)
  if(!s.holding.clubCash||typeof s.holding.clubCash!=='object')s.holding.clubCash={}
  // 7. Multi-owner array (deduplicated by slotId, slot 1 synced to s.second reference)
  if(!Array.isArray(s.owners))s.owners=[]
  const bySlot=new Map()
  for(const o of s.owners){
    if(!o||typeof o!=='object')continue
    const sid=Number(o.slotId)||1
    o.slotId=sid
    if(!bySlot.has(sid))bySlot.set(sid,o)
  }
  if(s.second){
    const sid=Number(s.second.slotId)||1
    s.second.slotId=sid
    bySlot.set(sid,s.second)
  }
  s.owners=[...bySlot.values()].sort((a,b)=>a.slotId-b.slotId).slice(0,9)
  if(!s.second&&s.owners.length)s.second=s.owners[0]
  if(!s.simControl||typeof s.simControl!=='object')s.simControl={paused:false,pausedBy:'',hostReady:false,h2hLock:null}
  ensureMpSettings()
  // Ensure every human-owned club's league is active
  if(Array.isArray(s.activeLeagues)){
    const humanClubIds=[s.id,...s.owners.map(o=>o.id),...(s.holding?.ownedClubs||[])]
    for(const cid of humanClubIds){
      const lg=league(cid)
      if(lg>=0&&!s.activeLeagues.includes(lg))s.activeLeagues.push(lg)
    }
  }
  // 8. Ensure every player has career & valHistory arrays
  for(const c of s.clubs){
    for(const p of c.players){
      if(!Array.isArray(p.career))p.career=[]
      if(!Array.isArray(p.valHistory))p.valHistory=[{season:s.year,val:price(p)}]
    }
  }
  s.v25=true
}

// === PILLAR 5: PROMOTION & RELEGATION ===
function applyPromotionsAndRelegations(){
  if(typeof PYRAMIDS==='undefined'||!Array.isArray(s.leagueOf))return []
  // Snapshot all league standings BEFORE mutating s.leagueOf to prevent double relegation/promotion in one season
  const snapTables=new Map()
  for(let li=0;li<L.length;li++)snapTables.set(li,table(li).map(c=>({i:c.i,name:c.name})))
  const planned=[]
  const movedSet=new Set()
  for(const pyr of PYRAMIDS){
    for(let ti=0;ti<pyr.tiers.length-1;ti++){
      let upperL=pyr.tiers[ti],lowerL=pyr.tiers[ti+1]
      if(!activeLeague(upperL)&&!activeLeague(lowerL))continue
      let upTbl=snapTables.get(upperL)||[],loTbl=snapTables.get(lowerL)||[]
      let cnt=Math.min(pyr.promo||2,Math.floor(upTbl.length/4),Math.floor(loTbl.length/4))
      if(cnt<1)continue
      let relegated=upTbl.slice(-cnt)
      let promoted=loTbl.slice(0,cnt)
      for(const c of relegated){
        if(!movedSet.has(c.i)){movedSet.add(c.i);planned.push({type:'relegated',club:c.name,id:c.i,fromL:upperL,toL:lowerL,from:L[upperL],to:L[lowerL]})}
      }
      for(const c of promoted){
        if(!movedSet.has(c.i)){movedSet.add(c.i);planned.push({type:'promoted',club:c.name,id:c.i,fromL:lowerL,toL:upperL,from:L[lowerL],to:L[upperL]})}
      }
    }
  }
  const humanIds=new Set([s.id,...(s.owners||[]).map(o=>o?.id),...(s.holding?.ownedClubs||[])])
  for(const m of planned){
    s.leagueOf[m.id]=m.toL
    if(humanIds.has(m.id)&&Array.isArray(s.activeLeagues)&&!s.activeLeagues.includes(m.toL)){
      s.activeLeagues.push(m.toL)
      if(Array.isArray(s.draw)&&!s.draw[m.toL])s.draw[m.toL]=schedule(m.toL)
    }
  }
  if(planned.length){
    let myMove=planned.find(m=>m.id===s.id)
    if(myMove){
      note((myMove.type==='promoted'?'⬆ Повышение в классе! ':'⬇ Вылет из дивизиона: ')+myMove.club+' ('+myMove.from+' → '+myMove.to+')')
    }
    let summary=planned.slice(0,8).map(m=>(m.type==='promoted'?'⬆ ':'⬇ ')+m.club+' → '+m.to).join('; ')
    s.worldNews.unshift({w:s.week,text:'Итоги повышений и вылетов: '+summary})
  }
  return planned
}

function recordSeasonArchiveAndCareers(year=s.year){
  if(!s)return
  // 1. Club Season Archive
  let myTbl=table(league(s.id))
  let pos=myTbl.findIndex(c=>c.i===s.id)+1
  let cMine=mine()
  const leagueMatches=s.tournLog?.league?.[league(s.id)]||[]
  const topSc=aggregate33(leagueMatches,null,s.id).filter(p=>p.v[2]>0).sort((a,b)=>b.v[2]-a.v[2])[0]
  const full=new Map(aggregate33(comps33().flatMap(c=>c.list)).map(p=>[p.id,p]))
  let netFin=Math.round(sum((s.ledger||[]).map(x=>x[2]))*100)/100
  s.seasonArchive??=[]
  s.seasonArchive.unshift({
    season:year,clubId:s.id,club:cMine.name,league:L[league(s.id)],
    pos,pts:pts(cMine),gf:cMine.f,ga:cMine.a,
    topScorer:topSc?(name33(topSc.id)+' ('+topSc.v[2]+')'):'—',
    netFin,trophies:(s.trophies||[]).filter(t=>Number(t[0])===year).length
  })
  // 2. FFP 3-season history
  s.ffpHistory??=[]
  s.ffpHistory.push({season:year,net:netFin})
  if(s.ffpHistory.length>3)s.ffpHistory.shift()
  // 3. Record Player Career Logs + Position-aware 30+ decline + Retirements + Regens
  let retiredCount=0
  const acadLvl=v25FacilityLevel('academy')
  for(const c of s.clubs){
    const lgName=L[league(c.i)]||''
    let toRetire=[]
    for(const p of c.players){
      const st=pst(p)
      const totals=full.get(p.uid)
      p.career??=[]
      if(totals||st.apps>0||c===cMine){
        p.career.push({season:year,club:totals?[...totals.clubs].map(titleOf).join(' / '):c.name,league:lgName,apps:totals?.n??st.apps,goals:totals?.v[2]??st.g,assists:totals?.v[3]??st.a,avgRating:(totals?.avg||st.avg||0).toFixed(2),ovr:p.r,minutes:totals?.v[1]??st.mins,mvp:totals?.star||0})
        if(p.career.length>15)p.career.shift()
      }
      p.valHistory??=[]
      p.valHistory.push({season:year,val:price(p)})
      if(p.valHistory.length>8)p.valHistory.shift()
      // Position-aware realistic decline for 30+
      const ageNext=(p.age||24)+1
      if(ageNext>=31){
        let drop=0
        if(p.p==='в')drop=ageNext>=37?2:ageNext>=35?1:0
        else if(p.p==='з')drop=ageNext>=36?2:ageNext>=33?1:0
        else drop=ageNext>=35?2:ageNext>=31?1:0
        if(drop>0)p.r=Math.max(48,p.r-drop)
      }
      // Retirement check (35-40+, never shrink squad below 15, never retire uid 1926)
      if(ageNext>=35&&p.uid!==1926&&c.players.length-toRetire.length>15){
        let retProb=ageNext>=40?0.95:ageNext>=38?0.55:ageNext>=36?0.28:0.12
        if(p.p==='в')retProb*=0.6
        if(Math.random()<retProb)toRetire.push(p)
      }
    }
    for(const rp of toRetire){
      c.players.splice(c.players.indexOf(rp),1)
      retiredCount++
      if(c===cMine)note('Завершение карьеры • '+rp.n+' ('+(rp.age+1)+' лет) повесил бутсы на гвоздь.')
      // Replenish with youth regen
      let baseMin=c===cMine?(58+acadLvl*3):(54+Math.max(0,Math.floor((rates[c.i]-60)/4)))
      let potMin=c===cMine?(74+acadLvl*4):70
      let regen=makeYouth(baseMin,Math.min(94,potMin))
      regen.academy=(c===cMine)
      c.players.push(regen)
    }
  }
  if(retiredCount>0)s.worldNews.unshift({w:0,text:'Межсезонье: '+retiredCount+' ветеранов завершили карьеру, клубы пополнили воспитанники академий.'})
}

// === PILLAR 6: FINANCES, FFP, CREDIT, BUDGET SLIDER, FACILITIES ===
function ffpStatus(){
  const hist=s.ffpHistory||[]
  const curNet=Math.round(sum((s.ledger||[]).map(x=>x[2]))*100)/100
  const total3y=Math.round((sum(hist.map(x=>x.net))+curNet)*100)/100
  const rnds=Math.max(20,rounds(s.id)||30)
  const wagesSeason=(sum(mine().players.map(wage))+(s.staff?sum(s.staff.map(x=>x.wage)):0))*rnds
  const estRev=Math.max(5,estimatedRoundRevenue(s.id)*rnds+(s.seat||20)*0.35)
  const scr=Math.round(((wagesSeason+Math.max(0,s.spent||0)*0.35)/estRev)*100)
  if(total3y<-35||scr>95)return {level:'breach',label:'Риск санкций FFP',color:'red',total3y,scr}
  if(total3y<-18||scr>75)return {level:'warn',label:'Предупреждение FFP',color:'gold',total3y,scr}
  return {level:'ok',label:'Соответствует FFP',color:'green',total3y,scr}
}
function setBudgetSplit(val){
  s.budgetSplit=clip(Number(val)||50,15,85)
  const totalPool=Math.max(10,s.cash*0.85+10)
  s.limit=Math.round(totalPool*(s.budgetSplit/100))
  s.cap=Math.max(0.5,Math.round((1.5+(100-s.budgetSplit)*0.05)*10)/10)
  saveCareer()
  render()
}
function takeCredit(amount){
  const a=Number(amount)||10
  const terms=creditTerms(s.id)
  if((s.credit?.debt||0)+a>terms.maxLimit)return toast('Максимальный кредитный лимит для вашего клуба — '+fmt(terms.maxLimit))
  s.credit??={debt:0,rate:terms.rate,payment:0}
  s.credit.rate=terms.rate
  s.credit.debt=Math.round((s.credit.debt+a*(1+terms.rate))*100)/100
  s.credit.payment=Math.round((s.credit.debt/18)*100)/100
  money(a,'Банковский кредит (под '+terms.ratePct+'%)')
  note('Финансы • Оформлена кредитная линия +'+fmt(a)+' под '+terms.ratePct+'% (к возврату '+fmt(s.credit.debt)+').')
  render()
}
function repayCredit(amount){
  if(!s.credit||s.credit.debt<=0)return toast('Долг уже погашен')
  const pay=Math.min(s.credit.debt,Number(amount)||s.credit.debt)
  if(s.cash<pay)return toast('Недостаточно средств в кассе')
  s.credit.debt=Math.round((s.credit.debt-pay)*100)/100
  if(s.credit.debt<=0.05){s.credit.debt=0;s.credit.payment=0}
  money(-pay,'Погашение банковского кредита')
  toast('Погашено '+fmt(pay))
  render()
}
function upgradeFacility(id){
  const def=V25_FACILITIES.find(x=>x.id===id);if(!def)return
  const cur=v25FacilityLevel(id)
  if(cur>=5)return toast(def.name+' уже на максимальном 5-м уровне')
  const costUpgrade=facilityUpgradeCost(id,s.id)
  if(s.cash<costUpgrade)return toast('Нужно '+fmt(costUpgrade)+' для улучшения')
  money(-costUpgrade,'Инфраструктура • '+def.name+' (ур. '+(cur+1)+')')
  s.facilities[id]=cur+1
  note('Инфраструктура • '+def.name+' улучшена до ур. '+(cur+1)+'!')
  toast(def.name+' → ур. '+(cur+1))
  render()
}
function tickFinancesV25(){
  if(!s)return
  const upk=v25FacilityUpkeep()
  if(upk>0)money(-upk,'Содержание инфраструктуры клуба')
  const sm=sponsorMerchIncome(s.id)
  if(sm>0)money(sm,'Коммерция и мерч (репутация '+clubReputation(s.id)+')')
  const vip=vipMatchdayBonus(s.id)
  if(vip>0)money(vip,'VIP-ложи и матчдэй')
  if(s.credit&&s.credit.debt>0){
    const pay=Math.min(s.credit.debt,s.credit.payment||0.5)
    s.credit.debt=Math.round((s.credit.debt-pay)*100)/100
    if(s.credit.debt<=0.05){s.credit.debt=0;s.credit.payment=0}
    money(-pay,'Платёж по кредитной линии')
  }
}
function v25FinanceExtras(){
  const ffp=ffpStatus()
  const repB=clubReputationBreakdown(s.id)
  const tv=tvRightsByTier(s.id)
  const sm=sponsorMerchIncome(s.id)
  const vipInc=vipMatchdayBonus(s.id)
  const terms=creditTerms(s.id)
  const reach=scoutingReach(s.id)
  const split=s.budgetSplit??50
  const tierScale=repB.tier===1?1.0:repB.tier===2?0.60:0.35
  const facRows=V25_FACILITIES.map(f=>{
    const lvl=v25FacilityLevel(f.id)
    const nextCost=facilityUpgradeCost(f.id,s.id)
    const upk=Math.round(Math.max(0,lvl-1)*f.upkeep*tierScale*100)/100
    return row(
      '<b>'+f.name+'</b> <span class="badge-acad">Ур. '+lvl+'/5</span><small>'+f.desc+' • содержание '+fmt(upk)+'/тур</small>',
      lvl>=5?btn('Макс.','',true):btn('Улучшить • '+fmt(nextCost),"upgradeFacility('"+f.id+"')",s.cash<nextCost)
    )
  }).join('')
  const repCard=box('Репутация клуба и цепочка факторов ('+repB.total+' / 100)',
    '<div class="bar" style="margin:0 0 12px"><div style="width:'+repB.total+'%"></div></div>'+
    row('Престиж лиги и дивизиона (Ур. '+repB.tier+')','<b>+'+repB.league+'</b>')+
    row('Сила состава ('+Math.round(repB.power)+')','<b>+'+repB.squad+'</b>')+
    row('Текущая форма и место (#'+repB.pos+')','<b>'+(repB.form>=0?'+':'')+repB.form+'</b>')+
    row('Еврокубки и трофеи'+(repB.euroCup?' ('+repB.euroCup.toUpperCase()+')':''),'<b>+'+repB.euro+'</b>')+
    row('Инфраструктура клуба','<b>+'+repB.facilities+'</b>')+
    row('Охват скаутской сети','<b>'+reach.label+'</b> ('+reach.acc+')')+
    '<small>Репутация напрямую определяет ТВ-права, спонсоров/мерч, VIP-доход, ставку и лимит кредита, а также готовность звёзд переходить в ваш клуб.</small>'
  )
  return repCard+grid(
    box('Финансовый баланс, FFP и Кредит',
      row('Статус FFP (3 сезона / SCR)','<b class="'+ffp.color+'">'+ffp.label+' ('+(ffp.total3y>=0?'+':'')+fmt(ffp.total3y)+' · SCR '+ffp.scr+'%)</b>')+
      row('ТВ-права (лига + место + репутация)','<span class="green">+'+fmt(tv)+'/тур</span>')+
      row('Коммерция и мерч (реп. + звёзды + комм.)','<span class="green">+'+fmt(sm)+'/тур</span>')+
      row('VIP-доход стадиона (Ур. '+v25FacilityLevel('vip')+'/5)','<span class="green">+'+fmt(vipInc)+'/тур</span>')+
      row('Лимит и ставка банка','<b>до '+fmt(terms.maxLimit)+' под '+terms.ratePct+'%</b>')+
      row('Кредитный долг','<b class="'+(s.credit?.debt>0?'red':'green')+'">'+fmt(s.credit?.debt||0)+'</b>'+(s.credit?.payment?' <small>('+fmt(s.credit.payment)+'/тур)</small>':''))+
      '<div class="row wrap" style="margin:8px 0">'+
        btn('Кредит +5 млн','takeCredit(5)',(s.credit?.debt||0)+5>terms.maxLimit)+
        btn('Кредит +15 млн','takeCredit(15)',(s.credit?.debt||0)+15>terms.maxLimit)+
        btn('Погасить 5 млн','repayCredit(5)',!(s.credit?.debt>0)||s.cash<5)+
        btn('Погасить всё','repayCredit(999)',!(s.credit?.debt>0)||s.cash<(s.credit?.debt||0))+
      '</div>'+
      '<div class="line"><label>Распределение бюджета: Трансферы ('+split+'%) ↔ Зарплаты ('+(100-split)+'%)</label>'+
      '<input type="range" min="15" max="85" value="'+split+'" style="width:100%" onchange="setBudgetSplit(this.value)">'+
      '<small>Лимит трансферов: <b>'+fmt(s.limit)+'</b> • Потолок зарплат: <b>'+fmt(s.cap)+'/тур</b></small></div>'
    ),
    box('Инфраструктура клуба (Уровни 1–5 · цены по дивизиону)',facRows)
  )
}
function isTransferWindowOpen(){
  const rds=rounds(s.id)
  return s.week<=4||(s.week>=Math.floor(rds/2)-2&&s.week<=Math.floor(rds/2)+2)
}
function tickTransferMarketV25(){
  if(!s||!isTransferWindowOpen())return
  // 1. AI-to-AI transfers (2 deals per window round for lively world)
  for(let k=0;k<2;k++){
    let buyer=pick(s.clubs.filter(c=>c.i!==s.id&&!(s.holding?.ownedClubs?.includes(c.i))))
    let seller=pick(s.clubs.filter(c=>c.i!==s.id&&c.i!==buyer.i&&c.players.length>17))
    if(!buyer||!seller)continue
    let pl=pick(seller.players.filter(p=>!p.loan&&p.uid!==1926&&p.r>=rates[buyer.i]-6&&p.r<=rates[buyer.i]+5))
    if(!pl)continue
    let fee=Math.round(price(pl)*(0.9+Math.random()*0.25)*10)/10
    seller.players.splice(seller.players.indexOf(pl),1)
    buyer.players.push(pl)
    sellOn32(pl,seller,fee)
    adjustClubRelation(buyer.i,seller.i,4)
    s.transferFeed.unshift({w:s.week+1,text:'⇄ '+pl.n+' ('+pl.r+'): '+seller.name+' → '+buyer.name+' за '+fmt(fee)})
  }
  if(s.transferFeed.length>30)s.transferFeed.length=30
  // 2. Incoming transfer/loan offer for user's player
  s.incomingOffers=s.incomingOffers.filter(o=>o.expires>s.week&&mine().players.some(p=>p.uid===o.uid))
  if(s.incomingOffers.length<3&&mine().players.length>16&&Math.random()<0.48){
    let cand=pick(mine().players.filter(p=>p.uid!==1926&&!p.loan))
    if(!cand)return
    let bidder=pick(s.clubs.filter(c=>c.i!==s.id&&rates[c.i]>=cand.r-8))
    if(cand&&bidder){
      let isLoan=cand.age<=22&&Math.random()<0.4
      let rel=getClubRelation(s.id,bidder.i)
      let baseVal=price(cand)
      let offerFee=Math.round(baseVal*(isLoan?0.12:(0.92+Math.random()*0.26+(rel>20?0.05:0)))*10)/10
      let buyout=isLoan?Math.round(baseVal*1.2*10)/10:0
      let id='off_'+(s.year)+'_'+s.week+'_'+cand.uid+'_'+bidder.i
      if(!s.incomingOffers.some(x=>x.uid===cand.uid&&x.from===bidder.i)){
        s.incomingOffers.unshift({
          id,type:isLoan?'loan':'transfer',uid:cand.uid,playerName:cand.n,playerRate:cand.r,
          from:bidder.i,fromName:bidder.name,fee:Math.max(0.2,offerFee),buyout,
          patience:2,expires:s.week+3,status:'open'
        })
        note('Входящее предложение • '+bidder.name+' предлагает '+fmt(offerFee)+(isLoan?' (аренда + выкуп '+fmt(buyout)+')':'')+' за '+cand.n)
      }
    }
  }
}
function respondOffer(id,action){
  const idx=s.incomingOffers.findIndex(o=>o.id===id)
  if(idx<0)return
  const o=s.incomingOffers[idx]
  const pl=mine().players.find(p=>p.uid===o.uid)
  const buyer=team(o.from)
  if(!pl||!buyer||pl.loan||!canSell(mine(),pl)){s.incomingOffers.splice(idx,1);render();return}
  if(action==='reject'){
    adjustClubRelation(s.id,o.from,-4)
    s.incomingOffers.splice(idx,1)
    toast('Предложение от '+o.fromName+' отклонено')
    render();return
  }
  if(action==='counter'){
    const bump=Math.round(o.fee*1.18*10)/10
    o.patience--
    if(o.patience<0||Math.random()<clip(.35-(jobScore(s,"sd",1)-70)*.005,.2,.5)){
      adjustClubRelation(s.id,o.from,-6)
      s.incomingOffers.splice(idx,1)
      toast(o.fromName+' вышел из переговоров')
    }else{
      o.fee=bump
      toast(o.fromName+' повысил предложение до '+fmt(bump)+'!')
    }
    render();return
  }
  if(action==='accept'){
    if(o.type==='loan'){
      mine().players.splice(mine().players.indexOf(pl),1)
      buyer.players.push(pl)
      pl.loan={from:s.id,to:o.from,until:s.year+1,buyout:o.buyout,fee:o.fee,fromName:mine().name,toName:buyer.name}
      money(o.fee,'Аренда игрока • '+pl.n+' → '+buyer.name)
      s.transferFeed.unshift({w:s.week+1,text:'📋 Аренда: '+pl.n+' → '+buyer.name+' ('+fmt(o.fee)+', выкуп '+fmt(o.buyout)+')'})
    }else{
      mine().players.splice(mine().players.indexOf(pl),1)
      buyer.players.push(pl)
      money(o.fee,'Продажа игрока • '+pl.n+' → '+buyer.name)
      s.transferFeed.unshift({w:s.week+1,text:'💰 Трансфер: '+pl.n+' ('+mine().name+' → '+buyer.name+') за '+fmt(o.fee)})
    }
    adjustClubRelation(s.id,o.from,10)
    s.incomingOffers.splice(idx,1)
    toast('Сделка с '+buyer.name+' оформлена!')
    render()
  }
}
function openAdvancedTransfer(clubId,uid){
  const seller=team(clubId),pl=seller?.players.find(p=>p.uid===uid)
  if(!seller||!pl||pl.loan||seller===mine()||!canSell(seller,pl))return
  const rel=getClubRelation(s.id,clubId)
  const relMult=rel>=30?0.9:rel<=-30?1.22:1.0
  const _v30Mod=typeof v30TransferFeeMod==='function'?v30TransferFeeMod(pl,s,true):1
  const base=Math.round(price(pl)*relMult*_v30Mod*10)/10
  const clause=Math.round(price(pl)*1.45*10)/10
  const loanFee=Math.max(0.2,Math.round(base*0.14*10)/10)
  const isHolding=s.holding?.ownedClubs?.includes(clubId)
  const mySwapOpts=mine().players.filter(p=>p.uid!==1926&&!p.loan).map(p=>'<option value="'+p.uid+'">'+escapeText(p.n)+' ('+p.r+', '+fmt(price(p))+')</option>').join('')
  modal('Переговоры • '+pl.n+' ('+seller.name+')',
    '<p>Отношения между клубами: <b>'+(isHolding?'Внутри холдинга (приоритет)':rel>=25?'Дружественные ('+rel+')':rel<=-25?'Принципиальные соперники ('+rel+')':'Нейтральные ('+rel+')')+'</b></p>'+
    row('Рыночная оценка (с учётом отношений)','<b>'+fmt(isHolding?Math.round(base*0.5*10)/10:base)+'</b>')+
    row('Отступные (мгновенный выкуп)','<b>'+fmt(clause)+'</b>')+
    '<div style="margin:10px 0"><b>1. Аренда с правом выкупа</b><div class="row wrap" style="margin-top:4px"><small>Плата за аренду: '+fmt(isHolding?0:loanFee)+' • Выкуп: '+fmt(base)+'</small>'+btn(isHolding?'Аренда внутри холдинга (0 €)':'Оформить аренду','execAdvDeal(\'loan\','+clubId+','+uid+')',!isHolding&&s.cash<loanFee)+'</div></div>'+
    '<div style="margin:10px 0"><b>2. Выкуп по отступным (без торга)</b><div class="row wrap" style="margin-top:4px"><small>Клуб не может отказать</small>'+btn('Активировать • '+fmt(clause),'execAdvDeal(\'clause\','+clubId+','+uid+')',s.cash<clause)+'</div></div>'+
    '<div style="margin:10px 0"><b>3. Обмен игроком с доплатой</b><div class="row wrap" style="margin-top:4px"><select id="swapUid">'+mySwapOpts+'</select>'+btn('Предложить обмен','execAdvDeal(\'swap\','+clubId+','+uid+')',!mySwapOpts)+'</div></div>'
  )
}
function execAdvDeal(kind,clubId,uid){
  const seller=team(clubId),pl=seller?.players.find(p=>p.uid===uid)
  if(!seller||!pl||pl.loan||seller===mine()||!canSell(seller,pl))return
  const rel=getClubRelation(s.id,clubId)
  const isHolding=s.holding?.ownedClubs?.includes(clubId)
  const _v30Mod=typeof v30TransferFeeMod==='function'?v30TransferFeeMod(pl,s,true):1
  const base=Math.round(price(pl)*(rel>=30?0.9:rel<=-30?1.22:1.0)*_v30Mod*10)/10
  if(kind==='loan'){
    const fee=isHolding?0:Math.max(0.2,Math.round(base*0.14*10)/10)
    if(s.cash<fee)return toast('Недостаточно средств')
    seller.players.splice(seller.players.indexOf(pl),1)
    pl.loan={from:clubId,to:s.id,until:s.year+1,buyout:base,fee,fromName:seller.name}
    mine().players.push(pl)
    if(fee>0)money(-fee,'Аренда игрока • '+pl.n)
    adjustClubRelation(s.id,clubId,8)
    s.transferFeed.unshift({w:s.week+1,text:'📋 Аренда: '+pl.n+' ('+seller.name+' → '+mine().name+', выкуп '+fmt(base)+')'})
    D.close();toast(pl.n+' арендован с правом выкупа!');render();return
  }
  if(kind==='clause'){
    const clause=Math.round(price(pl)*1.45*10)/10
    if(s.cash<clause)return toast('Недостаточно средств')
    seller.players.splice(seller.players.indexOf(pl),1)
    mine().players.push(pl)
    sellOn32(pl,seller,clause)
    money(-clause,'Отступные • '+pl.n)
    s.spent+=clause
    adjustClubRelation(s.id,clubId,-12)
    s.transferFeed.unshift({w:s.week+1,text:'⚡ Отступные: '+mine().name+' выкупил '+pl.n+' у '+seller.name+' за '+fmt(clause)})
    D.close();toast('Отступные активированы: '+pl.n+' в клубе!');render();return
  }
  if(kind==='swap'){
    const swapUid=Number($('#swapUid')?.value)
    const myPl=mine().players.find(p=>p.uid===swapUid)
    if(!myPl)return toast('Выберите игрока для обмена')
    const diff=Math.max(0,Math.round((base-price(myPl)*0.9)*10)/10)
    if(s.cash<diff)return toast('Нужна доплата '+fmt(diff))
    seller.players.splice(seller.players.indexOf(pl),1)
    mine().players.splice(mine().players.indexOf(myPl),1)
    mine().players.push(pl)
    seller.players.push(myPl)
    if(diff>0){money(-diff,'Обмен '+myPl.n+' ↔ '+pl.n);s.spent+=diff}
    adjustClubRelation(s.id,clubId,10)
    s.transferFeed.unshift({w:s.week+1,text:'⇄ Обмен: '+mine().name+' получил '+pl.n+', '+seller.name+' — '+myPl.n+(diff>0?' + '+fmt(diff):'')})
    D.close();toast('Обмен завершён!');render()
  }
}
function incomingOffersPanel(){
  const list=s.incomingOffers||[]
  const feed=(s.transferFeed||[]).slice(0,8).map(x=>'<div class="mini">Тур '+x.w+' • '+escapeText(x.text)+'</div>').join('')||'<small>Трансферное окно '+(isTransferWindowOpen()?'открыто':'закрыто')+'</small>'
  const rows=list.map(o=>row(
    '<b>'+escapeText(o.playerName)+'</b> ('+o.playerRate+') ← '+escapeText(o.fromName)+'<small>'+(o.type==='loan'?'Аренда + выкуп '+fmt(o.buyout):'Трансфер')+' • Предложение: <b class="green">'+fmt(o.fee)+'</b></small>',
    '<div class="row wrap" style="gap:4px">'+btn('Принять',"respondOffer('"+o.id+"','accept')")+btn('Торг +18%',"respondOffer('"+o.id+"','counter')")+btn('Отказ',"respondOffer('"+o.id+"','reject')")+'</div>'
  )).join('')||'<p class="mini">Входящих предложений пока нет. В трансферное окно (туры 1–4 и середина сезона) клубы активно интересуются игроками.</p>'
  return grid(box('Входящие предложения ('+list.length+')',rows),box('Трансферная лента и слухи',feed))
}

// === PILLAR 9: MULTI-CLUB OWNERSHIP HOLDING ===
function clubValuation(clubId){
  const c=team(clubId)
  if(!c)return 50
  const tier=tierOfLeague(league(clubId))
  const rep=clubReputation(clubId)
  const squadVal=sum(c.players.map(price))
  const facVal=V25_FACILITIES.reduce((a,f)=>a+v25FacilityLevel(f.id,clubId)*1.2,0)*(tier===1?1.0:tier===2?0.55:0.30)
  const tierMult=tier===1?1.15:tier===2?0.72:0.42
  const repMult=0.65+rep/110
  const debtAdj=clubId===s?.id?Math.max(0.75,1-((s.credit?.debt||0)/120)):1.0
  return Math.max(3,Math.round((squadVal*tierMult*repMult+facVal)*debtAdj*10)/10)
}
function buyClubForHolding(clubId){
  const c=team(clubId);if(!c)return
  if(s.holding.ownedClubs.includes(clubId))return toast('Этот клуб уже входит в ваш холдинг')
  const hLim=ensureMpSettings().holdingLimit||0
  if(hLim>0&&s.holding.ownedClubs.length>=hLim)return toast('Лимит холдинга по настройкам сети: максимум '+hLim+' клуб(ов)')
  if(typeof getAllHumanOwners==='function'&&getAllHumanOwners().some(o=>o.id===clubId))return toast('Этот клуб принадлежит другому игроку')
  const val=clubValuation(clubId)
  const totalAvail=s.wallet+Math.max(0,s.cash-2)
  if(totalAvail<val)return toast('Недостаточно средств (нужно '+fmt(val)+', доступно '+fmt(totalAvail)+')')
  if(s.wallet>=val){s.wallet=Math.round((s.wallet-val)*100)/100}
  else{
    const rem=Math.round((val-s.wallet)*100)/100
    s.wallet=0
    money(-rem,'Покупка клуба в холдинг • '+c.name)
  }
  s.holding.ownedClubs.push(clubId)
  s.holding.clubCash[clubId]=Math.max(4,Math.round((rates[clubId]-52)*0.6*10)/10)
  // Auto-activate its league so it simulates!
  const lg=league(clubId)
  if(s.activeLeagues&&!s.activeLeagues.includes(lg))s.activeLeagues.push(lg)
  note('Холдинг • Приобретён клуб '+c.name+' ('+L[lg]+') за '+fmt(val)+'!')
  toast(c.name+' добавлен в ваш холдинг!')
  saveCareer();render()
}
function switchActiveClub(clubId){
  if(!s.holding?.ownedClubs?.includes(clubId)||clubId===s.id)return
  s.holding.clubCash[s.id]=s.cash
  s.id=clubId
  if(s.holding.clubCash[clubId]!=null)s.cash=s.holding.clubCash[clubId]
  view=league(s.id)
  s.plan=null
  enforceTemzaManager()
  toast('Активный клуб холдинга: '+team(clubId).name+' ('+L[view]+')')
  saveCareer();render()
}
function holdingTransferCash(toId,amount){
  const a=Number(amount)||2
  if(s.cash<a+1)return toast('Недостаточно средств в кассе текущего клуба')
  if(!s.holding.ownedClubs.includes(toId)||toId===s.id)return
  money(-a,'Внутрихолдинговый перевод → '+team(toId).name)
  s.holding.clubCash[toId]=Math.round(((s.holding.clubCash[toId]||5)+a)*100)/100
  toast('Переведено '+fmt(a)+' в '+team(toId).name)
  saveCareer();render()
}
function openHoldingModal(){
  const owned=s.holding.ownedClubs
  const lgOpts=L.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')
  const ownedRows=owned.map(id=>{
    const c=team(id),lg=league(id),pos=table(lg).findIndex(x=>x.i===id)+1
    const bal=id===s.id?s.cash:(s.holding.clubCash[id]??5)
    return row(
      club(id)+'<small>'+L[lg]+' • '+pos+' место • Касса '+fmt(bal)+'</small>',
      id===s.id?'<span class="badge-acad">Активный</span>':('<div class="row wrap" style="gap:4px">'+btn('Управлять','D.close();switchActiveClub('+id+')')+btn('+2 млн €','holdingTransferCash('+id+',2);D.close()',s.cash<3)+'</div>')
    )
  }).join('')
  modal('Мультиклубный холдинг • Мои клубы ('+owned.length+')',
    '<p class="mini">Вы можете владеть несколькими клубами в разных странах и дивизионах, мгновенно переключаться между ними, переводить капитал и оформлять бесплатные аренды внутри холдинга.</p>'+
    '<h4>Ваши клубы</h4>'+ownedRows+
    '<h4 style="margin-top:12px">Купить ещё один клуб</h4>'+
    '<div class="row wrap" style="margin-bottom:8px"><select id="holdLg" onchange="renderHoldingBuyList(this.value)">'+lgOpts+'</select><small>Доступно: '+fmt(s.wallet+Math.max(0,s.cash-2))+' (личный капитал + касса)</small></div>'+
    '<div id="holdBuyList"></div>'
  )
  renderHoldingBuyList(0)
}
function renderHoldingBuyList(lgIdx){
  const el=$('#holdBuyList');if(!el)return
  const list=teams(Number(lgIdx)).filter(c=>!s.holding.ownedClubs.includes(c.i)).sort((a,b)=>clubValuation(a.i)-clubValuation(b.i))
  el.innerHTML=list.slice(0,25).map(c=>{
    const val=clubValuation(c.i)
    return row(club(c.i)+'<small>Сила '+rates[c.i]+' • Игроков '+c.players.length+'</small>',btn('Купить • '+fmt(val),'buyClubForHolding('+c.i+');D.close()'))
  }).join('')||'<p class="mini">В этой лиге нет доступных клубов.</p>'
}

// === PILLAR 10: UNIFIED CALENDAR OF ALL EVENTS ===
let calScope='current',calFilter='all'
function setCalScope(sc){calScope=sc;render()}
function setCalFilter(fl){calFilter=fl;render()}
function buildCalendarEvents(){
  const clubIds=calScope==='holding'?(s.holding?.ownedClubs||[s.id]):[s.id]
  const events=[]
  const rds=rounds(s.id)
  const humanIds=(typeof getAllHumanOwners==='function'?getAllHumanOwners():[]).map(o=>o.id).concat([s.id])
  for(let w=0;w<rds;w++){
    const monthIdx=(7+Math.floor(w*10/Math.max(1,rds)))%12
    const months=['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек']
    const dateLbl=months[monthIdx]+' '+(monthIdx<7?s.year+1:s.year)
    // Transfer windows & key checkpoints
    if(w===0)events.push({w:w+1,date:dateLbl,cat:'transfer',badge:'Трансферы',color:'#38bdf8',title:'Открытие летнего трансферного окна',sub:'Доступны переходы, аренды, обмены и входящие офферы'})
    if(w===4)events.push({w:w+1,date:dateLbl,cat:'transfer',badge:'Deadline Day',color:'#f59e0b',title:'Закрытие летнего трансферного окна',sub:'Последний тур для оформления сделок'})
    if(w===Math.floor(rds/2)-2)events.push({w:w+1,date:dateLbl,cat:'transfer',badge:'Трансферы',color:'#38bdf8',title:'Открытие зимнего трансферного окна',sub:'Середина сезона — можно усилить состав'})
    if(w===Math.floor(rds/2)+2)events.push({w:w+1,date:dateLbl,cat:'transfer',badge:'Deadline Day',color:'#f59e0b',title:'Закрытие зимнего трансферного окна',sub:'Дедлайн зимних переходов'})
    if(w===Math.floor(rds/2))events.push({w:w+1,date:dateLbl,cat:'important',badge:'FFP / Спонсор',color:'#a855f7',title:'Промежуточная проверка FFP и спонсорских бонусов',sub:'Оцените финансовый баланс и бюджет'})
    if(w===rds-1)events.push({w:w+1,date:dateLbl,cat:'important',badge:'Итоги сезона',color:'#98e972',title:'Награды сезона, набор академии, повышения и вылеты',sub:'Подведение итогов по всем дивизионам'})

    // League matches for selected club(s)
    for(const cid of clubIds){
      const lg=league(cid),pair=s.draw[lg]?.[w]?.find(p=>p[0]===cid||p[1]===cid)
      if(!pair)continue
      const isHome=pair[0]===cid,oppId=isHome?pair[1]:pair[0]
      const isH2H=humanIds.includes(pair[0])&&humanIds.includes(pair[1])&&pair[0]!==pair[1]
      const played=pair.length>=4
      events.push({
        w:w+1,date:date34(w+1,7),day:7,cat:'match',
        badge:isH2H?'⚔ ОЧНЫЙ МАТЧ':(isHome?'Дома':'В гостях'),
        color:isH2H?'#ef4444':'#22c55e',
        title:team(cid).name+(isHome?' vs ':' @ ')+team(oppId).name,
        sub:L[lg]+(played?(' • Счёт '+pair[2]+':'+pair[3]):' • Запланировано'),
        played,isH2H
      })
    }
    const n=w+1, u=s.cups?.find(c=>c.id==='ucl')
    if(euro34(n)){
      const k=euroWeeks34().indexOf(n), classic=!!u?.pools33, limit=classic?13:17
      const stages=['1/8 · 1','1/8 · 2','1/4 · 1','1/4 · 2','1/2 · 1','1/2 · 2','Финал']
      const pair=u?.schedule?.[k]?.find(p=>clubIds.some(id=>p.includes(id)))
      const label=classic?k<6?'Группа · '+(k+1)+'/6':stages[k-6]:k<8?'Общий этап · '+(k+1)+'/8':k<10?'Стыки · '+(k-7):stages[k-10]
      if(k<limit)events.push({w:n,day:3,date:date34(n,3),cat:'cup',badge:'ЛЧ',color:'#60a5fa',title:'Лига чемпионов · '+label,sub:pair?pair.map(id=>titleOf(id)).join(' — '):'Окно турнира'})
      events.push({w:n,day:3,date:date34(n,3),cat:'cup',badge:'УЕФА',color:'#69c7ff',title:k<15?'Лига Европы и Лига конференций':'Лига Европы',sub:'Окно турниров'})
    }
    if(domestic34(n))events.push({w:n,day:3,date:date34(n,3),cat:'cup',badge:'Кубки',color:'#c084fc',title:'Кубковые соревнования',sub:'Кубки стран и турниры сборных'})
  }
  events.sort((a,b)=>a.w-b.w||(a.day||1)-(b.day||1))
  return events.filter(e=>calFilter==='all'||e.cat===calFilter)
}
function calendarPage(){
  const evs=buildCalendarEvents()
  const curW=s.week+1
  const rows=evs.map(e=>{
    const past=e.w<curW||e.w===curW&&e.day===3&&s.mid34===dayKey()
    const isNow=!past&&e.w===curW&&(!e.day||e.day===Math.max(1,dayIndex(s)))
    return '<div class="row" style="padding:7px 10px;border-radius:8px;margin-bottom:4px;background:'+(e.isH2H?'#31181c':isNow?'#16322b':'#0f1e2b')+';border-left:4px solid '+e.color+'">'+
      '<div><b>Тур '+e.w+'</b> <small>('+e.date+')</small> <span class="badge-acad" style="border-color:'+e.color+';color:'+e.color+'">'+e.badge+'</span><br>'+escapeText(e.title)+'<small style="display:block">'+escapeText(e.sub)+'</small></div>'+
      '<div>'+(isNow?'<b class="green">Сейчас</b>':past?'<small>Прошло</small>':'<small>Скоро</small>')+'</div>'+
    '</div>'
  }).join('')||'<p class="mini">Событий по фильтру нет.</p>'
  return '<div class="row wrap" style="margin-bottom:10px;gap:6px">'+
    '<div>'+btn('Текущий клуб',"setCalScope('current')",calScope==='current')+' '+btn('Весь холдинг ('+(s.holding?.ownedClubs?.length||1)+')',"setCalScope('holding')",calScope==='holding')+'</div>'+
    '<div class="row wrap" style="gap:4px">'+
      btn('Все',"setCalFilter('all')",calFilter==='all')+
      btn('Матчи',"setCalFilter('match')",calFilter==='match')+
      btn('Кубки',"setCalFilter('cup')",calFilter==='cup')+
      btn('Трансферы',"setCalFilter('transfer')",calFilter==='transfer')+
      btn('Важные',"setCalFilter('important')",calFilter==='important')+
    '</div>'+
  '</div>'+
  box('Единый календарь сезона '+s.year+'/'+(s.year+1)+' • Сейчас тур '+curW,rows)
}
