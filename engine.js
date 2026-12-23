
const FOCUS_LABELS={all:'Универсал',att:'Атака и удары',pass:'Пасы и видение',def:'Оборона и отбор',phys:'Физика и выносливость'}
const LEAGUE_NATIONS=[
  ['Россия',['Москва','Санкт-Петербург','Краснодар','Юрга','Казань','Екатеринбург','Ростов-на-Дону','Самара','Новосибирск']],
  ['Англия',['Лондон','Манчестер','Ливерпуль','Бирмингем','Лидс','Ньюкасл']],
  ['Испания',['Мадрид','Барселона','Севилья','Валенсия','Бильбао']],
  ['Италия',['Милан','Рим','Турин','Неаполь','Флоренция']],
  ['Германия',['Мюнхен','Берлин','Дортмунд','Гамбург','Лейпциг']],
  ['Франция',['Париж','Марсель','Лион','Лилль','Монако']],
  ['Португалия',['Лиссабон','Порту','Брага']],
  ['Нидерланды',['Амстердам','Роттердам','Эйндховен']],
  ['Турция',['Стамбул','Анкара','Измир']],
  ['Шотландия',['Глазго','Эдинбург','Абердин']],
  ['Бразилия',['Сан-Паулу','Рио-де-Жанейро','Белу-Оризонти','Порту-Алегри']],
  ['Аргентина',['Буэнос-Айрес','Росарио','Кордова']],
  ['США',['Нью-Йорк','Лос-Анджелес','Чикаго','Майами','Торонто']],
  ['Саудовская Аравия',['Эр-Рияд','Джидда','Даммам']],
  ['Австрия',['Вена','Зальцбург','Грац']],
  ['Швейцария',['Цюрих','Базель','Берн','Женева']],
  ['Япония',['Токио','Осака','Йокогама']],
  ['Китай',['Шанхай','Пекин','Гуанчжоу']],
  ['Бельгия',['Брюссель','Брюгге','Антверпен','Гент']],
  ['Мексика',['Мехико','Монтеррей','Гвадалахара']]
]
const ARCHETYPES={
  'в':['Голкипер-либеро','Мастер линии','Командир штрафной'],
  'з':['Центральный стоппер','Атакующий латераль','Разыгрывающий защитник','Жёсткий персональщик'],
  'п':['Плеймейкер','Бокс-ту-бокс','Опорный разрушитель','Инвертированный вингер'],
  'н':['Охотник за голами','Оттянутый форвард','Таргетмен','Скоростной финишер']
}
const TRAITS_POOL=['Лидер раздевалки','Мастер стандартов','Железные лёгкие','Хладнокровный финишер','Видит поле на шаг вперёд','Неуступчивый в отборе','Любимец трибун','Универсал','Сильная игра головой','Быстрый первый шаг','Дальний пушечный удар']
const PREV_CLUBS_RU=['Локомотив-М','Чертаново','Строгино','Сибирь','Томь','Кузбасс','Академия Коноплёва','Краснодар-2','Зенит-2','Спартак-2']
const PREV_CLUBS_INT=['Аякс (мол.)','Бенфика Б','Спортинг (мол.)','Зальцбург (мол.)','Аталанта (мол.)','Лион (мол.)','Ривер Плейт (мол.)','Сантос (мол.)']

function _hashU(x){let h=(x>>>0);h=((h>>16)^h)*0x45d9f3b;h=((h>>16)^h)*0x45d9f3b;return ((h>>16)^h)>>>0}

function playerBio(p,clubIdx){
  ensurePlayerV2(p,clubIdx)
  let c=typeof team==='function'&&clubIdx>=0?team(clubIdx):null
  let lIdx=typeof league==='function'&&clubIdx>=0?league(clubIdx):0
  let curYear=(typeof s!=='undefined'&&s&&s.year)?s.year:2024
  let birthYear=curYear-(p.age||24)
  if(p.uid===1926&&p.n==='Игорь Шатов'){
    return {
      birthYear,
      nationality:'Россия',
      city:'Юрга, Кемеровская область',
      height:182,
      weight:76,
      foot:'Правая (обе)',
      archetype:'Плеймейкер и символ клуба',
      traits:['Лидер раздевалки','Мастер стандартов','Видит поле на шаг вперёд','Воспитанник Юрги'],
      career:[
        {years:(birthYear+16)+'–'+(birthYear+19),club:'ДЮСШ Юрга / Кузбасс'},
        {years:(birthYear+19)+'–'+curYear,club:'ФК «Темза» (Юрга)'}
      ],
      bio:'Ключевой полузащитник, капитанский авторитет и главный символ ФК «Темза». Вырос в Юрге, прошёл путь от юношеского футбола Кузбасса до главной звезды клуба. Задаёт темп атак, блестяще исполняет стандарты и объединяет раздевалку вокруг атакующей философии.'
    }
  }
  let h=_hashU((p.uid||1)*31+(clubIdx||0)*7)
  let ln=LEAGUE_NATIONS[lIdx]||LEAGUE_NATIONS[0]
  let isForeign=(h%100)<(clubIdx===19?18:34)
  let natEntry=isForeign?LEAGUE_NATIONS[(h>>4)%LEAGUE_NATIONS.length]:ln
  let nationality=p.academy&&clubIdx===19?'Россия':natEntry[0]
  let city=p.academy&&clubIdx===19?'Юрга, Кемеровская область':natEntry[1][(h>>8)%natEntry[1].length]
  let hRange=p.p==='в'?[185,198]:p.p==='з'?[178,194]:p.p==='н'?[173,193]:[169,187]
  let height=hRange[0]+((h>>3)%(hRange[1]-hRange[0]+1))
  let weight=Math.round((height-100)*0.92+((h>>7)%9)-4)
  let foot=(h%100)<22?'Левая':(h%100)<34?'Обе':'Правая'
  let archList=ARCHETYPES[p.p]||ARCHETYPES['п']
  let archetype=archList[(h>>5)%archList.length]
  let traits=[]
  if(p.academy)traits.push('Воспитанник клуба')
  let t1=TRAITS_POOL[(h>>2)%TRAITS_POOL.length]
  let t2=TRAITS_POOL[((h>>6)+3)%TRAITS_POOL.length]
  if(!traits.includes(t1))traits.push(t1)
  if(!traits.includes(t2)&&traits.length<3)traits.push(t2)
  let career=[]
  let startY=birthYear+17
  let curClubName=c?c.name:'Клуб'
  if(p.academy||p.age<=20){
    career.push({years:(birthYear+13)+'–'+curYear,club:'Академия → '+curClubName})
  }else{
    let pool=nationality==='Россия'?PREV_CLUBS_RU:PREV_CLUBS_INT
    let prev1=pool[(h>>9)%pool.length]
    let midY=Math.min(curYear-1,startY+Math.max(2,Math.floor((p.age-18)/2)))
    career.push({years:startY+'–'+midY,club:prev1})
    if(p.age>=26){
      let prev2=pool[((h>>11)+4)%pool.length]
      let mid2=Math.min(curYear-1,midY+2)
      if(prev2!==prev1&&mid2>midY)career.push({years:midY+'–'+mid2,club:prev2})
      career.push({years:mid2+'–'+curYear,club:curClubName})
    }else{
      career.push({years:midY+'–'+curYear,club:curClubName})
    }
  }
  let roleDesc=p.r>=84?'один из лидеров команды':p.r>=76?'надёжный игрок основы':p.age<=21?'перспективный талант на вырост':'опытный футболист ротации'
  let bio=p.n+' ('+birthYear+' г.р., '+city+', '+nationality+') — '+archetype.toLowerCase()+', '+roleDesc+' в «'+curClubName+'». '+
    (p.academy?'Воспитанник клубной академии, хорошо понимающий философию команды. ':'Выступал за «'+career[0].club+'» перед переходом в нынешний клуб. ')+
    'Сильные стороны: '+traits.slice(0,2).join(', ').toLowerCase()+'.'
  return {birthYear,nationality,city,height,weight,foot,archetype,traits,career,bio}
}

