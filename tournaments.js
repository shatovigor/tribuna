// Tribuna UEFA 2024/25+ Single-Table Swiss League Phase (36 clubs) & Knockout Draws + Season Awards

function euroLeagueRank(rows){
  return rows.slice().sort((a,b)=>
    b.points-a.points ||
    (b.gf-b.ga)-(a.gf-a.ga) ||
    b.gf-a.gf ||
    (b.awayGf||0)-(a.awayGf||0) ||
    (b.w||0)-(a.w||0) ||
    power(team(b.id))-power(team(a.id)) ||
    titleOf(a.id).localeCompare(titleOf(b.id),'ru')
  )
}

// Legacy 4x4 group ranker kept for backward compatibility with older saves
function groupRank(g){
  return g.slice().sort((a,b)=>b.points-a.points||b.gf-b.ga-a.gf+a.ga||b.gf-a.gf||titleOf(a.id).localeCompare(titleOf(b.id),'ru'))
}

function clubCountryOf(id){
  if(typeof id!=='number')return ''
  const l=league(id)
  if(typeof PYRAMIDS!=='undefined'){
    const pyr=PYRAMIDS.find(p=>p.tiers.includes(l))
    if(pyr)return pyr.country
  }
  return L[l]||String(l)
}

// Exact 8-round Swiss League Phase draw for 36 teams in 4 pots of 9 (UCL & UEL):
// Every team plays 8 unique opponents: 2 from each pot (1 Home, 1 Away) => 4H + 4A.
function build36x8Draw(pots){
  let best=null,bestScore=1e9
  for(let attempt=0;attempt<24;attempt++){
    const P=pots.map(pot=>shuffle(pot))
    const rShift=(forbidZero)=>{
      const arr=forbidZero?[1,2,3,4,5,6,7,8]:[0,1,2,3,4,5,6,7,8]
      return arr[Math.floor(Math.random()*arr.length)]
    }
    const pickTwoDiff=()=>{
      const a=rShift(false)
      let b=rShift(false)
      if(b===a)b=(a+1+Math.floor(Math.random()*8))%9
      return [a,b]
    }
    // Intra-pot 9-cycle split into 3 disjoint matchings of 3 edges + 3 unmatched vertices per pot
    // Group A (0->1,3->4,6->7; free: 2,5,8), Group B (1->2,4->5,7->8; free: 0,3,6), Group C (2->3,5->6,8->0; free: 1,4,7)
    const freeIdx=[[2,5,8],[0,3,6],[1,4,7]]
    const intraEdges=[[[0,1],[3,4],[6,7]],[[1,2],[4,5],[7,8]],[[2,3],[5,6],[8,0]]]
    const rounds=[]
    // Rounds 0..2: intra-pot 9-cycles + P[0] hosts P[1] & P[2] hosts P[3] on free vertices
    for(let r=0;r<3;r++){
      const ms=[]
      for(let p=0;p<4;p++){
        for(const [u,v] of intraEdges[r])ms.push([P[p][u],P[p][v]])
      }
      for(const u of freeIdx[r]){
        ms.push([P[0][u],P[1][u]])
        ms.push([P[2][u],P[3][u]])
      }
      rounds.push(ms)
    }
    // Round 3: P[1] hosts P[0] (shift != 0) & P[3] hosts P[2] (shift != 0)
    const s10=rShift(true),s32=rShift(true)
    const r3=[]
    for(let i=0;i<9;i++){
      r3.push([P[1][i],P[0][(i+s10)%9]])
      r3.push([P[3][i],P[2][(i+s32)%9]])
    }
    rounds.push(r3)
    // Rounds 4..5: (0,2) and (1,3)
    const [a02,b02]=pickTwoDiff(),[a13,b13]=pickTwoDiff()
    const r4=[],r5=[]
    for(let i=0;i<9;i++){
      r4.push([P[0][i],P[2][(i+a02)%9]])
      r4.push([P[1][i],P[3][(i+a13)%9]])
      r5.push([P[2][(i+b02)%9],P[0][i]])
      r5.push([P[3][(i+b13)%9],P[1][i]])
    }
    rounds.push(r4,r5)
    // Rounds 6..7: (0,3) and (1,2)
    const [a03,b03]=pickTwoDiff(),[a12,b12]=pickTwoDiff()
    const r6=[],r7=[]
    for(let i=0;i<9;i++){
      r6.push([P[0][i],P[3][(i+a03)%9]])
      r6.push([P[1][i],P[2][(i+a12)%9]])
      r7.push([P[3][(i+b03)%9],P[0][i]])
      r7.push([P[2][(i+b12)%9],P[1][i]])
    }
    rounds.push(r6,r7)

    // Score candidate: minimize same-country clashes and >2 opponents from same country
    let score=0
    const oppCountryCount=new Map()
    for(const ms of rounds){
      for(const [h,a] of ms){
        const ch=clubCountryOf(h),ca=clubCountryOf(a)
        if(ch&&ch===ca)score+=10
        const kh=h+':'+ca,ka=a+':'+ch
        const nh=(oppCountryCount.get(kh)||0)+1
        const na=(oppCountryCount.get(ka)||0)+1
        oppCountryCount.set(kh,nh);oppCountryCount.set(ka,na)
        if(nh>2)score+=4
        if(na>2)score+=4
      }
    }
    if(score<bestScore){
      bestScore=score
      best=shuffle(rounds)
      if(score===0)break
    }
  }
  return best
}

