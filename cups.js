const euro=[0,1,2,3,4,5,6,7,8,9,14,15,18]
const champNames=['Лига чемпионов УЕФА','Кубок Либертадорес','Кубок чемпионов КОНКАКАФ','Лига чемпионов АФК','Лига чемпионов КАФ','Лига чемпионов ОФК']
const regions=[euro,[10,11],[12,19],[13,16,17],[],[]]
const nationEvents=[
['Чемпионат Европы','Россия,Франция,Англия,Италия,Германия,Испания,Португалия,Нидерланды,Швейцария,Бельгия,Хорватия,Дания,Сербия,Турция,Австрия,Шотландия'],
['Кубок Америки','Аргентина,Бразилия,Уругвай,Колумбия,Чили,Эквадор,Перу,Венесуэла,Парагвай,Боливия'],
['Золотой кубок КОНКАКАФ','Мексика,США,Канада,Панама,Коста-Рика,Ямайка,Гондурас,Гватемала'],
['Кубок Азии','Япония,Южная Корея,Иран,Австралия,Саудовская Аравия,Катар,Китай,Узбекистан'],
['Кубок африканских наций','Марокко,Сенегал,Египет,Нигерия,Камерун,Алжир,Гана,Кот-д’Ивуар'],
['Кубок наций ОФК','Новая Зеландия,Фиджи,Таити,Новая Каледония,Вануату,Папуа — Новая Гвинея,Самоа,Соломоновы Острова']]
const guests=[[],['Пеньяроль','Насьональ','Коло-Коло','ЛДУ Кито','Атлетико Насьональ','Олимпия','Альянса Лима','Боливар'],['Саприсса','Алахуэленсе','Олимпия Гондурас','Комуникасьонес'],['Ульсан','Чонбук','Персеполис','Аль-Садд'],['Аль-Ахли Каир','Замалек','Мамелоди Сандаунз','Эсперанс','Видад','Раджа','Пирамидс','ТП Мазембе'],['Окленд Сити','Веллингтон Олимпик','Хекари Юнайтед','Рева','Пираэ','Ифира Блэк Бёрд','Мажента','Соломон Уорриорс']]
const NAT_STARS={
  'Россия':['Игорь Шатов','Александр Головин','Алексей Миранчук','Фёдор Чалов','Константин Тюкавин','Максим Глушенков','Иван Обляков','Матвей Сафонов'],
  'Франция':['Килиан Мбаппе','Антуан Гризманн','Усман Дембеле','Орельен Тчуамени'],
  'Англия':['Гарри Кейн','Джуд Беллингем','Букайо Сака','Фил Фоден'],
  'Испания':['Ламин Ямаль','Педри','Нико Уильямс','Альваро Мората'],
  'Германия':['Джамал Мусиала','Флориан Виртц','Кай Хаверц','Йозуа Киммих'],
  'Италия':['Николо Барелла','Федерико Кьеза','Джанлука Скамакка','Алессандро Бастони'],
  'Португалия':['Бруну Фернандеш','Рафаэл Леау','Бернарду Силва','Гонсалу Рамуш'],
  'Бразилия':['Винисиус Жуниор','Родриго','Рафинья','Эндрик'],
  'Аргентина':['Лионель Месси','Лаутаро Мартинес','Хулиан Альварес','Алексис Мак Аллистер'],
  'Нидерланды':['Коди Гакпо','Хави Симонс','Френки де Йонг','Мемфис Депай']
}
const titleOf=x=>typeof x==='number'?team(x).name:x
let cupCat='all',cupSelId=null

function shuffle(a){let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}

function cupRating(x){
  if(typeof x==='number')return power(team(x))
  for(let [i,[t,n]] of nationEvents.entries()){let j=n.split(',').indexOf(x);if(j>=0)return x==='Россия'?80:[89,90,81,82,83,73][i]-Math.floor(j*.85)}
  return guests[5].includes(x)?63:guests[4].includes(x)?73:75
}