function squadRoleOf(p,c){
  if(!c||!c.players)return 'Основа'
  if(p.loan&&p.loan.to!==c.i)return 'В аренде'
  if(p.academy&&p.age<=19)return 'Академия'
  let sorted=c.players.slice().sort((a,b)=>b.r-a.r)
  let idx=sorted.indexOf(p)
  if(idx>=0&&idx<3)return 'Лидер'
  if(idx>=0&&idx<11)return 'Основа'
  if(idx>=0&&idx<18)return 'Ротация'
  return 'Резерв'
}

function ensureRoles(){
  if(!s)return
  let c=mine();if(!c||!c.players.length)return
  if(!s.roles)s.roles={}
  let has=uid=>c.players.some(p=>p.uid===uid&&!(p.loan&&p.loan.to!==c.i))
  let active=c.players.filter(p=>!(p.loan&&p.loan.to!==c.i))
  let byR=active.slice().sort((a,b)=>b.r-a.r)
  let shatov=active.find(p=>p.uid===1926)
  if(!has(s.roles.cap))s.roles.cap=(shatov||byR[0]||c.players[0]).uid
  if(!has(s.roles.pen))s.roles.pen=(active.filter(p=>p.p==='н'||p.p==='п').sort((a,b)=>b.r-a.r)[0]||byR[0]).uid
  if(!has(s.roles.fk))s.roles.fk=(shatov||active.filter(p=>p.p==='п'||p.p==='н').sort((a,b)=>b.r-a.r)[0]||byR[0]).uid
  if(!has(s.roles.ck))s.roles.ck=(active.filter(p=>p.p==='п'||p.p==='з').sort((a,b)=>b.r-a.r)[0]||byR[0]).uid
}

