
function summary(){return ceremony(s.past[0])+row('Премия спонсора',s.paidAward==null?'Нет данных':fmt(s.paidAward))+row('Место в лиге',rank())+s.cups.filter(c=>c.ours||c.national).slice(0,6).map(c=>row(c.title,c.win)).join('')}
function finance(){
  let eff=districtEffects()
  let plWages=sum(mine().players.map(wage))
  let stWages=s.staff?sum(s.staff.map(x=>x.wage)):0
  let spObj=SPONSORS.find(z=>z.id===s.sponsor)
  let commMult=1+((s.staff?.find(x=>x.id==='comm')?.lvl||1)-1)*0.1
  let tvBase=typeof tvRightsByTier==='function'?tvRightsByTier(s.id):(.42+(league(s.id)===1?.33:.12));let smBase=typeof sponsorMerchIncome==='function'?sponsorMerchIncome(s.id):0;let tvAndSp=(tvBase+(spObj?spObj.perRound:0))*commMult+smBase
  let distInc=eff.income*commMult
  let netSeason=sum(s.ledger.map(x=>x[2]))
  return '<div class="stats">'+
    card('Касса клуба',fmt(s.cash),'Личный капитал '+fmt(s.wallet))+
    card('Доходы / тур (база)','+'+fmt(tvAndSp+distInc),'ТВ+спонсор '+fmt(tvAndSp)+' • Квартал '+fmt(distInc))+
    card('Расходы / тур','−'+fmt(cost()),'Игроки '+fmt(plWages)+' • Штаб '+fmt(stWages)+' • Квартал '+fmt(eff.maint))+
    card('Репутация / Стоимость',(typeof clubReputation==='function'?clubReputation(s.id)+'/100 • ':'')+fmt(valuation()),'Итог сезона '+(netSeason>=0?'+':'')+fmt(netSeason))+
    '</div>'+
    cashPanel()+grid(
      box('Структура экономики',
        row('Зарплаты игроков / тур',fmt(plWages))+
        row('Зарплаты персонала и тренера',fmt(stWages+coaches[s.coach][2]))+
        row('Содержание стадиона и квартала',fmt(0.12+s.seat*.005+eff.maint))+
        row('Доход коммерческого квартала','<span class="green">+'+fmt(distInc)+'</span>')+
        row('Спонсор',spObj?spObj.name+' ('+fmt(spObj.perRound)+'/тур)':'Не подписан — выберите в «Стратегии»')+
        '<p class="mini">При дефиците владелец автоматически вносит 5 млн € из личного капитала, доверие фанатов снижается на 12 пунктов.</p>'+
        '<div class="row wrap">'+btn('Внести 5 млн €','fund(5)',s.wallet<5)+btn('Дивиденды 2 млн €','fund(-2)',s.cash<7)+btn('Клубный квартал →','go(10)')+'</div>'
      ),
      box('Операции сезона',s.ledger.slice(0,40).map(([i,t,v])=>row('Тур '+i+' • '+escapeText(t),'<span class="'+(v<0?'red':'green')+'">'+(v>=0?'+':'')+fmt(v)+'</span>')).join('')||'Пока нет операций')
    )+(typeof v25FinanceExtras==='function'?v25FinanceExtras():'')
}

const courses=['Борьба за титул','Развитие игроков','Самоокупаемость']
const escapeText=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const options=(arr,k)=>arr.map((v,i)=>'<option value="'+i+'" '+(i===k?'selected':'')+'>'+v+'</option>').join('')

const AI_PROVIDERS={
  ollama:{name:'Ollama (Локально)',models:['qwen3.5:4b','qwen3.8:27b','qwen2.5:7b'],needsKey:false},
  xai:{name:'Grok (xAI)',models:['grok-3-mini','grok-3','grok-4-fast'],needsKey:true},
  openai:{name:'GPT (OpenAI)',models:['gpt-4.1-mini','gpt-4.1','gpt-4o'],needsKey:true},
  anthropic:{name:'Claude (Anthropic)',models:['claude-sonnet-4-20250514','claude-3-7-sonnet-latest','claude-3-5-haiku-latest'],needsKey:true},
  deepseek:{name:'DeepSeek',models:['deepseek-chat','deepseek-reasoner'],needsKey:true}
}

