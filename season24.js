function leagueRun(limit=5){
 return s.draw[league(s.id)].slice(s.week,s.week+limit).map((round,i)=>{
   const pair=round.find(p=>p[0]===s.id||p[1]===s.id)
   const home=pair?.[0]===s.id
   return {week:s.week+i+1,home,opp:pair?team(pair[home?1:0]):null}
 })
}
const loads=['Обычная','Восстановление','Интенсивная']
function planLoad(i){
 if(!fixture()||s.done||!loads[i])return
 s.load=i
 saveCareer()
 for(const id of ['practiceModal','practice']){const panel=document.getElementById(id);if(panel)panel.innerHTML=practice()}
}
function applyLoad(){
 const mode=s.load
 s.load=0
 if(!mode||!fixture())return
 for(const p of mine().players){
   if(p.inj>0||(p.loan&&p.loan.to!==s.id))continue
   p.fit=clip(fresh(p)+(mode===1?8:-7),40,100)
   if(mode===2&&p.age<=30)p.playXP=(p.playXP||0)+35
 }
 note('Подготовка к туру '+(s.week+1)+' • '+loads[mode])
}
function practice(){
 const squad=mine().players.filter(p=>!p.loan||p.loan.to===s.id)
 const tired=squad.filter(p=>!p.inj&&fresh(p)<80).length
 return '<small>Свежесть ниже 80% • '+tired+'　Травмы • '+squad.filter(p=>p.inj>0).length+'</small><div class="loadRow">'+loads.map((label,i)=>'<button aria-pressed="'+((s.load||0)===i)+'" onclick="planLoad('+i+')">'+label+'</button>').join('')+'</div><p class="mini">'+['Без изменений перед матчем.','+8 к свежести здоровых игроков перед матчем, максимум 100.','−7 к свежести здоровых игроков. До 30 лет включительно получают +35 очков развития из 1000.'][s.load||0]+' После тура режим сбросится.</p>'
}
function weekDesk(){
 if(s.done)return ''
 const powerNow=power(mine())
 return grid(box('Календарь лиги',leagueRun().map(({week,home,opp})=>{
   if(!opp)return row('Тур '+week,'Свободный тур')
   const delta=Math.round(power(opp)-powerNow)
   return '<div class="fixture24"><small>'+week+' · '+(home?'Дома':'Выезд')+'</small>'+club(opp.i)+'<b class="'+(delta>0?'red':'green')+'">'+(delta>0?'+':'')+delta+'</b></div>'
 }).join('')+'<small>Разница в силе составов. Плюс означает, что соперник сильнее.</small>'),
 box('Подготовка к туру '+(s.week+1),fixture()?'<div id="practice">'+practice()+'</div>':'У команды выходной.')+box('Касса',cashHint()+btn('Прогноз по турам →','go(6)')))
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
