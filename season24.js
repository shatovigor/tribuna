function leagueRun(limit=5){
 return s.draw[league(s.id)].slice(s.week,s.week+limit).map((round,i)=>{
   const pair=round.find(p=>p[0]===s.id||p[1]===s.id)
   const home=pair?.[0]===s.id
   return {week:s.week+i+1,home,opp:pair?team(pair[home?1:0]):null}
 })
}
const loads=['Обычная','Восстановление','Интенсивная']
const skillNames=['Решения','Самообладание','Дисциплина','Обучаемость','Стойкость']
function mental(p,k){
 return clip(Math.round(50+_hashU((p.uid??0)*113+k*719+59)%41+(p.mind?.[k]||0)),1,99)
}
const jobSkills={manager:['Тактика','Планирование'],coach:['Обучение','Мотивация'],doc:['Профилактика','Восстановление'],acad:['Наставничество','Отбор'],sd:['Переговоры','Оценка сделок'],scout:['Наблюдение','Анализ'],comm:['Маркетинг','Работа с трибунами']}
function jobScore(profile,id,k=0){
 const person=id==='coach'?profile?.coachInfo:profile?.staff?.find(x=>x.id===id)
 let name=(person?.name||'Штаб '+(profile?.id??0))+id
 let seed=0
 for(let i=0;i<name.length;i++)seed=Math.imul(seed,31)+name.charCodeAt(i)|0
 return clip(Math.round((person?.skills?.[k]??(58+_hashU(seed+k*71)%26))+((person?.lvl||1)-1)*4+((person?.mood??75)-75)*.09+((person?.loyalty??person?.trust??75)-75)*.06),1,99)
}
function staffLine(id){
 const key=id.replace('staff:','')
 return jobSkills[key].map((n,i)=>n+' '+jobScore(s,key,i)).join(' · ')
}
function temzaStart(r,age){
 return Math.max(53,r-clip((23-age)*3,0,17))
}
function seedProspects(){
 for(const p of team(19).players){
   ensurePlayerV2(p,19)
   p.r=temzaStart(p.r,p.age)
   delete p.attrs;delete p.style;if(typeof ensurePlayerAttrs==='function')ensurePlayerAttrs(p,19)
 }
 s.v11=true
}
function growthLimit(p){return p.age<=19?5:p.age<=22?4:p.age<=25?3:p.age<=28?2:1}
function squadOwner(id){
 return id===s.id?s:s.owners?.find(o=>o.id===id)||(s.second?.id===id?s.second:null)
}
function dayKey(){return s.year+'-'+s.week}
function dayIndex(o){return o?.weekWork?.key===dayKey()?o.weekWork.day:0}
function trainingPlan(c,o){
 const next=s.draw?.[league(c.i)]?.[s.week]?.find(p=>p[0]===c.i||p[1]===c.i)
 const opp=next?team(next[0]===c.i?next[1]:next[0]):null
 const tired=c.players.filter(p=>fresh(p)<80||p.inj>0).length
 const careful=tired>=Math.max(2,Math.round(10-jobScore(o,'manager',1)/12))
 const tactic=opp&&power(opp)>power(c)+1?'Быстрый выход из обороны':'Позиционная атака'
 return ['Восстановление','Пас и движение',careful?'Облегчённая работа':'Физподготовка',tactic,'Стандарты','Предматчевая разминка',next?'Активация перед игрой':'Индивидуальная работа']
}
function trainOne(c,o,plan,mail,ix=dayIndex(o)){
 if(ix>=7)return
 const topic=plan[ix],doc=jobScore(o,'doc'),coach=jobScore(o,'coach')
 const after=[],rest=[],rehab=[]
 let points=0,top=null,lead=-1
 for(const p of c.players){
   if(p.inj>0){rehab.push(p.n);continue}
   if(ix===0&&p.age<=22)p.focus=({в:'phys',з:'def',п:'pass',н:'att'})[p.p]
   const light=!!o?.fm?.medical?.light?.[p.uid]||fresh(p)<65+doc*.16
   const delta=light?4:[5,-1,topic==='Физподготовка'?-4:1,-1,0,1,0][ix]
   const base=light?1:[1,4,5,5,4,2,1][ix]
   const gain=Math.round(base*(.62+coach/200+mental(p,3)/500))
   if(light)rest.push(p.n)
   p.fit=clip(fresh(p)+delta,40,100)
   if(typeof updatePlayerAttributesDaily==='function')updatePlayerAttributesDaily(p,c,o,topic,{light})
   if(p.age<=31&&p.r<p.pot){
     p.playXP=(p.playXP||0)+gain;points+=gain
     if(gain>lead){lead=gain;top=p.n}
   }
   after.push(fresh(p))
 }
 if(!o)return
 o.weekWork={key:dayKey(),day:ix+1,plan}
 if(!mail)return
 const manager=o.staff?.find(x=>x.id==='manager')?.name||'Менеджер'
 const date=date34(s.week+1,ix+1)+' · Тур '+(s.week+1)
 const text=['На поле — '+after.length+'. Средняя свежесть — '+(after.length?Math.round(after.reduce((a,b)=>a+b,0)/after.length):0)+'%.',
   top?'Опыт развития за занятие — '+points+'. В числе лучших — '+top+' (+'+lead+').':'Индивидуальная работа без прироста опыта.',
   rest.length?'Врач снизил нагрузку для '+rest.join(', ')+'.':'Ограничений нагрузки нет.',
   rehab.length?'Реабилитация — '+rehab.join(', ')+'.':'В лазарете никого.',
   ix<6?'Завтра — '+plan[ix+1]+'.':'Недельный план выполнен.'].join(' ')
 daily32(c,o,ix,topic,rest,rehab)
 if(o===s)send35('Занятия',manager,topic,text,2,date)
 o.trainingMail??=[]
 o.trainingMail.unshift({date,manager,topic,text,read:false})
 o.trainingMail.length=Math.min(56,o.trainingMail.length)
}
function trainDay(event){
 if(!IS_GUEST&&!(event?.detail>1))return tick34(true)
 if(event?.detail>1||s.done||roundFlow||dayIndex(s)>=7||IS_GUEST&&guestState.ready)return
 const plan=dayIndex(s)?s.weekWork.plan:trainingPlan(mine(),s)
 trainOne(mine(),s,plan,true)
 saveCareer();render()
 toast('Новое письмо • '+s.trainingMail[0].topic)
}
function applyLoad(){
 settleLoanLists()
 for(const c of s.clubs){
   const o=squadOwner(c.i)
   if(!o&&s.activeLeagues&&!activeLeague(league(c.i))){
     // Без ежедневных расчётов неигровых лиг. Рост по-прежнему ограничен потенциалом.
     for(const p of c.players){
       if(p.inj>0){p.inj--;continue}
       p.fit=Math.min(100,fresh(p)+4)
       if(p.age<=31&&p.r<p.pot)p.playXP=(p.playXP||0)+Math.round(16+mental(p,3)/10)
       if(p.age<=23&&p.r<p.pot&&typeof updatePlayerAttributesDaily==='function'){
         const topic=['Физподготовка','Пас и движение','Позиционная атака','Стандарты'][(s.week+p.uid)%4]
         updatePlayerAttributesDaily(p,c,null,topic,{intensity:4})
       }
     }
     continue
   }
   if(o&&dayIndex(o)>=7)continue
   const plan=dayIndex(o)?o.weekWork.plan:trainingPlan(c,o)
   for(let d=o?dayIndex(o):s.workKey34===dayKey()?s.workDay34:0;d<7;d++)trainOne(c,o,plan,!!o,d)
 }
 s.load=0
}
function trainingLink(){return btn('Письма · '+unread34(),'go(16)')}
function trainingInbox(){go(16)}
function practice(){
 const i=dayIndex(s),plan=i?s.weekWork.plan:trainingPlan(mine(),s)
 const name=s.staff.find(x=>x.id==='manager')?.name||'Менеджер'
 return '<b>'+escapeText(name)+'</b><small> · План менеджера</small>'+plan.map((t,k)=>row((k<i?'✓ ':'')+'День '+(k+1),k===i?'<b class="green">'+t+'</b>':t)).join('')+
   '<div class="row wrap">'+(!D.open&&i<7&&!s.done?'<button onclick="trainDay(event)">Провести день</button>':'')+(!D.open?trainingLink():'')+'</div><small>Среда — кубки, пятница — подготовка, воскресенье — чемпионат.</small>'
}