const shapes=['4-3-3','4-4-2','3-5-2','5-3-2'],styles={balance:'Баланс',press:'Прессинг',control:'Владение',counter:'Контратаки'}
const fresh=p=>p.fit??100
const ST_EMPTY=()=>[0,0,0,0,0,0,0,0,0,0,0,0,0,0]
function pst(p){
  let a=Array.isArray(p.st)?p.st:ST_EMPTY()
  return {apps:a[0],mins:a[1],g:a[2],a:a[3],xg:a[4]/100,sh:a[5],sot:a[6],kp:a[7],tk:a[8],sv:a[9],yc:a[10],rc:a[11],avg:a[13]?a[12]/(10*a[13]):0}
}
function ensureClubSt(c){
  if(!c.st)c.st={xgf:0,xga:0,shf:0,sha:0,poss:0,pl:0,hw:0,hd:0,hl:0,aw:0,ad:0,al:0,cs:0}
  return c.st
}
function ensurePlayerV2(p,clubIdx){
  if(p.age==null){
    let h=((p.uid||1)*2654435761>>>0)%100
    p.age=p.p==='в'?19+(h%16):17+(h%17)
    if(p.uid>=1900&&p.uid<1934)p.age=startAges[p.uid-1900]
  }
  if(p.pot==null){
    let room=p.age<=20?12:p.age<=23?7:p.age<=26?3:0
    p.pot=Math.max(p.r,Math.min(99,p.r+(room?1+((p.uid*31+7)%room):0)))
  }
  if(p.morale==null)p.morale=76
  if(p.academy==null)p.academy=(clubIdx===19&&((p.uid||0)%7===0))
  if(p.inj==null)p.inj=0
  if(!p.byLeague||Array.isArray(p.byLeague))p.byLeague={}
  if(!Array.isArray(p.st))p.st=ST_EMPTY()
  if(p.contract==null){let cy=(typeof s!=='undefined'&&s&&s.year)?s.year:2024;p.contract=cy+1+((p.uid||1)%4)}
  if(p.loan===undefined)p.loan=null
  if(p.onList===undefined)p.onList=''
  if(!p.focus)p.focus='all'
  if(typeof ensurePlayerAttrs==='function')ensurePlayerAttrs(p,clubIdx)
  return p
}
function localPlan(c,other){
  let d=power(c)-power(other),tired=c.players.filter(p=>fresh(p)<78).length
  let atk=(c===mine()&&s.phil&&s.phil.attack>=70)
  let formation=d<-4?'5-3-2':(d>2||atk)?'4-3-3':'4-4-2'
  let style=d<-4?'counter':tired>5?'balance':atk?'control':d>3?'control':'press'
  if(c.hire32&&!squadOwner(c.i)&&tired<=5)style=c.hire32.style
  return {formation,style,rotation:tired>3?2:1,source:'Штаб',reason:'Разница сил '+d.toFixed(1)+'. '+(atk?'Играем в атакующий комбинационный футбол по философии владельца. ':tired>3?'Дадим отдохнуть уставшим игрокам.':d<-4?'Сыграем компактно и поищем свободные зоны за обороной.':'Попробуем забрать инициативу в центре.')}
}
function lineup(c,plan){
  let form=plan.formation.split('-').map(Number),need=[1,...form]
  let left=c.players.filter(p=>!(p.inj>0)&&!(p.loan&&p.loan.to!==c.i)).slice()
  if(left.length<11)left.push(...c.players.filter(p=>p.inj&&(!p.loan||p.loan.to===c.i)))
  let xi=[]
  let youthBoost=(c===mine()&&s.phil&&s.phil.youth>=65)?(s.phil.youth-60)*0.08:0
  let value=p=>p.r+(p.chance32===s.week+1?3:0)-(100-fresh(p))*(.075+plan.rotation*.12)+((p.morale??76)-75)*0.06+(p.academy?youthBoost:0)
  left.sort((a,b)=>value(b)-value(a))
  for(let [k,pos] of [...'взпн'].entries())for(let j=0;j<need[k];j++){
    let idx=left.findIndex(p=>p.p===pos)
    if(idx<0)idx=Math.max(0,left.findIndex(p=>p.p!=='в'))
    if(idx<0)idx=0
    let p=left.splice(idx,1)[0]
    xi.push({p,pos,k,j,total:need[k],y:(j+1)/(need[k]+1),base:value(p)-(pos===p.p?0:8),on:0,off:0,red:false,yc:0,g:0,a:0,xg:0,sh:0,sot:0,kp:0,tk:0,sv:0,rate:6.5})
  }
  return {c,xi,bench:left,used:[],plan,subs:[],played:new Map(),shots:0,sot:0,xg:0,ball:0,score:0,corners:0,fouls:0,yc:0,rc:0,saves:0,passes:0,passOk:0,bigChances:0,tackles:0,interceptions:0,mom:0,vipBoost:0}
}
function activeSlots(side){return side.xi.filter(t=>!t.red)}
function swap(side,m,forceAcademy=false,forced=null){
  if(side.subs.length>=5)return null
  let candidates=side.xi.filter(t=>t.k&&!t.red&&t.on===0&&side.bench.some(p=>p.p===t.pos&&!(p.inj>0)))
  if(forced)candidates=side.xi.includes(forced)&&!forced.red&&side.bench.some(p=>p.p===forced.pos&&!p.inj)?[forced]:[]
  if(!candidates.length)return null
  candidates.sort((a,b)=>{
    let sa=(a.yc?15:0)+(100-fresh(a.p))+(a.rate<6.1?10:0)-a.p.r*0.2
    let sb=(b.yc?15:0)+(100-fresh(b.p))+(b.rate<6.1?10:0)-b.p.r*0.2
    return sb-sa
  })
  let t=candidates[0]
  let bIdx=forceAcademy?side.bench.findIndex(p=>p.p===t.pos&&p.academy&&!(p.inj>0)):-1
  if(bIdx<0)bIdx=side.bench.findIndex(p=>p.p===t.pos&&!(p.inj>0))
  if(bIdx<0)return null
  let p=side.bench.splice(bIdx,1)[0]
  let out=t.p
  t.off=m
  side.used.push({...t,p:out,off:m})
  side.subs.push([m,out.n,p.n])
  // Minutes are recorded once at full time.
  Object.assign(t,{p,on:m,off:0,yc:0,red:false,g:0,a:0,xg:0,sh:0,sot:0,kp:0,tk:0,sv:0,rate:6.4,base:p.r-(100-fresh(p))*.12+((p.morale??76)-75)*0.05})
  return {out:out.n,in:p.n,m}
}
function strength(side,m,meta){
  let l=[0,0,0,0],n=[0,0,0,0],style=side.plan.style
  let isUser=side.c===mine()
  let eff=isUser&&typeof districtEffects==='function'?districtEffects():{atm:0,fatigue:0,inj:0,acad:0,rep:0,income:0}
  let coachBonus=isUser?(coaches[s.coach][1]+(s.coachInfo?((s.coachInfo.trust-60)*0.03):0)):0
  let philAtk=isUser&&s.phil?((s.phil.attack-50)*0.045):0
  let facBase=isUser&&typeof v25FacilityLevel==='function'?v25FacilityLevel('base'):1
  let fatigueMult=isUser?Math.max(0.62,1-eff.fatigue*0.01-(facBase-1)*0.045):1
  const idealPos=['в','з','п','н']
  for(let t of side.xi){
    if(t.red)continue
    let fMult=(t.p.focus==='phys'?0.86:1)*fatigueMult
    let fBonus=t.p.focus==='att'&&t.k>=2?0.9:t.p.focus==='def'&&t.k<=1?0.9:t.p.focus==='pass'&&t.k===2?0.9:0
    let capBonus=(isUser&&s.roles&&s.roles.cap===t.p.uid)?1.2:0
    let v30Fat=typeof v30FatigueRate==='function'?v30FatigueRate(t.p):1
    let fatigue=(m-t.on)*(style==='press'?.092:.052)*(t.k?1:.15)*fMult*(1+(t.p.r-attr(t.p,5))*.012)*v30Fat
    let oopPen=t.p.p===idealPos[t.k]?0:(t.k===0||t.p.p==='в'?9:3.2)
    l[t.k]+=t.base+(mental(t.p,0)-70)*.045+(attr(t.p,[1,4,1,0][t.k])-t.p.r)*.2+(attr(t.p,3)-t.p.r)*.08+fBonus+capBonus-fatigue-oopPen;n[t.k]++
  }
  let activeCount=n[0]+n[1]+n[2]+n[3]
  let redPenalty=(11-activeCount)*5.5
  let [g,d,h,a]=l.map((v,i)=>n[i]?(v/n[i]+coachBonus):(60-redPenalty))
  if(typeof v30TeamMatchProfile==='function'){const vp=v30TeamMatchProfile(side,m,meta);g+=vp.gkAdj;d+=vp.defAdj;h+=vp.midAdj;a+=vp.attAdj}
  let fmMod=(typeof fmMatchModifiers==='function')?fmMatchModifiers(side.c.i,null,m,meta):null
  let vip=(side.vipBoost||0)+(side.spirit||0)+((side.boss??70)-70)*.045
  return {
    def:g*.29+d*.53+h*.18+(n[1]-4)*1.9+(style==='counter'?1.8:0)-philAtk*0.35-redPenalty*0.7+vip*0.4+(fmMod?fmMod.def:0),
    mid:h*.65+d*.2+a*.15+(n[2]-4)*1.6+(style==='control'?4:style==='press'?2.2:0)-redPenalty*0.8+vip*0.7+(fmMod?fmMod.mid:0),
    att:a*.61+h*.31+d*.08+(n[3]-2)*1.6+(style==='press'?2.1:0)+philAtk-redPenalty*0.5+vip*0.9+(fmMod?fmMod.att:0),
    atm:isUser?eff.atm:0
  }
}
function pickSlot(side,weights){
  let act=activeSlots(side)
  let pool=act.flatMap(t=>Array(Math.max(1,weights[t.k]||1)).fill(t))
  return pick(pool)||act[0]||side.xi[0]
}
function calcRating(t,conceded,won,drew,mins){
  let r=6.35
  r+=t.g*1.05+t.a*0.72+t.sot*0.18+t.kp*0.16+t.tk*0.14+t.sv*0.24
  r-=t.yc*0.35+(t.red?1.4:0)
  if(t.k<=1&&conceded===0&&mins>=45)r+=0.48
  if(t.k===0&&conceded>=3)r-=0.55
  if(won)r+=0.28;else if(drew)r+=0.05;else r-=0.18
  return Math.round(clip(r,4.0,10.0)*10)/10
}
function recordPlayerMatch(p,mins,t,rating,leagueId,cup){
  let job=s.jobs?.['p:'+s.id+':'+p.uid]
  if(job?.left&&job.promise&&mine().players.includes(p))job.minutes+=Math.max(0,mins)
  if(mins>0&&p.age<=30)p.playXP=(p.playXP||0)+Math.round(Math.min(1,mins/90)*clip(48+(rating-6.5)*14,24,84))
  if(cup)return
  ensurePlayerV2(p,0)
  let a=p.st
  a[0]+=1;a[1]+=Math.max(1,mins);a[2]+=t.g;a[3]+=t.a;a[4]+=Math.round(t.xg*100)
  a[5]+=t.sh;a[6]+=t.sot;a[7]+=t.kp;a[8]+=t.tk;a[9]+=t.sv;a[10]+=t.yc;a[11]+=(t.red?1:0)
  a[12]+=Math.round(rating*10);a[13]+=1
  if(t.g){
    p.goals=(p.goals||0)+t.g
    p.byLeague[leagueId]=(p.byLeague[leagueId]||0)+t.g
  }
  let dm=rating>=7.5?2:rating>=6.8?1:rating<5.7?-2:0
  p.morale=clip((p.morale??76)+dm,35,99)
  if(typeof updatePlayerAttributesPostMatch==='function')updatePlayerAttributesPostMatch(p,mins,rating,t,null,null,cup)
}
const GOAL_TYPES=['с игры','головой','дальним ударом','в контратаке','с пенальти','со штрафного','после углового']
const COMM_PASS=['Точная передача вразрез','Острый навес в штрафную','Быстрая стеночка на фланге','Перевод на свободный фланг','Проникающий пас в полуфланг']
const COMM_SAVE=['Блестящий сейв голкипера!','Вратарь вытягивает мяч из-под перекладины!','Надёжно фиксирует мяч вратарь','Кончиками пальцев переводит на угловой!']
const COMM_MISS=['Мяч проходит рядом со штангой','Выше ворот после мощного удара','Неточный удар из выгодной позиции','Защитник успевает заблокировать траекторию']
const COMM_WOOD=['ШТАНГА! Звенит каркас ворот!','ПЕРЕКЛАДИНА! Буквально сантиметров не хватило!']

