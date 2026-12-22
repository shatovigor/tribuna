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
function v25FacilityLevel(id){return clip(s?.facilities?.[id]||1,1,5)}
function v25FacilityUpkeep(){
  if(!s?.facilities)return 0
  return Math.round(V25_FACILITIES.reduce((acc,f)=>acc+Math.max(0,(s.facilities[f.id]||1)-1)*f.upkeep,0)*100)/100
}
function tierOfLeague(l){
  if(typeof PYRAMIDS==='undefined')return 1
  for(const pyr of PYRAMIDS){
    const idx=pyr.tiers.indexOf(l)
    if(idx>=0)return idx+1
  }
  return 1
}
function tvRightsByTier(clubId){
  const l=league(clubId),tier=tierOfLeague(l)
  const topBase=l===1?0.85:l===2||l===3||l===4?0.68:l===5?0.55:l===0?0.48:l===6||l===7?0.40:0.34
  return Math.round((tier===1?topBase:tier===2?topBase*0.46:topBase*0.20)*100)/100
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
  // 7. Multi-owner array (up to 10 human owners, slot 0 = Host, slots 1..9 = Guests; slot 1 synced with s.second)
  if(!Array.isArray(s.owners))s.owners=[]
  if(s.second&&!s.owners.some(o=>o&&o.slotId===1)){
    s.second.slotId=1
    s.owners.push(s.second)
  }
  if(!s.simControl||typeof s.simControl!=='object')s.simControl={paused:false,pausedBy:'',hostReady:false,h2hLock:null}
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
  let moves=[]
  for(const pyr of PYRAMIDS){
    for(let ti=0;ti<pyr.tiers.length-1;ti++){
      let upperL=pyr.tiers[ti],lowerL=pyr.tiers[ti+1]
      if(!activeLeague(upperL)&&!activeLeague(lowerL))continue
      let upTbl=table(upperL),loTbl=table(lowerL)
      let cnt=Math.min(pyr.promo||2,Math.floor(upTbl.length/4),Math.floor(loTbl.length/4))
      if(cnt<1)continue
      let relegated=upTbl.slice(-cnt)
      let promoted=loTbl.slice(0,cnt)
      for(const c of relegated){
        s.leagueOf[c.i]=lowerL
        moves.push({type:'relegated',club:c.name,id:c.i,from:L[upperL],to:L[lowerL]})
      }
      for(const c of promoted){
        s.leagueOf[c.i]=upperL
        moves.push({type:'promoted',club:c.name,id:c.i,from:L[lowerL],to:L[upperL]})
      }
    }
  }
  if(moves.length){
    let myMove=moves.find(m=>m.id===s.id)
    if(myMove){
      note((myMove.type==='promoted'?'⬆ Повышение в классе! ':'⬇ Вылет из дивизиона: ')+myMove.club+' ('+myMove.from+' → '+myMove.to+')')
    }
    let summary=moves.slice(0,8).map(m=>(m.type==='promoted'?'⬆ ':'⬇ ')+m.club+' → '+m.to).join('; ')
    s.worldNews.unshift({w:s.week,text:'Итоги повышений и вылетов: '+summary})
  }
  return moves
}