function weekDesk(){
 if(s.done)return ''
 const powerNow=power(mine())
 return grid(box('Календарь лиги',leagueRun().map(({week,home,opp})=>{
   if(!opp)return row('Тур '+week,'Свободный тур')
   const delta=Math.round(power(opp)-powerNow)
   return '<div class="fixture24"><small>'+week+' · '+(home?'Дома':'Выезд')+'</small>'+club(opp.i)+'<b class="'+(delta>0?'red':'green')+'">'+(delta>0?'+':'')+delta+'</b></div>'
 }).join('')+'<small>Разница в силе составов. Плюс означает, что соперник сильнее.</small>'),
 box('Подготовка к туру '+(s.week+1),'<div id="practice">'+practice()+'</div>')+box('Касса',cashHint()+btn('Прогноз по турам →','go(6)')))
}
function forecast(ticket=s.ticket){
 const sp=SPONSORS.find(x=>x.id===s.sponsor)
 const factor=1+((s.staff?.find(x=>x.id==='comm')?.lvl||1)-1)*.1
 const base=(.42+(league(s.id)===1?.33:.12)+(sp?.perRound||0)+districtEffects().income)*factor-cost()
 let balance=s.cash
 return leagueRun().map(({week,home,opp})=>{
   const gate=home?interest(s.id,opp.i,'',week,ticket).gate:0
   const change=opp?base+gate:0
   balance+=change
   return {week,gate,change,balance}
 })
}
function cashHint(){
 const projection=forecast(),risk=projection.find(x=>x.balance<0)
 if(!projection.length)return row('Конец сезона',fmt(s.cash))
 return row('После тура '+projection.at(-1).week,fmt(projection.at(-1).balance))+(risk?'<p class="red">Риск дефицита в туре '+risk.week+'</p>':'')
}
function cashTable(ticket){
 return '<div class="overflow24">'+tbl('Тур|Билеты|За тур|Касса',forecast(ticket).map(x=>'<tr><td>'+x.week+'</td><td>'+fmt(x.gate)+'</td><td>'+fmt(x.change)+'</td><td class="'+(x.balance<0?'red':'green')+'">'+fmt(x.balance)+'</td></tr>').join(''))+'</div>'
}
function cashPanel(){
 if(s.done)return ''
 const prices=[...new Set([s.ticket,16,24,32,40,48])]
 return box('Прогноз кассы • до пяти туров',row('Пробная цена билета','<select onchange="document.getElementById(\'cashTable\').innerHTML=cashTable(+this.value)">'+prices.map(v=>'<option value="'+v+'">'+v+' €'+(v===s.ticket?' · сейчас':'')+'</option>').join('')+'</select>')+'<div id="cashTable">'+cashTable(s.ticket)+'</div><p class="mini">Расчёт при текущем доверии и расходах. Без трансферов, премий, событий и взносов. Пробная цена действует только в прогнозе.</p>'+btn('Изменить цену в управлении →','go(1)'))
}
function bonusFor(sp){
 return sp.bonus*Math.max(0,rounds(s.id)-s.week)/rounds(s.id)
}
function sponsorAward(place){
 return (s.sponsor===2&&place<=4)||(s.sponsor===3&&s.gradApps?.length>=2)?s.bonus:0
}
function sponsorPanel(){
 return box('Генеральный спонсор',SPONSORS.filter(sp=>!s.sponsor||s.sponsor===sp.id).map(sp=>{
  const bonus=s.sponsor?s.bonus:bonusFor(sp)
  return '<div class="brow"><div><b>'+sp.name+'</b><small>'+sp.desc+'</small><small>База за тур • '+fmt(sp.perRound)+(bonus?'　Премия • '+fmt(bonus):'')+'</small></div>'+(s.sponsor?'<b class="green">Подписан</b>':btn('Подписать','pickSponsor('+sp.id+')',s.done))+'</div>'
 }).join('')+(s.sponsor===3?row('Воспитанники в чемпионате',s.gradApps.length+' из 2'):'')+(s.done?row('Начисленная премия',s.paidAward==null?'Нет данных':fmt(s.paidAward)):'<small>Премия уменьшается пропорционально числу уже сыгранных туров при подписании.</small>'))
}
function watchLabel(uid){return s.shortlist.includes(uid)?'★ Убрать из сравнения':'+ Сравнить'}
function toggleWatch(uid,button){
 const index=s.shortlist.indexOf(uid)
 if(index>=0)s.shortlist.splice(index,1)
 else if(s.shortlist.length<8)s.shortlist.push(uid)
 else return alert('В сравнении уже 8 игроков. Уберите одного из списка в разделе «Трансферы».')
 saveCareer()
 if(button)button.textContent=watchLabel(uid)
 refreshCompare()
}
function refreshCompare(){
 const node=document.getElementById('compare24')
 if(node)node.innerHTML=compareList()
}
function compareList(){
 if(!s.shortlist.length)return '<small>Нажмите «+ Сравнить» в профиле игрока. Можно выбрать до восьми футболистов из своего и других клубов.</small>'
 const picked=new Map()
 for(const c of s.clubs)for(const p of c.players)if(s.shortlist.includes(p.uid))picked.set(p.uid,{p,c})
 return '<div class="overflow24">'+tbl('Футболист|Лет|Сила|Свежесть|Потенциал|Цена|ЗП / тур|',s.shortlist.map(uid=>{
   const found=picked.get(uid)
   const remove=btn('Убрать','toggleWatch('+uid+')')
   if(!found)return '<tr><td colspan="7">Игрок покинул лигу</td><td>'+remove+'</td></tr>'
   const {p,c}=found
   return '<tr><td>'+btn(escapeText(p.n),'playerModal('+c.i+','+uid+')')+'<small>'+p.p.toUpperCase()+' · '+escapeText(c.name)+'</small></td><td>'+p.age+'</td><td><strong>'+p.r+'</strong></td><td>'+Math.round(fresh(p))+'%</td><td>'+(p.watch?'Ещё '+p.watch+' т.':potentialText(p))+'</td><td>'+fmt(price(p))+'</td><td>'+Math.round(wage(p)*1000)+' тыс. €</td><td>'+remove+'</td></tr>'
 }).join(''))+'</div>'
}
function squadTools(buy){
 const expiring=mine().players.filter(p=>p.contract<=s.year+1).sort((a,b)=>a.contract-b.contract)
 return box('Сравнение игроков','<div id="compare24">'+compareList()+'</div>')+(buy||!expiring.length?'':box('Контракты до '+(s.year+1)+' года','<details><summary>Требуют внимания • '+expiring.length+'</summary>'+expiring.map(p=>row(btn(escapeText(p.n),'playerModal('+s.id+','+p.uid+')'),'до '+p.contract+' г. · '+Math.round(wage(p)*1000)+' тыс. €/тур')).join('')+'</details>'))
}