// Exact 6-round Swiss League Phase draw for 36 teams in 6 pots of 6 (UECL):
// Every team plays 6 unique opponents: 1 from each pot => 3H + 3A.
function build36x6Draw(pots){
  let best=null,bestScore=1e9
  const interSchedule=[
    // R2..R5: exact 1-factorization of K_6 minus {(0,1),(2,3),(4,5)} where each pot has 2H and 2A
    [[0,2],[1,4],[5,3]],
    [[2,4],[3,0],[1,5]],
    [[4,0],[5,2],[3,1]],
    [[0,5],[2,1],[4,3]]
  ]
  for(let attempt=0;attempt<20;attempt++){
    const P=pots.map(pot=>shuffle(pot))
    const rounds=[]
    // R0 (intra-pot): even hosts odd => even: 1H 0A, odd: 0H 1A
    const r0=[]
    for(let p=0;p<6;p++)for(let i=0;i<6;i+=2)r0.push([P[p][i],P[p][i+1]])
    rounds.push(r0)
    // R1: (0,1),(2,3),(4,5) with parity flip so everyone reaches 1H 1A
    const r1=[]
    for(const [pa,pb] of [[0,1],[2,3],[4,5]]){
      const sh=Math.floor(Math.random()*3)*2
      for(let i=0;i<6;i+=2){
        const j=(i+sh)%6
        r1.push([P[pb][j+1],P[pa][i]])     // pa even visits pb odd
        r1.push([P[pa][i+1],P[pb][j]])     // pa odd hosts pb even
      }
    }
    rounds.push(r1)
    // R2..R5
    for(const pairs of interSchedule){
      const rm=[]
      for(const [hp,ap] of pairs){
        const sh=Math.floor(Math.random()*6)
        for(let i=0;i<6;i++)rm.push([P[hp][i],P[ap][(i+sh)%6]])
      }
      rounds.push(rm)
    }
    let score=0
    for(const ms of rounds){
      for(const [h,a] of ms){
        if(clubCountryOf(h)===clubCountryOf(a))score+=10
      }
    }
    if(score<bestScore){
      bestScore=score
      best=shuffle(rounds)
      if(score===0)break
    }
  }
  return best
}

function euroPrizeRates(cupId){
  if(cupId==='ucl')return {part:12.0,win:2.1,draw:0.7,rankStep:0.28,top8:2.0,po:1.0,r16:4.5,qf:6.0,sf:7.5,fin:10.0,champ:5.0}
  if(cupId==='uel')return {part:4.2,win:0.6,draw:0.2,rankStep:0.10,top8:0.7,po:0.3,r16:1.5,qf:2.2,sf:3.0,fin:4.5,champ:2.5}
  return {part:2.5,win:0.4,draw:0.13,rankStep:0.06,top8:0.4,po:0.2,r16:0.8,qf:1.2,sf:1.8,fin:2.8,champ:1.5}
}

