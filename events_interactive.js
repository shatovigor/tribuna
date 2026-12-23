
let aiEventBusy=false,negState=null,pressState=null,trialPool=[]

function pushWorldNews(text,kind='league'){
  if(!s)return
  if(!Array.isArray(s.worldNews))s.worldNews=[]
  if(text.includes(mine().name)||mine().players.some(p=>text.includes(p.n)))send35('Клуб','Пресс-служба','В новостях',text,0)
  s.worldNews.unshift({week:s.week||0,year:s.year||2024,kind,text})
  if(s.worldNews.length>40)s.worldNews.length=40
}

function generateRoundNews(){
  if(!s||s.week<1)return
  // Big league headline or transfer rumor
  let l=league(s.id),tbl=table(l)
  if(s.week%2===0&&tbl.length>=3){
    let leader=tbl[0],second=tbl[1]
    pushWorldNews(L[l]+': лидирует «'+leader.name+'» ('+leader.pts+' очк.), следом «'+second.name+'» ('+second.pts+').','league')
  }
  if(s.week%3===0){
    let rival=pick(teams(l).filter(c=>c.i!==s.id))
    let star=rival?rival.players.slice().sort((a,b)=>b.r-a.r)[0]:null
    if(rival&&star){
      pushWorldNews('Слухи рынка: скауты европейских клубов следят за '+star.n+' («'+rival.name+'», рейт. '+star.r+').','transfer')
    }
  }
}

function getSurplusPlayers(c=mine()){
  if(!c||!c.players)return []
  let active=c.players.filter(p=>!(p.loan&&p.loan.to!==c.i))
  if(active.length<=23)return []
  let sorted=active.slice().sort((a,b)=>b.r-a.r)
  return sorted.slice(20).filter(p=>p.uid!==1926)
}

function loanOutPlayer(uid,targetClubIdx){
  let c=mine(),p=c.players.find(x=>x.uid===uid)
  if(!p)return toast('Игрок не найден')
  if(p.uid===1926)return toast('Игорь Шатов — символ клуба, аренда невозможна')
  if(p.loan)return toast('Игрок уже в аренде')
  let activeCount=c.players.filter(x=>!(x.loan&&x.loan.to!==c.i)).length
  if(activeCount<=16)return toast('В составе должно остаться минимум 16 игроков')
  let pool=teams(league(s.id)).filter(x=>x.i!==s.id)
  let dest=targetClubIdx!=null?team(targetClubIdx):pick(pool)
  if(!dest||dest===c||dest.players.some(x=>x.uid===uid))return toast('Нет доступного клуба')
  if(!canSell(c,p))return toast('Недостаточно игроков этой позиции')
  c.players.splice(c.players.indexOf(p),1);dest.players.push(p)
  let fee=Math.max(0.2,Math.round(price(p)*0.12*100)/100)
  p.loan={from:c.i,to:dest.i,until:s.year+1,fee,minutes:0,fromName:c.name,toName:dest.name}
  p.onList=''
  p.morale=clip((p.morale??76)+4,35,99)
  money(fee,'Аренда исходящая • '+p.n+' → '+dest.name)
  note('Аренда • '+p.n+' отдан в «'+dest.name+'» до конца сезона (+'+fmt(fee)+')')
  pushWorldNews('Официально: «'+c.name+'» отдал '+p.n+' в аренду в «'+dest.name+'».','transfer')
  toast(p.n+' отправлен в аренду в «'+dest.name+'»')
  render()
}

function loanInPlayer(clubIdx,uid,offered){
  let from=team(clubIdx),p=from?.players.find(x=>x.uid===uid)
  if(!from||!p||from===mine())return
  if(p.loan||p.uid===1926||!canSell(from,p))return toast('Игрок недоступен для аренды')
  let fee=offered??Math.max(0.3,Math.round(price(p)*0.15*100)/100)
  if(s.cash<fee)return toast('Нужно '+fmt(fee)+' за аренду')
  if(from.players.length<=16)return toast('Клуб не готов отпускать игрока')
  from.players.splice(from.players.indexOf(p),1)
  p.loan={from:from.i,to:mine().i,until:s.year+1,fee,fromName:from.name}
  mine().players.push(p)
  money(-fee,'Аренда входящая • '+p.n+' из '+from.name)
  note('Аренда • '+p.n+' ('+p.r+') взят в аренду из «'+from.name+'» ('+fmt(fee)+')')
  pushWorldNews('Аренда: «'+mine().name+'» усилился игроком '+p.n+' из «'+from.name+'».','transfer')
  toast(p.n+' взят в аренду!')
  render()
}