let aiCfg={provider:'ollama',model:'qwen3.5:4b',base_url:'',has_key:{ollama:true},ollama_models:[],ready:false}
let connected=[],pending=null,feedback='',aiTestMsg='',hosted=typeof location!=='undefined'&&location.protocol==='http:'&&!(typeof window!=='undefined'&&window.__TRIBUNA_GUEST__)&&location.port!=='18747'

function standings(){
  return box('Турнирная таблица','<details><summary>Регламент чемпионата</summary><p>Два круга, дома и в гостях. За победу 3 очка, за ничью 1. При равенстве — разница мячей, забитые голы, затем название. Призовые за место равны 0,85 млн € за каждую команду ниже плюс 0,85 млн €.</p></details><select onchange="view=+this.value;render()">'+leagueOptions(view)+'</select><p>Кликните по любому клубу в разделе «Статистика» для подробной карточки и общения с его руководством.</p>'+leagueTable(view,false))+
    box('Календарь • '+mine().name,s.draw[league(s.id)].map((r,i)=>{
      let p=r.find(p=>p.slice(0,2).includes(s.id));if(!p)return row(i+1,'Свободный тур')
      let [a,b,x,y]=p;return row((i+1)+'. '+team(a).name+' — '+team(b).name,x==null?'—':x+' : '+y)
    }).join(''))
}

function career(){
  return box('Клубный музей',s.trophies.map(([y,t])=>row(y,t)).join('')||'Первый трофей ещё впереди')+
    box('Сезоны',s.past.map(p=>'<details class="line"><summary>'+p.year+' • '+p.r+' место • '+fmt(p.value)+'</summary>'+ceremony(p)+row('Чемпион',p.league)+p.winners.map(([t,n])=>row(t,n)).join('')+'</details>').join('')||'Сыграйте первый сезон')+
    box('О версии v2.4 и базе игроков','<p>Трибуна v2.4 • 372 клуба, 20 лиг. Режим владельца в духе Сергея Галицкого, градостроение клубного квартала, живой матч-центр с 3D-повторами, подробная статистика и ИИ-NPC (Grok, GPT, Claude, DeepSeek, Ollama).</p><p>ФК «Темза» (Юрга, Кемеровская область) — клуб по умолчанию. Российские клубы и сборная России участвуют во всех европейских и мировых турнирах.</p><details><summary>Источники статистики игрового времени</summary>'+sources.map((x,i)=>'<p><a target="_blank" rel="noopener" href="https://www.championat.com/football/_'+x+'">'+(L[i]||'Первая лига России')+'</a></p>').join('')+'</details>')+
    box('Журнал',s.log.map(t=>'<div class="line">'+escapeText(t)+'</div>').join(''))
}

