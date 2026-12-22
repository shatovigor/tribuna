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
 const price=home?ticket:(a===s.second?.id?s.second.move?.ticket??s.second.ticket:24)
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
function advance(){drainRound(playRound())}
function finish(){drainRound(finishSeason())}
function nextRound(){
 if(typeof isSimPaused==='function'&&isSimPaused()){toast('Симуляция остановлена ('+(s.simControl?.pausedBy||'Пауза')+') — возобновите для продолжения');return}
 const h2h=typeof detectHeadToHeadMatch==='function'?detectHeadToHeadMatch():null
 if(h2h&&typeof isH2HConfirmed==='function'&&!isH2HConfirmed(h2h)){showHeadToHeadPreview(h2h);return}
 if(pending||roundFlow||D.open)return
 if(!s.done&&s.second&&!s.second.ready&&s.second.mode!=='ai'){
   if(['net','shared'].includes(s.second.mode))return openRoom()
   return localTurn()
 }
 if(s.done){advance();return}
 if(!fixture()){beginFixtures();return}
 const [a,b]=fixture()
 modal('Превью матча',matchBrief(a,b)+'<div id="practiceModal">'+practice()+'</div><div class="row wrap">'+btn('Вернуться','D.close()')+'<button class="primary" onclick="startFixture(this,event)">Сыграть матч →</button></div>')
 D.scrollTop=0
}
function startFixture(button,event){
 if(button.disabled||event.detail>1||roundFlow)return
 button.disabled=true;D.close()
 if(s.auto&&!s.plan&&opponent()&&hosted&&aiCfg.ready){askPlan(true);return}
 beginFixtures()
}
function beginFixtures(){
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
 if(button&&(button.disabled||event?.detail>1))return
 if(button){button.disabled=true;D.oncancel=null;if(D.open)D.close()}
 if(!roundFlow)return
 while(roundFlow){
   let step
   try{step=roundFlow.next()}catch(e){roundFlow=null;liveFromRoundFlow=false;throw e}
   if(step.done)break
   const val=step.value
   if(val&&typeof val==='object'&&val.kind==='live'){
     if(!s.done&&s.last&&s.autoLive!==false){
       liveFromRoundFlow=true
       liveMatch(true)
       return
     }
     continue
   }
   const html=typeof val==='string'?val:val.html
   const noteTxt=(typeof val==='object'&&val.note)?val.note:'Кубковый матч • отдельный матч после тура'
   const btnTxt=(typeof val==='object'&&val.button)?val.button:'Сыграть кубковый матч →'
   D.onclose=null
   D.innerHTML=html+'<div class="row"><small>'+escapeText(noteTxt)+'</small><button class="primary" onclick="continueFixtures(this,event)">'+escapeText(btnTxt)+'</button></div>'
   D.oncancel=e=>e.preventDefault()
   if(!D.open)D.showModal()
   D.scrollTop=0
   return
 }
 roundFlow=null
 liveFromRoundFlow=false
 saveCareer()
 if(session24)openRoom(false)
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