function loanRegister(){
 const deals=s.clubs.flatMap(c=>c.players.filter(p=>p.loan&&(p.loan.from===s.id||p.loan.to===s.id)).map(p=>({c,p})))
 return '<details><summary>Аренды · '+deals.length+'</summary>'+deals.map(({c,p})=>row(escapeText(p.n)+' · '+escapeText(team(p.loan.from).name)+' → '+escapeText(c.name), (p.loan.minutes||0)+' мин · до лета '+p.loan.until+(p.loan.to===s.id&&p.loan.buyout?btn('Выкупить за '+fmt(p.loan.buyout),'buyLoan('+p.uid+')',s.cash<p.loan.buyout):''))).join('')+'</details>'
}
function buyLoan(uid){
 const p=mine().players.find(x=>x.uid===uid),l=p?.loan
 if(!l||l.to!==s.id||!(l.buyout>0)||s.cash<l.buyout||!confirm('Выкупить '+p.n+' за '+fmt(l.buyout)+'?'))return
 p.loan=null;s.spent+=l.buyout;money(-l.buyout,'Выкуп • '+p.n);saveCareer();render()
}
function settleLoanLists(){
 for(const c of s.clubs){
   for(const p of c.players.slice()){
     if(!p.loan||p.loan.from!==c.i||p.loan.to===c.i)continue
     const dest=team(p.loan.to)
     if(!dest){p.loan=null;continue}
     c.players.splice(c.players.indexOf(p),1)
     if(!dest.players.some(x=>x.uid===p.uid))dest.players.push(p)
   }
 }
}
function returnLoansEndOfSeason(){
 settleLoanLists()
 for(const c of s.clubs)for(const p of c.players.slice()){
   const l=p.loan
   if(!l||l.until>s.year)continue
   const orig=team(l.from)
   if(!orig||orig===c)continue
   c.players.splice(c.players.indexOf(p),1)
   if(!orig.players.some(x=>x.uid===p.uid))orig.players.push(p)
   p.loan=null
   if([l.from,l.to].includes(s.id))note('Аренда завершена • '+p.n+' → '+orig.name+' · '+(l.minutes||0)+' мин.')
 }
}

function managerAutoDelegation(){
  if(!s||s.delegation!=='manager')return
  let surp=getSurplusPlayers()
  if(surp.length>=3&&s.week%4===0){
    let cand=surp.find(p=>p.age<=24&&!p.loan)||surp[0]
    if(cand){
      loanOutPlayer(cand.uid)
      note('Спортивный директор (делегирование) • Разгрузил состав, оформив аренду '+cand.n)
    }
  }
}

function applyInboxDelta(ch){
  if(!ch)return
  if(ch.cash)money(ch.cash,'Событие • '+(ch.label||'Решение владельца'))
  if(ch.fan)s.fan=clip(s.fan+ch.fan,10,100)
  if(ch.trust&&s.coachInfo)s.coachInfo.trust=clip(s.coachInfo.trust+ch.trust,20,100)
  if(ch.morale){
    for(let p of mine().players)p.morale=clip((p.morale??76)+ch.morale,35,99)
  }
  if(ch.custom==='promote_trial'&&ch.youth){
    s.youth.unshift(ch.youth)
    note('Академия • Подписан талант '+ch.youth.n+' ('+ch.youth.r+' / пот. '+potentialText(ch.youth)+')')
  }
  if(ch.custom==='sell_player'&&ch.uid){
    let c=mine(),p=c.players.find(x=>x.uid===ch.uid)
    if(p&&c.players.length>16){
      c.players.splice(c.players.indexOf(p),1)
      money(ch.offerCash||price(p),'Продажа по предложению • '+p.n)
      note('Трансфер • '+p.n+' продан за '+fmt(ch.offerCash||price(p)))
    }
  }
  if(ch.custom==='loan_player'&&ch.uid){
    loanOutPlayer(ch.uid,ch.targetClub)
  }
}