let onPitch=null
function match(a,b,cup=false,meta=null){
 return simulateGame(a,b,cup,meta,false).next().value
}
function* timedMatch(a,b,cup=false,meta=null){
 if(!roundFlow||s.autoLive===false||airAuto||![a,b].includes(s.id))return match(a,b,cup,meta)
 const it=simulateGame(a,b,cup,meta,true)
 const first=it.next()
 const state={it,result:null,record:first.value}
 onPitch=state;s.last=first.value
 yield {kind:'live'}
 if(onPitch===state)stepPitch(true)
 s.last.playedLive=true
 return state.result
}
function stepPitch(finish=false){
 const game=onPitch
 if(!game)return
 do{
   const step=game.it.next()
   if(step.done){
     game.result=step.value
     s.last.vipUsed=!!game.record.vipUsed
     onPitch=null
   }
 }while(finish&&onPitch)
 liveCursor=s.last.events.length
 if(session24&&(finish||!onPitch||s.last.minute%3===0||s.last.events.at(-1)?.type==='ht'))broadcastGame()
}
function broadcastGame(){
 const r=s.last
 const feed={a:r.a,b:r.b,minute:r.minute??r.events.at(-1).m,score:r.events.at(-1).score,text:r.events.at(-1).text}
 roomRequest('meta',undefined,undefined,{...buildGuestMeta(),feed}).catch(()=>{})
}
function showLiveFeed(feed){
 if(!IS_GUEST||!document.body?.append)return
 let bar=document.getElementById('simFeed')
 if(!feed){bar?.remove();return}
 if(!bar){bar=document.createElement('div');bar.id='simFeed';bar.style.cssText='position:fixed;bottom:14px;left:3%;width:min(520px,94%);background:#10253a;color:white;padding:12px;z-index:9999;border-radius:12px;pointer-events:none';document.body.append(bar)}
 bar.textContent=feed.minute+"′ · "+titleOf(feed.a)+' '+feed.score.join(' : ')+' '+titleOf(feed.b)+' · '+feed.text
}
function adaptGame(side,other,m){
 const diff=side.score-other.score,coach=side.boss
 const late=m>=72
 let style=side.plan.style
 if(side.order==='attack')style='press'
 else if(side.rc>other.rc&&diff>=0)style='counter'
 else if(diff<0&&(late||coach>=68))style='press'
 else if(diff>0&&late)style='counter'
 else if(other.plan.style==='press'&&coach>=78&&diff===0)style='counter'
 else if(style==='press'&&late&&diff===0)style='balance'
 side.plan.style=style
 return style
}

