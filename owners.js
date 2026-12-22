const ownerModes={local:'Два клуба на одном ПК',coop:'Вместе за один клуб',net:'Два клуба по сети',shared:'Один клуб по сети',ai:'Владелец-соперник под управлением ИИ'}
let IS_GUEST=!!(typeof window!=='undefined'&&(window.__TRIBUNA_GUEST__||(typeof location!=='undefined'&&(location.port==='18747'||(location.search&&location.search.includes('guest=1'))))))
const SECOND_PROFILE_KEYS=['cash','wallet','fan','seat','ticket','academy','coach','load','sponsor','strategy','goal','limit','cap','spent','bonus','delegation','phil','district','youth','staff','coachInfo','plan','jobs','shortlist','trials','inbox','unreadEvents','npcChat','ledger','log','meetings','past','gradApps']
let session24=null,poll24=null
let guestState={code:'',turn:'',ready:false,meta:null,pollTimer:null,lastMatchKey:'',baseOwners:new Map(),baseSquad:new Set(),leagueLast:null,cupLast:null}

function cloneData(x){return x===undefined?undefined:JSON.parse(JSON.stringify(x))}

function toggleMobNav(force){
 if(typeof document==='undefined')return
 const open=typeof force==='boolean'?force:!document.body.classList.contains('navOpen')
 document.body.classList.toggle('navOpen',open)
}

function ensureSecondProfile(o){
 if(!o||!s||o.id===s.id)return o
 const id=o.id
 if(!Number.isFinite(o.cash))o.cash=(rates[id]-59)*1.7
 if(o.wallet==null)o.wallet=80
 if(o.fan==null)o.fan=70
 if(o.seat==null)o.seat=20+(rates[id]-64)
 if(o.ticket==null)o.ticket=24
 if(o.academy==null)o.academy=0
 if(o.coach==null)o.coach=0
 if(o.load==null)o.load=0
 if(o.sponsor==null)o.sponsor=0
 if(o.strategy==null)o.strategy=0
 if(o.goal==null)o.goal=Math.max(1,Math.min(teams(league(id)).length,Math.round((95-rates[id])/2.5)))
 if(o.limit==null)o.limit=30
 if(o.cap==null)o.cap=2
 if(o.spent==null)o.spent=0
 if(o.bonus==null)o.bonus=12
 if(!o.delegation)o.delegation='owner'
 if(!o.phil)o.phil={attack:75,youth:70,patience:68,selfSustain:55}
 if(!Array.isArray(o.district)||o.district.length!==24)o.district=typeof defaultDistrict==='function'?defaultDistrict():[]
 if(!Array.isArray(o.youth))o.youth=typeof makeYouth==='function'?[makeYouth(62,82),makeYouth(60,80),makeYouth(64,85),makeYouth(59,79)]:[]
 if(!Array.isArray(o.staff)||!o.staff.length)o.staff=typeof STAFF_DEFS!=='undefined'?STAFF_DEFS.map(x=>({...x})):[]
 if(typeof STAFF_DEFS!=='undefined'){
   for(const st of STAFF_DEFS)if(!o.staff.some(x=>x.id===st.id))o.staff.push({...st})
   const mgr=o.staff.find(x=>x.id==='manager')
   if(mgr&&id!==19&&mgr.name==='Александр Геннадьевич Жданов'){mgr.name='Сергей Волков';mgr.locked=false}
 }
 if(!o.coachInfo)o.coachInfo={name:coaches[o.coach||0]?.[0]||'Клубный тренер',trust:74,mood:76,seasons:1}
 if(o.plan===undefined)o.plan=null
 if(!o.jobs||typeof o.jobs!=='object')o.jobs={}
 if(!Array.isArray(o.shortlist))o.shortlist=[]
 if(!Array.isArray(o.trials))o.trials=[]
 if(!Array.isArray(o.inbox))o.inbox=[]
 if(o.unreadEvents==null)o.unreadEvents=o.inbox.filter(x=>!x.resolved).length
 if(!o.npcChat||typeof o.npcChat!=='object')o.npcChat={}
 if(!Array.isArray(o.ledger))o.ledger=[]
 if(!Array.isArray(o.log))o.log=[]
 if(!Array.isArray(o.meetings))o.meetings=[]
 if(!Array.isArray(o.past))o.past=[]
 if(!Array.isArray(o.gradApps))o.gradApps=[]
 return o
}

function pickProfile(src){
 const out={}
 for(const k of SECOND_PROFILE_KEYS)if(src[k]!==undefined)out[k]=cloneData(src[k])
 return out
}