function generateBetweenMatchEvent(){
  if(!s)return null
  if(!Array.isArray(s.inbox))s.inbox=[]
  let c=mine(),surp=getSurplusPlayers(c)
  let young=c.players.find(p=>p.age<=21&&!(p.loan&&p.loan.to!==c.i))||c.players[c.players.length-1]
  let vet=c.players.find(p=>p.age>=29&&p.uid!==1926)||c.players[0]
  let rival=pick(teams(league(s.id)).filter(x=>x.i!==s.id))
  let pool=[]

  if(surp.length>=2){
    let sp=pick(surp)
    let offer=Math.max(0.5,Math.round(price(sp)*1.12*10)/10)
    pool.push({
      id:'ev_'+Date.now()+'_surp',week:s.week,category:'Трансферы',source:'Клубный штаб',read:false,resolved:false,
      title:'Запрос по избыточному игроку: '+sp.n,
      text:'В составе сейчас '+c.players.filter(x=>!(x.loan&&x.loan.to!==c.i)).length+' игроков. «'+(rival?rival.name:'Соперник')+'» предлагает забрать '+sp.n+' ('+sp.p.toUpperCase()+', '+sp.age+' л., рейт. '+sp.r+') в аренду или выкупить за '+fmt(offer)+'.',
      choices:[
        {label:'Отдать в аренду (получит практику)',desc:'Разгрузим состав, рост будет зависеть от практики',custom:'loan_player',uid:sp.uid,targetClub:rival?.i,fan:1,morale:2,trust:1,cash:0},
        {label:'Продать за '+fmt(offer),desc:'Пополним кассу и сократим зарплатную ведомость',custom:'sell_player',uid:sp.uid,offerCash:offer,fan:0,morale:0,trust:1,cash:0},
        {label:'Оставить в обойме',desc:'Сохранить глубину состава на сезон',fan:0,morale:-1,trust:0,cash:0}
      ]
    })
  }
  if(young){
    pool.push({
      id:'ev_'+Date.now()+'_yng',week:s.week,category:'Раздевалка',source:'Тренерский штаб',read:false,resolved:false,
      title:'Молодой игрок просит больше минут: '+young.n,
      text:young.n+' ('+young.age+' л., рейт. '+young.r+') ярко провёл тренировочную неделю и просит шанса в ближайшем туре.',
      choices:[
        {label:'Пообещать минуты и поддержать',desc:'Мораль команды +2, доверие болельщиков +2',fan:2,morale:2,trust:1,cash:0},
        {label:'Отправить на доп. тренировки (0,3 млн €)',desc:'Индивидуальная программа с аналитиками',fan:1,morale:1,trust:2,cash:-0.3},
        {label:'Сказать, что место нужно заслужить',desc:'Жёсткая дисциплина, без поблажек',fan:0,morale:-1,trust:2,cash:0}
      ]
    })
  }
  if(vet){
    pool.push({
      id:'ev_'+Date.now()+'_vet',week:s.week,category:'Раздевалка',source:'Капитанский совет',read:false,resolved:false,
      title:'Командный ужин и сплочение коллектива',
      text:'Опытный '+vet.n+' предлагает провести неформальный ужин команды в парке у стадиона, чтобы снять напряжение между турами.',
      choices:[
        {label:'Оплатить ужин и встречу с болельщиками (0,4 млн €)',desc:'Сильный импульс морали и лояльности трибун',fan:3,morale:4,trust:2,cash:-0.4},
        {label:'Провести закрытое собрание на базе',desc:'Бесплатно, фокус на тактике и дисциплине',fan:0,morale:2,trust:2,cash:0},
        {label:'Отказаться — сосредоточиться на тренировках',desc:'Без отвлечений, но часть игроков недовольна',fan:-1,morale:-2,trust:0,cash:0}
      ]
    })
  }
  pool.push({
    id:'ev_'+Date.now()+'_city',week:s.week,category:'Город и парк',source:'Администрация Юрги',read:false,resolved:false,
    title:'Фестиваль футбола и грант для парка Юрги',
    text:'Город предлагает провести детский турнир Кузбасса и открытую тренировку «'+c.name+'» в клубном парке в ближайшие выходные.',
    choices:[
      {label:'Провести масштабный фестиваль (0,8 млн €)',desc:'Огромный рост любви города и +3 к лояльности фанатов',fan:5,morale:2,trust:1,cash:-0.8},
      {label:'Привлечь локальных партнёров (+0,6 млн €)',desc:'Сбалансированный праздник с выручкой в кассу',fan:2,morale:1,trust:0,cash:0.6},
      {label:'Ограничиться автограф-сессией',desc:'Минимальные затраты времени и средств',fan:1,morale:0,trust:0,cash:0}
    ]
  })
  let prodigy=makeYouth(64,86)
  pool.push({
    id:'ev_'+Date.now()+'_acad',week:s.week,category:'Академия',source:'Скаутская служба',read:false,resolved:false,
    title:'Найден юный талант региона: '+prodigy.n,
    text:'Скауты заметили в Кузбассе '+prodigy.age+'-летнего таланта '+prodigy.n+' ('+prodigy.p.toUpperCase()+', рейт. '+prodigy.r+', потенциал '+potentialText(prodigy)+'). Нужна стипендия и переезд в интернат.',
    choices:[
      {label:'Пригласить в академию и оплатить интернат (0,7 млн €)',desc:'Талант сразу зачисляется в нашу академию',custom:'promote_trial',youth:prodigy,fan:2,morale:1,trust:2,cash:-0.7},
      {label:'Взять на заметку (бесплатно)',desc:'Продолжить наблюдение без обязательств',fan:0,morale:0,trust:0,cash:0}
    ]
  })
  pool.push({
    id:'ev_'+Date.now()+'_media',week:s.week,category:'Медиа',source:'Коммерческий отдел',read:false,resolved:false,
    title:'Документальный сюжет о философии клуба',
    text:'Федеральный спортивный канал хочет снять выпуск о стадионе, парке и стратегии владельца «'+c.name+'».',
    choices:[
      {label:'Открыть доступ к базе и академии (+1,1 млн €)',desc:'Рост узнаваемости и коммерческий бонус',fan:3,morale:1,trust:0,cash:1.1},
      {label:'Только интервью владельца у парка (+0,4 млн €)',desc:'Спокойный имиджевый эффект без отвлечения игроков',fan:2,morale:0,trust:1,cash:0.4},
      {label:'Вежливо отказать — тишина любит результат',desc:'Фокус на поле, без шума в прессе',fan:-1,morale:1,trust:2,cash:0}
    ]
  })

  let ev=pick(pool)
  s.inbox.unshift(ev)
  if(s.inbox.length>20)s.inbox.length=20
  s.unreadEvents=(s.unreadEvents||0)+1
  return ev
}

