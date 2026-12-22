const hub=$('#startHub')
let hasCareer=false,menuSaveOK=true
const desktopBridge=window.chrome?.webview
function enterHub(){
 if(session24)closeRoom()
 if(D.open)D.close()
 const id=hasCareer?s.id:19
 const meta=hasCareer?(s.year+' / '+(s.year+1)+' · '+(s.done?'Итоги сезона':'Тур '+(s.week+1)+' из '+rounds(id))):'Юрга • Кемеровская область'
 const headline=hasCareer?mine().name:'ФК «Темза»'
 const icon=id===19?'<svg width="90" height="106" viewBox="0 0 90 106"><path d="M4 9Q45 -3 86 9V58Q85 86 45 102Q5 86 4 58Z" fill="#063b3d" stroke="#ccf7a4" stroke-width="4"/><path d="M10 12Q45 3 80 12V55Q80 80 45 95Q10 80 10 55Z" fill="#05786b"/><path d="M10 54L26 37L39 51L57 28L80 55V66Q74 82 45 95Q14 80 10 59Z" fill="#06474d"/><path fill="white" d="M20 21H70V31H51V69L45 75L39 69V31H20Z"/><text x="45" y="86" font-size="9" font-weight="bold" text-anchor="middle" fill="#c6f39f">ЮРГА</text></svg>':badge(id,88)
 const count=hasCareer?mine().players.length:db[19][1].length
 const menuLine=(id,action,title,sub)=>'<button id="'+id+'" onclick="'+action+'" class="'+(id==='startPrimary'?'primary':'')+'"><span>'+title+(sub?'<small>'+sub+'</small>':'')+'</span><b>→</b></button>'
 $('main').innerHTML='';hub.innerHTML='<div class="start-shell"><div class="start-top"><div class="brand"><svg viewBox="0 0 36 33"><path fill="currentColor" d="M6 2H36L32 10H21L11 31H2L12 10H2ZM23 14H31L23 31H15Z"/></svg>ТРИБУНА</div><div class="start-actions"><small>ВЛАДЕЛЕЦ КЛУБА　 /　 2.4</small>'+(desktopBridge?'<button onclick="desktopBridge.postMessage(\'toggle\')">⛶　F11</button>':'')+'</div></div>'+
 '<div class="start-grid"><div><div class="start-label">Главное меню</div><h1>Карьера<br>владельца</h1><div class="start-links">'+
 (hasCareer?menuLine('startPrimary','resumeGame()','Продолжить',headline+' • '+meta):menuLine('startPrimary','start(19)','Начать за «Темзу»','Юрга · Россия · РПЛ'))+
 menuLine('startNew','choose()',hasCareer?'Новая карьера':'Выбрать другой клуб')+
 menuLine('startSquad','showInitialSquad()','Состав «Темзы»')+menuLine('startHelp','startGuide()','Как играть')+
 '</div></div><div class="start-scene"><div class="start-art">'+art+'<div class="start-badge">'+icon+'</div></div><div class="start-card"><div class="start-label">'+(hasCareer?'Текущая карьера':'Стартовый клуб')+'</div><h2>'+headline+'</h2><small>'+meta+'</small><div class="row"><div><small>Лига</small><strong>'+L[league(id)].split(' · ').at(-1)+'</strong></div><div><small>Игроки</small><strong>'+count+'</strong></div><div><small>Сила</small><strong>'+power(team(id)).toFixed(1)+'</strong></div></div></div></div></div>'+
 '<div class="start-bottom"><small>'+(menuSaveOK?L.length+' лиг　 /　 '+db.length+' клуба　 /　 Автосохранение':'Сохранение недоступно. Не закрывайте игру.')+'</small>'+(desktopBridge?'<button onclick="desktopBridge.postMessage(\'close\')">Выйти из игры</button>':'')+'</div></div>'
 hub.hidden=false;document.body.classList.add('atHub');hub.scrollTop=0;$('#startPrimary')?.focus()
}
function resumeGame(){hub.hidden=true;hub.innerHTML='';document.body.classList.remove('atHub');go(0)}
function start(id,active=null){
 if(hasCareer&&!confirm('Начать за '+team(id).name+'? Это заменит текущую карьеру.'))return
 if(D.open)D.close()
 npcSel='coach';npcCat='coach';npcStatus='';init(id);s.activeLeagues=active;statsLeague=league(id);hasCareer=true;resumeGame()
}
function choose(){
 modal('Новая карьера','<p>Выберите лигу, отметьте чемпионаты и нажмите на клуб.'+(hasCareer?' Прежнее сохранение заменится только после подтверждения.':'')+'</p><select id="pickLeague" onchange="listClubs(+this.value)">'+L.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select>'+leagueSetup()+'<div id="clubPick" ></div>')
 listClubs(0)
}
function listClubs(j){
 updateLeagues()
 $('#clubPick').innerHTML=teams(j).sort((a,b)=>(b.i===19)-(a.i===19)||a.name.localeCompare(b.name,'ru')).map(c=>'<button class="choice" onclick="start('+c.i+',updateLeagues())">'+club(c.i)+'<small>'+fmt((rates[c.i]-59)*1.7)+'</small></button>').join('')
}
function startGuide(){
 modal('Как играть','<p>В новой карьере отметьте активные лиги, затем выберите клуб. Второй владелец подключается из кабинета. В «Стратегии» задайте цель сезона и лимиты для спортивного директора. В «Управлении» подпишите спонсорский контракт.</p><p>Перед матчем откройте «Менеджер» и посмотрите план штаба. Нажмите «Сыграть тур», чтобы перейти к матчу.</p><p>Кнопка «Главное меню» в боковой панели возвращает сюда. Новая карьера заменяет прежнюю после подтверждения.</p><p>В «Составе» и на рынке нажмите имя игрока для просмотра характеристик. В карточке закажите скаутский отчёт. Развитие зависит от тренировок и матчей.</p><p>В диалогах с персоналом выдавайте поручения. У игрока можно взять обязательство по игровому времени. Результат появится в переписке.</p><p>F11 переключает режим экрана. Esc закрывает диалог или возвращает окно.</p>')
}
function showInitialSquad(){
 let players=db[19][1],group=(pos,title)=>'<label>'+title+' · '+players.filter(p=>p[1]===pos).length+'</label>'+players.map(([n,p,m,g,r],i)=>p===pos?row('<span class="chip">'+shirt(i)+'</span> '+n,'<span class="agePair"><input aria-label="Возраст • '+n+'" type="number" required min="14" max="55" id="age'+i+'" value="'+startAges[i]+'" oninput="this.nextElementSibling.textContent=temzaStart('+r+',Number(this.value))"><b>'+temzaStart(r,startAges[i])+'</b></span>'):'').join('')
 D.className='squad-start';D.onclose=()=>{D.className='';D.onclose=null}
 modal('ФК «Темза» • стартовая заявка','<small>Юрга · '+players.length+' игроков · Справа указаны возраст и рейтинг. Возраст можно изменить для новых карьер.</small><form onsubmit="saveAges(event)"><div class="squad-cols"><div>'+group('в','Вратари')+group('з','Защитники')+group('н','Нападающие')+'</div><div>'+group('п','Полузащитники')+'</div></div><div class="ageFoot"><button type="button" onclick="defaultAges.forEach((a,i)=>{const e=document.getElementById(\'age\'+i);e.value=a;e.oninput()})">По умолчанию</button><button class="primary">Сохранить возраст</button></div></form>')
}
let startAges=defaultAges.slice()
const agesKey=key+'-ages-'+defaultAges.join('-')
function validAges(a){return Array.isArray(a)&&a.length===defaultAges.length&&a.every(n=>Number.isInteger(n)&&n>=14&&n<=55)}
try{const a=JSON.parse(localStorage.getItem(agesKey));if(validAges(a))startAges=a}catch{}
function saveAges(e){
 e.preventDefault()
 const a=defaultAges.map((_,i)=>Number($('#age'+i).value))
 if(!validAges(a))return alert('Введите целый возраст от 14 до 55 лет.')
 try{localStorage.setItem(agesKey,JSON.stringify(a))}catch{return alert('Не удалось сохранить возраст.')}
 startAges=a;D.close();toast('Возраст сохранён для новых карьер')
}
if(IS_GUEST){
 init(19)
 ensureV2()
 view=league(s.id)
 initGuestMode()
}else{
 try{s=JSON.parse(localStorage.getItem(key));hasCareer=!!s?.clubs?.[s.id]}catch{}
 if(!hasCareer)init(19)
 ensureV2()
 view=league(s.id)
 enterHub()
 if(hosted)ping()
}