function ownerDesk(){
 if(IS_GUEST){
   const m=guestState.meta||{},auto=!!m.autoAdvance
   const status=s.done
     ?'<b>Сезон завершён — ждём ведущего для старта нового сезона</b>'
     :guestState.ready
       ?(auto?'<b class="green">Автономный режим • Идёт расчёт тура…</b>':'<b class="green">Ход отправлен • Ждём ведущего ('+escapeText(m.hostClubName||'хост')+')</b>')
       :(auto?'<b class="green">Автономный режим • Вы можете играть туры самостоятельно</b>':'<b>Ваш ход • Сделайте все дела в клубе и нажмите «Подтвердить ход»</b>')
   const replayBtns=(guestState.leagueLast?btn('▶ Матч лиги ('+guestState.leagueLast.round+' тур)','openGuestReplay("league")'):'')+
     (guestState.cupLast?btn('▶ Кубок / ЛЧ ('+(guestState.cupLast.stage||guestState.cupLast.title)+')','openGuestReplay("cup")'):'')
   return box('Сетевая игра • Второй владелец'+(auto?' • Автономный режим':''),
     row(escapeText(mine().name)+(m.mode==='shared'?' (совместно)':''),status)+
     '<div class="row wrap">'+
     (m.simPaused?'<div class="banner" style="width:100%;padding:6px 10px;border-radius:8px;margin-bottom:6px"><b>⏸ Симуляция остановлена ('+escapeText(m.pausedBy||'Пауза')+')</b></div>':'')+
      (m.h2hLock?'<div class="dilemma-box" style="width:100%;padding:6px 10px;border-radius:8px;margin-bottom:6px"><b>⚔ Очный матч владельцев: '+escapeText(m.h2hLock.label)+' — симуляция остановлена на превью</b></div>':'')+
      (s.done?'<small>Сезон завершён — ждём ведущего для старта нового сезона</small>':guestState.ready?btn('🔄 Проверить обновление','guestRefresh()'):'<button class="primary" onclick="guestSubmitTurn()" '+(m.simPaused?'disabled':'')+'>'+(auto?'Сыграть тур →':'Подтвердить ход →')+'</button>')+
      btn(m.simPaused?'▶ Возобновить':'⏸ Остановить / Пауза','guestTogglePause()')+
     replayBtns+'</div>')
 }
 const o=s.second
 if(!o)return box('Владельцы и Холдинг',row('Одиночная карьера • Клубов в холдинге: '+(s.holding?.ownedClubs?.length||1),'<div class="row wrap" style="gap:5px">'+btn('Холдинг / Мои клубы','openHoldingModal()')+btn('Добавить владельца (до 10)','chooseOwner()')+'</div>'))
 const remote=['net','shared'].includes(o.mode)
 return box(ownerModes[o.mode],row(escapeText(team(o.id).name),o.id===s.id?'Общее управление':fmt(o.cash))+
 (o.last?'<p class="mini">'+escapeText(o.last)+'</p>':'')+'<div class="row wrap">'+
 (s.done?'':o.mode==='ai'?'<small>ИИ самостоятельно готовится к туру</small>':o.ready?'<b class="green">Ход принят</b>':remote?btn(session24?'Данные комнаты':'Открыть комнату','openRoom()'):btn('Ход второго владельца','localTurn()'))+
 (s.simControl?.paused?'<div class="banner" style="width:100%;padding:6px 10px;border-radius:8px;margin:4px 0"><b>⏸ Симуляция остановлена ('+escapeText(s.simControl.pausedBy||'Пауза')+')</b></div>':'')+
  (remote?btn('Автономные туры: '+(o.autoAdvance?'ВКЛ':'ВЫКЛ'),'toggleAutoAdvance()'):'')+
  btn(s.simControl?.paused?'▶ Возобновить':'⏸ Остановить / Пауза','toggleSimPause("Ведущий")')+
  btn('Владельцы ('+(1+getAllHumanOwners().length)+'/10)','openMultiOwnersModal()')+
  btn('Холдинг ('+(s.holding?.ownedClubs?.length||1)+')','openHoldingModal()')+
 (session24?btn('Закрыть комнату','closeRoom()'):'')+btn('Завершить совместную игру','removeOwner()')+'</div>')
}

async function toggleAutoAdvance(force){
 const o=s.second
 if(!o||!['net','shared'].includes(o.mode))return
 o.autoAdvance=typeof force==='boolean'?force:!o.autoAdvance
 saveCareer()
 if(session24){
   if(o.autoAdvance&&o.ready&&!s.done&&!roundFlow){
     runAutoAdvanceRound()
     return
   }
   try{await roomRequest('meta',undefined,undefined,buildGuestMeta())}
   catch{openRoom(false)}
 }
 if(!hub.hidden)render()
 toast(o.autoAdvance?'Автономные туры ВКЛ — друг может сам играть туры':'Автономные туры ВЫКЛ — каждый тур ждёт ведущего')
}

function runAutoAdvanceRound(){
 const o=s&&s.second
 if(!o||!o.autoAdvance||s.done||roundFlow)return false
 if(typeof isSimPaused==='function'&&isSimPaused()){toast('Симуляция на паузе ('+(s.simControl?.pausedBy||'Пауза')+')');return false}
 const h2h=typeof detectHeadToHeadMatch==='function'?detectHeadToHeadMatch():null
 if(h2h&&!isH2HConfirmed(h2h)){
   s.simControl.h2hLock=h2h
   if(typeof showHeadToHeadPreview==='function')showHeadToHeadPreview(h2h)
   if(session24)roomRequest('meta',undefined,undefined,buildGuestMeta()).catch(()=>{})
   return false
 }
 if(typeof stopLive==='function')stopLive()
 if(o.id===s.id&&o.ready&&o.move)s.plan={...o.move,source:'Совладелец',reason:'Совместное управление'}
 else if(!s.plan)s.plan=opponent()?localPlan(mine(),opponent()):(typeof staff==='function'?staff():null)
 const prevAutoLive=s.autoLive
 s.autoLive=false
 liveFromRoundFlow=false
 roundFlow=playRound()
 try{
   while(roundFlow){
     const step=roundFlow.next()
     if(step.done)break
   }
 }finally{
   roundFlow=null
   liveFromRoundFlow=false
   s.autoLive=prevAutoLive
 }
 saveCareer()
 render()
 if(s.done)toast('Сезон завершён (автономный тур '+s.week+') — ждём ведущего для старта нового сезона')
 else toast('Автономный тур '+s.week+' сыгран по ходу друга')
 if(session24)openRoom(false)
 return true
}

function openGuestReplay(kind){
 const rec=kind==='cup'?guestState.cupLast:guestState.leagueLast
 if(!rec)return toast('Нет данных матча')
 s.last=rec
 liveMatch(false)
}