function maybeGenerateRoundEvents(){
  generateRoundNews()
  managerAutoDelegation()
  if(s.week>=1&&s.week%2===1){
    generateBetweenMatchEvent()
  }
}

function resolveInboxEvent(evId,choiceIdx){
  let ev=(s.inbox||[]).find(x=>x.id===evId)
  if(!ev||ev.resolved)return
  let ch=ev.choices[choiceIdx]
  if(!ch)return
  applyInboxDelta(ch)
  ev.resolved=true
  ev.read=true
  ev.chosen=ch.label
  s.unreadEvents=Math.max(0,(s.inbox||[]).filter(x=>!x.resolved).length)
  note('Событие • '+ev.title+': «'+ch.label+'»')
  toast('Решение принято: '+ch.label)
  render()
}

async function requestAiEvent(){
  if(aiEventBusy)return
  aiEventBusy=true;render()
  try{
    if(hosted&&aiCfg&&aiCfg.ready){
      let r=await fetch('/ai-event',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({mode:'event',club_context:buildClubContext()})
      })
      let d=await r.json()
      if(r.ok&&d&&d.title&&Array.isArray(d.choices)){
        let ev={
          id:'aiev_'+Date.now(),week:s.week,category:d.category||'ИИ-событие',source:d.source||'ИИ',
          read:false,resolved:false,title:d.title,text:d.text,choices:d.choices
        }
        if(!Array.isArray(s.inbox))s.inbox=[]
        s.inbox.unshift(ev)
        s.unreadEvents=(s.inbox||[]).filter(x=>!x.resolved).length
        toast('Новое событие от '+ev.source)
        return
      }
    }
    generateBetweenMatchEvent()
    toast('Событие сформировано клубным штабом')
  }catch(e){
    generateBetweenMatchEvent()
    toast('ИИ недоступен — событие создано локально')
  }finally{
    aiEventBusy=false;render()
  }
}