function pickCupScorer(side){
  if(typeof side==='number'){
    let c=team(side)
    let pool=c.players.filter(p=>p.p!=='в').sort((a,b)=>b.r-a.r).slice(0,9)
    let p=pick(pool)||c.players[0]
    return {name:p.n,club:c.name,uid:p.uid,ci:side}
  }
  let stars=NAT_STARS[side]
  if(stars&&stars.length)return {name:pick(stars),club:side,uid:0,ci:-1}
  return {name:'Форвард ('+side+')',club:side,uid:0,ci:-1}
}

function stageLabelOf(remCount){
  if(remCount<=2)return 'Финал'
  if(remCount<=4)return 'Полуфинал'
  if(remCount<=8)return 'Четвертьфинал'
  if(remCount<=16)return '1/8 финала'
  if(remCount<=32)return '1/16 финала'
  return 'Отбор'
}

function createBracket(id,title,cat,list,national=false,startWeek=4){
  let participants=shuffle([...new Set(list)])
  return {
    id,title,cat,national,
    ours:participants.includes(s.id),
    participants,
    active:participants.slice(),
    stages:[],
    stageNames:[],
    done:false,
    win:null,
    startWeek,
    stats:{matches:0,goals:0,scorers:{},assists:{},userMatches:[]}
  }
}

function recordCupStat(cup,scorer,isAssist=false){
  let key=scorer.name+' ('+scorer.club+')'
  let map=isAssist?cup.stats.assists:cup.stats.scorers
  map[key]=(map[key]||0)+1
}