function dashboard(){
  let eff=districtEffects()
  let dil=s.dilemma?'<section class="banner dilemma-box"><div class="row wrap"><div><small>⚡ Дилемма владельца</small><strong>'+escapeText(s.dilemma.title)+'</strong><p class="mini">'+escapeText(s.dilemma.text)+'</p></div></div><div class="row wrap" style="margin-top:8px;gap:8px">'+s.dilemma.choices.map((ch,idx)=>'<button class="'+(idx===0?'primary':'')+'" onclick="resolveDilemma('+idx+')">'+escapeText(ch.label)+'</button>').join('')+'</div></section>':''
  let acadCount=mine().players.filter(p=>p.academy).length
  let activeCnt=mine().players.filter(p=>!(p.loan&&p.loan.to!==s.id)).length
  let openEvs=(s.inbox||[]).filter(e=>!e.resolved).slice(0,3)
  let aiBadge=(hosted&&aiCfg&&aiCfg.ready)?(' ('+aiCfg.provider.toUpperCase()+')'):''

  let inboxHtml=box('События и инбокс владельца'+(openEvs.length?' <span class="badge-acad">'+openEvs.length+' нов.</span>':''),
    '<div class="row wrap" style="margin-bottom:8px;gap:6px">'+
      trainingLink()+btn('Рынок труда','jobMarket()')+loanRegister()+'<button class="primary mini-btn" onclick="requestAiEvent()" '+(aiEventBusy?'disabled':'')+'>'+(aiEventBusy?'ИИ готовит событие…':'✦ Событие от ИИ'+aiBadge)+'</button>'+
      '<button class="mini-btn" onclick="openPressConference()">🎙 Пресс-конференция</button>'+
      '<button class="mini-btn" onclick="openClubActivity()">🏟 Собрание / Город</button>'+
      '<button class="mini-btn" onclick="openYouthTrialDay()">⭐ День просмотра</button>'+
    '</div>'+
    (openEvs.length?openEvs.map(ev=>'<div class="line" style="background:#112230;padding:10px;border-radius:10px;margin-bottom:8px">'+
      '<div class="row wrap"><b>'+escapeText(ev.title)+'</b><small class="green">'+escapeText(ev.category)+' • '+escapeText(ev.source||'Штаб')+' (тур '+ev.week+')</small></div>'+
      '<p class="mini" style="margin:6px 0">'+escapeText(ev.text)+'</p>'+
      '<div class="row wrap" style="gap:6px">'+ev.choices.map((ch,ci)=>'<button class="'+(ci===0?'primary ':'')+'mini-btn" title="'+escapeText(ch.desc||'')+'" onclick="resolveInboxEvent(\''+ev.id+'\','+ci+')">'+escapeText(ch.label)+'</button>').join('')+'</div>'+
    '</div>').join(''):'<p class="mini">Новых внематчевых событий нет — нажмите «✦ Событие от ИИ» или сыграйте следующий тур.</p>')
  )

  let newsList=(s.worldNews||[]).slice(0,5)
  let newsHtml=newsList.length?box('Лента новостей лиги и международных турниров',
    newsList.map(n=>'<div class="line mini"><span class="'+(n.kind==='intl'?'green':'')+'">['+(n.kind==='intl'?'Мир':n.kind==='transfer'?'Рынок':'Лига')+' • тур '+n.week+']</span> '+escapeText(n.text)+'</div>').join('')
  ):''

  let lastCupHtml=(s.cupLog&&s.cupLog.length)?'<div style="margin-top:8px" class="row line mini"><span class="green">🏆 '+escapeText(s.cupLog[0].title)+' ('+escapeText(s.cupLog[0].stage)+')</span><span>'+escapeText(s.cupLog[0].a)+' <b>'+s.cupLog[0].x+' : '+s.cupLog[0].y+'</b> '+escapeText(s.cupLog[0].b)+'</span></div>':''

  return dil+'<section class="banner"><div class="row wrap"><div><small>Курс владельца • Философия • Состав: '+activeCnt+' игр. • Делегирование: '+(s.delegation==='manager'?'Спортивный директор':'Владелец')+'</small><strong>'+courses[s.strategy]+' • Атака '+s.phil.attack+'% • Воспитанники '+acadCount+'</strong></div>'+
    '<div class="row wrap" style="gap:6px">'+
    btn('Квартал ('+eff.synergies.length+' син.)','go(10)')+
    btn('Турниры','go(5)')+
    btn('Общение ИИ','go(12)')+
    (s.last?btn('▶ Матч-центр / 3D ('+(s.last.cup&&s.last.stage?s.last.stage:'тур '+s.last.round)+')','liveMatch(false)'):'')+
    '</div></div>'+
    (s.last?'<div style="margin-top:12px" class="row line">'+club(s.last.a)+'<b>'+s.last.teams.map(o=>o.score).join(' : ')+'</b>'+club(s.last.b)+'</div>':'')+
    lastCupHtml+
    '</section>'+inboxHtml+newsHtml
}


function setClubRole(roleKey,uid){
  if(!s.roles)s.roles={}
  s.roles[roleKey]=+uid
  toast('Роль обновлена')
  render()
}
function setDelegation(val){
  s.delegation=val==='manager'?'manager':'owner'
  note('Полномочия • Управление арендами и трансферами: '+(s.delegation==='manager'?'Спортивный директор':'Владелец'))
  toast('Режим делегирования обновлён')
  render()
}

