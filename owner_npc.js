const YOUTH_NAMES=['Артём Соколов','Никита Морозов','Даниил Крылов','Кирилл Лебедев','Максим Фёдоров','Илья Захаров','Егор Виноградов','Роман Богданов','Тимофей Громов','Матвей Орлов','Савелий Титов','Глеб Романов','Захар Никитин','Владислав Семёнов']
const SPONSORS=[
  {id:1,name:'СибЭнерго Партнёр',desc:'Стабильные выплаты каждый тур без привязки к месту.',perRound:0.30,bonus:0,rule:'fixed'},
  {id:2,name:'ЮргаТех Групп',desc:'Умеренные туровые + крупная премия за финиш в топ-4.',perRound:0.11,bonus:12,rule:'top4'},
  {id:3,name:'Кузбасс-Арена Медиа',desc:'Бонус за атакующий футбол: +0,12 млн за каждый забитый гол дома и премия, если два воспитанника сыграют в лиге за клуб.',perRound:0.16,bonus:7,rule:'attack'}
]
const TEMZA_MANAGER='Александр Геннадьевич Жданов'
function enforceTemzaManager(){
  if(!s||s.id!==19)return
  const mgr=s.staff?.find(x=>x.id==='manager')
  if(mgr){mgr.name=TEMZA_MANAGER;mgr.locked=true}
  if(s.coachInfo){s.coachInfo.name=TEMZA_MANAGER;s.coachInfo.locked=true}
}
const STAFF_DEFS=[
  {id:'manager',role:'Менеджер',name:'Роман Крылов',trait:'Планирует схему и ротацию',lvl:1,wage:0,loyalty:76,mood:74},
  {id:'scout',role:'Скаут',name:'Никита Зорин',trait:'Повышение ускоряет отчёты',lvl:1,wage:0,loyalty:74,mood:75},
  {id:'sd',role:'Спортивный директор',name:'Андрей Орлов',trait:'Сделки на рынке −8% к цене',lvl:1,wage:0.06,loyalty:74,mood:76},
  {id:'acad',role:'Глава академии',name:'Дмитрий Козлов',trait:'+3 к потенциалу выпускников',lvl:1,wage:0.05,loyalty:80,mood:82},
  {id:'doc',role:'Главный врач',name:'Елена Морозова',trait:'Быстрее восстановление и меньше травм',lvl:1,wage:0.05,loyalty:76,mood:78},
  {id:'comm',role:'Коммерческий директор',name:'Сергей Волков',trait:'+10% к коммерческим и спонсорским доходам',lvl:1,wage:0.05,loyalty:72,mood:74}
]
const DILEMMAS=[
  {id:'land',title:'Предложение мэрии Юрги о новом участке',text:'Город готов передать парковую зону рядом со стадионом, если клуб профинансирует благоустройство набережной.',choices:[
    {label:'Инвестировать 4 млн € (+10 доверия фанатов, +репутация)',fn:()=>{if(s.cash<4)return toast('Нужно 4 млн €');money(-4,'Благоустройство города');s.fan=clip(s.fan+10,10,100);note('Дилемма • Клуб благоустроил набережную (+10% доверия)')}},
    {label:'Отказаться и сохранить бюджет (−3 доверия фанатов)',fn:()=>{s.fan=clip(s.fan-3,10,100);note('Дилемма • Клуб отказался от городского проекта')}}
  ]},
  {id:'tickets',title:'Обращение фан-сектора по ценам на билеты',text:'Болельщики просят сделать семейный сектор доступнее перед серией домашних матчей.',choices:[
    {label:'Снизить билет до 18 € (+8 фанатов, выше заполняемость)',fn:()=>{s.ticket=18;s.fan=clip(s.fan+8,10,100);note('Дилемма • Билеты снижены до 18 €, аншлаг на трибунах')}},
    {label:'Оставить текущую цену (+1,5 млн € от VIP-лож, −4 фанатам)',fn:()=>{money(1.5,'Продажа VIP-лож');s.fan=clip(s.fan-4,10,100);note('Дилемма • Приоритет VIP-сектору (+1,5 млн €)')}}
  ]},
  {id:'youth_push',title:'Требование главы академии',text:'Дмитрий Козлов просит профинансировать региональный турнир скаутов, чтобы найти 2 суперталантов.',choices:[
    {label:'Выделить 2,5 млн € (новый топ-выпускник в академию)',fn:()=>{if(s.cash<2.5)return toast('Нужно 2,5 млн €');money(-2.5,'Региональный турнир академии');s.youth.unshift(makeYouth(68,91));note('Дилемма • Найден яркий талант в академию!')}},
    {label:'Отложить до межсезонья',fn:()=>{note('Дилемма • Турнир скаутов отложен')}}
  ]},
  {id:'philosophy',title:'Спонсор просит играть прагматичнее',text:'Один из партнёров советует отказаться от рискованного атакующего стиля ради сухих побед 1:0.',choices:[
    {label:'Стоять на философии Галицкого (+6 фанатам, +5 атака)',fn:()=>{s.fan=clip(s.fan+6,10,100);s.phil.attack=clip(s.phil.attack+5,0,100);note('Дилемма • Владелец отстоял атакующий футбол!')}},
    {label:'Принять бонус 3 млн € за прагматизм (−8 атака, −4 фанатам)',fn:()=>{money(3,'Спецбонус партнёра');s.phil.attack=clip(s.phil.attack-8,0,100);s.fan=clip(s.fan-4,10,100);note('Дилемма • Принят прагматичный курс (+3 млн €)')}}
  ]}
]