function chooseOwner(){
 if(IS_GUEST)return
 modal('Второй владелец','<p>Первый владелец ведёт карьеру. В сетевом режиме второй владелец получает полноценный интерфейс игры (все вкладки, состав, трансферы, квартал, штаб, тактику и Матч-центр своего клуба).</p>'+
 '<select id="mode24" onchange="document.getElementById(\'team24\').hidden=[\'coop\',\'shared\'].includes(this.value)">'+Object.entries(ownerModes).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><p><select id="team24">'+teams(league(s.id)).filter(c=>c!==mine()).map(c=>'<option value="'+c.i+'">'+escapeText(c.name)+'</option>').join('')+'</select></p><button class="primary" onclick="addOwner()">Добавить</button>')
}

function addOwner(mode=$('#mode24').value,id=+$('#team24').value){
 if(s.second||!Object.hasOwn(ownerModes,mode))return
 if(['coop','shared'].includes(mode))id=s.id
 else if(id===s.id||league(id)!==league(s.id))return
 s.second=ensureSecondProfile({mode,id,cash:(rates[id]-59)*1.7,academy:0,ticket:24,ready:false})
 D.close();go(0)
}

function removeOwner(){
 if(!confirm('Убрать второго владельца? Клубы и сыгранные матчи сохранятся, отдельный бюджет второго владельца будет закрыт.'))return
 if(session24)closeRoom()
 delete s.second;render()
}

function otherPair(){return s.draw[league(s.id)][s.week]?.find(p=>p.slice(0,2).includes(s.second.id))}

function ownerBoard(){
 const o=ensureSecondProfile(s.second),c=team(o.id),pair=otherPair(),other=pair&&team(pair[0]===o.id?pair[1]:pair[0]),shared=o.id===s.id
 const plan=o.plan||(other?localPlan(c,other):{formation:shapes[0],rotation:1,style:'balance'})
 const cash=shared?s.cash:o.cash,academy=shared?s.academy:o.academy
 const cost=4+2*academy
 const pressure=pair?(shared?interest(...pair.slice(0,2)):secondDemand(pair[0],pair[1],o.ticket)):null
 const facts=['Тур '+(s.week+1)+' • '+(pair?titleOf(pair[0])+' — '+titleOf(pair[1]):'Выходной'),
 other?'Сила '+power(c).toFixed(1)+' против '+power(other).toFixed(1)+' • Форма '+(c.form.slice(-5).join(' ')||'—')+' / '+(other.form.slice(-5).join(' ')||'—'):'',
 pressure?pressure.level+' • '+pressure.heat+'/100 • '+pressure.crowd+' зр.':'',
 'Место '+(table(league(o.id)).indexOf(c)+1)+' • Касса '+fmt(cash)+' • Академия '+academy+'/3',
 'Лидеры • '+best(c).slice(0,3).map(p=>p.n+' ('+p.r+')').join(', '),o.last||''].filter(Boolean).join('\n')
 return {title:c.name,facts,fields:[
 ['formation','Схема',Object.fromEntries(shapes.map(x=>[x,x])),plan.formation||shapes[0]],
 ['style','Стиль',styles,plan.style||'balance'],['rotation','Ротация',{0:'Минимум',1:'Обычная',2:'Беречь уставших'},plan.rotation??1],
 ['load','Подготовка',Object.fromEntries(loads.entries()),o.load||0],
 ['ticket','Билет',{16:'16 €',24:'24 €',32:'32 €',40:'40 €',48:'48 €'},shared?s.ticket:o.ticket],
 ['academy','Академия',academy<3&&cash>=cost?{0:'Без изменений',1:'Улучшить за '+cost+' млн €'}:{0:'Без изменений'},0]]}
}

function buildGuestSnapshot(){
 const o=ensureSecondProfile(s.second)
 const snap={
   year:s.year,week:s.week,done:!!s.done,draw:s.draw,clubs:s.clubs,cups:s.cups,
   worldNews:s.worldNews||[],cupLog:s.cupLog||[],hallOfFame:s.hallOfFame||[],
   euroCoef:s.euroCoef||{},activeLeagues:s.activeLeagues,
   v2:true,v21:true,v11:true,
   hostId:s.id,hostClubName:team(s.id).name,
   second:o
 }
 if(o.id===s.id){
   for(const k of SECOND_PROFILE_KEYS)if(s[k]!==undefined)snap[k]=s[k]
   snap.last=s.last||null
 }
 return snap
}

function buildGuestMeta(){
 const o=s.second
 const rs=typeof getReadinessSummary==='function'?getReadinessSummary():{ready:o.ready?1:0,total:2}
 const h2h=typeof detectHeadToHeadMatch==='function'?detectHeadToHeadMatch():null
 return {
   week:s.week,year:s.year,mode:o.mode,clubId:o.id,clubName:team(o.id).name,
   hostClubId:s.id,hostClubName:team(s.id).name,done:!!s.done,autoAdvance:!!o.autoAdvance,
   simPaused:!!(s.simControl?.paused),pausedBy:s.simControl?.pausedBy||'',
   hostReady:!!(s.simControl?.hostReady),readyCount:rs.ready,totalOwners:rs.total,
   h2hLock:h2h&&!isH2HConfirmed(h2h)?h2h:null
 }
}

function localTurn(){
 const b=ownerBoard()
 modal('Второй владелец • '+escapeText(b.title),'<p style="white-space:pre-line">'+escapeText(b.facts)+'</p>'+b.fields.map(([key,t,opts,sel])=>row(t,'<select id="seat_'+key+'">'+Object.entries(opts).map(([v,text])=>'<option value="'+v+'" '+(String(sel)===v?'selected':'')+'>'+text+'</option>').join('')+'</select>')).join('')+btn('Подтвердить ход','confirmSeat()'))
}

function confirmSeat(){
 const move=Object.fromEntries(ownerBoard().fields.map(([k])=>[k,['formation','style'].includes(k)?$('#seat_'+k).value:+$('#seat_'+k).value]))
 D.close();acceptMove(move)
}

function acceptMove(move){
 const o=s.second
 if(!o||o.ready||s.done)return
 if(!ownerBoard().fields.every(([k,t,opts])=>Object.hasOwn(opts,move[k])))return toast('Условия изменились. Обновите ход.')
 o.move=move;o.ready=true
 if(o.id===s.id){
   s.plan={...move,source:'Совладелец',reason:'Решение второго владельца'}
   s.load=move.load;s.ticket=move.ticket
 }
 if(o.autoAdvance&&!s.done&&!roundFlow){runAutoAdvanceRound();return}
 render();toast('Второй владелец подтвердил ход')
}

function acceptCommit(commit){
 const o=s.second
 if(!o||o.ready||s.done||!commit||typeof commit!=='object'||!commit.profile||!Array.isArray(commit.squad))return
 if(o.id===s.id){
   for(const k of SECOND_PROFILE_KEYS)if(commit.profile[k]!==undefined)s[k]=cloneData(commit.profile[k])
   if(commit.squad.length){
     mine().players=cloneData(commit.squad)
     for(const p of mine().players)ensurePlayerV2(p,s.id)
   }
   if(typeof enforceTemzaManager==='function')enforceTemzaManager()
   o.move=commit.move||{formation:s.plan?.formation||shapes[0],style:s.plan?.style||'balance',rotation:s.plan?.rotation??1,load:s.load||0,ticket:s.ticket||24,academy:0}
   o.ready=true
   if(o.autoAdvance&&!s.done&&!roundFlow){runAutoAdvanceRound();return}
   render();toast('Второй владелец подтвердил ход')
   return
 }
 ensureSecondProfile(o)
 for(const k of SECOND_PROFILE_KEYS)if(commit.profile[k]!==undefined)o[k]=cloneData(commit.profile[k])
 const hostUids=new Set(mine().players.map(p=>p.uid))
 const rejected=new Set()
 const transfers=commit.transfers||{}
 for(const b of (transfers.bought||[])){
   if(!b||b.uid==null)continue
   if(hostUids.has(b.uid)){
     rejected.add(b.uid)
     const refund=b.player?price(b.player):0
     o.cash+=refund
     o.log.unshift('Тур '+(s.week+1)+' • Трансфер '+((b.player&&b.player.n)||'игрока')+' сорвался (ушёл в другой клуб), возвращено '+fmt(refund))
   }else{
     const src=typeof b.from==='number'&&b.from!==s.id&&b.from!==o.id?team(b.from):null
     if(src){
       const idx=src.players.findIndex(x=>x.uid===b.uid)
       if(idx!==-1)src.players.splice(idx,1)
     }else{
       for(const cl of s.clubs){
         if(cl.i===s.id||cl.i===o.id)continue
         const idx=cl.players.findIndex(x=>x.uid===b.uid)
         if(idx!==-1){cl.players.splice(idx,1);break}
       }
     }
   }
 }
 for(const sl of (transfers.sold||[])){
   if(!sl||sl.uid==null||sl.to==null||sl.to===s.id||sl.to===o.id||!sl.player)continue
   const dst=team(sl.to)
   if(dst&&!hostUids.has(sl.uid)&&!dst.players.some(x=>x.uid===sl.uid)){
     const cp=cloneData(sl.player)
     ensurePlayerV2(cp,dst.i)
     dst.players.push(cp)
   }
 }
 const finalSquad=[]
 const seen=new Set()
 for(const raw of commit.squad){
   if(!raw||raw.uid==null||rejected.has(raw.uid)||hostUids.has(raw.uid)||seen.has(raw.uid))continue
   seen.add(raw.uid)
   const cp=cloneData(raw)
   ensurePlayerV2(cp,o.id)
   finalSquad.push(cp)
 }
 if(finalSquad.length)team(o.id).players=finalSquad
 const mv=commit.move||{}
 o.move={
   formation:shapes.includes(mv.formation)?mv.formation:(o.plan?.formation||shapes[0]),
   style:Object.hasOwn(styles,mv.style)?mv.style:(o.plan?.style||'balance'),
   rotation:[0,1,2].includes(mv.rotation)?mv.rotation:(o.plan?.rotation??1),
   load:[0,1,2].includes(mv.load)?mv.load:(o.load||0),
   ticket:[16,24,32,40,48].includes(mv.ticket)?mv.ticket:(o.ticket||24),
   academy:0
 }
 o.ready=true
 if(o.autoAdvance&&!s.done&&!roundFlow){runAutoAdvanceRound();return}
 render();toast('Второй владелец подтвердил ход')
}

async function roomRequest(op,board,snapshot,meta){
 const body={op}
 if(board!==undefined)body.board=board
 if(snapshot!==undefined)body.snapshot=snapshot
 if(meta!==undefined)body.meta=meta
 const res=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!res.ok)throw Error('Сетевая комната недоступна. Проверьте порт 18747 и запуск через EXE.')
 return res.json()
}