function owner(){
  let eff=districtEffects()
  let philBox=box('Философия клуба (стиль Галицкого)','<p>Определяет игровой почерк команды, доверие к воспитанникам, реакцию болельщиков и стиль работы тренера.</p>'+
    row('Атакующий зрелищный футбол ('+s.phil.attack+'%)','<input type="range" min="10" max="100" value="'+s.phil.attack+'" oninput="s.phil.attack=+this.value;render()">')+
    row('Ставка на своих воспитанников ('+s.phil.youth+'%)','<input type="range" min="10" max="100" value="'+s.phil.youth+'" oninput="s.phil.youth=+this.value;render()">')+
    row('Терпение к тренеру ('+s.phil.patience+'%)','<input type="range" min="10" max="100" value="'+s.phil.patience+'" oninput="s.phil.patience=+this.value;render()">')+
    row('Самоокупаемость vs Инвестиции ('+s.phil.selfSustain+'%)','<input type="range" min="10" max="100" value="'+s.phil.selfSustain+'" oninput="s.phil.selfSustain=+this.value;render()">')+
    '<div class="row wrap" style="margin-top:10px">'+btn('Открыть клубный квартал →','go(10)')+btn('Обсудить с тренером (ИИ) →','openNpc(\'coach\',\'coach\')')+'</div>'
  )

  ensureRoles()
  let activeList=mine().players.filter(p=>!(p.loan&&p.loan.to!==s.id)).slice().sort((a,b)=>b.r-a.r)
  let pOpts=selUid=>activeList.map(p=>'<option value="'+p.uid+'" '+(p.uid===selUid?'selected':'')+'>'+escapeText(p.n)+' ('+p.p.toUpperCase()+', '+p.r+')</option>').join('')
  let rolesBox=box('Тактические роли и стандарты','<p class="mini">Выбранные исполнители реально бьют пенальти, штрафные и угловые в симуляции матча.</p>'+
    row('Капитан команды','<select onchange="setClubRole(\'cap\',this.value)">'+pOpts(s.roles.cap)+'</select>')+
    row('Пенальтист','<select onchange="setClubRole(\'pen\',this.value)">'+pOpts(s.roles.pen)+'</select>')+
    row('Исполнитель штрафных','<select onchange="setClubRole(\'fk\',this.value)">'+pOpts(s.roles.fk)+'</select>')+
    row('Подачи угловых','<select onchange="setClubRole(\'ck\',this.value)">'+pOpts(s.roles.ck)+'</select>')
  )
  let acadBox=box('Академия и выпускники ('+s.youth.length+')','<div class="row wrap" style="margin-bottom:8px"><p class="mini" style="margin:0">Потенциал усилен кварталом (+'+eff.acad+').</p><button class="mini-btn primary" onclick="openYouthTrialDay()">⭐ День просмотра</button></div>'+
    (s.youth.length?s.youth.map((y,idx)=>row('<b>'+escapeText(y.n)+'</b> <small>'+y.p.toUpperCase()+' • '+y.age+' л. • Рейт. '+y.r+' / Пот. '+potentialText(y)+'</small>',scoutControl(y)+btn('В основу','promoteYouth('+idx+')'))).join(''):'<p class="mini">Новый набор поступит в начале следующего сезона.</p>')
  )

  let spBox=sponsorPanel()
  let limitsBox=box('Полномочия директора и капитал',
    row('Приоритет','<select id="course">'+options(courses,s.strategy)+'</select>')+
    row('Трансферы и аренды','<select onchange="setDelegation(this.value)"><option value="owner" '+(s.delegation!=='manager'?'selected':'')+'>Владелец (лично)</option><option value="manager" '+(s.delegation==='manager'?'selected':'')+'>Спортивный директор (разгрузка и аренды)</option></select>')+
    row('Цель в лиге','<select id="goal">'+options(teams(league(s.id)).map((_,i)=>'Топ-'+(i+1)),s.goal-1)+'</select>')+
    row('Лимит трансферов, млн €','<input style="width:96px" type="number" min="0" max="999" id="budget" value="'+s.limit+'">')+
    row('Потолок зарплат/тур, млн €','<input style="width:96px" type="number" min="0" max="15" step="0.1" id="cap" value="'+s.cap+'">')+
    '<button class="primary" onclick="policy()" style="margin:8px 0">Утвердить лимиты</button>'+
    row('Стоимость клуба',fmt(valuation()))+
    row('Личный капитал владельца',fmt(s.wallet))+
    row('Касса клуба / Доступно',fmt(s.cash)+' / '+fmt(buyLimit()))+
    row('Зарплаты за тур',fmt(payroll()))+
    '<div class="row wrap" style="margin-top:8px">'+btn('Внести 5 млн','fund(5)',s.wallet<5)+btn('Дивиденды 2 млн','fund(-2)',s.cash<7)+'</div>'
  )

  return grid(philBox+rolesBox+acadBox,limitsBox+spBox)
}