/* ===== INTERACTIVE NEGOTIATIONS (Buy / Sell / Contract / Loan) ===== */
function openNegotiation(type,clubIdx,uid){
  let c=team(clubIdx),p=c?.players.find(x=>x.uid===uid)
  if(!c||!p)return
  if(p.loan)return toast('У игрока действует аренда')
  if((type==='buy'||type==='sell')&&typeof transferBlockReason==='function'){
    const br=transferBlockReason(c,p,type==='buy')
    if(br)return toast(br)
  }
  ensurePlayerV2(p,clubIdx)
  let baseVal=type==='contract'?Math.max(0.05,Math.round(wage(p)*1.15*100)/100):type==='loan'?Math.max(0.3,Math.round(price(p)*0.15*100)/100):price(p)
  let targetVal=type==='sell'?Math.round(baseVal*0.92*100)/100:Math.round(baseVal*1.12*100)/100
  targetVal=Math.round(targetVal*(1+(type==='sell'?1:-1)*(jobScore(s,'sd')-70)*.002)*100)/100
  negState={
    type,clubIdx,uid,playerName:p.n,clubName:c.name,rating:p.r,age:p.age,
    offer:baseVal,target:targetVal,patience:100,round:1,
    log:[{from:'them',text:type==='contract'
      ?'Агент '+p.n+': «Мы готовы продлить контракт на 3 года при зарплате около '+fmt(targetVal)+'/тур.»'
      :type==='buy'
      ?'Спортдир «'+c.name+'»: «'+p.n+' важен для нас. Начнём разговор от '+fmt(targetVal)+'.»'
      :type==='loan'
      ?'Спортдир «'+c.name+'»: «Аренда '+p.n+' до конца сезона возможна ориентировочно за '+fmt(targetVal)+'.»'
      :'Покупатель: «Готовы забрать '+p.n+' за '+fmt(targetVal)+'. Ваши условия?»'}],
    done:false,busy:false
  }
  renderNegotiationModal()
}

function renderNegotiationModal(){
  if(!negState)return
  let ns=negState
  let unit=ns.type==='contract'?'млн €/тур':'млн €'
  let titleMap={buy:'Переговоры о покупке',sell:'Переговоры о продаже',loan:'Переговоры об аренде',contract:'Продление контракта'}
  let html='<div class="row wrap" style="margin-bottom:8px"><b>'+escapeText(ns.playerName)+' (рейт. '+ns.rating+', '+ns.age+' л.)</b><span>Терпение: <b class="'+(ns.patience>45?'green':'')+'">'+ns.patience+'%</b></span></div>'+
    '<div class="track" style="margin-bottom:10px"><div class="fillA" style="width:'+ns.patience+'%"></div></div>'+
    '<div class="chatlog" style="max-height:210px">'+ns.log.map(m=>'<div class="msg '+(m.from==='me'?'user':'npc')+'">'+escapeText(m.text)+(m.source?'<div class="mini" style="opacity:.7;margin-top:3px">'+escapeText(m.source)+'</div>':'')+'</div>').join('')+'</div>'+
    (!ns.done?'<div class="row wrap" style="gap:8px;margin-top:10px"><label style="margin:0">Ваше предложение ('+unit+'):</label><input id="negOffer" type="number" step="'+(ns.type==='contract'?'0.02':'0.5')+'" value="'+ns.offer+'" style="width:110px"><button class="primary" onclick="submitNegotiationOffer()" '+(ns.busy?'disabled':'')+'>'+(ns.busy?'Думают…':'Отправить предложение')+'</button></div>'
    :'<div class="row" style="margin-top:10px"><button class="primary" onclick="D.close();render()">Закрыть</button></div>')
  modal(titleMap[ns.type]+' • '+ns.clubName,html)
}

