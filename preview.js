function interest(a,b,stage='',week=s.week+1,ticket=s.ticket){
 const other=a===s.id?b:a,home=a===s.id
 const opp=typeof other==='number'?team(other):null
 const reasons=[]
 let heat=stage?({Финал:96,Полуфинал:82,Четвертьфинал:68}[stage]||48):29
 if(stage)reasons.push(stage+(stage.startsWith('Группы')?' • борьба за выход':' • игра на вылет'))
 if(!stage&&week===1){heat+=15;reasons.push('Открытие сезона')}
 if(!stage&&s.week>=3&&opp){
   const gap=Math.abs(pts(opp)-pts(mine()))
   if(gap<=3){heat+=18;reasons.push('Прямой конкурент • разрыв '+gap+' очк.')}
   if(week>=rounds(s.id)-4){
     heat+=15;reasons.push('Финиш чемпионата')
     const leader=pts(table(league(s.id))[0])
     if(leader-Math.min(pts(opp),pts(mine()))<=3*(rounds(s.id)-week+1)){
       heat+=26;reasons.push('Борьба за чемпионство')
     }
   }
 }
 if(cupRating(other)>=84){heat+=14;reasons.push('Звёздный соперник')}
 if(mine().form.slice(-3).join('')==='ВВВ'){heat+=9;reasons.push('Три победы подряд')}
 heat=clip(heat,1,100)
 const capacity=home?s.seat*1000:Math.max(12000,Math.round((cupRating(a)-44)*1000))
 const price=home?ticket:(a===s.second?.id?(s.second.mode==='ai'?(s.second.cash<10?32:24):s.second.move?.ticket??s.second.ticket):24)
 const fill=clip(.26+(home?s.fan:65)*.0065-(price-20)*.014+(home?districtEffects().fill*.01:0)+heat*.0048,.18,1)
 const crowd=Math.round(capacity*fill)
 return {heat,reasons,level:heat>=85?'Ажиотаж':heat>=60?'Высокий интерес':heat>=40?'Повышенный интерес':'Обычный интерес',crowd,capacity,gate:home?crowd*price/1e6:0}
}
function sideBrief(id){
 if(typeof id!=='number')return box(escapeText(id),row('Оценка силы',cupRating(id))+'<small>Внешний участник. Статистика лиги недоступна.</small>')
 const c=team(id),keyPlayer=best(c).find(p=>!p.inj&&(!p.loan||p.loan.to===id))
 return box(club(id),row('Сила',power(c).toFixed(1))+row('Форма в лиге',c.form.slice(-5).join(' · ')||'—')+row('Травмы',c.players.filter(p=>p.inj>0).length)+(keyPlayer?'<small>Ключевой игрок</small><b>'+escapeText(keyPlayer.n)+' · '+keyPlayer.r+'</b>':''))
}
function matchBrief(a,b,stage='',title=''){
 const r=interest(a,b,stage),opp=a===s.id?b:a
 const head=title||L[league(s.id)]+' · тур '+(s.week+1)
 const past=(s.meetings||[]).filter(m=>m.opp===opp).slice(0,3)
 const last=past.map(m=>escapeText(m.score)).join('　•　')||'В истории встреч пока нет результатов'
 const reasons=r.reasons.join(' · ')||'Очередной тур чемпионата'
 return '<div class="brief24"><small>'+escapeText(head)+'</small><h2>'+escapeText(titleOf(a))+' — '+escapeText(titleOf(b))+'</h2><div class="row wrap"><b>'+r.level+' · '+r.heat+'/100</b><strong>'+r.crowd.toLocaleString('ru-RU')+' зр. · '+Math.round(100*r.crowd/r.capacity)+'%</strong></div><meter min="0" max="100" value="'+r.heat+'"></meter><p>'+reasons+'</p><small>'+(a===s.id?'Билеты • '+fmt(r.gate)+' при цене '+s.ticket+' €':'Выезд • оценка посещаемости чужой арены')+'</small></div>'+grid(sideBrief(a),sideBrief(b))+'<p class="mini">Очные встречи • '+last+'</p>'
}
function recordMeeting(a,b,x,y,pen=''){
 s.meetings??=[]
 s.meetings.unshift({opp:a===s.id?b:a,score:s.year+' · '+titleOf(a)+' '+x+':'+y+' '+titleOf(b)+(pen?' · пен. '+pen:'')})
 s.meetings.length=Math.min(s.meetings.length,120)
}
let roundFlow=null,liveFromRoundFlow=false
function drainRound(it){while(!it.next().done){}}
function advance(){if(!airLeft())drainRound(playRound())}
function finish(){drainRound(finishSeason())}