function pickSponsor(id){
  if(s.done||s.sponsor)return
  let sp=SPONSORS.find(x=>x.id===id);if(!sp)return
  s.sponsor=id
  s.bonus=bonusFor(sp)
  note('Спонсор • Подписан контракт: '+sp.name)
  toast('Контракт подписан: '+sp.name)
  render()
}

function policy(){
  s.strategy=+$('#course').value;s.goal=1+Number($('#goal').value)
  s.limit=clip(+$('#budget').value,0,999);s.cap=clip(+$('#cap').value,0,15);s.plan=null
  note('Владелец • '+courses[s.strategy]+', цель Топ-'+s.goal)
  render();toast('Стратегия утверждена')
}
function fund(v){if(v>s.wallet||s.cash+v<0)return;s.wallet-=v;money(v,v>0?'Взнос владельца':'Дивиденды');render()}

function valuation(){
  let eff=districtEffects()
  return s.cash+sum(mine().players.map(price))+s.seat*.8+5*s.academy+.25*s.fan+eff.rep*0.6+eff.income*15
}
const buyLimit=()=>Math.max(0,Math.min(s.cash,s.limit-s.spent))
const payroll=()=>sum(mine().players.map(wage))+(s.staff?sum(s.staff.map(x=>x.wage)):0)
const afford=p=>price(p)<=buyLimit()&&payroll()+wage(p)<=s.cap
const tactics=[[['4-3-3','press',0],['4-4-2','control',1],['5-3-2','counter',2]],[['4-3-3','balance',1],['4-4-2','control',1],['5-3-2','counter',1]],[['4-3-3','press',2],['4-4-2','control',0],['5-3-2','counter',0]]]
const opponent=()=>team(fixture()?.find(x=>x!==s.id))

function staff(){
  let op=opponent();if(!op)return null
  let d=power(mine())-power(op),k=d>3?0:d<-3?2:1,[formation,style,rotation]=tactics[s.strategy][k]
  if(s.phil&&s.phil.attack>=75&&k!==2){formation='4-3-3';style='control'}
  let tired=mine().players.filter(p=>fresh(p)<75).length
  if(tired>5-(s.staff.find(x=>x.id==='manager')?.lvl||1))rotation=2
  return {formation,style,rotation,source:'Штаб клуба',reason:courses[s.strategy]+'. '+(s.phil&&s.phil.attack>=75?'Выдерживаем атакующий стиль владельца. ':'')+(k===0?'Используем преимущество в классе.':k===1?'Контролируем центр поля.':'Играем компактно на контратаках.')+(tired>4?' Освежаем состав.':'')}
}

function shortlist(){
  let pool=s.clubs.filter(c=>c!==mine()).flatMap(c=>c.players.filter(p=>canSell(c,p)&&afford(p)).map(p=>({p,c:c.i})))
  pool.sort((a,b)=>b.p.r-a.p.r)
  return [...'взпн'].flatMap(pos=>pool.filter(x=>x.p.p===pos).slice(0,2))
}

async function ping(){
  if(!hosted)return
  try{
    let [r1,r2]=await Promise.all([fetch('/ai-config'),fetch('/model')])
    let cfg=await r1.json(),mod=await r2.json()
    let ol=Array.isArray(mod.ready)?mod.ready:[]
    connected=ol
    let hasKey=cfg.has_key||{}
    let ready=(cfg.provider==='ollama'?ol.length>0:!!hasKey[cfg.provider])
    aiCfg={...cfg,ollama_models:ol,ready}
  }catch{connected=[];aiCfg.ready=false}
  if(page===9||page===12)render()
}

function onProviderChange(prov){
  let def=AI_PROVIDERS[prov]||AI_PROVIDERS.ollama
  aiCfg.provider=prov
  aiCfg.model=def.models[0]
  render()
}