function seedEuroLeaguePhase(c,roundsCount=8){
  const list=c.participants.slice(0,36)
  c.participants=list
  const potCount=roundsCount===6?6:4
  const potSize=36/potCount
  // Seed by title holder + UEFA coef + club reputation/power
  const prevWin=s?.euroHolders?.[c.id]
  const sorted=list.slice().sort((a,b)=>{
    if(a===prevWin)return -1
    if(b===prevWin)return 1
    const ca=(s?.euroCoef?.[a]||0)*1.6+(typeof clubReputation==='function'?clubReputation(a):power(team(a)))
    const cb=(s?.euroCoef?.[b]||0)*1.6+(typeof clubReputation==='function'?clubReputation(b):power(team(b)))
    return cb-ca||power(team(b))-power(team(a))
  })
  const pots=[]
  const potOf={}
  for(let p=0;p<potCount;p++){
    const arr=sorted.slice(p*potSize,(p+1)*potSize)
    pots.push(arr)
    for(const id of arr)potOf[id]=p+1
  }
  const scheduleRounds=roundsCount===6?build36x6Draw(pots):build36x8Draw(pots)
  // Build per-club opponent map for draw card UI
  const opponents={}
  for(const id of list)opponents[id]=[]
  scheduleRounds.forEach((ms,rIdx)=>{
    for(const [h,a] of ms){
      opponents[h].push({round:rIdx+1,opp:a,home:true,pot:potOf[a]})
      opponents[a].push({round:rIdx+1,opp:h,home:false,pot:potOf[h]})
    }
  })
  c.format='uefa_league'
  c.leagueRounds=roundsCount
  c.pots=pots
  c.potOf=potOf
  c.opponents=opponents
  c.schedule=scheduleRounds
  c.table=list.map(id=>({id,pot:potOf[id],n:0,w:0,d:0,l:0,gf:0,ga:0,awayGf:0,points:0}))
  c.knockout={top8:[],playoffs:[],r16:[],qf:[],sf:[],finalPair:null,phase:'league',leg:0,firstLeg:[],drawLog:[]}
  c.startWeek=2
  c.participationPaid=false
  c.drawSeason=s?.year||2024
  // Post draw news item!
  if(s&&Array.isArray(s.worldNews)){
    const myOpps=opponents[s.id]
    const extra=myOpps?(' Соперники «'+mine().name+'»: '+myOpps.map(o=>titleOf(o.opp)+' ('+(o.home?'Д':'Г')+')').join(', ')+'.'):''
    const txt='Жеребьёвка общего этапа '+c.title+' (сезон '+s.year+'/'+(s.year+1)+'): 36 клубов в единой таблице, '+roundsCount+' туров.'+extra
    s.worldNews.unshift({w:s.week||0,text:txt,cat:'intl'})
    if(myOpps)note('Жеребьёвка • '+c.title+' (Корзина '+potOf[s.id]+'): '+myOpps.slice(0,4).map(o=>titleOf(o.opp)+' ('+(o.home?'Д':'Г')+')').join(', ')+'…')
  }
}

function drawPlayoffPairs(ranked){
  // UEFA 2024/25+ seeded pairs: {9,10} vs {23,24}, {11,12} vs {21,22}, {13,14} vs {19,20}, {15,16} vs {17,18}
  // Unseeded (17-24) host Leg 1; Seeded (9-16) host Leg 2.
  const bands=[
    [[8,9],[22,23]],
    [[10,11],[20,21]],
    [[12,13],[18,19]],
    [[14,15],[16,17]]
  ]
  const pairs=[]
  for(const [hi,lo] of bands){
    const sPair=Math.random()<0.5?[ranked[hi[0]].id,ranked[hi[1]].id]:[ranked[hi[1]].id,ranked[hi[0]].id]
    const uPair=Math.random()<0.5?[ranked[lo[0]].id,ranked[lo[1]].id]:[ranked[lo[1]].id,ranked[lo[0]].id]
    pairs.push({unseeded:uPair[0],seeded:sPair[0]})
    pairs.push({unseeded:uPair[1],seeded:sPair[1]})
  }
  return pairs
}

function drawR16Pairs(top8Ids,poWinners){
  // UEFA seeded pairs {1,2}, {3,4}, {5,6}, {7,8} randomly matched with play-off winners; Top-8 host Leg 2
  const winners=shuffle(poWinners)
  const pairs=[]
  for(let b=0;b<4;b++){
    const seedA=top8Ids[b*2],seedB=top8Ids[b*2+1]
    const sPair=Math.random()<0.5?[seedA,seedB]:[seedB,seedA]
    pairs.push({unseeded:winners[b*2],seeded:sPair[0]})
    pairs.push({unseeded:winners[b*2+1],seeded:sPair[1]})
  }
  return pairs
}

function* playEuroMatch(c,a,b,stage,label,week,firstLegRec=null){
  const own=a===s.id||b===s.id
  const crowd=own?interest(a,b,stage):null
  if(own){
    yield {
      kind:'preview',a,b,stage,
      html:matchBrief(a,b,stage,c.title+' · '+label)+(firstLegRec?row('Первый матч',titleOf(firstLegRec.a)+' '+firstLegRec.x+' : '+firstLegRec.y+' '+titleOf(firstLegRec.b)):''),
      note:c.title+' · '+label
    }
  }else if(secondCup(a,b)){
    yield {
      kind:'preview',a,b,stage,
      html:secondPreview(a,b,stage,c.title+' · '+label)+(firstLegRec?row('Первый матч',titleOf(firstLegRec.a)+' '+firstLegRec.x+' : '+firstLegRec.y+' '+titleOf(firstLegRec.b)):''),
      note:'Второй клуб · '+c.title
    }
  }
  const secSide=!!(s.second&&s.second.id!==s.id&&[a,b].includes(s.second.id))
  const secAtt=secSide&&!own?secondDemand(a,b,s.second.ticket,stage):null
  let x,y
  if(own||secSide){
    ;[x,y]=yield* timedMatch(a,b,true,own?{title:c.title+' · '+label,stage:label,crowd:crowd.crowd,heat:crowd.heat}:{title:c.title+' · '+label,stage:label,crowd:secAtt.crowd,heat:secAtt.heat})
  }else{
    const pa=power(team(a)),pb=power(team(b))
    const delta=(pa-pb)*0.068+(stage==='Финал'?0:0.14)
    x=goals(clip(1.34+delta,0.22,3.4))
    y=goals(clip(1.24-delta,0.18,3.2))
  }
  secondCupResult(a,b,x,y,stage)
  c.stats.matches++;c.stats.goals+=x+y
  const scorers=[],scA=[],scB=[],asA=[],asB=[]
  for(const [si,side,total] of [[0,a,x],[1,b,y]]){
    for(let i=0;i<total;i++){
      const sc=pickCupScorer(side)
      recordCupStat(c,sc);scorers.push(sc.name);(si?scB:scA).push(sc.name)
      if(Math.random()<0.75){const as=pickCupScorer(side);recordCupStat(c,as,true);(si?asB:asA).push(as.name)}else (si?asB:asA).push('')
    }
  }
  if(typeof v30RecordCupMatch==='function')v30RecordCupMatch(c,{stage:label||stage,a,b,x,y,pen:'',scA,scB,asA,asB,crowd:crowd?.crowd||secAtt?.crowd||0})
  return {a,b,x,y,own,crowd,scorers}
}