function* stepCupRound(cup,weekLabel){
  if(cup.done||cup.active.length<=1){cup.done=true;return false}
  if(cup.format==='uefa_league')return yield* stepEuroCup(cup,weekLabel)
  if(cup.groups&&cup.stages.length<10)return yield* champions(cup,weekLabel)
  let active=cup.active
  let count=Math.min(active.length/2,active.length-2**Math.floor(Math.log2(active.length)))||active.length/2
  let stName=stageLabelOf(active.length)
  let next=active.slice(count*2),lines=[]
  for(let j=0;j<count;j++){
    let a=active[j*2],b=active[j*2+1]
    const own=a===s.id||b===s.id
    const attendance=own?interest(a,b,stName):null
    if(own)yield {kind:'preview',a,b,stage:stName,html:matchBrief(a,b,stName,cup.title),note:cup.title+' · '+stName}
    else if(secondCup(a,b))yield {kind:'preview',a,b,stage:stName,html:secondPreview(a,b,stName,cup.title),note:'Второй клуб · '+cup.title}
    let delta=(cupRating(a)-cupRating(b))*.07
    const isClubMatch=typeof a==='number'&&typeof b==='number'
    const secSide=!!(s.second&&s.second.id!==s.id&&[a,b].includes(s.second.id));const secAtt=secSide&&!own?secondDemand(a,b,s.second.ticket,stName):null;let [x,y]=isClubMatch?(yield* timedMatch(a,b,true,own?{title:cup.title+' · '+stName,stage:stName,crowd:attendance.crowd,heat:attendance.heat}:secAtt?{title:cup.title+' · '+stName,stage:stName,crowd:secAtt.crowd,heat:secAtt.heat}:null)):[goals(1.36+delta),goals(1.36-delta)]
    let win=x===y?(Math.random()<(0.5+delta*0.08)?a:b):x>y?a:b
    let pen=x===y?titleOf(win):''
    if(isClubMatch&&secSide&&s.second.cupLast&&pen){s.second.cupLast.pen=pen;const lm=s.second.cupLast.events[s.second.cupLast.events.length-1]?.m||90;s.second.cupLast.events.push({m:lm,type:'ft',i:win===a?0:1,text:'Серия пенальти! Побеждает '+pen+'!',score:[x,y],key:true})}
    secondCupResult(a,b,x,y,stName)
    next.push(win)
    cup.stats.matches++
    cup.stats.goals+=(x+y)
    let scA=[],scB=[],asA=[],asB=[]
    const full33=isClubMatch?take33(cup,a,b,scA,scB,asA,asB):null
    if(!full33)for(let g=0;g<x;g++){let sc=pickCupScorer(a);recordCupStat(cup,sc,false);if(Math.random()<0.75){let as=pickCupScorer(a);recordCupStat(cup,as,true);asA.push(as.name)}else asA.push('');scA.push(sc.name)}
    if(!full33)for(let g=0;g<y;g++){let sc=pickCupScorer(b);recordCupStat(cup,sc,false);if(Math.random()<0.75){let as=pickCupScorer(b);recordCupStat(cup,as,true);asB.push(as.name)}else asB.push('');scB.push(sc.name)}
    if(typeof v30RecordCupMatch==='function')v30RecordCupMatch(cup,{full33,stage:stName,a,b,x,y,pen,scA,scB,asA,asB,crowd:attendance?.crowd||secAtt?.crowd||0})
    let scoreStr=titleOf(a)+' '+x+' : '+y+' '+titleOf(b)+(pen?' • пен. '+pen:'')
    let scNote=(scA.length||scB.length)?' ['+[...scA.slice(0,2),...scB.slice(0,2)].join(', ')+']':''
    lines.push(scoreStr+scNote)
    if(own){
      if(a===s.id)money(attendance.gate,'Билеты • '+cup.title+' • '+attendance.crowd+' зр.')
      recordMeeting(a,b,x,y,pen)
      let isWin=win===s.id
      let rec={crowd:attendance.crowd,heat:attendance.heat,week:weekLabel||s.week,stage:stName,title:cup.title,a:titleOf(a),b:titleOf(b),x,y,pen,win:isWin,scorers:[...scA,...scB]}
      cup.stats.userMatches.push(rec)
      if(!Array.isArray(s.cupLog))s.cupLog=[]
      s.cupLog.unshift(rec)
      if(s.cupLog.length>25)s.cupLog.length=25
      if(isWin)money(cup.cat==='domestic'?.55:1.8,'Победа • '+cup.title+' ('+stName+')')
      note(cup.title+' ('+stName+') • '+scoreStr)
      if(isClubMatch&&s.last&&s.last.cup){
        s.last.pen=pen
        if(pen){
          const lastM=s.last.events[s.last.events.length-1]?.m||90
          s.last.events.push({m:lastM,type:'ft',i:win===a?0:1,text:'Серия пенальти! Побеждает '+pen+'!',score:[x,y],key:true})
        }
        render();toast(cup.title+' • '+scoreStr)
        yield {kind:'live'}
      }else{
        render();toast(cup.title+' • '+scoreStr)
      }
    }
    if(cup.national&&(a==='Россия'||b==='Россия')){
      if(typeof pushWorldNews==='function')pushWorldNews('Сборная России ('+cup.title+', '+stName+'): '+scoreStr,'intl')
    }
  }
  cup.stages.push(lines)
  cup.stageNames.push(stName)
  cup.active=shuffle(next)
  if(cup.active.length===1){
    let w=cup.active[0]
    cup.done=true
    cup.win=titleOf(w)
    cup.winId=w
    if(w===s.id){s.trophies.push([s.year,cup.title]);note('🏆 Трофей • '+cup.title)}
    if(!Array.isArray(s.hallOfFame))s.hallOfFame=[]
    s.hallOfFame.unshift({year:s.year,title:cup.title,cat:cup.cat,win:cup.win,national:cup.national})
    if(s.hallOfFame.length>120)s.hallOfFame.length=120
    if(!s.euroCoef)s.euroCoef={}
    if(!cup.national&&typeof w==='number'){
      s.euroCoef[w]=(s.euroCoef[w]||0)+(cup.id==='ucl'?12:cup.id==='uel'?8:cup.id==='cwc'?15:5)
    }
    if(typeof pushWorldNews==='function'&&(cup.cat==='euro'||cup.cat==='world'||cup.national)){
      pushWorldNews('🏆 '+cup.title+': победитель — '+cup.win+'!','intl')
    }
  }
  return true
}

function seedClubsByLeague(ls,start,n){
  let out=[]
  for(let l of ls){
    let arr=s.qualification?.[l]?.map(team)||teams(l).slice().sort((a,b)=>power(b)-power(a))
    for(let c of arr.slice(start,start+n))out.push(c.i)
  }
  return out
}