async function saveAiConfig(){
  if(!hosted)return toast('Настройки ИИ доступны при запуске через Tribuna.exe / Tribuna.py')
  let prov=$('#aiProv')?.value||aiCfg.provider
  let modSel=$('#aiModel')?.value||''
  let modCust=$('#aiModelCustom')?.value?.trim()||''
  let modelName=modCust||modSel||(AI_PROVIDERS[prov]?.models[0]||'')
  let keyVal=$('#aiKey')?.value?.trim()||''
  let baseUrl=$('#aiBase')?.value?.trim()||''
  try{
    let res=await fetch('/ai-config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider:prov,model:modelName,api_key:keyVal,base_url:baseUrl})})
    let data=await res.json()
    if(!res.ok)throw Error(data.error||'Ошибка сохранения')
    aiTestMsg='Настройки сохранены ('+prov.toUpperCase()+' • '+modelName+').'
    if($('#aiKey'))$('#aiKey').value=''
    await ping()
    toast('Настройки ИИ сохранены')
  }catch(e){aiTestMsg='Ошибка: '+e.message;render()}
}

async function testAiConnection(){
  if(!hosted)return toast('Запустите через Tribuna.exe для проверки ИИ')
  aiTestMsg='Проверяем соединение с '+aiCfg.provider.toUpperCase()+'…';render()
  try{
    let res=await fetch('/ai-test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({})})
    let data=await res.json()
    aiTestMsg=(data.ok?'✓ ':'✕ ')+(data.message||data.error||'Нет ответа')
  }catch(e){aiTestMsg='✕ Ошибка связи: '+e.message}
  render()
}

function manager(){
  let op=opponent(),plan=s.plan||staff(),rec=null
  let pDef=AI_PROVIDERS[aiCfg.provider]||AI_PROVIDERS.ollama
  let provOpts=Object.entries(AI_PROVIDERS).map(([k,v])=>'<option value="'+k+'" '+(aiCfg.provider===k?'selected':'')+'>'+v.name+(aiCfg.has_key?.[k]?' ✓':'')+'</option>').join('')
  let modOpts=pDef.models.map(m=>'<option value="'+m+'" '+(aiCfg.model===m?'selected':'')+'>'+m+'</option>').join('')
  let keySaved=!!(aiCfg.has_key&&aiCfg.has_key[aiCfg.provider])

  let settings=box('Подключение ИИ (Grok · GPT · Claude · DeepSeek · Ollama)',
    row('Статус',hosted?(aiCfg.ready?'<span class="green">Подключён • '+escapeText(aiCfg.provider.toUpperCase()+' ('+aiCfg.model+')')+'</span>':'<span>Требуется ключ или запущенная Ollama</span>'):'Автономный файл (без сервера)')+
    row('Провайдер ИИ','<select id="aiProv" onchange="onProviderChange(this.value)">'+provOpts+'</select>')+
    row('Модель','<select id="aiModel">'+modOpts+'</select>')+
    row('Своя модель (опц.)','<input id="aiModelCustom" placeholder="например grok-4-fast / qwen3.8:27b" value="'+(pDef.models.includes(aiCfg.model)?'':escapeText(aiCfg.model))+'">')+
    (pDef.needsKey?row('API-ключ ('+(keySaved?'сохранён ✓':'не задан')+')','<input id="aiKey" type="password" placeholder="'+(keySaved?'Оставьте пустым, чтобы сохранить текущий':'Вставьте API-ключ...')+'">'):row('Ollama локально',connected.length?'<span class="green">Доступны: '+connected.join(', ')+'</span>':'Не обнаружена на 127.0.0.1:11434'))+
    row('Custom Base URL (опц.)','<input id="aiBase" placeholder="По умолчанию официальный API" value="'+escapeText(aiCfg.base_url||'')+'">')+
    '<div class="row wrap" style="margin:10px 0;gap:8px">'+
      '<button class="primary" onclick="saveAiConfig()" '+(!hosted?'disabled':'')+'>Сохранить настройки ИИ</button>'+
      '<button onclick="testAiConnection()" '+(!hosted?'disabled':'')+'>Проверить связь</button>'+
    '</div>'+
    (aiTestMsg?'<p class="mini green">'+escapeText(aiTestMsg)+'</p>':'')+
    row('Автоматически открывать лайв-трансляцию','<input type="checkbox" onchange="s.autoLive=this.checked;render()" '+(s.autoLive!==false?'checked':'')+'>')+
    row('Запрашивать ИИ-план перед туром','<input type="checkbox" onchange="s.auto=this.checked;render()" '+(s.auto?'checked':'')+'>')+
    '<small>Ключи хранятся локально в %LocalAppData%\\Tribuna\\ai_config.json и никогда не передаются обратно в интерфейс. Один выбранный ИИ управляет и Менеджером, и всеми NPC.</small>'
  )

  let panel=op?box('План на матч против '+op.name,'<b>'+escapeText(plan.source)+'</b><h3>'+plan.formation+' • '+styles[plan.style]+'</h3><p>'+escapeText(plan.reason)+'</p>'+
    row('Ротация',['Основа','Обычная','Беречь уставших'][plan.rotation])+
    (rec?row(escapeText(rec.p.n)+' • '+fmt(price(rec.p)),btn('Рассмотреть','deal('+rec.c+','+rec.p.uid+')')):'')+
    '<input id="brief" maxlength="300" style="width:100%" placeholder="Пожелание владельца к матчу">'+
    '<p class="green mini">'+escapeText(feedback)+'</p>'+
    '<div class="row wrap">'+(pending?btn('Прервать ожидание','cancelPlan()'):btn('Запросить план у ИИ','askPlan(false)',!hosted||!aiCfg.ready))+btn('Сыграть со штабом','skipPlan()')+'</div>'):
    box('Менеджер',s.done?'Итоги сезона доступны в разделе «Турниры».':'Свободный тур')

  return grid(panel+settings,plan?box('Стартовый состав',lineup(mine(),plan).xi.map(t=>row(t.pos.toUpperCase()+'　'+escapeText(t.p.n)+(t.p.academy?' <small class="green">★В</small>':''),t.p.r+' • '+Math.round(fresh(t.p))+'%')).join('')):dashboard())
}

function cancelPlan(){pending?.abort();pending=null;feedback='Запрос отменён';render()}
function skipPlan(){cancelPlan();s.plan=staff();nextRound()}

async function askPlan(playNow){
  if(pending||!opponent())return
  let me=s,op=opponent(),w=s.week,request=new AbortController(),choices=[]
  let payload={
    provider:aiCfg.provider,model:aiCfg.model,cpu:!!s.cpu,
    club:mine().name,strategy:courses[s.strategy],philosophy:s.phil,goal:s.goal,
    budget:buyLimit().toFixed(2),power:power(mine()).toFixed(1),
    opponent:op.name,opponentPower:power(op).toFixed(1),
    squad:best(mine()).slice(0,28).map(p=>[p.n,p.p,p.r,Math.round(fresh(p))]),
    market:choices.map(({p},i)=>[i+1,p.n,p.p,p.r,price(p)]),
    owner:$('#brief')?.value||''
  }
  pending=request;feedback='ИИ ('+aiCfg.provider.toUpperCase()+') составляет план…';go(9)
  let timeout=setTimeout(()=>request.abort(),120000)
  try{
    let res=await fetch('/manager',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:request.signal})
    let plan=await res.json()
    if(!res.ok)throw Error(plan.error||'Сбой ответа ИИ')
    if(!shapes.includes(plan.formation)||!Object.hasOwn(styles,plan.style)||![0,1,2].includes(plan.rotation))throw Error('Некорректный план')
    if(pending!==request||s!==me||s.week!==w)return
    s.plan={...plan,source:plan.source||(aiCfg.provider.toUpperCase()+' • '+aiCfg.model),rec:choices[plan.target-1]}
    feedback='План принят на ближайший матч'
    note('ИИ-план ('+s.plan.source+') • '+plan.formation+' • '+styles[plan.style])
    if(playNow){pending=null;beginFixtures()}
    
  }catch(e){if(pending===request)feedback='Связь с ИИ прервана: '+e.message}
  finally{clearTimeout(timeout);if(pending===request){pending=null;render()}}
}

if(hosted){setTimeout(ping,400);setInterval(ping,60000)}