async function closeRoom(){
 clearInterval(poll24);session24=null
 try{await roomRequest('close')}catch{toast('Для остановки сервера закройте игру.')}
 if(hasCareer&&!hub.hidden)render()
}

async function openRoom(show=true){
 if(!hosted)return alert('Для сетевой игры запустите Tribuna.exe')
 if(show&&!session24&&!confirm('Открыть порт 18747 в доверенной локальной сети? Друг с кодом получит полноценный интерфейс игры.'))return
 const current=s,owner=s.second
 if(!owner)return
 try{
   if(!session24||!show){
     clearInterval(poll24)
     const r=await roomRequest('open',ownerBoard(),buildGuestSnapshot(),buildGuestMeta())
     if(s!==current||owner!==s.second)return
     session24=r
     poll24=setInterval(async()=>{
       if(r!==session24||s!==current||owner!==s.second||owner.ready||roundFlow||s.done)return
       try{
         const data=await roomRequest('poll')
         if(data.turn===r.turn&&(data.commit||data.choice)&&s===current&&session24===r&&!owner.ready&&owner===s.second){
           clearInterval(poll24);poll24=null
           if(data.commit)acceptCommit(data.commit)
           else acceptMove(data.choice)
         }
       }catch{toast('Нет связи с локальным сервером')}
     },1500)
     if(!hub.hidden)render()
   }
   if(show)modal('Игра по сети','<p>Друг открывает адрес ведущего (или туннель) в браузере и вводит код — у него откроется полноценная игра со всеми вкладками и Матч-центром.</p>'+session24.ips.map(ip=>'<p>http://'+ip+':18747/</p>').join('')+'<small>Код комнаты</small><input style="width:100%" readonly onclick="this.select()" value="'+session24.code+'"><label style="display:flex;align-items:flex-start;gap:10px;margin:12px 0;padding:10px 12px;border:1px solid #2b4459;border-radius:10px;background:#0b1724;cursor:pointer"><input type="checkbox" style="margin-top:3px" '+(owner.autoAdvance?'checked':'')+' onchange="toggleAutoAdvance(this.checked)"><span><b>Автономные туры для друга</b><br><small>Когда включено, друг сам крутит туры и смотрит матчи, пока вы отошли.</small></span></label><p>После подключения закройте это окно. Следующий ход синхронизируется автоматически.</p>')
 }catch(e){session24=null;alert(e.message)}
}