function* stepEuroCup(c,week){
  if(c.done)return false
  const rates=euroPrizeRates(c.id)
  const Lrounds=c.leagueRounds||8
  const n=c.stages.length
  const ko=c.knockout
  // Pay participation fee on first matchday
  if(!c.participationPaid){
    c.participationPaid=true
    if(c.participants.includes(s.id))money(rates.part,'Призовые УЕФА • Общий этап '+c.title)
  }

  const lines=[]
  let label=''
  let stage=''

  // 1) LEAGUE PHASE (stages 0 .. Lrounds-1)
  if(n<Lrounds){
    stage='Общий этап'
    label='Общий этап · тур '+(n+1)+' из '+Lrounds
    const roundPairs=c.schedule[n]||[]
    for(const [a,b] of roundPairs){
      const res=yield* playEuroMatch(c,a,b,stage,label,week,null)
      const {x,y,own,crowd,scorers}=res
      const ta=c.table.find(t=>t.id===a),tb=c.table.find(t=>t.id===b)
      if(ta){ta.n++;ta.gf+=x;ta.ga+=y;if(x>y){ta.w++;ta.points+=3}else if(x===y){ta.d++;ta.points+=1}else ta.l++}
      if(tb){tb.n++;tb.gf+=y;tb.ga+=x;tb.awayGf=(tb.awayGf||0)+y;if(y>x){tb.w++;tb.points+=3}else if(x===y){tb.d++;tb.points+=1}else tb.l++}
      const line=titleOf(a)+' '+x+' : '+y+' '+titleOf(b)
      lines.push(line)
      if(own){
        recordMeeting(a,b,x,y,'')
        if(a===s.id)money(crowd.gate,'Билеты • '+c.title+' • '+crowd.crowd+' зр.')
        const myWin=(a===s.id&&x>y)||(b===s.id&&y>x)
        const myDraw=x===y
        if(myWin)money(rates.win,'Призовые УЕФА • победа ('+c.title+')')
        else if(myDraw)money(rates.draw,'Призовые УЕФА • ничья ('+c.title+')')
        const rec={week,stage:label,title:c.title,a:titleOf(a),b:titleOf(b),x,y,pen:'',win:myWin,scorers,crowd:crowd.crowd}
        c.stats.userMatches.push(rec);s.cupLog.unshift(rec);if(s.cupLog.length>25)s.cupLog.length=25
        note(c.title+' • '+line)
        if(s.last&&s.last.cup){render();toast(c.title+' • '+line);yield {kind:'live'}}
      }
    }
    c.stages.push(lines);c.stageNames.push(label)

    // After final League Phase round -> finalize table, pay rank bonuses, run Play-offs draw!
    if(n===Lrounds-1){
      const ranked=euroLeagueRank(c.table)
      ko.top8=ranked.slice(0,8).map(t=>t.id)
      ko.eliminated=ranked.slice(24).map(t=>t.id)
      ko.playoffs=drawPlayoffPairs(ranked)
      ko.phase='po1'
      const myPos=ranked.findIndex(t=>t.id===s.id)+1
      if(myPos>0){
        const rankBonus=Math.round((37-myPos)*rates.rankStep*100)/100
        money(rankBonus,'Призовые УЕФА • '+myPos+' место ('+c.title+')')
        if(myPos<=8){
          money(rates.top8+rates.r16,'Призовые УЕФА • Топ-8 и 1/8 финала ('+c.title+')')
          note(c.title+' • '+myPos+' место: прямой выход в 1/8 финала!')
        }else if(myPos<=24){
          money(rates.po,'Призовые УЕФА • Стыковые матчи ('+c.title+')')
          note(c.title+' • '+myPos+' место: выход в стыковые матчи (1/16)!')
        }else{
          note(c.title+' • '+myPos+' место: вылет из еврокубков (без перехода в нижние турниры).')
        }
      }
      // Update UEFA coefficients from League Phase performance
      if(!s.euroCoef)s.euroCoef={}
      ranked.forEach((t,idx)=>{
        const gain=t.points*0.5+(idx<8?4:idx<24?1.5:0)
        s.euroCoef[t.id]=Math.round(((s.euroCoef[t.id]||0)+gain)*10)/10
      })
      const poText=ko.playoffs.map(p=>titleOf(p.unseeded)+' — '+titleOf(p.seeded)).join('; ')
      ko.drawLog.push({stage:'Жеребьёвка стыковых матчей (1/16)',pairs:poText})
      if(typeof pushWorldNews==='function')pushWorldNews('Жеребьёвка стыковых матчей '+c.title+': '+poText,'intl')
    }
    return true
  }

  // 2) KNOCKOUT PHASE:
  // Play-offs 1/16 (2 legs) -> R16 (2 legs) -> QF (2 legs) -> SF (2 legs) -> Final (1 leg)
  const koIdx=n-Lrounds
  const isFinal=koIdx===8
  const isSecond=!isFinal&&(koIdx%2===1)
  const stageMap=['Стыковые матчи (1/16)','Стыковые матчи (1/16)','1/8 финала','1/8 финала','Четвертьфинал','Четвертьфинал','Полуфинал','Полуфинал','Финал']
  stage=stageMap[koIdx]||'Финал'
  label=isFinal?'Финал (нейтральное поле)':(stage+(isSecond?' · ответные матчи':' · первые матчи'))

  let pairs=[]
  if(koIdx===0){
    ko.firstLeg=[]
    pairs=ko.playoffs.map(p=>[p.unseeded,p.seeded,null])
  }else if(koIdx===2){
    ko.firstLeg=[]
    pairs=ko.r16.map(p=>[p.unseeded,p.seeded,null])
  }else if(koIdx===4){
    ko.firstLeg=[]
    pairs=ko.qf.map(p=>[p[0],p[1],null])
  }else if(koIdx===6){
    ko.firstLeg=[]
    pairs=ko.sf.map(p=>[p[0],p[1],null])
  }else if(isSecond){
    pairs=ko.firstLeg.map(m=>[m.b,m.a,m])
  }else if(isFinal){
    pairs=[[ko.finalPair[0],ko.finalPair[1],null]]
  }

  const winners=[]
  for(const [a,b,first] of pairs){
    const res=yield* playEuroMatch(c,a,b,stage,label,week,first)
    const {x,y,own,crowd,scorers}=res
    let win=null,pen='',suffix=''
    if(isFinal){
      win=x===y?pick([a,b]):x>y?a:b
      if(x===y)pen=titleOf(win)
      winners.push(win)
      suffix=(pen?' • пен. '+pen:'')+' → 🏆 '+titleOf(win)
    }else if(!isSecond){
      ko.firstLeg.push({a,b,x,y})
    }else{
      const aggA=x+first.y,aggB=y+first.x
      win=aggA===aggB?pick([a,b]):aggA>aggB?a:b
      if(aggA===aggB)pen=titleOf(win)
      winners.push(win)
      suffix=' • сумма '+aggA+':'+aggB+(pen?' • пен. '+pen:'')+' → '+titleOf(win)
    }
    const line=titleOf(a)+' '+x+' : '+y+' '+titleOf(b)+suffix
    lines.push(line)
    if(own){
      recordMeeting(a,b,x,y,pen)
      if(a===s.id&&!isFinal)money(crowd.gate,'Билеты • '+c.title+' • '+crowd.crowd+' зр.')
      else if(isFinal)money(crowd.gate*0.5,'Доля билетов финала • '+c.title)
      const myWin=win===s.id||(!isSecond&&!isFinal&&((a===s.id&&x>y)||(b===s.id&&y>x)))
      const rec={week,stage:label,title:c.title,a:titleOf(a),b:titleOf(b),x,y,pen,win:myWin,scorers,crowd:crowd.crowd}
      c.stats.userMatches.push(rec);s.cupLog.unshift(rec);if(s.cupLog.length>25)s.cupLog.length=25
      note(c.title+' ('+stage+') • '+line)
      if(s.last&&s.last.cup){
        s.last.pen=pen
        if(pen){
          const lastM=s.last.events[s.last.events.length-1]?.m||90
          s.last.events.push({m:lastM,type:'ft',i:win===a?0:1,text:'Серия пенальти! Побеждает '+pen+'!',score:[x,y],key:true})
        }
        render();toast(c.title+' • '+line);yield {kind:'live'}
      }
    }
  }
  c.stages.push(lines);c.stageNames.push(label)

  // Post-stage progression & fresh knockout draws
  if(koIdx===1){
    // Play-offs complete -> draw R16!
    ko.r16=drawR16Pairs(ko.top8,winners)
    if(winners.includes(s.id))money(rates.r16,'Призовые УЕФА • выход в 1/8 финала ('+c.title+')')
    const txt=ko.r16.map(p=>titleOf(p.unseeded)+' — '+titleOf(p.seeded)).join('; ')
    ko.drawLog.push({stage:'Жеребьёвка 1/8 финала',pairs:txt})
    if(typeof pushWorldNews==='function')pushWorldNews('Жеребьёвка 1/8 финала '+c.title+': '+txt,'intl')
  }else if(koIdx===3){
    // R16 complete -> draw QF!
    const sh=shuffle(winners)
    ko.qf=[[sh[0],sh[1]],[sh[2],sh[3]],[sh[4],sh[5]],[sh[6],sh[7]]]
    if(winners.includes(s.id))money(rates.qf,'Призовые УЕФА • выход в 1/4 финала ('+c.title+')')
    const txt=ko.qf.map(p=>titleOf(p[0])+' — '+titleOf(p[1])).join('; ')
    ko.drawLog.push({stage:'Жеребьёвка 1/4 финала',pairs:txt})
    if(typeof pushWorldNews==='function')pushWorldNews('Жеребьёвка 1/4 финала '+c.title+': '+txt,'intl')
  }else if(koIdx===5){
    // QF complete -> draw SF!
    const sh=shuffle(winners)
    ko.sf=[[sh[0],sh[1]],[sh[2],sh[3]]]
    if(winners.includes(s.id))money(rates.sf,'Призовые УЕФА • выход в 1/2 финала ('+c.title+')')
    const txt=ko.sf.map(p=>titleOf(p[0])+' — '+titleOf(p[1])).join('; ')
    ko.drawLog.push({stage:'Жеребьёвка 1/2 финала',pairs:txt})
    if(typeof pushWorldNews==='function')pushWorldNews('Жеребьёвка 1/2 финала '+c.title+': '+txt,'intl')
  }else if(koIdx===7){
    // SF complete -> Final pair!
    ko.finalPair=[winners[0],winners[1]]
    if(winners.includes(s.id))money(rates.fin,'Призовые УЕФА • выход в финал ('+c.title+')')
  }else if(isFinal){
    const w=winners[0]
    c.done=true
    c.win=titleOf(w)
    c.winId=w
    c.active=[w]
    if(!s.euroHolders)s.euroHolders={}
    s.euroHolders[c.id]=w
    if(w===s.id){
      money(rates.champ,'Призовые УЕФА • победа в турнире ('+c.title+')')
      s.trophies.push([s.year,c.title])
      note('🏆 Трофей • '+c.title)
    }
    if(!Array.isArray(s.hallOfFame))s.hallOfFame=[]
    s.hallOfFame.unshift({year:s.year,title:c.title,cat:c.cat,win:c.win,national:false})
    if(s.hallOfFame.length>120)s.hallOfFame.length=120
    if(!s.euroCoef)s.euroCoef={}
    if(typeof w==='number')s.euroCoef[w]=Math.round(((s.euroCoef[w]||0)+(c.id==='ucl'?15:c.id==='uel'?10:7))*10)/10
    if(typeof pushWorldNews==='function')pushWorldNews('🏆 '+c.title+': победитель — '+c.win+'!','intl')
  }
  return true
}