const SKIP_PREVIEW_KEY='tribuna.skipPreview'
function wantSkipPreview(){
 if(typeof s?.skipPreview==='boolean')return s.skipPreview
 try{return localStorage.getItem(SKIP_PREVIEW_KEY)==='1'}catch{return false}
}
function setSkipPreview(on){
 const v=!!on
 if(s)s.skipPreview=v
 try{localStorage.setItem(SKIP_PREVIEW_KEY,v?'1':'0')}catch{}
 return v
}
function syncSkipPreviewFromStorage(){
 if(!s||typeof s.skipPreview==='boolean')return wantSkipPreview()
 try{
  const raw=localStorage.getItem(SKIP_PREVIEW_KEY)
  if(raw==='1'||raw==='0')s.skipPreview=raw==='1'
 }catch{}
 return wantSkipPreview()
}
function skipPreviewControls(){
 const on=wantSkipPreview()
 return '<label class="mini" style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" '+(on?'checked ':'')+'onchange="setSkipPreview(this.checked)">Пропускать превью автоматически</label>'
}
function skipMatchPreview(button,event){
 if(event?.detail>1)return
 if(airBlocked())return
 if(roundFlow)return
 if(button)button.disabled=true
 if(D.open){D.oncancel=null;D.close()}
 if(s.auto&&!s.plan&&opponent()&&hosted&&aiCfg.ready){askPlan(true);return}
 beginFixtures()
}
function previewHotkeys(e){
 if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
 if(e.key!=='Escape'&&e.key!=='Enter')return
 if(e.target?.isContentEditable||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return
 if(!hasCareer||!D?.open)return
 if(D.innerHTML.includes('Очный матч владельцев'))return
 const start=D.querySelector('button[data-skip-preview],button[onclick*="skipMatchPreview"],button[onclick^="startFixture"]')
 if(start&&!start.disabled){
  e.preventDefault();e.stopPropagation()
  skipMatchPreview(start,e)
  return
 }
 const cup=D.querySelector('[data-cup-start]')
 if(cup&&!cup.disabled){
  e.preventDefault();e.stopPropagation()
  continueFixtures(cup,e)
 }
}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('keydown',previewHotkeys,true)

function nextRound(event){
 if(event?.detail>1)return
 if(!s.done&&!IS_GUEST&&(dayIndex(s)<7||mid34()))return tick34()
 if(airBlocked())return
 if(typeof isSimPaused==='function'&&isSimPaused()){toast('Симуляция остановлена ('+(s.simControl?.pausedBy||'Пауза')+') — возобновите для продолжения');return}
 const h2h=typeof detectHeadToHeadMatch==='function'?detectHeadToHeadMatch():null
 if(h2h&&typeof isH2HConfirmed==='function'&&!isH2HConfirmed(h2h)){showHeadToHeadPreview(h2h);return}
 if(pending||roundFlow||D.open)return
 if(!s.done&&s.second&&!s.second.ready&&s.second.mode!=='ai'){
   if(['net','shared'].includes(s.second.mode))return openRoom()
   return localTurn()
 }
 if(s.done){advance();return}
 if(session24&&!getReadinessSummary().allReady)return toast('Ждём остальные ходы')
 if(!fixture()){beginFixtures();return}
 syncSkipPreviewFromStorage()
 const [a,b]=fixture()
 if(wantSkipPreview()){skipMatchPreview();return}
 modal('Превью матча',matchBrief(a,b)+'<div id="practiceModal">'+practice()+'</div>'+skipPreviewControls()+'<div class="row wrap">'+btn('Вернуться','D.close()')+'<button data-skip-preview class="primary" onclick="skipMatchPreview(this,event)">Пропустить превью →</button><button onclick="startFixture(this,event)">Сыграть матч →</button></div><p class="mini">Esc / Enter — пропустить превью и начать матч. Space — тоже запускает матч. Автопропуск можно снова включить здесь или во вкладке «Менеджер».</p>')
 D.scrollTop=0
}
function startFixture(button,event){
 if(airBlocked())return
 if(button.disabled||event.detail>1||roundFlow)return
 button.disabled=true;D.close()
 if(s.auto&&!s.plan&&opponent()&&hosted&&aiCfg.ready){askPlan(true);return}
 beginFixtures()
}
function beginFixtures(){
 if(airBlocked())return
 if(typeof isSimPaused==='function'&&isSimPaused()){toast('Симуляция на паузе');return}
 if(roundFlow||s.done)return
 if(typeof stopLive==='function')stopLive()
 liveFromRoundFlow=false
 if(s.second?.id===s.id&&s.second.ready)s.plan={...s.second.move,source:'Совладелец',reason:'Совместное управление'}
 if(!s.plan)s.plan=staff()
 feedback=''
 roundFlow=playRound()
 continueFixtures()
}
function continueFixtures(button,event){
 if(airBlocked())return
 if(button&&(button.disabled||event?.detail>1))return
 if(button){button.disabled=true;D.oncancel=null;if(D.open)D.close()}
 if(!roundFlow)return
 while(roundFlow){
   let step
   try{step=roundFlow.next()}catch(e){midFlow34=false;roundFlow=null;liveFromRoundFlow=false;throw e}
   if(step.done)break
   const val=step.value
   if(val&&typeof val==='object'&&val.kind==='live'){
     if(s.last?.playedLive){delete s.last.playedLive;continue}
     if(!airAuto&&!s.done&&s.last&&s.autoLive!==false){
       liveFromRoundFlow=true
       liveMatch(true)
       return
     }
     continue
   }
   const html=typeof val==='string'?val:val.html
   const noteTxt=(typeof val==='object'&&val.note)?val.note:'Кубковый матч'
   const btnTxt=(typeof val==='object'&&val.button)?val.button:'Сыграть кубковый матч →'
   if(session24&&val?.kind==='preview')airStart({a:val.a,b:val.b,stage:val.stage,note:noteTxt})
   D.onclose=null
   const cupDisabled=!!airLeft()
   const cupSkip=val?.kind==='preview'
   D.innerHTML=html+(cupSkip?skipPreviewControls():'')+'<div class="row wrap"><small>'+escapeText(noteTxt)+'</small>'+(cupSkip?'<button data-skip-preview class="primary" data-cup-start '+(cupDisabled?'disabled':'')+' onclick="continueFixtures(this,event)">Пропустить превью →</button>':'')+'<button class="'+(cupSkip?'':'primary')+'" data-cup-start '+(cupDisabled?'disabled':'')+' onclick="continueFixtures(this,event)">'+escapeText(btnTxt)+'</button></div>'+(cupSkip?'<p class="mini">Esc / Enter — пропустить превью (когда таймер эфира позволяет).</p>':'')
   D.oncancel=e=>e.preventDefault()
   if(!D.open)D.showModal()
   D.scrollTop=0
   if(cupSkip&&wantSkipPreview()&&!cupDisabled&&!session24){
     const b=D.querySelector('[data-skip-preview],[data-cup-start]')
     if(b&&!b.disabled){continueFixtures(b);return}
   }
   if(cupSkip&&wantSkipPreview()&&session24&&cupDisabled)airAuto=true
   return
 }
 roundFlow=null
 liveFromRoundFlow=false
 if(midFlow34){midFlow34=false;render();return}
 if(!session24)render()
 if(session24){
   airAuto=false
   for(const owner of getAllHumanOwners())owner.ready=false
   if(s.simControl)s.simControl.hostReady=false
   saveCareer()
   airStart()
   openRoom(false)
 }
}
function activeLeague(i){return !s.activeLeagues||s.activeLeagues.includes(i)}
function leagueOptions(current){return L.map((n,i)=>activeLeague(i)?'<option value="'+i+'" '+(i===current?'selected':'')+'>'+n+'</option>':'').join('')}
function leagueSetup(){
 return '<h3>Активные чемпионаты</h3><p class="mini">У остальных лиг останутся клубы, трансферы и международные турниры. Чемпионат выбранного клуба активен всегда.</p><div class="row wrap">'+btn('Все','selectLeagues(true)')+btn('Только моя лига','selectLeagues(false)')+'<strong id="leagueCount"></strong></div><div class="leagues24">'+L.map((n,i)=>'<label><input type="checkbox" checked value="'+i+'" onchange="updateLeagues()">'+n+'</label>').join('')+'</div>'
}
function selectLeagues(all){
 for(const el of document.querySelectorAll('.leagues24 input'))el.checked=all||el.disabled
 updateLeagues()
}
function updateLeagues(){
 const all=[...document.querySelectorAll('.leagues24 input')]
 for(const el of all){
   el.disabled=+el.value===+$('#pickLeague').value
   if(el.disabled)el.checked=true
 }
 const ids=all.filter(el=>el.checked).map(el=>+el.value)
 $('#leagueCount').textContent=ids.length+' из '+L.length+' • клубов '+sum(ids.map(i=>sizes[i]))
 return ids
}

// Общий эфир комнаты. Дедлайн ведущего, без сохранения в карьере.
const AIR_MS=300000
let air=null,airTimer=null,airBar=null,airDialog=null,airAuto=false,airBusy=false
function airLeft(){return air?Math.max(0,Math.ceil((air.until-Date.now())/1000)):0}
function airClock(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function airStop(){
 if(air?.info.cup&&roundFlow){
   const b=D.querySelector?.('[data-cup-start]')
   if(b)b.disabled=false
 }
 clearInterval(airTimer);airTimer=null
 airDialog?.close();airDialog?.remove();airBar?.remove()
 airDialog=airBar=air=null
}
function airStart(cup=null){
 if(!session24||IS_GUEST||(!cup&&s.done))return
 const data={end:Date.now()+AIR_MS,cup}
 airInstall(data,0)
 if(cup)roomRequest('meta',undefined,undefined,buildGuestMeta()).catch(()=>toast('Не удалось обновить эфир гостей'))
}
function airSync(data){
 const info=data.meta?.air
 if(!info){if(air&&IS_GUEST)airStop();return}
 if(air?.info.end===info.end)return
 const offset=Date.now()-(data.serverNow||Date.now())
 if(info.end+offset>Date.now())airInstall(info,offset)
}
function airInstall(info,offset){
 airStop()
 air={info,until:info.end+offset,answers:{},page:-1,career:s}
 airTimer=setInterval(airTick,250)
 airTick()
}
function airBlocked(){
 if(!airLeft())return false
 airOpen()
 return true
}
function airProgramme(){
 const cup=air.info.cup
 const pair=cup?[cup.a,cup.b]:fixture()
 const [a,b]=pair||[]
 const teams=pair?titleOf(a)+' — '+titleOf(b):'Свободный тур'
 const own=pair&&pair.includes(s.id)
 const buzz=own?interest(a,b,cup?.stage||''):null
 const label=cup?.note||L[league(s.id)]+' · тур '+(s.week+1)
 const form=mine().form.slice(-5).join(' · ')||'Начало сезона'
 const injured=mine().players.filter(p=>p.inj>0).length
 const key=best(mine()).find(p=>!p.inj)?.n
 const context=buzz?[label,buzz.level+' · '+buzz.heat+'/100',...buzz.reasons,'Прогноз посещаемости — '+buzz.crowd.toLocaleString('ru-RU')].join(' · '):label
 const tired=mine().players.filter(p=>!p.inj&&p.fit<75).length
 const doctor=tired?'Врач рекомендует снизить нагрузку. Усталых игроков — '+tired+'.':'Врач не видит признаков переутомления у здоровых игроков.'
 const rival=own?titleOf(a===s.id?b:a):'соперник'
 const quote=air.quote?'На пресс-конференции вы сказали «'+air.quote+'». ':''
 const high=buzz?.heat>=60
 const press=high?['Пресс-конференция','Трибуны ждут победы. Что обещаете перед матчем?',context,
   [['Будем играть на победу','В прессе обсуждают смелое обещание владельца.'],['Снимем давление с игроков','Журналисты отметили спокойный настрой клуба.']]]:
   s.week%2&&key?['Пресс-конференция','Какую роль получит '+key+' в следующем матче?',doctor,
   [['Он один из лидеров','Журналисты ждут яркой игры лидера.'],['Состав определяет тренер','В прессе отметили самостоятельность штаба.']]]:null
 return [
  ['Превью',teams,context+' · '+doctor],
  press||['Пресс-конференция','Травмированных в клубе — '+injured+'. Как распределите нагрузку?',
    'Журналист • Форма команды за последние игры — '+form,
    [['Доверимся молодёжи','В заголовках — шанс для воспитанников академии.'],['Решение за тренером','Пресса отметила доверие владельца к штабу.']]],
  ['Фан-сектор',high?'Мы готовим большой перформанс. Чего ждёте от трибун?':'Что скажете трибунам перед игрой?',mine().name+' · доверие болельщиков '+Math.round(s.fan)+'%',
    [[own&&a===s.id?'Пусть нас услышит весь город':'Спасибо за поддержку на выездах','Фанаты подняли клубные шарфы и скандируют название команды.'],['Будем бороться до свистка','Трибуны отвечают хором «До конца!»']]],
  ['ТВ-студия',own?'Впереди '+rival+'. На что сделаете ставку?':'Как клуб готовится к следующей игре?',
    quote+(key?'В центре внимания — '+key+'. Форма клуба — '+form:'В студии обсуждают глубину состава.'),
    [['На высокий прессинг','Аналитики обсуждают риск свободных зон за спинами защитников.'],['На быстрые контратаки','В студии разбирают первый пас после перехвата.']]],
  ['Перед свистком',teams,'Проверьте состав и готовность. '+(air.info.cup?'Затем продолжится кубковая встреча.':IS_GUEST?(guestState.ready?'Ваш ход принят.':'Отправьте ход ведущему.'):'Дождитесь подтверждения ходов гостей.')]
 ]
}
function airOpen(){
 if(!air||typeof document==='undefined'||!document.body?.append)return
 if(!airDialog){
   airDialog=document.createElement('dialog')
   airDialog.style.cssText='width:min(590px,94vw);background:linear-gradient(140deg,#122e38,#101827);color:#edf5fa;border:1px solid #39636a;border-radius:18px'
   document.body.append(airDialog)
 }
 airRender()
 if(!airDialog.open)airDialog.showModal()
}
function airRender(){
 const d=airDialog
 if(!d||!air)return
 const list=airProgramme(),k=air.page,[name,title,desc,options]=list[k]
 const answer=air.answers[k]
 d.innerHTML='<div class="row"><strong style="color:#bdf66e">В ЭФИРЕ · '+name+'</strong><b data-clock></b></div><progress max="300" style="width:100%;accent-color:#bdf66e;margin:15px 0"></progress><small>'+list.map((p,i)=>i===k?'<b style="color:#bdf66e">'+p[0]+'</b>':p[0]).join('　')+'</small><h2>'+escapeText(title)+'</h2><p>'+escapeText(desc)+'</p><div data-options class="row wrap"></div><button style="margin-top:16px" data-close>Вернуться в клуб</button>'
 const box=d.querySelector('[data-options]')
 if(answer!=null)box.textContent=options[answer].join(' · ')
 else options?.forEach(([text],i)=>{
   const b=document.createElement('button');b.textContent=text
   b.onclick=()=>{if(air&&air.page===k&&air.answers[k]==null){air.answers[k]=i;if(k===1)air.quote=text;airRender()}}
   box.append(b)
 })
 d.querySelector('[data-close]').onclick=()=>d.close()
 airPaint()
}
function airPaint(){
 if(!airDialog)return
 airDialog.querySelector('[data-clock]').textContent=airClock(airLeft())
 airDialog.querySelector('progress').value=300-airLeft()
}
function airTick(){
 if(!air)return
 if(s!==air.career||(!IS_GUEST&&!session24)){airStop();return}
 const t=airLeft()
 if(!t){
   const cup=air.info.cup
   airStop()
   toast('00:00 · Перерыв завершён')
   if(IS_GUEST)return
   if(cup&&roundFlow){
     const b=D.querySelector?.('[data-cup-start]')
     if(b)b.disabled=false
     if(airAuto&&!isSimPaused())continueFixtures(b)
   }else if(s.second?.autoAdvance&&getReadinessSummary().allReady&&!isSimPaused())runAutoAdvanceRound()
   return
 }
 const k=Math.floor((300-Math.min(t,300))/60)
 if(typeof document==='undefined'||!document.body?.append){air.page=k;return}
 if(!airBar){
   airBar=document.createElement('button')
   airBar.style.cssText='position:fixed;bottom:12px;right:12px;z-index:9999;background:#bdf66e;color:#0b2026;box-shadow:0 4px 18px #0006;max-width:94vw;font-variant-numeric:tabular-nums'
   airBar.onclick=airOpen
 }
 const parent=D.open?D:document.body
 if(airBar.parentNode!==parent)parent.append(airBar)
 if(k!==air.page){
   air.page=k
   air.label=airProgramme()[k][0]
   if(airDialog?.open)airRender()
   else if(!D.open&&k===0)airOpen()
   else toast(air.label+' · открыть эфир')
 }
 const text='● '+air.label+'　'+airClock(t)
 if(airBar.textContent!==text)airBar.textContent=text
 airPaint()
}