function prepareSecond(){
 const o=s.second
 if(!o)return
 ensureSecondProfile(o)
 const c=team(o.id),pair=otherPair()
 if(o.mode==='ai'){
   const plan=pair?localPlan(c,team(pair[0]===c.i?pair[1]:pair[0])):{}
   o.move={...plan,load:c.players.some(p=>fresh(p)<75)?1:0,ticket:o.cash<10?32:24,academy:o.cash>18&&o.academy<3?1:0}
 }
 const move=o.move
 if(!move)return
 const funds=o.id===s.id?s:o,fee=4+funds.academy*2
 if(move.academy&&funds.academy<3&&funds.cash>=fee){
   if(funds===s)money(-fee,'Совладелец • академия')
   else funds.cash-=fee
   funds.academy++
 }
 if(o.id===s.id)return
 o.ticket=move.ticket
 o.gate=pair?secondDemand(pair[0],pair[1],o.ticket).gate:0
 if(pair&&move.load)for(const p of c.players)if(!p.inj){
    p.fit=clip(fresh(p)+(move.load===1?8:-7),40,100)
    if(move.load===2&&p.age<=30)p.playXP=(p.playXP||0)+35
 }
}

function secondDistrictEffects(d){
 let income=0,maint=0
 if(!Array.isArray(d)||typeof BUILDINGS==='undefined')return {income,maint}
 for(const t of d){
   if(!t||!t.type||t.type==='empty'||t.buildLeft>0)continue
   const b=BUILDINGS[t.type];if(!b)continue
   const lv=t.level||t.lvl||1
   income+=(b.income||0)*lv
   maint+=(b.maint||0)*lv
 }
 return {income,maint}
}

function settleSecond(pair){
 const o=s.second
 if(!o)return
 ensureSecondProfile(o)
 o.ready=false;o.cupPlan=o.plan||o.move;delete o.move;o.plan=null
 if(!pair){o.last='Свободный тур';return}
 const [a,b,x,y]=pair
 o.last=titleOf(a)+' '+x+' : '+y+' '+titleOf(b)
 if(o.id!==s.id){
   const c=team(o.id),home=a===o.id
   const revenue=home?o.gate||0:0
   if(Array.isArray(o.district)){
     for(const t of o.district){
       if(t&&t.buildLeft>0){
         t.buildLeft--
         if(t.buildLeft===0&&t.type==='stadium')o.seat=Math.max(o.seat||20,20+(t.level||t.lvl||1)*8)
       }
     }
   }
   const eff=secondDistrictEffects(o.district)
   const stWages=Array.isArray(o.staff)?sum(o.staff.map(st=>st.wage||0)):0
   const spObj=typeof SPONSORS!=='undefined'?SPONSORS.find(z=>z.id===o.sponsor):null
   const tvSp=.42+(league(o.id)===1?.33:.12)+(spObj?spObj.perRound:0)
   const plWages=sum(c.players.map(wage))
   const delta=tvSp+eff.income+revenue-plWages-stWages-eff.maint-.15
   o.cash+=delta
   if(o.cash<0){o.cash+=5;o.wallet=Math.max(0,(o.wallet||80)-5);o.fan=clip((o.fan||70)-12,10,100)}
   o.ledger.unshift([s.week,'Тур '+s.week+' • '+o.last,delta])
   if(o.ledger.length>80)o.ledger.length=80
   o.log.unshift('Тур '+s.week+' • '+o.last)
   if(o.log.length>60)o.log.length=60
   o.meetings.unshift({opp:a===o.id?b:a,score:s.year+' · '+titleOf(a)+' '+x+':'+y+' '+titleOf(b)})
   if(o.meetings.length>120)o.meetings.length=120
   if(s.week%5===0&&o.academy){const p=pick(c.players.filter(pl=>pl.r<pl.pot&&pl.age<=24));if(p)p.r=Math.min(p.pot,p.r+o.academy)}
   note('Второй клуб • '+o.last)
 }
}

function secondDemand(a,b,ticket,stage=''){
 const o=s.second,other=a===o.id?b:a
 if(a===s.id||b===s.id){const r=interest(a,b,stage);return {...r,gate:a===o.id?r.crowd*ticket/1e6:0}}
 const rival=typeof other==='number'?team(other):null
 const gap=rival?Math.abs(pts(team(o.id))-pts(rival)):100
 let heat=stage?({Финал:98,Полуфинал:82,Четвертьфинал:68}[stage]||48):29+(gap<=3&&s.week>=3?18:0)+(s.week>=rounds(s.id)-5?18:0)
 heat=Math.min(100,heat+(cupRating(other)>=84?14:0))
 const capacity=Math.max(12000,Math.round((a===o.id&&o.seat?o.seat*1000:(cupRating(a)-44)*1000)))
 const crowd=Math.round(capacity*clip(.68-((a===o.id?ticket:24)-20)*.014+heat*.0048,.18,1))
 return {heat,crowd,level:heat>=85?'Ажиотаж':heat>=60?'Высокий интерес':'Интерес к матчу',gate:a===o.id?crowd*ticket/1e6:0}
}

function secondCup(a,b){
 return s.second&&s.second.id!==s.id&&[a,b].includes(s.second.id)&&s.second.mode!=='ai'
}

function secondPreview(a,b,stage,title){
 const r=secondDemand(a,b,s.second.ticket,stage)
 return '<div class="brief24"><small>Второй клуб • '+escapeText(title)+'</small><h2>'+escapeText(titleOf(a))+' — '+escapeText(titleOf(b))+'</h2>'+stage+' • '+r.level+' '+r.heat+'/100 • '+r.crowd+' зр.</div>'+grid(sideBrief(a),sideBrief(b))
}

function secondCupResult(a,b,x,y,stage){
 const o=s.second
 if(!o||o.id===s.id||![a,b].includes(o.id))return
 if(o.id===a)o.cash+=secondDemand(a,b,o.ticket,stage).gate
 o.last=(o.last?o.last+' · ':'')+stage+' • '+titleOf(a)+' '+x+':'+y+' '+titleOf(b)
}

/* ===== FULL GUEST MODE (Port 18747) ===== */
function ensureGuestOverlay(){
 let el=document.getElementById('guestAuth')
 if(!el){
   el=document.createElement('div')
   el.id='guestAuth'
   document.body.appendChild(el)
 }
 return el
}