// Legacy 4-group UCL runner kept ONLY for backward-compatibility with old saved games mid-season
function seedGroups(c){
  if(c&&c.participants&&c.participants.length>=36){
    return seedEuroLeaguePhase(c,c.id==='uecl'?6:8)
  }
  c.groups=Array.from({length:4},(_,i)=>c.participants.slice(i*4,i*4+4).map(id=>({id,n:0,points:0,gf:0,ga:0})))
  c.startWeek=2
}
function* champions(c,week){
  if(c.format==='uefa_league')return yield* stepEuroCup(c,week)
  const n=c.stages.length,group=n<6,second=n===7||n===9
  const stage=group?'Группы · тур '+(n+1):n<8?'Четвертьфинал':'Полуфинал'
  const label=stage+(group?'':second?' · ответные матчи':' · первые матчи')
  const pairs=[],lines=[],winners=[]
  if(group){
    const order=[[[0,3],[1,2]],[[2,0],[3,1]],[[0,1],[2,3]]][n%3]
    for(const g of c.groups)for(const [i,j] of order)pairs.push([g[n<3?i:j].id,g[n<3?j:i].id,g])
  }else if(second){
    for(const m of c.first)pairs.push([m.b,m.a,null,m])
  }else{
    c.first=[]
    for(let i=0;i<c.active.length;i+=2)pairs.push([c.active[i],c.active[i+1]])
  }
  for(const [a,b,g,first] of pairs){
    const res=yield* playEuroMatch(c,a,b,stage,label,week,first)
    const {x,y,own,crowd,scorers}=res
    let win=x===y?null:x>y?a:b,pen='',suffix=''
    if(group){
      for(const [id,f,against] of [[a,x,y],[b,y,x]]){
        const t=g.find(v=>v.id===id)
        t.n++;t.gf+=f;t.ga+=against;t.points+=f>against?3:f===against?1:0
      }
    }else if(!second)c.first.push({a,b,x,y})
    else{
      const A=x+first.y,B=y+first.x
      win=A===B?pick([a,b]):A>B?a:b
      if(A===B)pen=titleOf(win)
      winners.push(win)
      suffix=' • сумма '+A+':'+B+(pen?' • пен. '+pen:'')+' → '+titleOf(win)
    }
    const line=titleOf(a)+' '+x+' : '+y+' '+titleOf(b)+suffix
    lines.push(line)
    if(own){
      recordMeeting(a,b,x,y,pen)
      if(a===s.id)money(crowd.gate,'Билеты • ЛЧ • '+crowd.crowd+' зр.')
      const rec={week,stage:label,title:c.title,a:titleOf(a),b:titleOf(b),x,y,pen,win:win===s.id,scorers,crowd:crowd.crowd}
      c.stats.userMatches.push(rec);s.cupLog.unshift(rec);s.cupLog=s.cupLog.slice(0,25)
      if(win===s.id&&(group||second))money(1.8,'ЛЧ • '+label)
      note('ЛЧ • '+line)
      if(s.last&&s.last.cup){render();toast('ЛЧ • '+line);yield {kind:'live'}}
    }
  }
  if(n===5){
    const [A,B,C,D]=c.groups.map(groupRank)
    c.active=[A[1],B[0],C[1],D[0],B[1],A[0],D[1],C[0]].map(v=>v.id)
  }else if(second){c.active=winners;c.first=[]}
  c.stages.push(lines);c.stageNames.push(label)
  return true
}