async function submitNegotiationOffer(){
  if(!negState||negState.done||negState.busy)return
  let ns=negState
  let inp=document.getElementById('negOffer')
  let val=Math.max(0.02,parseFloat(inp?inp.value:ns.offer)||ns.offer)
  ns.offer=Math.round(val*100)/100
  ns.log.push({from:'me',text:'Наше предложение: '+fmt(ns.offer)+(ns.type==='contract'?'/тур':'')})
  ns.busy=true;renderNegotiationModal()

  let decision='counter',reply='',counterAmt=ns.target,pDelta=-22,src='Локальный агент'
  // Try AI negotiation if connected
  if(hosted&&aiCfg&&aiCfg.ready){
    try{
      let r=await fetch('/ai-event',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          mode:'negotiate',
          club_context:buildClubContext(),
          deal:{type:ns.type,player:ns.playerName,club:ns.clubName,rating:ns.rating,age:ns.age,offer:ns.offer,fair_target:ns.target,patience:ns.patience,round:ns.round}
        })
      })
      let d=await r.json()
      if(r.ok&&d&&d.decision){
        decision=d.decision;reply=d.reply;counterAmt=d.counter_amount||ns.target;pDelta=d.patience_delta||-18;src=d.source||'ИИ'
      }
    }catch(e){}
  }
  if(!reply){
    let ratio=ns.type==='sell'?(ns.target/Math.max(0.01,ns.offer)):(ns.offer/Math.max(0.01,ns.target))
    if(ratio>=0.95){
      decision='accept';reply='Договорились! Условия нас полностью устраивают, подписываем бумаги.'
    }else if(ratio>=0.78&&ns.patience>30){
      decision='counter'
      counterAmt=Math.round(((ns.target+ns.offer)/2)*100)/100
      pDelta=-20
      reply='Мы близки к соглашению, но пока маловато. Пойдём навстречу при сумме '+fmt(counterAmt)+(ns.type==='contract'?'/тур':'')+'.'
    }else{
      decision=ns.patience<=35?'reject':'counter'
      pDelta=-35
      reply=decision==='reject'?'Мы слишком далеки друг от друга. Переговоры завершены.':'Это несерьёзно. Ориентир — не ниже '+fmt(ns.target)+(ns.type==='contract'?'/тур':'')+'.'
    }
  }
  ns.patience=clip(ns.patience+pDelta,0,100)
  ns.round++
  if(decision==='counter'&&counterAmt>0)ns.target=counterAmt
  ns.log.push({from:'them',text:reply,source:src})

  if(decision==='accept'){
    ns.done=true
    let c=team(ns.clubIdx),p=c?.players.find(x=>x.uid===ns.uid)
    if(p&&!p.loan){
      if(ns.type==='contract'){
        p.contract=(s.year||2024)+3
        p.morale=clip((p.morale??76)+8,40,99)
        note('Контракт • '+p.n+' продлил соглашение до '+p.contract+' года')
        toast('Контракт с '+p.n+' продлён!')
      }else if(ns.type==='buy'){
        if(s.cash>=ns.offer){
          c.players.splice(c.players.indexOf(p),1)
          mine().players.push(p)
          sellOn32(p,c,ns.offer)
          s.spent+=ns.offer;money(-ns.offer,'Трансфер (переговоры) • '+p.n)
          note('Трансфер • Подписан '+p.n+' из «'+c.name+'» за '+fmt(ns.offer))
          pushWorldNews('Сделка закрыта: «'+mine().name+'» купил '+p.n+' за '+fmt(ns.offer)+'.','transfer')
        }else{
          ns.log.push({from:'them',text:'Сделка сорвалась: недостаточно средств в кассе ('+fmt(s.cash)+').'})
        }
      }else if(ns.type==='sell'){
        if(mine().players.length>16){
          mine().players.splice(mine().players.indexOf(p),1)
          money(ns.offer,'Продажа (переговоры) • '+p.n)
          note('Продажа • '+p.n+' продан за '+fmt(ns.offer))
        }
      }else if(ns.type==='loan'){
        loanInPlayer(ns.clubIdx,ns.uid,ns.offer)
      }
    }
  }else if(decision==='reject'||ns.patience<=0){
    ns.done=true
  }
  ns.busy=false
  renderNegotiationModal()
}

/* ===== INTERACTIVE PRESS CONFERENCE ===== */
function buildLocalPressQuestions(){
  let lm=s.last?(titleOf(s.last.a)+' '+s.last.teams[0].score+':'+s.last.teams[1].score+' '+titleOf(s.last.b)):'старт сезона'
  let surp=getSurplusPlayers().length
  return [
    {
      journalist:'Алексей Смирнов (Спорт-Экспресс)',
      question:'Как вы оцениваете текущий отрезок ('+lm+') и '+rank()+'-е место «'+mine().name+'» в таблице?',
      answers:[
        {tone:'Амбициозно',text:'Мы строим клуб-чемпион в стиле Галицкого: красивый атакующий футбол и борьба за трофеи!',fan:4,morale:3,trust:1},
        {tone:'Дипломатично',text:'Команда прибавляет шаг за шагом, мы доверяем тренерскому штабу и видим прогресс.',fan:2,morale:2,trust:3},
        {tone:'Жёстко',text:'От каждого игрока требуется максимум. Кто не тянет уровень — освободит место молодым.',fan:1,morale:-2,trust:2}
      ]
    },
    {
      journalist:'Мария Орлова (Матч ТВ)',
      question:surp>=2?'В заявке команды явный избыток игроков. Будут ли аренды и делегирование трансферов спортивному директору?':'Какова ваша стратегия по академии и развитию клубного квартала вокруг стадиона?',
      answers:[
        {tone:'Амбициозно',text:'Академия, парк и умная ротация — наш фундамент. Лишних игроков отправим в аренду за практикой.',fan:3,morale:2,trust:2},
        {tone:'Дипломатично',text:'Все решения по составу принимаем спокойно, вместе со спортивным директором и менеджером.',fan:1,morale:1,trust:3},
        {tone:'Жёстко',text:'Трансферный рынок не ждёт: чистим ведомость и оставляем только голодных до побед.',fan:2,morale:-1,trust:1}
      ]
    }
  ]
}