function showGuestLogin(errMsg=''){
 const el=ensureGuestOverlay()
 el.hidden=false
 const pre=guestState.code||(typeof location!=='undefined'?location.hash.slice(1):'')||(typeof sessionStorage!=='undefined'?sessionStorage.getItem('tribuna_guest_code')||'':'')
 el.innerHTML='<div class="guestCard"><div class="start-label">ТРИБУНА • ИГРА ПО СЕТИ</div><h1>Второй владелец</h1><p class="mini">Введите код комнаты от ведущего, чтобы открыть полноценную панель своего клуба.</p>'+
   '<input id="guestCodeInput" autocomplete="off" placeholder="Код комнаты" value="'+escapeText(pre)+'">'+
   (errMsg?'<p class="guestErr">'+escapeText(errMsg)+'</p>':'')+
   '<button class="primary" onclick="guestConnect()">Войти в игру →</button><button type="button" class="guestSoloBtn" onclick="startGuestSolo()">Играть одному (соло в браузере)</button></div>'
 const inp=document.getElementById('guestCodeInput')
 if(inp)inp.addEventListener('keydown',e=>{if(e.key==='Enter')guestConnect()})
}

function startGuestSolo(){
 stopGuestPoll()
 IS_GUEST=false
 key='tribunaSoloGuest1'
 const el=document.getElementById('guestAuth')
 if(el)el.hidden=true
 hasCareer=false
 try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.clubs?.[saved.id]){s=saved;hasCareer=true}}catch{}
 if(!hasCareer)init(19)
 ensureV2()
 view=league(s.id)
 enterHub()
 toast('Одиночный режим в браузере (сохраняется локально)')
}

function initGuestMode(){
 if(typeof hub!=='undefined'&&hub)hub.hidden=true
 if(typeof document!=='undefined')document.body.classList.remove('atHub')
 const hashCode=(typeof location!=='undefined'?location.hash.slice(1).trim():'')
 const savedCode=(typeof sessionStorage!=='undefined'?sessionStorage.getItem('tribuna_guest_code')||'':'').trim()
 const code=hashCode||savedCode
 showGuestLogin()
 if(code)guestConnect(code)
}