function regulations(c){
  if(c.format==='uefa_league'){
    const Lrounds=c.leagueRounds||8
    const potCount=Lrounds===6?6:4
    const ranked=euroLeagueRank(c.table||[])
    const myOpps=c.opponents?.[s.id]
    const drawCard=myOpps?('<div class="line"><label>Жеребьёвка «'+escapeText(mine().name)+'» (Корзина '+c.potOf[s.id]+', '+Lrounds+' соперников)</label><div class="row wrap" style="gap:6px">'+
      myOpps.map(o=>{
        const played=c.stages.length>=o.round
        return '<span class="chip" style="border:1px solid '+(played?'#4ade80':'#334155')+'">Тур '+o.round+' · '+(o.home?'🏠 Д':'✈ Г')+' · <b>'+escapeText(titleOf(o.opp))+'</b> <small>(К'+o.pot+')</small></span>'
      }).join('')+'</div></div>'):''
    const nextRoundIdx=c.stages.length
    const upcomingHtml=(nextRoundIdx<Lrounds&&c.schedule?.[nextRoundIdx])?('<details class="line"><summary>Ближайший тур общего этапа (Тур '+(nextRoundIdx+1)+' из '+Lrounds+' · 18 матчей)</summary><div style="margin-top:6px">'+
      c.schedule[nextRoundIdx].map(([h,a])=>'<div class="mini '+(h===s.id||a===s.id?'green':'')+'" style="padding:2px 0">'+escapeText(titleOf(h))+' — '+escapeText(titleOf(a))+'</div>').join('')+
    '</div></details>'):''
    const legend='<div class="row wrap" style="gap:8px;margin:8px 0;font-size:12px">'+
      '<span class="chip" style="background:#143826;color:#4ade80">1–8 · 1/8 финала (сеяные)</span>'+
      '<span class="chip" style="background:#2d2a14;color:#facc15">9–24 · Стыковые матчи (1/16)</span>'+
      '<span class="chip" style="background:#33181c;color:#f87171">25–36 · Вылет (без перехода)</span>'+
    '</div>'
    const tblHtml='<div class="overflow24" style="max-height:520px;overflow:auto">'+
      tbl('#|Клуб|Корз.|И|В|Н|П|Мячи|РМ|О',ranked.map((t,idx)=>{
        const pos=idx+1
        const zoneColor=pos<=8?'#143826':pos<=24?'#262414':'#2b161a'
        const posBadge=pos<=8?'#4ade80':pos<=24?'#facc15':'#f87171'
        const isMe=t.id===s.id
        const gd=t.gf-t.ga
        return '<tr class="'+(isMe?'me':'')+'" style="'+(isMe?'':'background:'+zoneColor)+'">'+
          '<td><b style="color:'+posBadge+'">'+pos+'</b></td>'+
          '<td class="left">'+(isMe?'<b>':'')+escapeText(titleOf(t.id))+(isMe?'</b>':'')+'</td>'+
          '<td><small>К'+(t.pot||c.potOf?.[t.id]||'-')+'</small></td>'+
          '<td>'+t.n+'</td><td>'+t.w+'</td><td>'+t.d+'</td><td>'+t.l+'</td>'+
          '<td>'+t.gf+':'+t.ga+'</td><td>'+(gd>0?'+':'')+gd+'</td><td><b>'+t.points+'</b></td>'+
        '</tr>'
      }).join(''))+'</div>'
    const ko=c.knockout||{}
    let koHtml=''
    if(ko.drawLog&&ko.drawLog.length){
      koHtml='<div class="line"><label>Жеребьёвки и сетка плей-офф</label>'+
        ko.drawLog.map(d=>'<div class="mini" style="padding:3px 0"><b>'+escapeText(d.stage)+':</b> '+escapeText(d.pairs)+'</div>').join('')+
        (ko.finalPair?'<div class="mini green" style="padding:3px 0"><b>Финал:</b> '+escapeText(titleOf(ko.finalPair[0]))+' — '+escapeText(titleOf(ko.finalPair[1]))+'</div>':'')+
      '</div>'
    }
    return '<details class="line"><summary>Регламент УЕФА (действующий формат · 36 клубов, единая таблица)</summary><p>Единая таблица на 36 команд ('+potCount+' корзин по '+(36/potCount)+' клубов). Каждый сезон проводится новая случайная жеребьёвка: каждый клуб играет '+Lrounds+' туров с '+Lrounds+' разными соперниками ('+(Lrounds/2)+' дома, '+(Lrounds/2)+' в гостях). Места 1–8 выходят напрямую в 1/8 финала, места 9–24 играют двухматчевые стыки (1/16), места 25–36 вылетают без перехода в нижние еврокубки. В плей-офф проводятся отдельные жеребьёвки пар (9/10 против 23/24 и т.д.). Финал — один матч на нейтральном поле.</p></details>'+
      drawCard+upcomingHtml+legend+tblHtml+koHtml
  }
  const text=c.groups?'Четыре группы по четыре клуба (сохранение старого формата). Со следующего сезона турнир автоматически перейдёт на действующий формат УЕФА (единая таблица на 36 команд).':'Игра на вылет до одного победителя с новой случайной жеребьёвкой каждый сезон и раунд. При ничьей — серия пенальти.'
  return '<details class="line"><summary>Регламент • '+c.participants.length+' участников</summary><p>'+text+'</p></details>'+(c.groups?c.groups.map((g,i)=>'<h3>Группа '+('ABCD'[i])+'</h3>'+tbl('Клуб|И|Мячи|О',groupRank(g).map((t,k)=>'<tr><td class="'+(k<2?'green':'')+'">'+titleOf(t.id)+'</td><td>'+t.n+'</td><td>'+t.gf+' : '+t.ga+'</td><td><b>'+t.points+'</b></td></tr>').join(''))).join(''):'')
}