function buildEuroQualifiers(){
  const queues=euro.map(l=>({l,clubs:seedClubsByLeague([l],0,12)}))
  const used=new Set()
  const takeFrom=(lg,count,out)=>{
    const q=queues.find(x=>x.l===lg)
    if(!q)return
    while(count>0&&q.clubs.length&&out.length<36){
      const id=q.clubs.shift()
      if(!used.has(id)){used.add(id);out.push(id);count--}
    }
  }
  const fillTo36=(out)=>{
    // Fill remaining slots by strongest available clubs from European leagues
    const rest=[]
    for(const q of queues){
      for(const id of q.clubs)if(!used.has(id))rest.push(id)
    }
    rest.sort((a,b)=>power(team(b))-power(team(a)))
    for(const id of rest){
      if(out.length>=36)break
      if(!used.has(id)){used.add(id);out.push(id)}
    }
  }
  const uclList=[]
  // Title holders (UCL & UEL winners) enter UCL automatically
  for(const holderId of [s.euroHolders?.ucl,s.euroHolders?.uel]){
    if(typeof holderId==='number'&&team(holderId)&&!used.has(holderId)&&uclList.length<36){
      used.add(holderId);uclList.push(holderId)
    }
  }
  // Realistic UEFA allocation across European top tiers (sum ~34, then fill to 36)
  const uclQuotas=[[1,5],[2,4],[3,4],[4,4],[5,4],[0,3],[6,2],[7,2],[8,2],[9,2],[14,1],[15,1],[18,1]]
  for(const [lg,cnt] of uclQuotas)takeFrom(lg,cnt,uclList)
  fillTo36(uclList)
  if(!s.modernUcl33)for(const id of uclList.splice(32)){used.delete(id);queues.find(q=>q.l===league(id))?.clubs.unshift(id)}

  const uelList=[]
  if(typeof s.euroHolders?.uecl==='number'&&team(s.euroHolders.uecl)&&!used.has(s.euroHolders.uecl)){
    used.add(s.euroHolders.uecl);uelList.push(s.euroHolders.uecl)
  }
  const uelQuotas=[[1,3],[2,3],[3,3],[4,3],[5,3],[0,3],[6,3],[7,3],[8,2],[9,2],[14,2],[15,2],[18,2]]
  for(const [lg,cnt] of uelQuotas)takeFrom(lg,cnt,uelList)
  fillTo36(uelList)

  const ueclList=[]
  const ueclQuotas=[[1,2],[2,2],[3,2],[4,2],[5,2],[0,3],[6,3],[7,3],[8,3],[9,3],[14,3],[15,3],[18,3]]
  for(const [lg,cnt] of ueclQuotas)takeFrom(lg,cnt,ueclList)
  fillTo36(ueclList)
  return {uclList,uelList,ueclList}
}