// === PILLAR 2 & 3: SEASON ARCHIVE, CAREERS, RETIREMENTS, REGENS ===
function recordSeasonArchiveAndCareers(){
  if(!s)return
  // 1. Club Season Archive
  let myTbl=table(league(s.id))
  let pos=myTbl.findIndex(c=>c.i===s.id)+1
  let cMine=mine()
  let topSc=cMine.players.slice().sort((a,b)=>(pst(b)[2]-pst(a)[2]))[0]
  let netFin=Math.round(sum((s.ledger||[]).map(x=>x[2]))*100)/100
  s.seasonArchive??=[]
  s.seasonArchive.unshift({
    season:s.year,clubId:s.id,club:cMine.name,league:L[league(s.id)],
    pos,pts:cMine.pts,gf:cMine.gf,ga:cMine.ga,
    topScorer:topSc?(topSc.n+' ('+pst(topSc)[2]+')'):'—',
    netFin,trophies:(s.trophies||[]).filter(t=>t.includes(String(s.year))).length
  })
  // 2. FFP 3-season history
  s.ffpHistory??=[]
  s.ffpHistory.push({season:s.year,net:netFin})
  if(s.ffpHistory.length>3)s.ffpHistory.shift()
  // 3. Record Player Career Logs + Position-aware 30+ decline + Retirements + Regens
  let retiredCount=0
  const acadLvl=v25FacilityLevel('academy')
  for(const c of s.clubs){
    const lgName=L[league(c.i)]||''
    let toRetire=[]
    for(const p of c.players){
      const st=pst(p)
      const avgR=st[13]?Math.round((st[12]/st[13]))/10:6.5
      p.career??=[]
      if(st[0]>0||c===cMine){
        p.career.push({season:s.year,club:c.name,league:lgName,apps:st[0],goals:st[2],assists:st[3],avgRating:avgR.toFixed(1),ovr:p.r})
        if(p.career.length>15)p.career.shift()
      }
      p.valHistory??=[]
      p.valHistory.push({season:s.year,val:price(p)})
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
  if(total3y<-35)return {level:'breach',label:'Риск санкций FFP',color:'red',total3y}
  if(total3y<-18)return {level:'warn',label:'Предупреждение FFP',color:'gold',total3y}
  return {level:'ok',label:'Соответствует FFP',color:'green',total3y}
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
  if((s.credit?.debt||0)+a>45)return toast('Максимальный кредитный лимит — 45 млн €')
  s.credit??={debt:0,rate:0.08,payment:0}
  s.credit.debt=Math.round((s.credit.debt+a*(1+s.credit.rate))*100)/100
  s.credit.payment=Math.round((s.credit.debt/18)*100)/100
  money(a,'Банковский кредит (под 8%)')
  note('Финансы • Оформлена кредитная линия +'+fmt(a)+' (к возврату '+fmt(s.credit.debt)+').')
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
  const costUpgrade=Math.round(def.baseCost*cur*10)/10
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
  if(s.credit&&s.credit.debt>0){
    const pay=Math.min(s.credit.debt,s.credit.payment||0.5)
    s.credit.debt=Math.round((s.credit.debt-pay)*100)/100
    if(s.credit.debt<=0.05){s.credit.debt=0;s.credit.payment=0}
    money(-pay,'Платёж по кредитной линии')
  }
}
function v25FinanceExtras(){
  const ffp=ffpStatus()
  const tv=tvRightsByTier(s.id)
  const commMult=1+((v25FacilityLevel('comm')-1)*0.12)
  const vipInc=Math.round((v25FacilityLevel('vip')-1)*0.18*100)/100
  const split=s.budgetSplit??50
  const facRows=V25_FACILITIES.map(f=>{
    const lvl=v25FacilityLevel(f.id)
    const nextCost=Math.round(f.baseCost*lvl*10)/10
    return row(
      '<b>'+f.name+'</b> <span class="badge-acad">Ур. '+lvl+'/5</span><small>'+f.desc+' • содержание '+fmt(Math.max(0,lvl-1)*f.upkeep)+'/тур</small>',
      lvl>=5?btn('Макс.','',true):btn('Улучшить • '+fmt(nextCost),"upgradeFacility('"+f.id+"')",s.cash<nextCost)
    )
  }).join('')
  return grid(
    box('Финансовый баланс, FFP и Кредит',
      row('Статус FFP (3 сезона)','<b class="'+ffp.color+'">'+ffp.label+' ('+(ffp.total3y>=0?'+':'')+fmt(ffp.total3y)+')</b>')+
      row('ТВ-права дивизиона (Тир '+tierOfLeague(league(s.id))+')','<span class="green">+'+fmt(tv)+'/тур</span>')+
      row('Коммерческий множитель (Отдел ур. '+v25FacilityLevel('comm')+')','<b>×'+commMult.toFixed(2)+'</b>')+
      row('VIP-ложи и мерч (ур. '+v25FacilityLevel('vip')+')','<span class="green">+'+fmt(vipInc)+'/домашний тур</span>')+
      row('Банковский долг',s.credit?.debt>0?'<span class="red">'+fmt(s.credit.debt)+' ('+fmt(s.credit.payment)+'/тур)</span>':'<span class="green">Нет долга</span>')+
      '<div style="margin:10px 0"><label>Распределение бюджета: Трансферы '+split+'% ↔ Зарплаты '+(100-split)+'%</label>'+
      '<input type="range" min="15" max="85" value="'+split+'" onchange="setBudgetSplit(this.value)" style="width:100%">'+
      '<small>Лимит трансферов: '+fmt(s.limit)+' • Потолок зарплаты: '+fmt(s.cap)+'/тур</small></div>'+
      '<div class="row wrap">'+btn('Кредит +10 млн €','takeCredit(10)',(s.credit?.debt||0)>35)+btn('Погасить 5 млн €','repayCredit(5)',!(s.credit?.debt>0)||s.cash<5)+btn('Погасить всё','repayCredit()',!(s.credit?.debt>0)||s.cash<(s.credit?.debt||0))+'</div>'
    ),
    box('Инфраструктура и возможности клуба (Ур. 1–5)',facRows)
  )
}

// === PILLAR 4: CLUB-TO-CLUB TRANSFERS, INCOMING OFFERS, SWAPS, LOANS, RELEASE CLAUSES ===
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
    let pl=pick(seller.players.filter(p=>p.r>=rates[buyer.i]-6&&p.r<=rates[buyer.i]+5))
    if(!pl)continue
    let fee=Math.round(price(pl)*(0.9+Math.random()*0.25)*10)/10
    seller.players.splice(seller.players.indexOf(pl),1)
    buyer.players.push(pl)
    adjustClubRelation(buyer.i,seller.i,4)
    s.transferFeed.unshift({w:s.week+1,text:'⇄ '+pl.n+' ('+pl.r+'): '+seller.name+' → '+buyer.name+' за '+fmt(fee)})
  }
  if(s.transferFeed.length>30)s.transferFeed.length=30
  // 2. Incoming transfer/loan offer for user's player
  s.incomingOffers=s.incomingOffers.filter(o=>o.expires>s.week&&mine().players.some(p=>p.uid===o.uid))
  if(s.incomingOffers.length<3&&mine().players.length>16&&Math.random()<0.48){
    let cand=pick(mine().players.filter(p=>p.uid!==1926&&!p.loan))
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
  if(!pl||!buyer){s.incomingOffers.splice(idx,1);render();return}
  if(action==='reject'){
    adjustClubRelation(s.id,o.from,-4)
    s.incomingOffers.splice(idx,1)
    toast('Предложение от '+o.fromName+' отклонено')
    render();return
  }
  if(action==='counter'){
    const bump=Math.round(o.fee*1.18*10)/10
    o.patience--
    if(o.patience<0||Math.random()<0.35){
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
      pl.loan={from:s.id,to:o.from,until:s.year+1,buyout:o.buyout}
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
  if(!seller||!pl)return
  const rel=getClubRelation(s.id,clubId)
  const relMult=rel>=30?0.9:rel<=-30?1.22:1.0
  const base=Math.round(price(pl)*relMult*10)/10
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
  if(!seller||!pl)return
  const rel=getClubRelation(s.id,clubId)
  const isHolding=s.holding?.ownedClubs?.includes(clubId)
  const base=Math.round(price(pl)*(rel>=30?0.9:rel<=-30?1.22:1.0)*10)/10
  if(kind==='loan'){
    const fee=isHolding?0:Math.max(0.2,Math.round(base*0.14*10)/10)
    if(s.cash<fee)return toast('Недостаточно средств')
    seller.players.splice(seller.players.indexOf(pl),1)
    pl.loan={from:clubId,to:s.id,until:s.year+1,buyout:base}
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
  const c=team(clubId);if(!c)return 10
  const sqVal=sum(c.players.map(price))*0.35
  const tier=tierOfLeague(league(clubId))
  const tierMult=tier===1?1.35:tier===2?0.72:0.38
  return Math.max(2.5,Math.round((sqVal*tierMult+Math.max(1,(rates[clubId]-52)*0.4))*10)/10)
}
function buyClubForHolding(clubId){
  const c=team(clubId);if(!c)return
  if(s.holding.ownedClubs.includes(clubId))return toast('Этот клуб уже входит в ваш холдинг')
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
        w:w+1,date:dateLbl,cat:'match',
        badge:isH2H?'⚔ ОЧНЫЙ МАТЧ':(isHome?'Дома':'В гостях'),
        color:isH2H?'#ef4444':'#22c55e',
        title:team(cid).name+(isHome?' vs ':' @ ')+team(oppId).name,
        sub:L[lg]+(played?(' • Счёт '+pair[2]+':'+pair[3]):' • Запланировано'),
        played,isH2H
      })
    }
    // Domestic & European Cup rounds on their scheduled weeks
    if(w>0&&w%3===2){
      events.push({w:w+1,date:dateLbl,cat:'cup',badge:'Кубок',color:'#eab308',title:'Раунд национальных кубков',sub:'Игры на выбывание с участием всех дивизионов пирамиды'})
    }
    if(w>0&&w%3===1){
      events.push({w:w+1,date:dateLbl,cat:'cup',badge:'Еврокубки',color:'#60a5fa',title:'Тур Лиги чемпионов / Еврокубков',sub:'Международные клубные турниры'})
    }
  }
  return events.filter(e=>calFilter==='all'||e.cat===calFilter)
}
function calendarPage(){
  const evs=buildCalendarEvents()
  const curW=s.week+1
  const rows=evs.map(e=>{
    const isNow=e.w===curW
    return '<div class="row" style="padding:7px 10px;border-radius:8px;margin-bottom:4px;background:'+(e.isH2H?'#31181c':isNow?'#16322b':'#0f1e2b')+';border-left:4px solid '+e.color+'">'+
      '<div><b>Тур '+e.w+'</b> <small>('+e.date+')</small> <span class="badge-acad" style="border-color:'+e.color+';color:'+e.color+'">'+e.badge+'</span><br>'+escapeText(e.title)+'<small style="display:block">'+escapeText(e.sub)+'</small></div>'+
      '<div>'+(isNow?'<b class="green">Сейчас</b>':e.w<curW?'<small>Прошло</small>':'<small>Скоро</small>')+'</div>'+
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