async function openPressConference(){
  if(s.pressKey35===dayKey())return toast('Пресс-конференция уже проведена. Итоги в почте.')
  if(pressState?.career35===s&&pressState?.key35===dayKey()&&pressState.idx>0)return renderPressModal()
  pressState={career35:s,key35:dayKey(),idx:0,questions:buildLocalPressQuestions().map(ask35),source:'Локальный пул прессы',loading:hosted&&aiCfg&&aiCfg.ready,summary:[]}
  const session=pressState,owner35=s
  renderPressModal()
  if(pressState.loading){
    try{
      let r=await fetch('/ai-event',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({mode:'press',club_context:buildClubContext(),journalists:pressTeam35()})
      })
      let d=await r.json()
      if(s!==owner35||session!==pressState||!D.open)return
      if(r.ok&&d&&Array.isArray(d.questions)&&d.questions.length){
        pressState.questions=d.questions.map(ask35);pressState.source=d.source||'ИИ'
      }
    }catch(e){}
    if(s!==owner35||session!==pressState||!D.open)return
    pressState.loading=false
    renderPressModal()
  }
}

function renderPressModal(){
  if(!pressState)return
  let ps=pressState
  if(ps.loading){
    return modal('Пресс-конференция владельца','<p>Журналисты готовят вопросы по итогам последних матчей ('+escapeText(aiCfg.provider.toUpperCase())+')…</p>')
  }
  if(ps.idx>=ps.questions.length){
    let html='<p class="green">Пресс-конференция завершена! ('+escapeText(ps.source)+')</p>'+
      ps.summary.map(x=>'<div class="line mini">'+escapeText(x)+'</div>').join('')+
      '<button class="primary" style="margin-top:10px" onclick="D.close();render()">Готово</button>'
    return modal('Итоги пресс-конференции',html)
  }
  let q=ps.questions[ps.idx]
  let html='<div class="mini" style="opacity:.8;margin-bottom:6px">Вопрос '+(ps.idx+1)+' из '+ps.questions.length+' • '+escapeText(ps.source)+'</div>'+
    '<div class="line"><b>'+escapeText(q.journalist)+" · "+escapeText(q.reporter?.style||"")+'</b><p style="margin:6px 0">«'+escapeText(q.question)+'»</p></div>'+
    '<div class="build-list">'+q.answers.map((a,i)=>'<div class="brow" style="cursor:pointer" onclick="answerPress('+i+')"><div><b>['+escapeText(a.tone)+']</b><small>'+escapeText(a.text)+'</small></div><button class="mini-btn">Ответить</button></div>').join('')+'</div>'
  modal('Пресс-конференция владельца',html)
}

function answerPress(ansIdx){
  if(!pressState||pressState.loading||s.pressKey35===dayKey())return
  let q=pressState.questions[pressState.idx],a=q?.answers[ansIdx]
  if(!a)return
  pressState.summary.push(conference35(q,a))
  pressState.idx++
  if(pressState.idx>=pressState.questions.length){
    s.pressKey35=dayKey();send35('Пресса','Пресс-служба','Итоги пресс-конференции',pressState.summary.join('\n\n'),0);saveCareer()
    pushWorldNews('Владелец «'+mine().name+'» провёл пресс-конференцию: «'+a.text.slice(0,90)+'»','league')
  }
  renderPressModal()
}