function initCups(){
  if(!s)return
  let myL=league(s.id)
  const {uclList,uelList,ueclList}=buildEuroQualifiers()
  const domParticipants=(()=>{
    const pyr=typeof PYRAMIDS!=='undefined'?PYRAMIDS.find(p=>p.tiers.includes(myL)):null
    if(!pyr)return teams(myL).map(c=>c.i)
    const all=pyr.tiers.flatMap(t=>teams(t).map(c=>c.i))
    return [s.id,...shuffle(all.filter(id=>id!==s.id))].slice(0,32)
  })()
  const domTitle='Кубок страны • '+((typeof PYRAMIDS!=='undefined'&&PYRAMIDS.find(p=>p.tiers.includes(myL)))?.country||L[myL])
  const domCup=createBracket('dom_'+myL,domTitle,'domestic',domParticipants,false,3)
  let list=[
    domCup,
    createBracket('ucl','Лига чемпионов УЕФА','euro',uclList,false,2),
    createBracket('uel','Лига Европы УЕФА','euro',uelList,false,2),
    createBracket('uecl','Лига конференций УЕФА','euro',ueclList,false,2),
    createBracket('lib','Кубок Либертадорес','world',[...seedClubsByLeague([10,11],0,4),...guests[1]].slice(0,16),false,7),
    createBracket('afc','Лига чемпионов АФК','world',[...seedClubsByLeague([13,16,17],0,3),...guests[3]].slice(0,16),false,7),
    createBracket('concacaf','Кубок чемпионов КОНКАКАФ','world',[...seedClubsByLeague([12,19],0,4),...guests[2]].slice(0,8),false,11),
    createBracket('caf','Лига чемпионов КАФ','world',guests[4].slice(0,8),false,11),
    createBracket('euro_nat','Чемпионат Европы (с РФ)','national',nationEvents[0][1].split(','),true,7),
    createBracket('unations','Лига наций УЕФА (с РФ)','national',nationEvents[0][1].split(','),true,11),
    createBracket('copa','Кубок Америки','national',nationEvents[1][1].split(','),true,11),
    createBracket('worldcup','Чемпионат мира (с РФ)','national',nationEvents.flatMap(x=>x[1].split(',')).slice(0,32),true,15),
  ]
  for(let l of [0,1,2,3,4]){
    if(l!==myL&&activeLeague(l))list.push(createBracket('dom_'+l,'Кубок страны • '+L[l],'domestic',teams(l).map(c=>c.i),false,7))
  }
  seedEuroLeaguePhase(list.find(c=>c.id==='ucl'),8)
  seedEuroLeaguePhase(list.find(c=>c.id==='uel'),8)
  seedEuroLeaguePhase(list.find(c=>c.id==='uecl'),6)
  if(Array.isArray(s.worldNews)){
    s.worldNews.unshift({w:s.week||0,text:'Жеребьёвка '+domTitle+' (сезон '+s.year+'/'+(s.year+1)+'): '+domCup.participants.length+' клубов, старт в туре 3.',cat:'intl'})
  }
  s.cups=list
  s.cupWindowDone=0
  if(!Array.isArray(s.cupLog))s.cupLog=[]
  if(!Array.isArray(s.hallOfFame))s.hallOfFame=[]
  if(!s.euroCoef)s.euroCoef={}
}

function* advanceCupsWindow(week){
  if(!s||!Array.isArray(s.cups)||!s.cups.length)initCups()
  if(euro34(week)){
    for(const ec of s.cups){
      if((ec.format==='uefa_league'||ec.groups)&&!ec.done&&ec.lastWindow!==week&&(week>=ec.startWeek||week===1)){
        ec.lastWindow=week
        yield* stepCupRound(ec,week)
      }
    }
  }
  if(!domestic34(week))return
  if(s.cupWindowDone>=week)return
  s.cupWindowDone=week
  let played=0
  for(let c of s.cups){
    if(c.format!=='uefa_league'&&!c.groups&&!c.done&&week>=c.startWeek){
      if(yield* stepCupRound(c,week))played++
    }
  }
  // Once continental champions are known, launch Club World Cup & UEFA Super Cup!
  let ucl=s.cups.find(x=>x.id==='ucl'),uel=s.cups.find(x=>x.id==='uel')
  if(ucl&&ucl.done&&uel&&uel.done&&!s.cups.some(x=>x.id==='usc')){
    let usc=createBracket('usc','Суперкубок УЕФА','euro',[ucl.winId,uel.winId],false,week)
    yield* stepCupRound(usc,week)
    s.cups.push(usc)
  }
  let contIds=['ucl','lib','afc','concacaf','caf']
  let contDone=contIds.map(id=>s.cups.find(x=>x.id===id)).filter(x=>x&&x.done)
  if(contDone.length>=4&&!s.cups.some(x=>x.id==='cwc')){
    let cwcList=contDone.map(x=>x.winId)
    while(cwcList.length<8)cwcList.push(guests[5][cwcList.length%guests[5].length])
    let cwc=createBracket('cwc','Клубный чемпионат мира','world',cwcList,false,week)
    s.cups.push(cwc)
    yield* stepCupRound(cwc,week)
  }
  if(played>0&&typeof pushWorldNews==='function'){
    pushWorldNews('Международное окно (тур '+week+'): сыграны очередные стадии еврокубков, кубков стран и сборных.','intl')
  }
}