function seasonAwards(l){
  const teamsByRank=table(l)
  const eligible=teamsByRank.flatMap(c=>c.players.map(p=>({p,c,st:pst(p)}))).filter(x=>x.st.mins>0)
  const minimum=Math.floor(rounds(s.id)*30)
  const awards=teamsByRank.slice(0,3).map((c,i)=>[['🥇 Чемпион','🥈 Серебро','🥉 Бронза'][i],c.name,pts(c)+' очк.'])
  function prize(name,filter,value,unit){
    const first=eligible.filter(filter).sort((a,b)=>value(b)-value(a)||a.st.mins-b.st.mins||a.p.uid-b.p.uid)[0]
    if(first)awards.push([name,first.p.n+' · '+first.c.name,value(first)+unit])
  }
  prize('Золотая бутса',t=>t.st.g>0,t=>t.st.g,' гол.')
  prize('Лучший ассистент',t=>t.st.a>0,t=>t.st.a,' асс.')
  prize('Игрок сезона',t=>t.st.mins>=minimum,t=>+t.st.avg.toFixed(2),' балла')
  prize('Лучший молодой игрок',t=>t.p.age<=21&&t.st.mins>=minimum,t=>+t.st.avg.toFixed(2),' балла')
  prize('Лучший вратарь',t=>t.p.p==='в'&&t.st.mins>=minimum,t=>+t.st.avg.toFixed(2),' балла')
  return awards
}
function ceremony(year){
  if(!year?.awards)return ''
  return '<section class="awards24"><small>'+L[league(s.id)]+' · '+year.year+'/'+(year.year+1)+'</small><h2>Награды сезона</h2>'+year.awards.map(([award,winner,value])=>row(award,'<b>'+escapeText(winner)+'</b><small>'+value+'</small>')).join('')+'<small>Оценки учитываются от '+Math.floor(rounds(s.id)*30)+' минут в лиге. Молодые игроки — до 21 года включительно. При равенстве показателей выше игрок с меньшим числом минут, затем с меньшим номером в базе.</small></section>'
}