function* simulateGame(a,b,cup,meta,interactive){
  let A=team(a),B=team(b),user=[a,b].includes(s.id)
  let humanOwnersHit=(typeof getAllHumanOwners==='function'?getAllHumanOwners():(s.second?[s.second]:[])).filter(o=>o&&o.id!==s.id&&(o.id===a||o.id===b))
  let secondSide=humanOwnersHit.length>0||!!(s.second&&s.second.id!==s.id&&[a,b].includes(s.second.id)),detail=user||secondSide
  let derbyHeat=(typeof getClubRelation==='function'&&getClubRelation(a,b)<=-25)?1.22:1
  for(let p of A.players)ensurePlayerV2(p,a)
  for(let p of B.players)ensurePlayerV2(p,b)
  const weather=pick(['Ясно','Облачно','Ясно','Дождь','Ветер']),strict=.83+Math.random()*.34
  const goals33=[],cards33=[],rows33=[[],[]]
  const sides=[A,B].map((c,i)=>{
    const owner=squadOwner(c.i),human=owner&&owner!==s
    const chosen=human?(cup?(owner.cupPlan||owner.move):owner.move):owner===s&&!cup?s.plan:null
    const side=lineup(c,{...(chosen?.formation?chosen:localPlan(c,i?A:B))})
    side.owner=owner
    side.boss=owner?jobScore(owner,'manager'):c.hire32?.rating??jobScore({id:c.i},'manager')
    side.motivation=jobScore(owner||{id:c.i},'coach',1)
    side.spirit=0
    return side
  })
  let stoppage=1+Math.floor(Math.random()*5),totalMin=90+stoppage
  let events=[],shots=[],names=[],stats,initial=sides.map(o=>o.xi.map(t=>[t.p.n,t.k,t.y,t.p.uid]))
  let userSideIdx=a===s.id?0:b===s.id?1:-1
  let momentum=0 // -100..+100 (positive = home)
  if(detail)events.push({m:0,type:'kickoff',i:0,text:'Стартовый свисток! '+A.name+' принимает '+B.name+'.',score:[0,0],key:true})
  if(detail)events[0].text+=' • '+weather+' • Судья: '+(strict>1.06?'строгий':strict<.94?'либеральный':'умеренный')
  const active=interactive?{a,b,weather,capacity:meta?.capacity,events,shots,initial,stoppage,round:Math.min(rounds(s.id),s.week+1),cup,title:meta?.title||L[league(a)]+' · Тур '+(s.week+1),stage:meta?.stage||'',crowd:meta?.crowd||0,heat:meta?.heat||0,minute:0,teams:sides.map(o=>({score:0,style:o.plan.style,form:o.plan.formation}))}:null
    let crowdBoost=meta?.crowd?clip((meta.crowd/30000)*0.9,0.2,1.6):0.6
    let vipHome=(sides[0].c===mine()&&typeof v25FacilityLevel==='function'?(v25FacilityLevel('vip')-1)*0.22:0)+(typeof clubReputation==='function'?(clubReputation(sides[0].c.i)-50)*0.008:0)
  if(active)yield active
  for(let m=1;m<=totalMin;m++){
    if(active&&m>1){
      active.minute=m-1
      sides.forEach((o,i)=>Object.assign(active.teams[i],{score:o.score,style:o.plan.style}))
      if(m===46)events.push({m:45,type:'ht',key:true,text:'Перерыв • Штаб обсуждает план второго тайма',score:sides.map(o=>o.score)})
      yield active
    }
    if(active?.order){
      const side=sides[userSideIdx]
      side.order=active.order
      if(side.order==='youth')side.wantYouth=true
      if(side.order==='attack')side.plan.style='press'
      side.vipBoost=side.order==='bonus'?2:side.order==='support'?1.5:.6
      delete active.order
      stats=null
    }
    if([46,61,72,81].includes(m)){
      for(const [i,o] of sides.entries()){
        const prev=o.plan.style,now=adaptGame(o,sides[1-i],m)
        if(m===46)o.spirit=clip(o.spirit*.5+(typeof v30HalftimeSpirit==='function'?v30HalftimeSpirit(o):(o.motivation-62)*.05),-2.5,2.8)
        if(detail&&(now!==prev||m===46))events.push({m,i,type:'tactics',key:true,score:sides.map(o=>o.score),text:o.c.name+' • '+(m===46?'Разговор в раздевалке. ':'')+'План тренера — '+styles[now]})
      }
      stats=null
    }
    if(m===46&&detail&&!active)events.push({m:45,type:'ht',i:0,text:'Перерыв. Счёт '+sides[0].score+' : '+sides[1].score+'. Можно обратиться к команде из ложи владельца.',score:[sides[0].score,sides[1].score],key:true})
    if([56,64,72,80,86].includes(m)){
      for(let si=0;si<2;si++){
        let side=sides[si]
        if(side.subs.length<5&&(m>=64||side.score<sides[1-si].score||Math.random()<0.55)){
          let sw=swap(side,m,side.wantYouth||si===userSideIdx&&s.phil&&s.phil.youth>=75&&m===72)
          if(sw)side.wantYouth=false
          if(sw&&detail)events.push({m,type:'sub',i:si,text:'Замена у '+side.c.name+': уходит '+sw.out+', выходит '+sw.in+'.',score:[sides[0].score,sides[1].score],key:false})
        }
      }
    }
    if(!stats||m===1||(detail?(m%5===1||[46,56,64,72,80,86].includes(m)):(m===46||m===72)))stats=sides.map(o=>strength(o,m,meta))
    const homeEdge=cup?0:(1.35+crowdBoost+(stats[0].atm||0)*0.12+vipHome)
    let possProb=clip(.5+(stats[0].mid-stats[1].mid+homeEdge+momentum*0.025)*.0095,.26,.74)
    let i=Math.random()<possProb?0:1
    let side=sides[i],opp=sides[1-i],style=side.plan.style,against=opp.plan.style
    side.ball++
    let pCnt=3+Math.floor(Math.random()*5)
    let tactEdge=(style==='control'&&against==='counter'?0.03:style==='control'&&against==='press'?-0.035:style==='counter'&&against==='press'?0.025:0)
    let passAcc=clip(0.74+(stats[i].mid-72)*0.0045+(style==='control'?0.05:style==='counter'?-0.04:0)+tactEdge,0.62,0.93)
    passAcc=clip(passAcc-(weather==='Дождь'?.045:weather==='Ветер'?.025:0),.45,.97)
    side.passes+=pCnt;side.passOk+=Math.round(pCnt*passAcc)
    momentum=clip(momentum*0.86+(i===0?8:-8),-60,60)

    // Fouls & Cards
    let foulChance=(0.058+(against==='press'?0.022:0))*derbyHeat
    if(Math.random()<foulChance){
      opp.fouls++
      let fouler=pickSlot(opp,[0,4,4,1])
      let cardRoll=Math.random()/strict*clip(1+(mental(fouler.p,2)-70)*.009,.65,1.3)
      if(cardRoll<0.011&&!fouler.red){
        fouler.red=true;fouler.off=m;opp.rc++;cards33.push([1-i,m,fouler.p.n,'r'])
        if(detail)events.push({m,type:'red',i:1-i,name:fouler.p.n,text:'КРАСНАЯ КАРТОЧКА! '+fouler.p.n+' ('+opp.c.name+') удалён за грубый фол! Команда остаётся в меньшинстве.',score:[sides[0].score,sides[1].score],key:true})
        stats=sides.map(o=>strength(o,m))
      }else if(cardRoll<0.14&&!fouler.red){
        fouler.yc++;opp.yc++;cards33.push([1-i,m,fouler.p.n,'y'])
        if(fouler.yc>=2){
          fouler.red=true;fouler.off=m;opp.rc++;cards33.push([1-i,m,fouler.p.n,'r'])
          if(detail)events.push({m,type:'red',i:1-i,name:fouler.p.n,text:'ВТОРАЯ ЖЁЛТАЯ и УДАЛЕНИЕ! '+fouler.p.n+' ('+opp.c.name+') покидает поле.',score:[sides[0].score,sides[1].score],key:true})
          stats=sides.map(o=>strength(o,m))
        }else if(detail){
          events.push({m,type:'yellow',i:1-i,name:fouler.p.n,text:'Жёлтая карточка: '+fouler.p.n+' ('+opp.c.name+') срывает атаку соперника.',score:[sides[0].score,sides[1].score],key:false})
        }
      }
      // Rare minor injury (reduced by Medical Center)
      let medLvl=i===userSideIdx&&typeof v25FacilityLevel==='function'?v25FacilityLevel('med'):1
      let _candInj=pickSlot(side,[0,2,4,4])
      let _v30InjMult=(_candInj&&typeof v30InjuryRiskMult==='function')?v30InjuryRiskMult(_candInj.p,side.owner):1
      if(!cup&&Math.random()<0.008*_v30InjMult*clip(1-(jobScore(side.owner,'doc')-70)*.01,.6,1.4)*(i===userSideIdx&&typeof districtEffects==='function'?Math.max(0.32,1-districtEffects().inj*0.02-(medLvl-1)*0.11):1)){
        let victim=_candInj
        if(victim&&!victim.red){
          victim.p.inj=1+(Math.random()<clip(.5-(mental(victim.p,4)-70)*.012,.15,.85)?1:0)
          if(side.c===mine())send35('Игроки','Медцентр','Травма · '+victim.p.n,victim.p.n+' получил повреждение. Прогноз — '+victim.p.inj+' т.',18,date34(s.week+1,cup?3:7))
          let sw=swap(side,m,false,victim)
          if(detail)events.push({m,type:'injury',i,name:victim.p.n,text:'Повреждение у '+victim.p.n+' ('+side.c.name+'). '+(sw?'Вынужденная замена на '+sw.in+'.':'Продолжает игру через боль.'),score:[sides[0].score,sides[1].score],key:true})
        }
      }
      // Penalty / Free kick from dangerous foul
      if(Math.random()<0.095){
        let isPen=Math.random()<0.32
        let taker=pickSlot(side,[0,0,2,7]),gk=opp.xi[0]
        let chance=isPen?0.76:clip(0.11+(taker.p.r-75)*0.004,0.05,0.24)
        if(typeof v30ShotConversionMod==='function')chance=clip(chance*v30ShotConversionMod(taker.p,gk.p,true),0.04,0.92);if(typeof fmMatchModifiers==='function'){const _fm=fmMatchModifiers(side.c.i,opp.c.i,m,meta);chance=clip(chance*(1+_fm.setPiece*0.04)*_fm.xgMult,0.04,0.94)}
        let goal=Math.random()<chance
        let kind=goal?'Гол':Math.random()<0.55?'Сейв':'Мимо'
        side.shots++;taker.sh++;side.xg+=chance;taker.xg+=chance;if(chance>=0.30)side.bigChances++
        if(goal||kind==='Сейв'){side.sot++;taker.sot++}
        if(kind==='Сейв'){opp.saves++;gk.sv++}
        if(goal){side.score++;taker.g++;goals33.push([i,m,taker.p.n,taker.p.uid,'']);if(!cup&&side.c===mine())names.push(taker.p.n);momentum=i===0?45:-45}
        let sx=isPen?89:74+Math.random()*12,sy=50+(Math.random()-.5)*(isPen?6:36)
        let gtype=isPen?'с пенальти':'со штрафного'
        if(detail){
          let idx=side.xi.indexOf(taker)
          shots.push({m,i,x:sx,y:sy-50,xg:chance,kind,goal,sot:goal||kind==='Сейв',name:taker.p.n,gtype})
          events.push({m,type:goal?'goal':kind==='Сейв'?'save':'miss',i,idx,name:taker.p.n,kind,gtype,chance,score:[sides[0].score,sides[1].score],lane:sy>50?1:-1,target:(Math.random()-.5)*5.6,from:Math.max(1,idx),quality:isPen?0.95:0.75,key:goal||isPen||kind==='Сейв',has3d:true,text:(isPen?'ПЕНАЛЬТИ! ':'Опасный штрафной! ')+taker.p.n+' ('+side.c.name+') бьёт '+gtype+' — '+(goal?'ГОЛ! ('+sides[0].score+':'+sides[1].score+')':kind==='Сейв'?pick(COMM_SAVE):pick(COMM_MISS))})
        }
        continue
      }
    }

    // Tackle / Interception
    if(Math.random()<(against==='press'?0.15:0.11)*derbyHeat){
      let defSlot=pickSlot(opp,[0,5,3,1])
      defSlot.tk++
      opp.tackles++
      if(Math.random()<0.44)opp.interceptions++
    }

    // Open-play attack & shot
    let gap=stats[i].att-stats[1-i].def+(i===0?homeEdge:0)
    if(style==='counter'&&against==='press')gap+=5
    if(style==='press'&&against==='control')gap+=3
    if(style==='control'&&against==='counter')gap+=2
    let shotProb=clip(.228+(passAcc-.75)*.14+gap*.0042+(style==='counter'?.022:0)+(m>75&&side.score<opp.score?.038:0),.11,.38)
    if(Math.random()>shotProb)continue

    let shooter=pickSlot(side,[0,1,3,7])
    let assister=pickSlot(side,[0,1,5,3])
    if(assister===shooter)assister=side.xi.find(t=>!t.red&&t!==shooter&&t.k>=2)||shooter
    let gk=opp.xi[0]
    let quality=clip(Math.random()+(attr(assister.p,1)-assister.p.r)*.004+(attr(shooter.p,2)-shooter.p.r)*.002,0,1)
    let isCorner=Math.random()<0.13
    if(isCorner)side.corners++
    let gtype=isCorner?'после углового':quality>0.82?'в контратаке':quality<0.28?'дальним ударом':Math.random()<0.22?'головой':'с игры'
    let chance=clip(.042+.205*quality**1.85+.0032*gap+.0019*(attr(shooter.p,0)-stats[i].att)-((attr(gk.p,0)+attr(gk.p,5))/2-76)*0.0022,.022,.56)
    chance=clip(chance+(mental(shooter.p,1)-70)*(m>75?.00095:.00047)+(mental(assister.p,0)-70)*.0005-(weather==='Ветер'?.006:0),.02,.58)
    if(typeof v30ShotConversionMod==='function')chance=clip(chance*v30ShotConversionMod(shooter.p,gk.p,false),.02,.62);if(typeof fmMatchModifiers==='function'){const _fm=fmMatchModifiers(side.c.i,opp.c.i,m,meta);chance=clip(chance*_fm.xgMult*(isCorner?(1+_fm.setPiece*0.05):1),.02,.66)}
    let roll=Math.random()
    let goal=roll<chance
    if(goal){
      side.spirit=clip(side.spirit+1,-3,3)
      opp.spirit=clip(opp.spirit-1.4+(opp.motivation-65)*.03,-3,3)
      stats=null
    }
    let wood=!goal&&roll<chance+0.032
    let saved=!goal&&!wood&&Math.random()<.47
    let kind=goal?'Гол':wood?'Штанга':saved?'Сейв':'Мимо'

    side.shots++;shooter.sh++;side.xg+=chance;shooter.xg+=chance;if(chance>=0.30)side.bigChances++
    if(assister!==shooter&&quality>0.45)assister.kp++
    if(goal||saved){side.sot++;shooter.sot++}
    if(saved){opp.saves++;gk.sv++;if(Math.random()<0.35)side.corners++}
    if(goal){
      side.score++;shooter.g++
      const credited=assister!==shooter&&Math.random()<0.78
      if(credited)assister.a++
      goals33.push([i,m,shooter.p.n,shooter.p.uid,credited?assister.p.n:''])
      if(!cup&&side.c===mine())names.push(shooter.p.n)
      momentum=i===0?42:-42
    }

    if(detail){
      let idx=Math.max(0,side.xi.indexOf(shooter))
      let fromIdx=Math.max(1,side.xi.indexOf(assister))
      let sx=gtype==='дальним ударом'?70+Math.random()*11:81+Math.random()*15
      let sy=50+(Math.random()-.5)*(gtype==='дальним ударом'?44:34)
      shots.push({m,i,x:i===0?sx:100-sx,y:sy,xg:chance,kind,name:shooter.p.n,gtype})
      let txt=''
      if(goal)txt='ГОЛ! '+shooter.p.n+' ('+side.c.name+') забивает '+gtype+(goals33.at(-1)[4]?' с передачи '+assister.p.n:'')+'! Счёт '+sides[0].score+' : '+sides[1].score+'.'
      else if(wood)txt=pick(COMM_WOOD)+' '+shooter.p.n+' ('+side.c.name+') был в шаге от гола!'
      else if(saved)txt=pick(COMM_PASS)+' на '+shooter.p.n+' — опасный удар! '+pick(COMM_SAVE)+' ('+gk.p.n+').'
      else txt=shooter.p.n+' ('+side.c.name+') наносит удар '+gtype+'. '+pick(COMM_MISS)+'.'
      events.push({m,type:goal?'goal':wood?'wood':saved?'save':'miss',i,idx,name:shooter.p.n,assist:goal?goals33.at(-1)[4]:'',kind,gtype,chance,score:[sides[0].score,sides[1].score],lane:sy>50?1:-1,target:(Math.random()-.5)*5.8,from:fromIdx,quality,key:goal||wood||(saved&&chance>=0.16),has3d:true,text:txt})
    }
  }
  if(detail)events.push({m:totalMin,type:'ft',i:0,text:'Финальный свисток! Итоговый счёт: '+A.name+' '+sides[0].score+' : '+sides[1].score+' '+B.name+'.',score:[sides[0].score,sides[1].score],key:true})

  // Post-match ratings, fitness, season stat accumulation
  let ratings=[[],[]],motm={name:'',rating:0,team:0}
  let lg=league(a)
  let effUser=typeof districtEffects==='function'?districtEffects():{fatigue:0}
  for(let [i,o] of sides.entries()){
    let c=o.c,f=o.score,h=sides[1-i].score,won=f>h,drew=f===h
    if(!cup){
      c.f+=f;c.a+=h;c[won?'w':f<h?'l':'d']++;c.form.push(won?'В':f<h?'П':'Н')
      let cs=ensureClubSt(c)
      cs.xgf+=o.xg;cs.xga+=sides[1-i].xg;cs.shf+=o.shots;cs.sha+=sides[1-i].shots
      cs.poss+=Math.round(100*o.ball/Math.max(1,sides[0].ball+sides[1].ball));cs.pl++
      if(i===0){if(won)cs.hw++;else if(drew)cs.hd++;else cs.hl++}
      else{if(won)cs.aw++;else if(drew)cs.ad++;else cs.al++}
      if(h===0)cs.cs++
    }
    let allPlayed=[...o.used,...o.xi]
    for(let t of allPlayed){
      let mins=Math.max(1,(t.off||90)-t.on)
      o.played.set(t.p,(o.played.get(t.p)||0)+mins)
      let r=calcRating(t,h,won,drew,mins)
      t.rate=r
      rows33[i].push([t.p.uid,mins,t.g,t.a,Math.round(t.xg*100),t.sh,t.sot,t.kp,t.tk,t.sv,t.yc,+!!t.red,Math.round(r*10),t.on||0])
      const reg=ensureTournLog()
      reg.people??={}
      reg.people[t.p.uid]??=[t.p.n,t.p.p,t.p.age]
      if(detail)ratings[i].push({n:t.p.n,p:t.p.p,uid:t.p.uid,mins,g:t.g,a:t.a,sh:t.sh,sv:t.sv,yc:t.yc,rc:t.red?1:0,r,acad:!!t.p.academy})
      if(r>motm.rating){motm={name:t.p.n,rating:r,team:i}}
      if(!cup&&c===mine()&&mins>0&&t.p.academy&&!s.gradApps.includes(t.p.uid))s.gradApps.push(t.p.uid)
      if(t.p.loan)t.p.loan.minutes=(t.p.loan.minutes||0)+mins
      recordPlayerMatch(t.p,mins,t,r,lg,cup)
    }
    if(!cup){
      let medFac=(c===mine()&&typeof v25FacilityLevel==='function'?(v25FacilityLevel('med')-1):0);let recBonus=(jobScore(o.owner,'doc',1)-70)*.06+(c===mine()?effUser.fatigue*0.18+(s.staff.find(x=>x.id==='doc')?.lvl||1)+medFac*1.4:0)
      for(let p of c.players){
        if(p.inj>0&&!(o.played.get(p)>0))p.inj=Math.max(0,p.inj-(medFac>=3&&Math.random()<0.4?2:1))
        let mins=o.played.get(p)||0
        p.fit=clip(fresh(p)+16+recBonus-mins*(p.p==='в'?.085:o.plan.style==='press'?.28:.195),46,100)
      }
      if(o.owner&&typeof updateStaffAttributes==='function')updateStaffAttributes(o.owner,c,{won,drew,lost:!won&&!drew})
    }
  }
  if(detail){
    let totBall=Math.max(1,sides[0].ball+sides[1].ball)
    let rec={
      a,b,weather,capacity:meta?.capacity,events,shots,initial,ratings,motm,stoppage,round:Math.min(rounds(s.id),s.week+1),vipUsed:false,
      cup:!!cup,title:meta?.title||(L[league(a)]+' · Тур '+(s.week+1)),stage:meta?.stage||'',
      crowd:meta?.crowd||0,heat:meta?.heat||0,pen:'',
      teams:sides.map(o=>({
        style:o.plan.style,form:o.plan.formation,subs:o.subs,shots:o.shots,sot:o.sot,
        ball:Math.round(100*o.ball/totBall),xg:o.xg,score:o.score,
        corners:o.corners,fouls:o.fouls,yc:o.yc,rc:o.rc,saves:o.saves,
        bigChances:o.bigChances||0,passes:o.passes||0,tackles:o.tackles||0,interceptions:o.interceptions||0,
        passAcc:o.passes?Math.round(100*o.passOk/o.passes):78
      }))
    }
    if(user)s.last=rec
    if(secondSide){
      if(humanOwnersHit.length){
        for(let ho of humanOwnersHit){if(cup)ho.cupLast=rec;else ho.lastMatch=rec}
      }else if(s.second){
        if(cup)s.second.cupLast=rec
        else s.second.lastMatch=rec
      }
    }
  }
  if(!cup&&typeof fmPostMatchUpdate==='function')fmPostMatchUpdate(a,b,sides,meta)
  const rec33=protocol33(a,b,sides,meta,weather,goals33,cards33,rows33)
  if(cup)pending33=rec33
  else (ensureTournLog().league[league(a)]??=[]).push(rec33)
  return [sides[0].score,sides[1].score,names]
}