function* finishSeason(){
  if(s.done)return
  if(!Array.isArray(s.cups)||!s.cups.length)initCups()
  let r=rank(),l=league(s.id),bonus=(teams(l).length-r+1)*.85 
  money(bonus,'Призовые лиги')
  s.paidAward=sponsorAward(r)
  if(s.paidAward)money(s.paidAward,'Премия спонсора')
  let tables=L.map((_,i)=>table(i))
  s.qualification=tables.map((t,i)=>activeLeague(i)?t.map(c=>c.i):null)
  if(r===1)s.trophies.push([s.year,L[l]])
  // Finish all remaining stages of all active cups
  for(let guard=0;guard<24;guard++){
    let any=false
    for(let c of s.cups){
      if(!c.done){yield* stepCupRound(c,s.week);any=true}
    }
    let ucl=s.cups.find(x=>x.id==='ucl'),uel=s.cups.find(x=>x.id==='uel')
    if(ucl&&ucl.done&&uel&&uel.done&&!s.cups.some(x=>x.id==='usc')){
      let usc=createBracket('usc','Суперкубок УЕФА','euro',[ucl.winId,uel.winId],false,s.week)
      yield* stepCupRound(usc,s.week);s.cups.push(usc);any=true
    }
    let contDone=['ucl','lib','afc','concacaf','caf'].map(id=>s.cups.find(x=>x.id===id)).filter(x=>x&&x.done)
    if(contDone.length>=4&&!s.cups.some(x=>x.id==='cwc')){
      let cwcList=contDone.map(x=>x.winId)
      while(cwcList.length<8)cwcList.push(guests[5][cwcList.length%guests[5].length])
      let cwc=createBracket('cwc','Клубный чемпионат мира','world',cwcList,false,s.week)
      s.cups.push(cwc);any=true
    }
    if(!any)break
  }
  s.done=true;s.fan=clip(s.fan+(r<=s.goal?8:-8),10,100)
  let uclW=s.cups.find(x=>x.id==='ucl')?.win||'—'
  if(typeof updateStaffAttributes==='function')updateStaffAttributes(s,mine(),{seasonEnd:true,trophy:r===1,promoted:false,relegated:false})
  if(typeof archiveSeasonTournaments==='function')archiveSeasonTournaments()
  s.past.unshift({book33:book33(),leagueId:l,awards:seasonAwards(l),year:s.year,r,league:tables[l][0].name,world:uclW,value:valuation(),winners:s.cups.map(x=>[x.title,x.win||'—'])})
  note('Финиш • '+r+' место. Чемпион — '+tables[l][0].name)
}

function summary(){return row('Место в лиге',rank())+row('Стоимость клуба',fmt(valuation()))+s.cups.filter(c=>c.ours||c.national).slice(0,8).map(c=>row(c.title,c.win||'Идёт')).join('')}

function cupTopList(map,limit=6){
  return Object.entries(map||{}).sort((a,b)=>b[1]-a[1]).slice(0,limit)
}