const rowsHtml=arr=>arr.map(r=>'<tr>'+r.split('|').map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')
let statsSub=0,statsLeague=0,statsSort='g',statsQuery=''
let npcCat='coach',npcSel='coach',npcBusy=false,npcStatus=''

function makeYouth(minR=59,minPot=78){
  let eff=typeof districtEffects==='function'?districtEffects():{acad:0}
  let pos=pick(['в','з','з','п','п','н','н'])
  let r=clip(minR+Math.floor(Math.random()*8)+Math.floor(eff.acad/5),56,76)
  let pot=potential35(r,minPot,eff.acad+(s.facilities?.academy||1))
  s.nextJunior35??=200000
  let uid=++s.nextJunior35
  let cy=(typeof s!=='undefined'&&s&&s.year)?s.year:2024
  return {n:pick(YOUTH_NAMES),p:pos,age:16+Math.floor(Math.random()*3),r,pot,fit:100,morale:84,academy:true,uid,m:0,g:0,goals:0,inj:0,contract:cy+4,loan:null,onList:'',focus:'all',byLeague:{},st:ST_EMPTY()}
}

function ensureV2(){
  trialPool=s.trials??=[]
  if(!s)return
  if(!s.v11){for(const c of s.clubs)for(const p of c.players)if(p.uid===1926&&p.n==='Игорь Шатов')p.r=Math.max(p.r,92);s.v11=true}
  s.shortlist??=[]
  s.gradApps??=mine().players.filter(p=>p.academy&&p.st?.[0]>0).map(p=>p.uid)
  s.load??=0
  if(s.sponsor===2&&!s.bonus&&!s.done)s.bonus=bonusFor(SPONSORS[1])
  if(s.dilemma&&!s.dilemma.choices?.[0]?.fn)s.dilemma=DILEMMAS.find(d=>d.id===s.dilemma.id)||null
  if(s.jobs?.['staff:sd']?.uids&&!s.jobs['staff:scout']){
    s.jobs['staff:scout']=s.jobs['staff:sd'];delete s.jobs['staff:sd']
  }
  if(!s.phil)s.phil={attack:78,youth:72,patience:68,selfSustain:55}
  if(!Array.isArray(s.district)||s.district.length!==24)s.district=defaultDistrict()
  if(!Array.isArray(s.youth))s.youth=[makeYouth(62,82),makeYouth(60,80),makeYouth(64,85),makeYouth(59,79)]
  if(!Array.isArray(s.staff)||!s.staff.length)s.staff=STAFF_DEFS.map(x=>({...x}))
  for(const st of STAFF_DEFS)if(!s.staff.some(x=>x.id===st.id))s.staff.push({...st})
  if(!s.coachInfo)s.coachInfo={name:coaches[s.coach]?.[0]||'Клубный тренер',trust:74,mood:76,seasons:1}
  enforceTemzaManager()
  if(!s.npcChat||typeof s.npcChat!=='object')s.npcChat={}
  if(s.dilemma===undefined)s.dilemma=null
  if(s.wallet==null)s.wallet=80
  if(s.limit==null)s.limit=30
  if(s.cap==null)s.cap=2
  if(s.spent==null)s.spent=0
  if(s.bonus==null)s.bonus=12
  if(!s.delegation)s.delegation='owner'
  if(!Array.isArray(s.inbox))s.inbox=[]
  if(s.unreadEvents==null)s.unreadEvents=s.inbox.filter(x=>!x.resolved).length
  if(!Array.isArray(s.worldNews))s.worldNews=[]
  if(!Array.isArray(s.cupLog))s.cupLog=[]
  if(!Array.isArray(s.hallOfFame))s.hallOfFame=[]
  if(!s.euroCoef)s.euroCoef={}
  for(let c of s.clubs){
    ensureClubSt(c)
    for(let p of c.players)ensurePlayerV2(p,c.i)
  }
  settleLoanLists()
  ensureRoles()
  if(typeof ensureSecondProfile==='function'&&s.second)ensureSecondProfile(s.second)
  if((!Array.isArray(s.cups)||!s.cups.length)&&typeof initCups==='function')initCups()
  if(typeof ensureV25==='function')ensureV25()
  if(typeof ensureAllV30Attributes==='function')ensureAllV30Attributes()
  s.v2=true
  s.v21=true
}

function promoteYouth(idx){
  let y=s.youth[idx];if(!y)return
  nameOwner35=null;s.youth.splice(idx,1)
  mine().players.push(y)
  s.fan=clip(s.fan+2,10,100)
  note('Академия • Воспитанник '+y.n+' ('+y.p.toUpperCase()+', '+y.r+' / пот. '+potentialText(y)+') переведён в основу!')
  toast(y.n+' переведён в основной состав')
  render()
}

function seasonProgression(){
  if(typeof returnLoansEndOfSeason==='function')returnLoansEndOfSeason()
  if(typeof recordSeasonArchiveAndCareers==='function')recordSeasonArchiveAndCareers(s.year-1)
  if(typeof applyPromotionsAndRelegations==='function')applyPromotionsAndRelegations()
  let eff=typeof districtEffects==='function'?districtEffects():{acad:0,growth:0}
  let grown=0,expiring=0
  for(let c of s.clubs){
    c.st={xgf:0,xga:0,shf:0,sha:0,poss:0,pl:0,hw:0,hd:0,hl:0,aw:0,ad:0,al:0,cs:0}
    for(let p of c.players){
      ensurePlayerV2(p,c.i)
      let st=pst(p)
      p.age=(p.age||24)+1
      if(c===mine()&&p.r>(p.seasonBase??p.r))grown++
      delete p.seasonBase
      if(c===mine()&&p.contract<=s.year+1)expiring++
      p.st=ST_EMPTY();p.goals=0;p.byLeague={};p.fit=100;p.inj=0
    }
  }
  for(const y of s.youth){y.age++;delete y.seasonBase}
  trialPool=s.trials=[];s.trialSigned=0
  let intakeCount=2+Math.min(3,Math.floor(eff.acad/5)+(s.academy||0))
  for(let k=0;k<intakeCount;k++)s.youth.unshift(makeYouth(60+Math.floor(eff.acad/3),79+Math.floor(eff.acad/2)))
  if(s.youth.length>12)s.youth.length=12
  if(s.coachInfo)s.coachInfo.seasons=(s.coachInfo.seasons||1)+1
  if(typeof resetTournLogForNewSeason==='function')resetTournLogForNewSeason()
  if(typeof evaluateCharacterPromises==='function')evaluateCharacterPromises()
  if(typeof initCups==='function')initCups()
  note('Межсезонье • Выросло молодых: '+grown+'. Новый набор академии: '+intakeCount+(expiring?'. Истекающих контрактов: '+expiring:'')+'.')
}

function maybeTriggerDilemma(){
  if(s.dilemma||s.week<3||s.week%6!==0)return
  s.dilemma=pick(DILEMMAS)
}
function resolveDilemma(idx){
  if(!s.dilemma)return
  let ch=s.dilemma.choices[idx]
  if(ch&&ch.fn)ch.fn()
  s.dilemma=null
  render()
}

function upgradeStaff(id){
  let st=s.staff.find(x=>x.id===id);if(!st)return
  if(st.lvl>=3)return toast('Максимальный уровень специалиста')
  let fee=st.lvl*2.5
  if(s.cash<fee)return toast('Нужно '+fmt(fee))
  money(-fee,'Повышение штаба • '+st.role)
  st.lvl++;st.wage=Math.round((st.wage+0.03)*100)/100;st.mood=clip(st.mood+8,30,100);st.loyalty=clip(st.loyalty+6,30,100)
  note('Штаб • '+st.name+' ('+st.role+') повышен до ур. '+st.lvl)
  render()
}

function setPlayerFocus(uid,focus){
  let p=mine().players.find(x=>x.uid===uid)
  if(!p)return
  p.focus=focus||'all'
  toast(p.n+': фокус тренировок — '+(FOCUS_LABELS[p.focus]||p.focus))
  playerModal(s.id,uid)
}

function togglePlayerList(uid,kind){
  let p=mine().players.find(x=>x.uid===uid)
  if(!p)return
  if(p.uid===1926)return toast('Игорь Шатов не подлежит продаже или аренде')
  p.onList=(p.onList===kind)?'':kind
  toast(p.onList?p.n+': статус «'+(kind==='loan'?'Доступен в аренду':'На трансфере')+'»':p.n+': снят со списка')
  playerModal(s.id,uid)
}

function playerModal(clubIdx,uid){
  let c=team(clubIdx),p=c?.players.find(x=>x.uid===uid)
  if(!p)return
  ensurePlayerV2(p,clubIdx)
  let st=pst(p),bio=playerBio(p,clubIdx),isMine=clubIdx===s.id
  let roleTxt=squadRoleOf(p,c)
  let statusTxt=p.loan?(p.loan.to===c.i?'В аренде из «'+(p.loan.fromName||'клуба')+'»':'В аренде в «'+(p.loan.toName||'клубе')+'»'):p.onList==='sale'?'На трансфере':p.onList==='loan'?'Доступен в аренду':'В составе'
  let traitsHtml=bio.traits.map(t=>'<span class="badge-acad" style="margin:2px 4px 2px 0">'+escapeText(t)+'</span>').join('')
  let careerHtml=bio.career.map(x=>'<div class="mini">• <b>'+escapeText(x.years)+'</b> — '+escapeText(x.club)+'</div>').join('')

  let focusHtml=isMine?row('Фокус тренировок · план тренера',FOCUS_LABELS[p.focus]||FOCUS_LABELS.all):''
  const sellBlock=isMine&&p.uid!==1926?(typeof transferBlockReason==='function'?transferBlockReason(c,p,false):(!canSell(c,p)?'Нельзя продать':'')):''
  const buyBlock=!isMine?(typeof transferBlockReason==='function'?transferBlockReason(c,p,true):''):''
  let actionsHtml=isMine
    ?'<div class="row wrap" style="margin-top:10px;gap:6px">'+
      '<button class="primary mini-btn" onclick="D.close();openNpc(\'player\',\'p:'+clubIdx+':'+p.uid+'\')">Поговорить (ИИ)</button>'+
      '<button class="mini-btn" onclick="openNegotiation(\'contract\','+clubIdx+','+p.uid+')">Продлить контракт</button>'+
      (p.uid!==1926&&!p.loan?'<button class="mini-btn" onclick="D.close();loanOutPlayer('+p.uid+')">Отдать в аренду</button>':'')+
      (p.uid!==1926?'<button class="mini-btn" onclick="togglePlayerList('+p.uid+',\'sale\')">'+(p.onList==='sale'?'Снять с трансфера':'На трансфер')+'</button>':'')+
      (p.uid!==1926?(sellBlock
        ?'<button class="mini-btn" disabled title="'+escapeText(sellBlock)+'" onclick="toast('+JSON.stringify(sellBlock)+')">Продать • '+escapeText(sellBlock)+'</button>'
        :'<button class="mini-btn" onclick="openNegotiation(\'sell\','+clubIdx+','+p.uid+')">Продать (переговоры)</button>'):'')+
      '</div>'
    :'<div class="row wrap" style="margin-top:10px;gap:6px">'+
      '<button class="primary mini-btn" onclick="D.close();openNpc(\'player\',\'p:'+clubIdx+':'+p.uid+'\')">Поговорить (ИИ)</button>'+
      (buyBlock
        ?'<button class="mini-btn" disabled title="'+escapeText(buyBlock)+'" onclick="toast('+JSON.stringify(buyBlock)+')">Купить • '+escapeText(buyBlock)+'</button>'
        :'<button class="mini-btn" onclick="openNegotiation(\'buy\','+clubIdx+','+p.uid+')">Купить (переговоры)</button>')+
      '<button class="mini-btn" onclick="openNegotiation(\'loan\','+clubIdx+','+p.uid+')">Взять в аренду</button>'+
      (buyBlock?'<p class="mini" style="width:100%;margin:4px 0 0;color:#ffb4a8">Причина отказа: '+escapeText(buyBlock)+'</p>':'')+
      '</div>'
  let html='<div class="row wrap" style="margin-bottom:8px"><div><span class="chip">'+p.p.toUpperCase()+'</span> <b>'+shirtName(p,clubIdx)+'</b>'+(p.academy?' <span class="badge-acad">Воспитанник</span>':'')+'</div>'+
    '<small>'+escapeText(c.name)+' • '+escapeText(bio.archetype)+'</small></div>'+
    '<div class="cards" style="margin-bottom:10px">'+
      '<div class="card"><small>Рейтинг / Пот.</small><strong>'+p.r+' / '+potentialText(p)+'</strong></div>'+
      '<div class="card"><small>Возраст</small><strong>'+p.age+' ('+bio.birthYear+')</strong></div>'+
      '<div class="card"><small>Цена / ЗП</small><strong>'+fmt(price(p))+' / '+fmt(wage(p))+'</strong></div>'+
      '<div class="card"><small>Контракт</small><strong>до '+p.contract+' г.</strong></div>'+
    '</div>'+
    '<button class="mini-btn" onclick="toggleWatch('+p.uid+',this)">'+watchLabel(p.uid)+'</button>'+devPanel(p)+'<div class="line"><p class="mini" style="margin:0 0 6px">'+escapeText(bio.bio)+'</p><div>'+traitsHtml+'</div></div>'+
    grid(
      '<div>'+
        row('Гражданство / Город',escapeText(bio.nationality+' • '+bio.city))+
        row('Рост / Вес / Нога',bio.height+' см • '+bio.weight+' кг • '+bio.foot)+
        row('Роль / Статус',roleTxt+' • '+statusTxt)+
        row('Свежесть / Мораль',Math.round(fresh(p))+'% / '+(p.morale??76)+'%')+
        focusHtml+
        '<div class="line"><label>Карьера</label>'+careerHtml+'</div>'+
      '</div>',
      '<div>'+
        row('Матчи / Минуты',st.apps+' / '+st.mins+'′')+
        row('Голы / Ассисты',st.g+' / '+st.a)+
        row('xG / Удары (в створ)',st.xg.toFixed(2)+' / '+st.sh+' ('+st.sot+')')+
        row('Ключ. пасы / Отборы',st.kp+' / '+st.tk)+
        row('Сейвы / Карточки',st.sv+' / '+st.yc+'ж '+st.rc+'к')+
        row('Средняя оценка',st.avg?st.avg.toFixed(2):'—')+
      '</div>'
    )+(typeof v30PersonaPanelHtml==='function'?v30PersonaPanelHtml('p:'+clubIdx+':'+p.uid,{reopen:'player',player:p,club:c}):'')+actionsHtml
  modal('Профиль и биография • '+p.n,html+bio33(uid)+historyPlayer33(p))
}

function clubModal(clubIdx){
  let c=team(clubIdx);if(!c)return
  ensureClubSt(c)
  let t=table(league(clubIdx)),pos=t.findIndex(x=>x.i===clubIdx)+1
  let top=c.players.slice().sort((a,b)=>b.r-a.r).slice(0,8)
  let html='<div class="row wrap" style="margin-bottom:8px">'+club(clubIdx)+'<span>'+L[league(clubIdx)]+' • '+pos+' место</span></div>'+
    '<div class="cards" style="margin-bottom:10px">'+
      '<div class="card"><small>Сила команды</small><strong>'+power(c)+'</strong></div>'+
      '<div class="card"><small>xGF / xGA</small><strong>'+c.st.xgf.toFixed(1)+' / '+c.st.xga.toFixed(1)+'</strong></div>'+
      '<div class="card"><small>Ср. владение</small><strong>'+(c.st.pl?Math.round(c.st.poss/c.st.pl):50)+'%</strong></div>'+
      '<div class="card"><small>Сухих матчей</small><strong>'+c.st.cs+'</strong></div>'+
    '</div>'+
    row('Дома (В-Н-П)',c.st.hw+'-'+c.st.hd+'-'+c.st.hl)+
    row('В гостях (В-Н-П)',c.st.aw+'-'+c.st.ad+'-'+c.st.al)+
    '<div class="line"><label>Ключевые игроки</label>'+top.map(p=>row('<a href="#" onclick="event.preventDefault();playerModal('+clubIdx+','+p.uid+')">'+shirtName(p,clubIdx)+'</a> ('+p.p.toUpperCase()+', '+p.age+' л.)','Рейт. <b>'+p.r+'</b> • Г: '+pst(p).g+' • А: '+pst(p).a)).join('')+'</div>'+
    (clubIdx!==s.id?'<button class="primary" style="margin-top:8px" onclick="D.close();openNpc(\'rival\',\'club:'+clubIdx+'\')">Переговоры с президентом клуба (ИИ) →</button>':'')
  modal('Досье клуба • '+c.name,html)
}

function statsPage(){
  let subBtns=['Игроки клуба','Лидеры лиги','Все клубы ('+s.clubs.length+')','Турниры и рейтинги','Архив сезонов','Аналитика','Награды'].map((t,i)=>'<button class="'+(statsSub===i?'primary':'')+'" onclick="statsSub='+i+';render()">'+t+'</button>').join('')
  let nav='<div class="row wrap" style="margin-bottom:12px;gap:6px">'+subBtns+'</div>'

  if(statsSub===5)return nav+hub33()
  if(statsSub===6)return nav+honors33()
  if(statsSub===0){
    let list=mine().players.slice()
    const keyFn={g:p=>pst(p).g,a:p=>pst(p).a,xg:p=>pst(p).xg,avg:p=>pst(p).avg,r:p=>p.r,age:p=>p.age}
    list.sort((a,b)=>(keyFn[statsSort]||keyFn.g)(b)-(keyFn[statsSort]||keyFn.g)(a)||b.r-a.r)
    let sortBar='<div class="row wrap" style="margin-bottom:8px;gap:5px"><small>Сортировка:</small>'+
      [['g','Голы'],['a','Ассисты'],['xg','xG'],['avg','Оценка'],['r','Рейтинг'],['age','Возраст']].map(([k,l])=>'<button class="mini-btn '+(statsSort===k?'primary':'')+'" onclick="statsSort=\''+k+'\';render()">'+l+'</button>').join('')+'</div>'
    let rows=list.map(p=>{
      let st=pst(p)
      let stBadge=p.loan&&p.loan.to!==s.id?' <small class="green">[Аренда]</small>':p.onList==='sale'?' <small>[Трансфер]</small>':''
      return '<span class="chip">'+p.p.toUpperCase()+'</span> <a href="#" onclick="event.preventDefault();playerModal('+s.id+','+p.uid+')">'+shirtName(p,s.id)+'</a>'+(p.academy?' <small class="green">★</small>':'')+stBadge+'|'+
        p.age+'|<b>'+p.r+'</b>|'+st.apps+'|'+st.g+'|'+st.a+'|'+st.xg.toFixed(2)+'|'+(st.avg?st.avg.toFixed(2):'—')+'|до '+p.contract+'|'+
        '<button class="mini-btn" onclick="openNpc(\'player\',\'p:'+s.id+':'+p.uid+'\')">ИИ</button>'
    })
    return nav+box('Подробная статистика состава «'+mine().name+'» ('+list.length+' игроков)',sortBar+tbl('Игрок|Возр|Рейт|М|Голы|Пасы|xG|Оценка|Контр.|Чат',rowsHtml(rows)))
  }

  if(statsSub===1){
    if(!activeLeague(statsLeague))statsLeague=league(s.id)
    let sel='<select onchange="statsLeague=+this.value;render()">'+leagueOptions(statsLeague)+'</select>'
    let allP=teams(statsLeague).flatMap(c=>c.players.map(p=>({c,p,st:pst(p)})))
    let topG=allP.slice().sort((a,b)=>(b.p.byLeague?.[statsLeague]||b.st.g)-(a.p.byLeague?.[statsLeague]||a.st.g)||b.p.r-a.p.r).slice(0,15)
    let topA=allP.slice().sort((a,b)=>b.st.a-a.st.a||b.st.kp-a.st.kp||b.p.r-a.p.r).slice(0,15)
    let topR=allP.filter(x=>x.st.apps>0).sort((a,b)=>b.st.avg-a.st.avg).slice(0,15)
    let topGA=allP.slice().sort((a,b)=>(b.st.g+b.st.a)-(a.st.g+a.st.a)||b.p.r-a.p.r).slice(0,12)
    let topXG=allP.slice().sort((a,b)=>b.st.xg-a.st.xg||b.p.r-a.p.r).slice(0,12)
    let topGK=allP.filter(x=>x.p.p==='в').sort((a,b)=>(b.c.st?.cs||0)-(a.c.st?.cs||0)||b.st.sv-a.st.sv).slice(0,10)
    let topMin=allP.slice().sort((a,b)=>b.st.mins-a.st.mins).slice(0,10)
    let topCards=allP.slice().sort((a,b)=>(b.st.yc+b.st.rc*3)-(a.st.yc+a.st.rc*3)).slice(0,10)
    return nav+box('Лига: '+sel,grid(
      '<div><h3>Бомбардиры</h3>'+tbl('Игрок|Клуб|Г|xG',rowsHtml(topG.map(x=>'<a href="#" onclick="event.preventDefault();playerModal('+x.c.i+','+x.p.uid+')">'+escapeText(x.p.n)+'</a>|'+escapeText(x.c.name)+'|<b>'+(x.p.byLeague?.[statsLeague]||x.st.g)+'</b>|'+x.st.xg.toFixed(2))))+'</div>',
      '<div><h3>Ассистенты</h3>'+tbl('Игрок|Клуб|П|КП',rowsHtml(topA.map(x=>'<a href="#" onclick="event.preventDefault();playerModal('+x.c.i+','+x.p.uid+')">'+escapeText(x.p.n)+'</a>|'+escapeText(x.c.name)+'|<b>'+x.st.a+'</b>|'+x.st.kp)))+'</div>'
    )+grid(
      '<div><h3 style="margin-top:12px">Гол + Пас</h3>'+tbl('Игрок|Клуб|Г+П|xG',rowsHtml(topGA.map(x=>'<a href="#" onclick="event.preventDefault();playerModal('+x.c.i+','+x.p.uid+')">'+escapeText(x.p.n)+'</a>|'+escapeText(x.c.name)+'|<b>'+(x.st.g+x.st.a)+'</b>|'+x.st.xg.toFixed(2))))+'</div>',
      '<div><h3 style="margin-top:12px">Лидеры по xG</h3>'+tbl('Игрок|Клуб|xG|Удары',rowsHtml(topXG.map(x=>'<a href="#" onclick="event.preventDefault();playerModal('+x.c.i+','+x.p.uid+')">'+escapeText(x.p.n)+'</a>|'+escapeText(x.c.name)+'|<b>'+x.st.xg.toFixed(2)+'</b>|'+x.st.sh)))+'</div>'
    )+grid(
      '<div><h3 style="margin-top:12px">Сухие матчи и сейвы (вратари)</h3>'+tbl('Вратарь|Клуб|Сухие|Сейвы',rowsHtml(topGK.map(x=>escapeText(x.p.n)+'|'+escapeText(x.c.name)+'|<b>'+(x.c.st?.cs||0)+'</b>|'+x.st.sv)))+'</div>',
      '<div><h3 style="margin-top:12px">Минуты и Карточки</h3>'+tbl('Игрок|Клуб|Мин|ЖК/КК',rowsHtml(topCards.map(x=>escapeText(x.p.n)+'|'+escapeText(x.c.name)+'|'+x.st.mins+'|'+x.st.yc+'/'+x.st.rc)))+'</div>'
    )+(topR.length?'<h3 style="margin-top:14px">Лучшие по средней оценке</h3>'+tbl('Игрок|Клуб|Матчи|Оценка',rowsHtml(topR.map(x=>'<a href="#" onclick="event.preventDefault();playerModal('+x.c.i+','+x.p.uid+')">'+escapeText(x.p.n)+'</a>|'+escapeText(x.c.name)+'|'+x.st.apps+'|<b>'+x.st.avg.toFixed(2)+'</b>'))):''))
  }

  if(statsSub===2){
    let q=statsQuery.trim().toLowerCase()
    let list=s.clubs.filter(c=>!q||c.name.toLowerCase().includes(q)||L[league(c.i)].toLowerCase().includes(q)).slice(0,80)
    let rows=list.map(c=>'<a href="#" onclick="event.preventDefault();clubModal('+c.i+')">'+club(c.i)+'</a>|'+L[league(c.i)]+'|<b>'+power(c)+'</b>|'+(c.st?.xgf?.toFixed(1)||'0.0')+'|'+(c.st?.xga?.toFixed(1)||'0.0')+'|'+c.players.length)
    return nav+box('База всех '+s.clubs.length+' клубов мира',
      '<input placeholder="Поиск клуба или лиги..." value="'+escapeText(statsQuery)+'" oninput="statsQuery=this.value;render()" style="margin-bottom:10px">'+
      tbl('Клуб|Лига|Сила|xGF|xGA|Игроков',rowsHtml(rows))
    )
  }

  if(statsSub===4){
    let arch=s.seasonArchive||[]
    let rows=arch.map(a=>a.season+'/'+(a.season+1)+'|'+escapeText(a.club)+'|'+escapeText(a.league)+'|<b>'+a.pos+'</b>|'+a.pts+'|'+a.gf+':'+a.ga+'|'+escapeText(a.topScorer)+'|'+(a.netFin>=0?'+':'')+fmt(a.netFin))
    return nav+box('Архив завершённых сезонов ('+arch.length+')',
      arch.length?tbl('Сезон|Клуб|Лига|Место|Очки|Мячи|Бомбардир|Баланс',rowsHtml(rows)):'<p class="mini">Завершите хотя бы один сезон — здесь появится полная летопись выступлений, трофеев и финансов.</p>'
    )
  }

  // Subtab 3: Международные турниры и рейтинги
  if((!Array.isArray(s.cups)||!s.cups.length)&&typeof initCups==='function')initCups()
  let allCups=s.cups||[]
  let totalM=sum(allCups.map(c=>c.stats?.matches||0)),totalG=sum(allCups.map(c=>c.stats?.goals||0))
  let globalScorers={}
  for(let c of allCups){
    for(let [k,v] of Object.entries(c.stats?.scorers||{}))globalScorers[k]=(globalScorers[k]||0)+v
  }
  let topGlobal=Object.entries(globalScorers).sort((a,b)=>b[1]-a[1]).slice(0,12)
  let coefList=Object.entries(s.euroCoef||{}).map(([ci,pts])=>({c:team(+ci),pts})).filter(x=>x.c).sort((a,b)=>b.pts-a.pts).slice(0,12)
  let rusCups=allCups.filter(c=>c.national&&c.stages.flat().some(l=>l.includes('Россия')))
  let rusLines=rusCups.flatMap(c=>c.stages.flat().filter(l=>l.includes('Россия')).map(l=>c.title+': '+l)).slice(0,10)

  return nav+
    (typeof v30StatsExplorerBox==='function'?v30StatsExplorerBox():'')+
    '<div class="cards" style="margin-bottom:12px">'+
      '<div class="card"><small>Активных турниров</small><strong>'+allCups.length+'</strong></div>'+
      '<div class="card"><small>Сыграно матчей</small><strong>'+totalM+'</strong></div>'+
      '<div class="card"><small>Забито голов</small><strong>'+totalG+'</strong></div>'+
      '<div class="card"><small>Зал славы (записей)</small><strong>'+(s.hallOfFame?.length||0)+'</strong></div>'+
    '</div>'+
    grid(
      box('Лучшие бомбардиры международных турниров',topGlobal.length?tbl('Игрок (клуб/сборная)|Голы',rowsHtml(topGlobal.map(([nm,g])=>escapeText(nm)+'|<b>'+g+'</b>'))):'<p class="mini">Статистика появится после первых кубковых окон (тур 4+).</p>'),
      box('Сборная России и рейтинг клубов',
        '<label>Матчи сборной России</label>'+
        (rusLines.length?rusLines.map(x=>'<div class="line mini green">'+escapeText(x)+'</div>').join(''):'<p class="mini">Сборная России стартует в Евро и Лиге наций с 8-го тура.</p>')+
        '<label style="margin-top:10px">Клубный коэффициент (еврокубки и мир)</label>'+
        (coefList.length?coefList.map((x,i)=>row((i+1)+'. '+x.c.name,'<b>'+x.pts+'</b> очк.')).join(''):'<p class="mini">Коэффициенты начисляются по итогам завершённых международных турниров.</p>')+
        '<div style="margin-top:10px">'+btn('Открыть сетки всех турниров →','go(5)')+'</div>'
      )
    )
}

/* ===== UNIFIED GROUNDED CLUB CONTEXT FOR AI (/npc and /ai-event) ===== */
function buildClubContext(){
  let c=mine(),l=league(s.id),t=table(l),pos=t.findIndex(x=>x.i===s.id)+1
  let meRow=t.find(x=>x.i===s.id)||{pts:0,w:0,d:0,l:0,gf:0,ga:0}
  let lastMatchStr='Последний матч ещё не сыгран (тур 0).'
  if(s.last){
    let aName=team(s.last.a).name,bName=team(s.last.b).name
    let sa=s.last.teams[0].score,sb=s.last.teams[1].score
    let isHome=s.last.a===s.id
    let myS=isHome?sa:sb,oppS=isHome?sb:sa
    let outcome=myS>oppS?'ПОБЕДА':myS<oppS?'ПОРАЖЕНИЕ':'НИЧЬЯ'
    lastMatchStr='Последний матч (тур '+s.last.round+'): '+aName+' '+sa+':'+sb+' '+bName+' — результат для «'+c.name+'»: '+outcome+'!'
  }
  let activePlayers=c.players.filter(p=>!(p.loan&&p.loan.to!==c.i))
  let byPos={в:0,з:0,п:0,н:0}
  for(let p of activePlayers)byPos[p.p]=(byPos[p.p]||0)+1
  let surplus=typeof getSurplusPlayers==='function'?getSurplusPlayers(c):[]
  let loanedOut=s.clubs.flatMap(x=>x.players.filter(p=>p.loan?.from===c.i).map(p=>p.n+' → '+x.name))
  let loanedIn=c.players.filter(p=>p.loan&&p.loan.to===c.i&&p.loan.from!==c.i).map(p=>p.n+' ← '+(p.loan.fromName||'клуб'))
  let eff=typeof districtEffects==='function'?districtEffects():{synergies:[]}
  let builtNames=(s.district||[]).filter(t=>t.type&&t.buildLeft===0).map(t=>(BUILDINGS[t.type]?.name||t.type)+' ур.'+t.lvl)
  let cupSummary=(s.cups||[]).filter(x=>x.ours).map(x=>x.title+': '+(x.done?'победитель '+x.win:x.stages.length?'идёт '+x.stageNames[x.stageNames.length-1]:'старт в туре '+x.startWeek))

  return {
    club:c.name,
    league:L[l],
    season_record:'Тур '+s.week+' из '+rounds(s.id)+', '+pos+' место, '+pts(c)+' очк. ('+meRow.w+'В-'+meRow.d+'Н-'+meRow.l+'П, мячи '+c.f+':'+c.a+')',
    last_match:lastMatchStr,
    squad_summary:activePlayers.length+' активных игроков ('+(activePlayers.length>26?'ИЗБЫТОК СОСТАВА, норма 23-26 — нужна разгрузка через аренды/продажи':activePlayers.length<19?'дефицит состава':'оптимальный состав')+'); позиции: В:'+byPos['в']+', З:'+byPos['з']+', П:'+byPos['п']+', Н:'+byPos['н'],
    top_players:activePlayers.slice().sort((a,b)=>b.r-a.r).slice(0,5).map(p=>p.n+' ('+p.p.toUpperCase()+', '+p.age+'л, рейт.'+p.r+', голы:'+pst(p).g+')'),
    surplus_players:surplus.slice(0,6).map(p=>p.n+' ('+p.p.toUpperCase()+', '+p.age+'л, рейт.'+p.r+')'),
    loaned_players:{out:loanedOut,in:loanedIn},
    finances:'Касса '+fmt(s.cash)+', личный капитал владельца '+fmt(s.wallet)+', остаток лимита трансферов '+fmt(buyLimit())+', зарплаты/тур '+fmt(payroll())+' из '+fmt(s.cap),
    delegation:s.delegation==='manager'?'Спортивный директор (уполномочен управлять арендами и разгрузкой состава)':'Владелец (решает все трансферы лично)',
    philosophy:'Атака '+s.phil.attack+'%, Воспитанники '+s.phil.youth+'%, Фанаты '+s.fan+'%',
    staff_and_district:'Тренер: '+(s.coachInfo?.name||coaches[s.coach][0])+', академия: '+s.youth.length+' чел., объекты квартала: '+builtNames.slice(0,6).join(', '),
    active_tournaments:cupSummary,
    recent_log:(s.log||[]).slice(0,5)
  }
}

/* ===== AI NPC SYSTEM ===== */
function openNpc(cat,id){npcCat=cat;npcSel=id;page=12;render();window.scrollTo(0,0)}

function getNpcProfile(id){
  if(id==='coach')return {id:'coach',type:'coach',name:s.id===19?TEMZA_MANAGER:(s.coachInfo?.name||coaches[s.coach][0]),role:s.id===19?'Менеджер и главный тренер (незаменим)':'Главный тренер',personality:'Амбициозный тактик, уважает философию владельца, ценит доверие и ясность задач.',rel:s.coachInfo?.trust??74,mood:s.coachInfo?.mood??76}
  if(id.startsWith('staff:')){
    let st=s.staff.find(x=>x.id===id.slice(6))||s.staff[0]
    return {id,type:'staff',name:st.name,role:st.role+' (ур. '+st.lvl+')',personality:'Профессионал клуба. '+st.trait+'. Отвечает конкретно и по делу.',rel:st.loyalty,mood:st.mood,ref:st}
  }
  if(id.startsWith('p:')){
    let [,ci,uid]=id.split(':'),c=team(+ci),p=c?.players.find(x=>x.uid===+uid)||mine().players[0]
    let st=pst(p),bio=playerBio(p,+ci)
    return {id,type:'player',name:p.n,role:'Игрок ('+p.p.toUpperCase()+', '+p.age+' лет, рейт. '+p.r+') • '+c.name,personality:bio.archetype+'. '+(p.academy?'Воспитанник академии. ':'')+'Статистика: '+st.g+' голов, '+st.a+' передач, контракт до '+p.contract+' г.',rel:p.morale??76,mood:p.morale??76,ref:p}
  }
  if(id.startsWith('club:')){
    let c=team(+id.slice(5))||teams(league(s.id))[0]
    return {id,type:'rival',name:'Президент ФК «'+c.name+'»',role:'Руководитель клуба-соперника ('+L[league(c.i)]+')',personality:'Деловой и расчётливый футбольный функционер, готов обсуждать трансферы, аренды и лигу.',rel:55,mood:65,ref:c}
  }
  if(id==='assistant')return {id,type:'assistant',name:'Анна Лебедева',role:'Личный ассистент',personality:'Следит за календарём и решениями',rel:80,mood:80}
  if(id==='press1'||id==='press2'){
    const r=pressTeam35()[+id.slice(-1)]
    return {id,type:'press',name:r.name,role:'Журналист',personality:r.style,rel:55,mood:65}
  }
  const exts={
    press:{id:'press',type:'press',name:'Алексей Смирнов',role:'Спортивный журналист',personality:'Острый, любознательный обозреватель РПЛ. Любит вопросы про стиль Галицкого, академию и амбиции.',rel:65,mood:70},
    city:{id:'city',type:'city',name:'Виктор Белов',role:'Представитель администрации г. Юрги',personality:'Заинтересован в развитии парка, стадиона, инфраструктуры и престижа города.',rel:72,mood:75},
    fans:{id:'fans',type:'fans',name:'Максим «Юрга»',role:'Лидер фан-движения',personality:'Страстный болельщик. Ценит атакующий футбол, своих воспитанников и доступные билеты.',rel:s.fan,mood:s.fan}
  }
  return exts[id]||exts.press
}

function executeNpcAction(action,prof){
  if(!action||action==='none')return ''
  if(!roleActions(prof).includes(action))return 'Нет полномочий для этого действия'
  if(action==='delegate_transfers_manager'){
    s.delegation='manager'
    note('Полномочия • Управление арендами и разгрузкой состава передано спортивному директору')
    return '✓ Аренды и разгрузка состава делегированы спортивному директору'
  }
  if(action==='delegate_transfers_owner'){
    s.delegation='owner'
    note('Полномочия • Все трансферные решения возвращены владельцу')
    return '✓ Контроль трансферов возвращён владельцу'
  }
  if(action==='list_surplus_loan'){
    let surp=typeof getSurplusPlayers==='function'?getSurplusPlayers():[]
    let marked=surp.slice(0,3)
    for(let p of marked)p.onList='loan'
    if(marked.length)note('Рынок • Выставлены в аренду: '+marked.map(x=>x.n).join(', '))
    return marked.length?'✓ Выставлены в аренду: '+marked.map(x=>x.n).join(', '):'Состав уже оптимален'
  }
  if(action==='list_surplus_sale'){
    let surp=typeof getSurplusPlayers==='function'?getSurplusPlayers():[]
    let marked=surp.slice(0,3)
    for(let p of marked)p.onList='sale'
    if(marked.length)note('Рынок • Выставлены на трансфер: '+marked.map(x=>x.n).join(', '))
    return marked.length?'✓ Выставлены на трансфер: '+marked.map(x=>x.n).join(', '):'Нет избыточных игроков'
  }
  if(action==='boost_morale'){
    for(let p of mine().players)p.morale=clip((p.morale??76)+3,35,99)
    return '✓ Мораль раздевалки повышена (+3%)'
  }
  return ''
}

function localNpcReply(prof,msg){
  const specialized=offlineRole(prof,msg.toLowerCase())
  if(specialized)return specialized
  const low=msg.toLowerCase(),players=getSurplusPlayers().slice(0,3)
  const names=players.map(x=>x.n).join(', ')
  let action='none',reply='На трансферы доступно '+fmt(buyLimit())+'. '+contractReview()
  if(/верни|отмен|забираю/.test(low)&&/аренд|делег|полномоч/.test(low)){
    action='delegate_transfers_owner';reply='Возвращаю вам контроль над трансферами и арендой.'
  }else if(/делегир|передаю|выбирает директор/.test(low)&&/аренд|трансфер|рынок/.test(low)){
    action='delegate_transfers_manager';reply='Беру на себя аренды и разгрузку состава. '+(names?'Сначала рассмотрю этих игроков — '+names+'.':'Избыточных игроков сейчас нет.')
  }else if(/аренд|продаж|продай|избыт/.test(low)){
    reply=names?'Для разгрузки состава рассмотрю этих игроков — '+names+'.':'Не вижу лишних игроков в заявке.'
    if(names&&/выстав|пометь/.test(low))action=low.includes('аренд')?'list_surplus_loan':'list_surplus_sale'
  }
  return {reply,action,status_tag:'Рынок'}
}

function applyNpcEffect(prof,res){
  let dm=res.mood_delta||0,dt=res.trust_delta||0,df=res.fan_delta||0
  if(prof.type==='coach'&&s.coachInfo){s.coachInfo.mood=clip(s.coachInfo.mood+dm,20,100);s.coachInfo.trust=clip(s.coachInfo.trust+dt,20,100)}
  if(prof.type==='staff'&&prof.ref){prof.ref.mood=clip(prof.ref.mood+dm,20,100);prof.ref.loyalty=clip(prof.ref.loyalty+dt,20,100)}
  if(prof.type==='player'&&prof.ref){prof.ref.morale=clip((prof.ref.morale??76)+dm+dt,30,99)}
  if(df&&['fans','press','city'].includes(prof.type))s.fan=clip(s.fan+df,10,100)
  return executeNpcAction(res.action,prof)
}

async function sendNpcMessage(presetText){
  let inp=document.getElementById('npcInput')
  let text=(presetText!=null?presetText:(inp?inp.value:'')).trim()
  if(!text||npcBusy)return
  let prof=getNpcProfile(npcSel)
  if(!Array.isArray(s.npcChat[prof.id]))s.npcChat[prof.id]=[]
  s.npcChat[prof.id].push({role:'user',text,week:s.week})
  if(inp)inp.value=''
  npcBusy=true;npcStatus='Собеседник отвечает…';render()

  let res=null
  const turnAtSend=s.week,yearAtSend=s.year
  const career=s
  let clubCtx=buildClubContext()
  if(hosted&&!aiCfg.ready)await ping()
  if(career!==s){npcBusy=false;return}
  clubCtx.assignment=s.jobs?.[prof.id]||null
  if(prof.type==='player'){
    const p=prof.ref
    clubCtx.player={rating:p.r,age:p.age,minutes:pst(p).mins,focus:FOCUS_LABELS[p.focus],injury:p.inj,potential:potentialText(p),skills:[0,1,2,3,4,5].map(i=>attr(p,i))}
  }
  if(hosted&&aiCfg&&aiCfg.ready){
    try{
      let payload={
        npc:{duty:duty(prof)[0],voice:duty(prof)[1],allowed:roleActions(prof),name:prof.name,role:prof.role,personality:getCharacterPersona(prof.id).archetype+' · '+getCharacterPersona(prof.id).mannerLabel,mood:prof.mood,relation:prof.rel,...(typeof buildPersonaLlmContext==='function'?buildPersonaLlmContext(prof.id):{})},
        club_context:specialistFacts(prof,clubCtx),
        history:s.npcChat[prof.id].slice(-9,-1),
        user_message:text
      }
      let r=await fetch('/npc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
      let d=await r.json()
      if(r.ok&&d&&d.reply)res=d
    }catch(e){}
  }
  if(career!==s){npcBusy=false;return}
  if(turnAtSend!==s.week||yearAtSend!==s.year){npcBusy=false;npcStatus='Тур сменился. Запросите свежий отчёт.';render();return}
  if(res&&prof.type==='player'&&!prof.ref.studied&&/потенциал|потолок|предел.*рост/i.test(text+' '+res.reply))res={reply:'Мой потенциал пока не изучен. Попросите скаута составить отчёт в карточке игрока.',source:'Скаутская служба',action:'none'}
  let usedPersonaOffline=false
  if(!res){
    const spec=typeof offlineRole==='function'?offlineRole(prof,text.toLowerCase()):null
    if(spec&&(prof.id==='assistant'||prof.type==='press'||(prof.type==='staff'||prof.type==='coach')&&/отч[её]т|задач|тренир|травм|контракт|поручен|состав|игр[аы]|схем|план|билет|скаут/.test(text.toLowerCase())||spec.action&&spec.action!=='none')){
      const tone=getCharacterPersona(prof.id).manner
      res={...spec,reply:({warm:'Рад помочь. ',direct:'Коротко. ',fiery:'Вот что важно! ',analytical:'По данным штаба. ',formal:'Докладываю. '})[tone]+spec.reply}
    }
    else if(typeof replyAsCharacter==='function'){res=replyAsCharacter(prof.id,text);usedPersonaOffline=true}
    else{res=localNpcReply(prof,text)}
    res.source='Автономный ответ • без нейросети'
  }
  if(!usedPersonaOffline&&typeof getDialogueMem==='function'&&typeof _v30PushMemoryTurn==='function'){
    const _m=getDialogueMem(prof.id,true)
    _v30PushMemoryTurn(_m,'owner',text,typeof _v30DetectIntent==='function'?_v30DetectIntent(text):'chat',0)
    _v30PushMemoryTurn(_m,'char',res.reply,'llm',res.mood_delta||0)
  }
  if(!s.npcChat[prof.id])s.npcChat[prof.id]=[]
  if(res.action&&res.action!=='none'&&(!roleActions(prof).includes(res.action)||!/делегир|переда|выстав|пометь|верни|отмен|подними|мотивиру/i.test(text)))res.action='none'
  let actNote=applyNpcEffect(prof,res)
  s.npcChat[prof.id].push({role:'npc',text:res.reply,source:res.source,tag:res.status_tag,actionNote:actNote,week:s.week})
  if(s.npcChat[prof.id].length>20)s.npcChat[prof.id]=s.npcChat[prof.id].slice(-20)
  npcBusy=false
  npcStatus=(actNote?actNote+' • ':'')+(res.hint?('Совет: '+res.hint):'')
  render()
}

function npcPage(){
  let cats=[['coach','Тренер'],['staff','Персонал'],['player','Игроки'],['ext','Внешние NPC']]
  let catNav='<div class="row wrap" style="margin-bottom:10px;gap:6px">'+cats.map(([k,l])=>'<button class="'+(npcCat===k?'primary':'')+'" onclick="npcCat=\''+k+'\';render()">'+l+'</button>').join('')+'</div>'

  let listHtml=''
  if(npcCat==='coach'){
    let ci=s.coachInfo
    listHtml='<div class="brow '+(npcSel==='coach'?'playing':'')+'" onclick="npcSel=\'coach\';render()" style="cursor:pointer"><div><b>'+escapeText(ci.name)+'</b><small>'+(ci.locked?'Менеджер и главный тренер (незаменим)':'Главный тренер')+' • Доверие '+ci.trust+'% • Настрой '+ci.mood+'%</small></div><button class="mini-btn">Чат</button></div>'
  }else if(npcCat==='staff'){
    listHtml=s.staff.map(st=>'<div class="brow '+(npcSel==='staff:'+st.id?'playing':'')+'">'+
      '<div style="cursor:pointer;flex:1" onclick="npcSel=\'staff:'+st.id+'\';render()"><b>'+escapeText(st.name)+'</b><small>'+st.role+(st.locked?' (незаменим)':'')+' • Ур. '+st.lvl+' • Лояльн. '+st.loyalty+'%</small></div>'+
      (st.lvl<3?'<button class="mini-btn" onclick="upgradeStaff(\''+st.id+'\')">↑ Ур.'+(st.lvl+1)+' ('+fmt(st.lvl*2.5)+')</button>':'<span class="green mini">MAX</span>')+'</div>').join('')
  }else if(npcCat==='player'){
    listHtml=mine().players.slice().sort((a,b)=>b.r-a.r) .map(p=>'<div class="brow '+(npcSel==='p:'+s.id+':'+p.uid?'playing':'')+'" onclick="npcSel=\'p:'+s.id+':'+p.uid+'\';render()" style="cursor:pointer"><div><b>'+shirtName(p,s.id)+'</b>'+(p.academy?' <small class="green">★</small>':'')+'<small>'+p.p.toUpperCase()+' • '+p.age+' л. • Рейт. '+p.r+' • Мораль '+(p.morale??76)+'%</small></div><button class="mini-btn">Чат</button></div>').join('')
  }else{
    let rivals=teams(league(s.id)).filter(c=>c.i!==s.id).slice(0,4)
    let exts=[['assistant','Анна Лебедева','Личный ассистент'],['press1','Мария Орлова','Журналист'],['press2','Илья Ветров','Журналист'],['press','Алексей Смирнов','Журналист'],['city','Виктор Белов','Администрация г. Юрги'],['fans','Максим «Юрга»','Лидер фанатов']]
    listHtml=exts.map(([id,nm,rl])=>'<div class="brow '+(npcSel===id?'playing':'')+'" onclick="npcSel=\''+id+'\';render()" style="cursor:pointer"><div><b>'+nm+'</b><small>'+rl+'</small></div><button class="mini-btn">Чат</button></div>').join('')+
      rivals.map(c=>'<div class="brow '+(npcSel==='club:'+c.i?'playing':'')+'" onclick="npcSel=\'club:'+c.i+'\';render()" style="cursor:pointer"><div><b>Президент «'+escapeText(c.name)+'»</b><small>Клуб-соперник</small></div><button class="mini-btn">Чат</button></div>').join('')
  }

  let prof=getNpcProfile(npcSel)
  let personaCardHtml=typeof v30PersonaPanelHtml==='function'?v30PersonaPanelHtml(prof.id,{hideDialog:true}):''
  let hist=s.npcChat[prof.id]||[]
  let chips=[duty(prof)[2],'Дай отчёт по своему направлению']
  if(prof.id==='staff:sd')chips.push('Делегирую вам аренды и разгрузку состава')
  let chatHtml=personaCardHtml+'<div class="chatlog">'+(hist.length?hist.map(m=>{
    let cls=m.role==='user'?'msg user':'msg npc'
    let meta=m.role==='npc'?'<div class="mini" style="opacity:.75;margin-top:4px">'+(m.source||'ИИ')+(m.tag?' • '+m.tag:'')+'</div>':''
    let act=m.actionNote?'<div class="mini green" style="margin-top:4px">'+escapeText(m.actionNote)+'</div>':''
    return '<div class="'+cls+'"><div>'+escapeText(m.text)+'</div>'+act+meta+'</div>'
  }).join(''):'<p class="mini">Начните диалог с '+escapeText(prof.name)+'. '+duty(prof)[0]+'.</p>')+'</div>'

  let providerInfo=hosted?(aiCfg&&aiCfg.ready?'<span class="green">Активен ИИ: '+escapeText(aiCfg.provider.toUpperCase()+' • '+aiCfg.model)+'</span>':'<span>ИИ не настроен — работает локальный штаб (<a href="#" onclick="event.preventDefault();go(9)">подключить ключ →</a>)</span>'):'<span>Автономный режим — локальный ИИ-штаб</span>'

  return (npcCat==='staff'?departmentList():'')+grid(
    box('Собеседники',catNav+'<div class="npc-list">'+listHtml+'</div>'),
    box(prof.name+' • '+prof.role,
      '<div class="mini" style="margin-bottom:8px">'+providerInfo+'</div>'+
      mandatePanel(prof)+'<p class="mini">'+escapeText(getCharacterPersona(prof.id).archetype)+'</p>'+
      row('Отношения / Настрой',prof.rel+'% / '+prof.mood+'%')+
      chatHtml+
      '<div class="row wrap" style="margin:8px 0;gap:5px">'+chips.map(ch=>'<button class="mini-btn" onclick="sendNpcMessage(\''+ch.replace(/'/g,"\\'")+'\')">'+ch+'</button>').join('')+'</div>'+
      '<div class="row" style="gap:8px"><input id="npcInput" style="flex:1" placeholder="Напишите сообщение от лица владельца..." onkeydown="if(event.key===\'Enter\')sendNpcMessage()"><button class="primary" onclick="sendNpcMessage()" '+(npcBusy?'disabled':'')+'>'+(npcBusy?'…':'Отправить')+'</button></div>'+
      (npcStatus?'<p class="green mini">'+escapeText(npcStatus)+'</p>':'')
    )
  )
}