/* ===== LOCKER ROOM / CITY EVENT ===== */
function openClubActivity(){
  const acts=[
    {id:'talk',name:'Речь владельца в раздевалке',cost:0,desc:'Личная встреча с игроками перед туром. Мораль +4, доверие тренера +2.',fan:1,morale:4,trust:2},
    {id:'park',name:'День болельщика в парке Юрги',cost:0.6,desc:'Открытая тренировка, музыка, автографы у арены. Фанаты +5, мораль +2.',fan:5,morale:2,trust:1},
    {id:'kuzbass',name:'Благотворительный кубок Кузбасса',cost:0.9,desc:'Турнир для детских школ области. Фанаты +6, доверие +3, шанс таланта.',fan:6,morale:2,trust:3},
    {id:'bonus',name:'Премия за зрелищную игру',cost:1.2,desc:'Мотивационный бонус команде. Мораль +7, свежесть +4%.',fan:1,morale:7,trust:2,fit:4}
  ]
  let html='<p class="mini">Выберите активность между матчами (один раз в 3 тура):</p><div class="build-list">'+
    acts.map(a=>'<div class="brow"><div><b>'+a.name+'</b><small>'+a.desc+'</small><small>Бюджет: '+(a.cost?fmt(a.cost):'Бесплатно')+'</small></div><button class="primary mini-btn" onclick="runClubActivity(\''+a.id+'\','+a.cost+','+a.fan+','+a.morale+','+a.trust+','+(a.fit||0)+')">Провести</button></div>').join('')+'</div>'
  modal('Собрание и клубные акции',html)
}

function runClubActivity(id,cost,fan,morale,trust,fit){
  if(s.lastActWeek&&s.week-s.lastActWeek<3)return toast('Активность доступна раз в 3 тура')
  if(cost>0&&s.cash<cost)return toast('Недостаточно средств ('+fmt(cost)+')')
  if(cost>0)money(-cost,'Клубная акция • '+id)
  s.fan=clip(s.fan+fan,10,100)
  if(s.coachInfo)s.coachInfo.trust=clip(s.coachInfo.trust+trust,20,100)
  for(let p of mine().players){
    p.morale=clip((p.morale??76)+morale,35,99)
    if(fit)p.fit=clip((p.fit??100)+fit,30,100)
  }
  s.lastActWeek=s.week
  note('Акция клуба • Проведено мероприятие (фанаты +'+fan+', мораль +'+morale+')')
  toast('Мероприятие проведено!')
  D.close();render()
}

/* ===== ACADEMY YOUTH TRIAL DAY ===== */
function openYouthTrialDay(){
  if(s.lastTrialYear===s.year&&trialPool.length===0){
    return toast('День просмотра в этом сезоне уже проведён (ждите новый сезон)')
  }
  if(!trialPool.length){
    trialPool=s.trials=[]
    for(let i=0;i<5;i++){
      let y=makeYouth(58,79)
      let bio=playerBio(y,s.id)
      trialPool.push({y,trait:bio.traits[0],archetype:bio.archetype,signed:false})
    }
    s.trialSigned=0
  }
  renderTrialModal()
}

function renderTrialModal(){
  let left=2-(s.trialSigned||0)
  let html='<p class="mini">Скауты пригласили 5 юных игроков на просмотр в академию «'+mine().name+'». Вы можете зачислить до <b>2 игроков</b> в этом сезоне (осталось мест: '+left+').</p><div class="build-list">'+
    trialPool.map((item,i)=>'<div class="brow"><div><b>'+escapeText(item.y.n)+'</b> <span class="chip">'+item.y.p.toUpperCase()+'</span><small>'+item.y.age+' лет • Рейт. '+item.y.r+' / Пот. '+potentialText(item.y)+' • '+escapeText(item.archetype)+'</small><small class="green">Черта: '+escapeText(item.trait)+'</small></div>'+
      (item.signed?'':scoutControl(item.y))+(item.signed?'<span class="green">✓ В академии</span>':left>0?'<button class="primary mini-btn" onclick="signTrialist('+i+')">Зачислить</button>':'<small>Лимит</small>')+'</div>').join('')+
    '</div><button style="margin-top:10px" onclick="D.close();render()">Закрыть</button>'
  modal('День просмотра в академии',html)
}

function signTrialist(idx){
  let item=trialPool[idx]
  if(!item||item.signed||(s.trialSigned||0)>=2)return
  item.signed=true
  s.trialSigned=(s.trialSigned||0)+1
  s.youth.unshift(item.y)
  if(s.trialSigned>=2){s.lastTrialYear=s.year;trialPool=s.trials=[]}
  note('Просмотр академии • Зачислен '+item.y.n+' ('+item.y.p.toUpperCase()+', '+item.y.r+' / пот. '+potentialText(item.y)+')')
  toast(item.y.n+' зачислен в академию!')
  if(s.trialSigned>=2){D.close();render()}else renderTrialModal()
}