function cups(){
  if(!Array.isArray(s.cups)||!s.cups.length)initCups()
  let cats=[
    ['all','Все ('+s.cups.length+')'],
    ['euro','Еврокубки'],
    ['world','Клубный мир'],
    ['national','Сборные (с РФ)'],
    ['domestic','Кубки стран']
  ]
  let nav='<div class="row wrap" style="margin-bottom:10px;gap:6px">'+cats.map(([k,lbl])=>'<button class="'+(cupCat===k?'primary':'')+'" onclick="cupCat=\''+k+'\';render()">'+lbl+'</button>').join('')+'</div>'
  let filtered=s.cups.filter(c=>cupCat==='all'||c.cat===cupCat)
  if(!cupSelId||!filtered.some(x=>x.id===cupSelId))cupSelId=filtered[0]?.id||s.cups[0]?.id
  let sel=s.cups.find(x=>x.id===cupSelId)||filtered[0]

  let userCupHtml=(s.cupLog&&s.cupLog.length)?box('Матчи «'+mine().name+'» в кубках и еврокубках ('+s.cupLog.length+')',
    s.cupLog.slice(0,8).map(m=>'<div class="line row wrap"><span><b class="'+(m.win?'green':'')+'">'+m.title+' • '+m.stage+'</b> (тур '+m.week+')</span><span>'+m.a+' <b>'+m.x+' : '+m.y+'</b> '+m.b+(m.pen?' • пен. '+m.pen:'')+'</span></div>').join('')
  ):''

  let listHtml=filtered.map(c=>{
    let activeCls=sel&&sel.id===c.id?'playing':''
    let stTxt=c.done?('<span class="green">🏆 '+c.win+'</span>'):(c.stages.length?('Идёт: '+(c.stageNames[c.stageNames.length-1]||'')):('Старт: тур '+c.startWeek))
    return '<div class="brow '+activeCls+'" style="cursor:pointer" onclick="cupSelId=\''+c.id+'\';render()">'+
      '<div><b>'+c.title+(c.ours?' <span class="badge-acad">Наш клуб</span>':'')+'</b><small>'+stTxt+' • Матчей: '+c.stats.matches+', голов: '+c.stats.goals+'</small></div>'+
      '<button class="mini-btn">Сетка →</button></div>'
  }).join('')

  let detailHtml=''
  if(sel){
    let avgG=sel.stats.matches?(sel.stats.goals/sel.stats.matches).toFixed(2):'0.00'
    let topSc=cupTopList(sel.stats.scorers,8)
    let topAs=cupTopList(sel.stats.assists,5)
    let hof=(s.hallOfFame||[]).filter(h=>h.title===sel.title).slice(0,5)
    let stagesHtml=sel.stages.length?sel.stages.map((arr,k)=>'<div class="line"><label>'+(sel.stageNames[k]||('Раунд '+(k+1)))+'</label>'+
      arr.map(x=>'<div class="mini '+(x.includes(mine().name)||x.includes('Россия')?'green':'')+'" style="padding:2px 0">'+x+'</div>').join('')+'</div>').join(''):
      '<p class="mini">Турнир стартует в окне <b>тура '+sel.startWeek+'</b>. Участников в сетке: '+sel.participants.length+'.</p><div class="mini" style="opacity:.85">Участники: '+sel.participants.slice(0,16).map(titleOf).join(', ')+'</div>'

    detailHtml=box(sel.title+(sel.done?' • 🏆 '+sel.win:' • В процессе'),
      '<div class="cards" style="margin-bottom:10px">'+
        '<div class="card"><small>Статус</small><strong>'+(sel.done?'Завершён':sel.stages.length?sel.stageNames[sel.stageNames.length-1]:'Ждёт старт (тур '+sel.startWeek+')')+'</strong></div>'+
        '<div class="card"><small>Матчей / Голов</small><strong>'+sel.stats.matches+' / '+sel.stats.goals+'</strong></div>'+
        '<div class="card"><small>Голов за матч</small><strong>'+avgG+'</strong></div>'+
      '</div>'+
      (typeof v30RenderTournamentExplorer==='function'?v30RenderTournamentExplorer('cup',sel.id,{subVar:'cup'}):(regulations(sel)+stagesHtml))+
      (topSc.length&&v30CupDetailTab==='table'?'<div class="line"><label>Топ-бомбардиры турнира</label>'+topSc.map(([nm,g],i)=>row((i+1)+'. '+nm,'<b>'+g+'</b> гол.')).join('')+'</div>':'')+
      (topAs.length?'<div class="line"><label>Лучшие ассистенты турнира</label>'+topAs.map(([nm,a],i)=>row((i+1)+'. '+nm,'<b>'+a+'</b> пер.')).join('')+'</div>':'')+
      (hof.length?'<div class="line"><label>Зал славы (прошлые сезоны)</label>'+hof.map(h=>row(h.year+'/'+(h.year+1),'🏆 '+h.win)).join('')+'</div>':'')
    )
  }

  let info=box('Международный календарь и статистика турниров',
    '<p class="mini">Еврокубки УЕФА (ЛЧ — группы, ЛЕ и ЛК — общий этап и стыки) проходят по чётным турам. Кубки стран, остальные еврокубки, клубный мир и турниры сборных (с участием <b>России</b>) проходят по ходу сезона в отдельных окнах туров <b>3, 7, 11, 15, 19, 23, 27, 31, 35</b> (не пересекаются с чётными турами ЛЧ) и завершаются к финалу сезона. Выбирайте любой турнир, чтобы смотреть живую сетку, протоколы, бомбардиров и Зал славы.</p>'+nav
  )
  return info+userCupHtml+grid(box('Турниры ('+filtered.length+')','<div class="build-list">'+listHtml+'</div>'),detailHtml)
}