async function guestConnect(codeArg){
 const inp=document.getElementById('guestCodeInput')
 const code=String(codeArg??(inp?inp.value:'')??guestState.code??'').trim()
 if(!code)return showGuestLogin('Введите код комнаты')
 const el=ensureGuestOverlay()
 const btnEl=el.querySelector('button.primary')
 if(btnEl){btnEl.disabled=true;btnEl.textContent='Подключение…'}
 try{
   const res=await fetch('/turn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})})
   if(res.status===403)return showGuestLogin('Неверный код комнаты или сессия истекла.')
   if(!res.ok)return showGuestLogin('Сервер комнаты недоступен (код '+res.status+').')
   const data=await res.json()
   if(!data.snapshot)return showGuestLogin('Ведущий использует старую версию комнаты без полного снимка.')
   guestState.code=code
   try{sessionStorage.setItem('tribuna_guest_code',code)}catch{}
   el.hidden=true
   hydrateGuestState(data,false)
 }catch(e){
   showGuestLogin('Нет связи с ведущим. Проверьте ссылку и попробуйте снова.')
 }
}

function hydrateGuestState(data,isUpdate=false){
 const snap=cloneData(data.snapshot)
 const meta=data.meta||{}
 guestState.turn=data.turn
 guestState.ready=!!data.ready
 guestState.meta=meta
 s=snap
 s.id=meta.clubId!=null?meta.clubId:(snap.second?.id??s.id)
 guestState.leagueLast=null
 guestState.cupLast=null
 if(meta.mode!=='shared'&&snap.second&&snap.second.id!==snap.hostId){
   const o=ensureSecondProfile(snap.second)
   for(const k of SECOND_PROFILE_KEYS)if(o[k]!==undefined)s[k]=cloneData(o[k])
   guestState.leagueLast=o.lastMatch||null
   guestState.cupLast=o.cupLast||null
   if(o.cupLast&&(!o.lastMatch||o.cupLast.round>=o.lastMatch.round))s.last=o.cupLast
   else s.last=o.lastMatch||o.cupLast||null
 }else{
   guestState.leagueLast=s.last&&!s.last.cup?s.last:null
   guestState.cupLast=s.last&&s.last.cup?s.last:null
 }
 s.second=null
 guestState.baseOwners=new Map()
 for(const cl of s.clubs)for(const p of cl.players)guestState.baseOwners.set(p.uid,cl.i)
 guestState.baseSquad=new Set(mine().players.map(p=>p.uid))
 hasCareer=true
 ensureV2()
 view=league(s.id)
 if(!isUpdate)page=0
 render()
 const mKey=s.last?(s.last.round+':'+s.last.a+':'+s.last.b+':'+(s.last.cup?1:0)+':'+(s.last.teams?.[0]?.score??'')+':'+(s.last.teams?.[1]?.score??'')):''
 if(isUpdate&&mKey&&mKey!==guestState.lastMatchKey){
   toast('Новый тур! Матч сыгран — открываем Матч-центр')
   if(!D.open&&typeof liveMatch==='function')liveMatch(false)
 }else if(isUpdate){
   toast('Загружен тур '+(s.week+1))
 }
 guestState.lastMatchKey=mKey
 if(guestState.ready)startGuestPoll()
 else stopGuestPoll()
}

function buildGuestCommit(){
 const curSquad=mine().players
 const curUids=new Set(curSquad.map(p=>p.uid))
 const bought=[],sold=[],added=[]
 for(const p of curSquad){
   const prev=guestState.baseOwners.get(p.uid)
   if(prev===undefined)added.push({player:cloneData(p)})
   else if(prev!==s.id)bought.push({uid:p.uid,from:prev,player:cloneData(p)})
 }
 for(const uid of guestState.baseSquad){
   if(!curUids.has(uid)){
     let to=null,pl=null
     for(const cl of s.clubs){
       if(cl.i===s.id)continue
       const found=cl.players.find(x=>x.uid===uid)
       if(found){to=cl.i;pl=cloneData(found);break}
     }
     sold.push({uid,to,player:pl})
   }
 }
 return {
   version:2,
   clubId:s.id,
   mode:guestState.meta?.mode||'net',
   profile:pickProfile(s),
   squad:cloneData(curSquad),
   transfers:{bought,sold,added},
   move:{
     formation:s.plan?.formation||shapes[0],
     style:s.plan?.style||'balance',
     rotation:s.plan?.rotation??1,
     load:s.load||0,
     ticket:s.ticket||24,
     academy:0
   }
 }
}

async function guestSubmitTurn(){
 if(!IS_GUEST||guestState.ready||s.done)return
 const commit=buildGuestCommit()
 try{
   const res=await fetch('/turn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:guestState.code,turn:guestState.turn,commit})})
   if(res.status===409){toast('Тур обновился — загружаем свежее состояние');return guestRefresh()}
   if(res.status===403){return showGuestLogin('Сессия закрыта. Введите код снова.')}
   if(!res.ok)return toast('Ошибка отправки хода ('+res.status+')')
   try{const d=await res.json();if(d&&d.meta)guestState.meta=d.meta}catch{}
   guestState.ready=true
   render()
   toast(guestState.meta?.autoAdvance?'Тур запущен! Ждём расчёт матча…':'Ход отправлен! Ждём ведущего…')
   startGuestPoll()
 }catch{
   toast('Нет связи с ведущим. Попробуйте ещё раз.')
 }
}

async function guestRefresh(){
 if(!IS_GUEST||!guestState.code)return
 try{
   const res=await fetch('/turn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:guestState.code})})
   if(res.status===403){stopGuestPoll();return showGuestLogin('Сессия закрыта ведущим.')}
   if(!res.ok)return
   const data=await res.json()
   if(data.snapshot&&data.turn!==guestState.turn)hydrateGuestState(data,true)
   else{if(data.meta)guestState.meta=data.meta;guestState.ready=!!data.ready;render()}
 }catch{}
}

function stopGuestPoll(){
 if(guestState.pollTimer){clearInterval(guestState.pollTimer);guestState.pollTimer=null}
}

function startGuestPoll(){
 stopGuestPoll()
 guestState.pollTimer=setInterval(async()=>{
   if(!guestState.code)return stopGuestPoll()
   try{
     const res=await fetch('/turn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:guestState.code,pollOnly:true})})
     if(!res.ok)return
     const data=await res.json()
     if(data.meta)guestState.meta=data.meta
     if(data.turn&&data.turn!==guestState.turn){
       stopGuestPoll()
       await guestRefresh()
     }
   }catch{}
 },guestState.meta?.autoAdvance?1000:2500)
}

function guestLogout(){
 stopGuestPoll()
 guestState.code=''
 try{sessionStorage.removeItem('tribuna_guest_code')}catch{}
 showGuestLogin()
}


// === V2.5 PILLARS 7 & 8: UP TO 10 HUMAN OWNERS, UNIVERSAL PAUSE, CONFIRMATION & H2H PREVIEW STOP ===
function getAllHumanOwners(){
  if(!s)return []
  if(!Array.isArray(s.owners))s.owners=[]
  if(s.second&&!s.owners.includes(s.second)){
    s.second.slotId=s.second.slotId||1
    s.owners.unshift(s.second)
  }
  return s.owners.filter(Boolean).slice(0,9)
}

function addExtraOwner(name,clubId,mode='net'){
  if(!s)return null
  const list=getAllHumanOwners()
  if(list.length>=9){toast('Максимум 10 владельцев (Ведущий + 9 гостей)');return null}
  if(clubId===s.id||list.some(o=>o.id===clubId)){toast('Этот клуб уже занят другим владельцем');return null}
  const usedSlots=new Set(list.map(o=>o.slotId))
  let slotId=1;while(usedSlots.has(slotId)&&slotId<=9)slotId++
  const o={slotId,name:name||('Владелец #'+(slotId+1)),mode,id:clubId,ready:false,move:null,cash:Math.max(4,Math.round((rates[clubId]-55)*1.2*10)/10),last:'',autoAdvance:false}
  ensureSecondProfile(o)
  s.owners.push(o)
  if(!s.second)s.second=o
  const lg=league(clubId)
  if(s.activeLeagues&&!s.activeLeagues.includes(lg))s.activeLeagues.push(lg)
  saveCareer()
  return o
}

function removeExtraOwner(slotId){
  if(!Array.isArray(s.owners))return
  s.owners=s.owners.filter(o=>o&&o.slotId!==slotId)
  if(s.second&&s.second.slotId===slotId)s.second=s.owners[0]||null
  saveCareer();render()
}

function acceptCommitForSlot(slotId,commit){
  const list=getAllHumanOwners()
  const o=list.find(x=>x.slotId===slotId)||(slotId===1?s.second:null)
  if(!o)return false
  if(o===s.second){acceptCommit(commit);return true}
  if(o.ready||s.done||!commit||!commit.profile||!Array.isArray(commit.squad))return false
  ensureSecondProfile(o)
  for(const k of SECOND_PROFILE_KEYS)if(commit.profile[k]!==undefined)o[k]=cloneData(commit.profile[k])
  o.move=commit.move||{formation:shapes[0],style:'balance',rotation:1,load:0,ticket:24,academy:0}
  o.ready=true
  saveCareer()
  return true
}

function getReadinessSummary(){
  const guests=getAllHumanOwners()
  const total=1+guests.length
  const hostR=!!(s?.simControl?.hostReady)
  const ready=(hostR?1:0)+guests.filter(o=>o.ready||o.mode==='ai').length
  return {ready,total,hostReady:hostR,allReady:guests.every(o=>o.ready||o.mode==='ai')}
}

function isSimPaused(){
  return !!(s?.simControl?.paused)
}

async function toggleSimPause(actorLabel='Ведущий',force){
  if(!s)return false
  s.simControl??={paused:false,pausedBy:'',hostReady:false,h2hLock:null}
  const next=typeof force==='boolean'?force:!s.simControl.paused
  s.simControl.paused=next
  s.simControl.pausedBy=next?(actorLabel||'Ведущий'):''
  if(next)s.simControl.hostReady=false
  saveCareer()
  if(session24){
    try{await roomRequest('pause',undefined,undefined,{paused:next,by:s.simControl.pausedBy})}catch{}
  }
  render()
  toast(next?('Симуляция остановлена ('+s.simControl.pausedBy+')'):'Симуляция возобновлена — подтвердите готовность')
  return next
}

async function guestTogglePause(){
  if(!IS_GUEST||!guestState.code)return
  const next=!(guestState.meta?.simPaused)
  try{
    const res=await fetch('/turn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:guestState.code,slotId:guestState.slotId||1,pollOnly:true,pause:{paused:next,by:mine().name||'Гость'}})})
    if(res.ok){
      const d=await res.json()
      guestState.meta=d.meta||guestState.meta
      render()
      toast(next?'Симуляция поставлена на паузу':'Пауза снята')
    }
  }catch{}
}

function detectHeadToHeadMatch(){
  if(!s||s.done)return null
  const humanClubs=[{clubId:s.id,owner:'Ведущий',slotId:0}]
  for(const o of getAllHumanOwners()){
    if(o.mode!=='ai'&&o.id!==s.id)humanClubs.push({clubId:o.id,owner:o.name||('Владелец #'+(o.slotId+1)),slotId:o.slotId})
  }
  if(humanClubs.length<2)return null
  const ids=new Set(humanClubs.map(h=>h.clubId))
  // Check League matches this week
  for(let lg=0;lg<L.length;lg++){
    const roundPairs=s.draw?.[lg]?.[s.week]||[]
    for(const pair of roundPairs){
      if(ids.has(pair[0])&&ids.has(pair[1])&&pair[0]!==pair[1]){
        return {
          key:'lg:'+s.year+':'+s.week+':'+pair[0]+':'+pair[1],
          a:pair[0],b:pair[1],comp:L[lg],
          label:team(pair[0]).name+' vs '+team(pair[1]).name+' ('+L[lg]+', тур '+(s.week+1)+')',
          confirmedBy:{}
        }
      }
    }
  }
  return null
}

function isH2HConfirmed(h2h){
  if(!h2h)return true
  const conf=s?.simControl?.h2hConfirmed
  return !!(conf&&conf.key===h2h.key&&conf.host&&conf.guest)
}

function confirmH2HReady(role='both'){
  const h2h=detectHeadToHeadMatch()
  if(!h2h)return true
  s.simControl??={paused:false,pausedBy:'',hostReady:false,h2hLock:null}
  if(!s.simControl.h2hConfirmed||s.simControl.h2hConfirmed.key!==h2h.key){
    s.simControl.h2hConfirmed={key:h2h.key,host:false,guest:false}
  }
  if(role==='host'||role==='both')s.simControl.h2hConfirmed.host=true
  if(role==='guest'||role==='both')s.simControl.h2hConfirmed.guest=true
  if(isH2HConfirmed(h2h)){
    s.simControl.h2hLock=null
    if(D.open)D.close()
    toast('Обе стороны подтвердили очный матч — можно начинать!')
  }
  saveCareer()
  return isH2HConfirmed(h2h)
}

function showHeadToHeadPreview(h2h){
  if(!h2h)return
  const conf=(s.simControl?.h2hConfirmed?.key===h2h.key)?s.simControl.h2hConfirmed:{host:false,guest:false}
  modal('⚔ Очный матч владельцев — симуляция остановлена на превью',
    '<div class="dilemma-box" style="padding:10px;border-radius:10px"><b>'+escapeText(h2h.label)+'</b><br><small>Автоматическая симуляция и автономные туры остановлены. Оба владельца могут скорректировать тактику и состав, после чего подтвердить готовность к стартовому свистку.</small></div>'+
    grid(
      box(team(h2h.a).name,'<small>Хозяева • Рейтинг '+rates[h2h.a]+'</small><br><b>'+(conf.host?'✓ Готов':'⏳ Ожидание подтверждения')+'</b>'),
      box(team(h2h.b).name,'<small>Гости • Рейтинг '+rates[h2h.b]+'</small><br><b>'+(conf.guest?'✓ Готов':'⏳ Ожидание подтверждения')+'</b>')
    )+
    '<div class="row wrap" style="margin-top:10px;gap:6px">'+
      btn('Подтвердить (Ведущий)','confirmH2HReady("host");showHeadToHeadPreview(detectHeadToHeadMatch())',conf.host)+
      btn('Подтвердить (Гость)','confirmH2HReady("guest");showHeadToHeadPreview(detectHeadToHeadMatch())',conf.guest)+
      '<button class="primary" onclick="confirmH2HReady(\'both\');nextRound()">Подтвердить оба и начать матч →</button>'+
    '</div>'
  )
}

function openMultiOwnersModal(){
  const guests=getAllHumanOwners()
  const rs=getReadinessSummary()
  const lgOpts=L.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')
  const rows=guests.map(o=>row(
    '<b>Слот '+o.slotId+' • '+escapeText(o.name||('Владелец #'+(o.slotId+1)))+'</b> — '+club(o.id)+'<small>'+L[league(o.id)]+' • '+(o.ready?'<span class="green">✓ Готов</span>':'⏳ Ждём ход')+'</small>',
    btn('Удалить','removeExtraOwner('+o.slotId+');D.close()')
  )).join('')||'<p class="mini">Пока подключён только ведущий.</p>'
  modal('Сетевые и локальные владельцы ('+(1+guests.length)+'/10) • Готовы '+rs.ready+'/'+rs.total,
    '<p class="mini">В одной игре может участвовать до 10 владельцев (Ведущий + до 9 гостей из любых стран и дивизионов). Каждый владелец может нажать «Пауза», а очные матчи автоматически останавливаются на превью.</p>'+
    rows+
    (guests.length<9?('<h4 style="margin-top:10px">Добавить владельца</h4><div class="row wrap" style="gap:6px"><input id="newOwnerName" placeholder="Имя владельца" value="Владелец #'+(guests.length+2)+'"><select id="newOwnerLg" onchange="fillNewOwnerClubs(this.value)">'+lgOpts+'</select><select id="newOwnerClub"></select><button class="primary" onclick="addExtraOwner($(\'#newOwnerName\').value,+$(\'#newOwnerClub\').value,\'net\');D.close();render()">Добавить</button></div>'):'')
  )
  if(guests.length<9)fillNewOwnerClubs(0)
}
function fillNewOwnerClubs(lgIdx){
  const el=$('#newOwnerClub');if(!el)return
  const taken=new Set([s.id,...getAllHumanOwners().map(o=>o.id)])
  el.innerHTML=teams(Number(lgIdx)).filter(c=>!taken.has(c.i)).map(c=>'<option value="'+c.i+'">'+escapeText(c.name)+'</option>').join('')
}
