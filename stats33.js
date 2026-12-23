// Statistical records are saved once per completed fixture. Rows reference the season's UID directory.
let pending33=null
function protocol33(a,b,sides,meta,weather,g,c,rows){
 const [u,v]=sides,extra=sides.map(t=>[t.corners,t.fouls,t.passes||0,t.passOk||0,t.tackles||0,t.interceptions||0,t.saves,t.bigChances||0,t.subs,Math.round(t.xg*100),t.plan.formation,t.plan.style])
 return {a,b,x:u.score,y:v.score,r:s.week+1,p:'',weather,g,c,week33:Math.min(s.week+1,rounds(s.id)),day34:meta?.stage?3:7,rows:pack33(rows),extra,
 st:[u.shots,v.shots,u.sot,v.sot,Math.round(u.xg*10),Math.round(v.xg*10),Math.round(100*u.ball/Math.max(1,u.ball+v.ball)),_v30StadiumInfo(a,meta?.crowd||0).crowd]}
}
function take33(cup,a,b,scA,scB,asA,asB){
 const m=pending33;pending33=null
 if(!m||m.a!==a||m.b!==b)throw Error('Не совпадает протокол '+cup.title)
 for(const [i,,name,,assist] of m.g){
   const club=titleOf(i?b:a)
   recordCupStat(cup,{name,club});(i?scB:scA).push(name);(i?asB:asA).push(assist)
   if(assist)recordCupStat(cup,{name:assist,club},true)
 }
 return m
}
function draw33(pots){
 const groups=pots[0].map(x=>[x])
 for(const pot of pots.slice(1)){
   const order=shuffle(pot.slice())
   function place(i){
     if(i===8)return true
     for(const g of groups){
       if(g.length!==pots.indexOf(pot)||g.some(x=>league(x)===league(order[i])))continue
       g.push(order[i]);if(place(i+1))return true;g.pop()
     }
     return false
   }
   if(!place(0))groups.forEach((g,j)=>g.push(order[j]))
 }
 return groups
}
function calendar33(groups){
 return [[0,1,2,3],[3,0,1,2],[0,2,3,1],[2,0,1,3],[1,0,3,2],[0,3,2,1]].map(([i,j,k,l])=>groups.flatMap(g=>[[g[i],g[j]],[g[k],g[l]]]))
}
function standings33(c){return c.pools33.map(g=>groupRank(c.table.filter(t=>g.includes(t.id))))}
function resolve33(c,rates){
 const pools=standings33(c),ko=c.knockout
 ko.top8=pools.map(g=>g[0].id)
 ko.eliminated=pools.flatMap(g=>g.slice(2).map(x=>x.id))
 const shift=1+Math.floor(Math.random()*7)
 ko.r16=pools.map((g,j)=>({seeded:g[0].id,unseeded:pools[(j+shift)%8][1].id}))
 ko.phase='r16'
 s.euroCoef??={}
 pools.forEach(g=>g.forEach((t,i)=>{
   s.euroCoef[t.id]=Math.round(((s.euroCoef[t.id]||0)+t.points*.5+(i<2?3:0))*10)/10
   if(t.id===s.id&&i<2)money(rates.r16,'ЛЧ • выход в 1/8 финала')
 }))
 const pairs=ko.r16.map(o=>titleOf(o.unseeded)+' — '+titleOf(o.seeded)).join(' · ')
 ko.drawLog.push({stage:'1/8 финала',pairs})
 pushWorldNews('Лига чемпионов • 1/8 финала. '+pairs,'intl')
}
function table33(head,rows){
 return '<div style="overflow:auto;max-width:100%">'+tbl(head,rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join(''))+'</div>'
}
function groups33(c){
 return '<p>8 групп по 4 клуба. Каждый играет дома и в гостях. При равенстве очков учитываются разница мячей, затем забитые голы. Первые два места выходят в 1/8. До финала играют два матча без правила выездного гола. При равной сумме — пенальти. Финал один.</p>'+
 standings33(c).map((g,i)=>'<h3>Группа '+('ABCDEFGH'[i])+'</h3>'+table33('Клуб|И|В|Н|П|Мячи|О',g.map((t,j)=>['<span class="'+(j<2?'green':'')+'">'+escapeText(titleOf(t.id))+'</span>',t.n,t.w,t.d,t.l,t.gf+'–'+t.ga,'<b>'+t.points+'</b>']))).join('')+
 c.knockout.drawLog.map(x=>'<p>'+escapeText(x.stage+' · '+x.pairs)+'</p>').join('')
}
const name33=uid=>s.tournLog?.people?.[uid]?.[0]||'№ '+uid
function profile33(uid){
 const club=s.clubs.find(c=>c.players.some(p=>p.uid===uid))
 if(club)playerModal(club.i,uid)
 else modal(name33(uid),bio33(uid))
}
const link33=uid=>'<button class="mini-btn" onclick="profile33('+Number(uid)+')">'+escapeText(name33(uid))+'</button>'
const pct33=(x,y)=>y?Math.round(100*x/y)+'%':'—'
function extra33(m,bar){
 if(!m.rows)return ''
 const [a,b]=m.extra,star=rowsFor33(m).flat().sort((x,y)=>y[12]-x[12])[0]
 return ['Угловые','Нарушения','Передачи','Точные передачи','Отборы','Перехваты','Сейвы','Явные моменты','Замены'].map((n,j)=>bar(n,a[j],b[j],a[j],b[j])).join('')+
 bar('Точность паса',a[3]/(a[2]||1),b[3]/(b[2]||1),pct33(a[3],a[2]),pct33(b[3],b[2]))+
 '<p>'+escapeText(m.weather+(m.tie||''))+'</p><h3>Игрок матча · '+link33(star[0])+' '+(star[12]/10).toFixed(1)+'</h3>'+
 rowsFor33(m).map((r,i)=>'<h3>'+escapeText(titleOf(i?m.b:m.a)+' · '+m.extra[i][10]+' · '+m.extra[i][11])+'</h3>'+
 table33('Игрок|Мин|Оценка|Г|П|xG|Уд|Створ|Ключ. пас|Отбор|Сейв|ЖК|КК',r.slice().sort((x,y)=>x[13]-y[13]).map(p=>[link33(p[0])+(p[13]?' ↑'+p[13]+'′':''),p[1],(p[12]/10).toFixed(1),p[2],p[3],(p[4]/100).toFixed(2),...p.slice(5,12)]))).join('')
}
function comps33(){
 const t=ensureTournLog()
 return [...L.flatMap((name,j)=>activeLeague(j)||t.league[j]?[{name,key:'l'+j,list:t.league[j]||[],lg:j}]:[]),...(s.cups||[]).map(c=>({name:c.title,key:'c'+c.id,list:t.cup[c.id]||[],cup:c}))]
}
function aggregate33(list,only=null,selected=undefined){
 const map=new Map()
 for(const m of list){
   if(!m.rows)continue
   let best=null,bestSide=null
   for(let i=0;i<2;i++)for(const p of rowsFor33(m)[i]){
     if(!best||p[12]>best[12]){best=p;bestSide=i?m.b:m.a}
     const id=p[0]
     if((selected!==undefined&&(i?m.b:m.a)!==selected)||(only!==null&&only!==id))continue
     if(!map.has(id))map.set(id,{id,n:0,starts:0,star:0,cs:0,clubs:new Set(),v:Array(13).fill(0)})
     const a=map.get(id);a.n++;a.starts+=+(p[13]===0);a.clubs.add(i?m.b:m.a)
     for(let j=1;j<=12;j++)a.v[j]+=p[j]||0
     if(p[1]>=60&&!(i?m.x:m.y))a.cs++
   }
   if(best&&(selected===undefined||selected===bestSide)&&map.has(best[0]))map.get(best[0]).star++
 }
 return [...map.values()].map(o=>({...o,avg:o.v[12]/(10*o.n),ga:o.v[2]+o.v[3],per:90*(o.v[2]+o.v[3])/o.v[1]}))
}
function bio33(uid){
 const comps=comps33(),all=[],recent=[],rows=[]
 comps.forEach((c,idx)=>{
   const matches=c.list.filter((m,j)=>{
     const p=rowsFor33(m)?.flat().find(v=>v[0]===uid)
     if(!p)return false
     recent.push([m.week33||Number(m.r)||0,reportBtn33(idx,j,m),p[1],p[2],p[3],(p[12]/10).toFixed(1)])
     return true
   })
   if(matches.length){all.push(...matches);rows.push([c.name,aggregate33(matches,uid)[0]])}
 })
 if(!all.length)return '<p class="mini">Подробная статистика появится после первого матча с протоколом.</p>'
 const o=aggregate33(all,uid)[0];rows.unshift(['Все турниры',o])
 return '<h3>Сезон '+s.year+' • '+o.ga+' результативных действий</h3>'+
 table33('Турнир|И|Старт|Мин|Г|П|Г+П / 90|xG|Оценка|MVP',rows.map(([label,t])=>[escapeText(label),t.n,t.starts,...t.v.slice(1,4),t.per.toFixed(2),(t.v[4]/100).toFixed(2),t.avg.toFixed(2),t.star]))+
 table33('Уд|В створ|Точность|Реализация|Ключ. пас|Отбор|Сейв|ЖК|КК|Г − xG',[[o.v[5],o.v[6],pct33(o.v[6],o.v[5]),pct33(o.v[2],o.v[5]),...o.v.slice(7,12),(o.v[2]-o.v[4]/100).toFixed(2)]])+
 '<h3>Последние матчи</h3>'+table33('Неделя|Протокол|Мин|Г|П|Оценка',recent.reverse().sort((a,b)=>b[0]-a[0]).slice(0,10))
}
function awards33(comp,people){
 const fields=[
 ['Золотая бутса',p=>p.v[2],'голов'],['Лучший ассистент',p=>p.v[3],'передач'],
 ['Лучший игрок',p=>p.avg,'балла'],['Лучший молодой игрок',p=>p.avg,'балла',p=>s.tournLog.people[p.id][2]<=21],
 ['Лучший вратарь',p=>p.cs,'сухих матчей',p=>s.tournLog.people[p.id][1]==='в'],
 ['Лучший защитник',p=>p.avg,'балла',p=>s.tournLog.people[p.id][1]==='з'],
 ['Лучший полузащитник',p=>p.avg,'балла',p=>s.tournLog.people[p.id][1]==='п'],
 ['Лучший нападающий',p=>p.avg,'балла',p=>s.tournLog.people[p.id][1]==='н'],
 ['Созидатель',p=>p.v[7],'ключевых передач'],['Лидер по отборам',p=>p.v[8],'отборов'],['Игрок матча',p=>p.star,'раз']]
 const floor=Math.max(60,Math.floor(people.reduce((a,p)=>Math.max(a,p.v[1]),0)/3))
 return fields.flatMap(([name,val,unit,filter])=>{
   const top=people.filter(p=>(!filter||filter(p))&&val(p)>0&&(unit!=='балла'||p.v[1]>=floor)).sort((a,b)=>val(b)-val(a)||b.avg-a.avg||a.v[1]-b.v[1]||a.id-b.id).slice(0,3)
   return top.length?[[name,top.map(p=>[name33(p.id),[...p.clubs].map(titleOf).join(' / '),+val(p).toFixed(2)+' '+unit,p.id])]]:[]
 })
}
function book33(){
 return comps33().filter(c=>c.list.length).map(c=>{
   const t=aggregate33(c.list),w=c.cup?c.cup.win:table(c.lg)[0]?.name
   const awards=awards33(c,t)
   if(!t.length&&c.cup)for(const [k,n] of [['scorers','Бомбардиры'],['assists','Ассистенты']]){
     const top=Object.entries(c.cup.stats[k]||{}).sort((a,b)=>b[1]-a[1]).slice(0,3)
     if(top.length)awards.push([n,top.map(([name,num])=>[name,'',num])])
   }
   return {key:c.key,name:c.name,champ:w,matches:c.list.length,goals:c.list.reduce((a,m)=>a+m.x+m.y,0),awards}
 })
}
let filter33='',side33='all',order33='ga',min33=0,club33='all',season33='',prize33='',pos33='',limit33=30
function reportBtn33(idx,j,m){
 return '<button class="mini-btn" onclick="open33('+idx+','+j+')">'+escapeText(titleOf(m.a))+' <b>'+m.x+' : '+m.y+'</b> '+escapeText(titleOf(m.b))+'</button>'
}
function open33(idx,j){
 const c=comps33()[idx];if(c?.list[j])modal('Протокол • '+c.name,v30MatchReportHtml(c.list[j],c.name))
}
function pick33(label,variable,val,options,extra=''){
 return '<label style="display:grid;gap:4px;max-width:100%"><small>'+label+'</small><select style="max-width:100%" onchange="'+variable+'=this.value;limit33=30;'+extra+'render()">'+options.map(([id,text])=>'<option value="'+escapeText(String(id))+'" '+(String(id)===String(val)?'selected':'')+'>'+escapeText(String(text))+'</option>').join('')+'</select></label>'
}
function honors33(){
 const years=(s.history33||s.past||[]).filter(y=>y.book33?.length)
 const active=comps33().filter(c=>c.list.length)
 const year=years.find(y=>String(y.year)===season33)
 const choices=year?year.book33:active
 const c=choices.find(o=>o.key===prize33)||choices.find(o=>o.lg===league(s.id))||choices[0]
 if(!c)return box('Награды','После первых матчей появятся претенденты на награды.')
 const sealed=year||s.done||c.cup?.done
 const playerList=year?null:aggregate33(c.list)
 const awards=year?c.awards:awards33(c,playerList)
 if(!year&&!awards.length&&c.cup)for(const [k,n] of [['scorers','Бомбардиры'],['assists','Ассистенты']]){
   const top=Object.entries(c.cup.stats?.[k]||{}).sort((a,b)=>b[1]-a[1]).slice(0,3)
   if(top.length)awards.push([n,top.map(([name,num])=>[name,'',num])])
 }
 const winner=year?c.champ:c.cup?.win||(s.done&&c.lg!=null?table(c.lg)[0].name:'')
 return box('Зал славы','<div class="row wrap">'+pick33('Сезон','season33',year?.year||'',[['',s.year+' • текущий'],...years.filter(x=>x.year!==s.year).map(y=>[y.year,y.year+'/'+(y.year+1)])])+pick33('Соревнование','prize33',c.key,choices.map(t=>[t.key,t.name]))+'</div>'+
 '<h2>'+(winner?'🏆 '+escapeText(winner):'Претенденты')+'</h2><p>'+(sealed?'Итоги':'Предварительные результаты')+' · '+(year?c.matches:c.list.length)+' матчей · '+(year?c.goals:c.list.reduce((a,m)=>a+m.x+m.y,0))+' голов</p>'+
 '<p class="mini">Для наград по оценке нужно сыграть минимум треть минут лидера по игровому времени, но не менее 60 минут. При равенстве учитываются средняя оценка и меньшее число минут.</p>'+
 (awards.length?awards.map(([title,rows])=>'<h3>'+escapeText(title)+'</h3>'+table33('Место|Игрок|Клуб|Результат',rows.map(([n,club,v,id],i)=>[['🥇','🥈','🥉'][i],!year&&id!=null?link33(id):escapeText(n),escapeText(club),escapeText(String(v))]))).join(''):'<p>Полных протоколов пока нет. Для упрощённых турниров бомбардиры доступны в разделе турниров.</p>'))
}
function hub33(){
 const comps=comps33(),c=comps.find(t=>t.key===filter33)||comps.find(t=>t.lg===league(s.id))||comps[0]
 const idx=comps.indexOf(c)
 const clubs=[...new Set(c.list.flatMap(m=>[m.a,m.b]))].sort((a,b)=>titleOf(a).localeCompare(titleOf(b),'ru'))
 const selected=clubs.find(x=>String(x)===club33)
 const games=c.list.map((m,j)=>({m,j})).filter(({m})=>selected===undefined||(side33!=='away'&&m.a===selected)||(side33!=='home'&&m.b===selected))
 const list=games.map(x=>x.m)
 const orders=[['ga','Гол + пас'],['g','Голы'],['a','Голевые передачи'],['per','Г + П за 90 мин'],['avg','Оценка'],['mins','Минуты'],['xg','xG'],['kp','Ключевые пасы'],['tk','Отборы'],['sv','Сейвы'],['star','Игрок матча'],['cards','Карточки']]
 const score=p=>({g:p.v[2],a:p.v[3],ga:p.ga,per:p.per,avg:p.avg,mins:p.v[1],xg:p.v[4],kp:p.v[7],tk:p.v[8],sv:p.v[9],star:p.star,cards:p.v[10]+p.v[11]})[order33]
 const players=aggregate33(list,null,selected).filter(p=>p.v[1]>=+min33&&(!pos33||s.tournLog.people[p.id][1]===pos33)).sort((a,b)=>score(b)-score(a)||b.avg-a.avg||b.v[1]-a.v[1])
 const f=(label,v,val,opts,more)=>pick33(label,v,val,opts,more)
 const controls='<div class="row wrap" style="gap:10px">'+f('Соревнование','filter33',c.key,comps.map(t=>[t.key,t.name]),"club33='all';side33='all';")+
 f('Клуб','club33',selected??'all',[['all','Все клубы'],...clubs.map(id=>[id,titleOf(id)])])+
 (selected===undefined?'':f('Поле','side33',side33,[['all','Все игры'],['home','Дома'],['away','В гостях']]))+'</div>'
 if(!list.length)return box('Аналитика • '+s.year,controls+'<p>Пока нет матчей по выбранным условиям.</p>')
 const sum=fn=>list.reduce((t,m)=>t+fn(m),0)
 const goals=sum(m=>m.x+m.y),attendance=sum(m=>m.st[7]),draws=sum(m=>+(m.x===m.y)),home=sum(m=>+(m.x>m.y))
 const summary=table33('Игры|Голы|За матч|Победы хозяев|Ничьи|Победы гостей|Средняя посещаемость',[[list.length,goals,(goals/list.length).toFixed(2),home,draws,list.length-home-draws,Math.round(attendance/list.length).toLocaleString('ru-RU')]])
 const teams=new Map()
 for(const m of list)for(const i of [0,1]){
   const id=i?m.b:m.a,g=i?m.y:m.x,h=i?m.x:m.y
   if(selected!==undefined&&id!==selected)continue
   if(!teams.has(id))teams.set(id,{id,n:0,w:0,d:0,l:0,g:0,h:0,x:0,y:0,shots:0,sot:0,cs:0,ball:0,yc:0,rc:0})
   const t=teams.get(id);t.n++;t[g>h?'w':g<h?'l':'d']++;t.g+=g;t.h+=h;t.cs+=+(h===0)
   t.x+=m.extra?m.extra[i][9]/100:m.st[4+i]/10;t.y+=m.extra?m.extra[1-i][9]/100:m.st[5-i]/10
   t.shots+=m.st[i];t.sot+=m.st[i+2];t.ball+=i?100-m.st[6]:m.st[6]
   for(const card of m.c)if(card[0]===i)t[card[3]==='r'?'rc':'yc']++
 }
 const teamrows=[...teams.values()].sort((a,b)=>3*(b.w-a.w)+b.d-a.d||(b.g-b.h)-(a.g-a.h)||b.g-a.g)
 const teamview=table33('Клуб|И|В|Н|П|Мячи|Сухие|xG|xGA|Уд|Створ|Влад.|ЖК|КК',teamrows.map(t=>[escapeText(titleOf(t.id)),t.n,t.w,t.d,t.l,t.g+'–'+t.h,t.cs,t.x.toFixed(2),t.y.toFixed(2),t.shots,t.sot,Math.round(t.ball/t.n)+'%',t.yc,t.rc]))
 const playerView='<div class="row wrap">'+f('Сортировка','order33',order33,orders)+f('Позиция','pos33',pos33,[['','Все'],['в','Вратари'],['з','Защитники'],['п','Полузащитники'],['н','Нападающие']])+f('Минимум минут','min33',min33,[0,90,270,450,900,1800].map(n=>[n,n]))+'</div>'+
 (players.length?table33('Игрок|Клуб|И|Мин|Г|П|Г+П|За 90|Оценка|xG|Уд|Створ|Ключ.|Отбор|Сейв|ЖК|КК|MVP',players.slice(0,limit33).map(p=>[link33(p.id),escapeText([...p.clubs].map(titleOf).join(' / ')),p.n,...p.v.slice(1,4),p.ga,p.per.toFixed(2),p.avg.toFixed(2),(p.v[4]/100).toFixed(2),...p.v.slice(5,12),p.star])):'<p>Нет игроков с полными данными по этому фильтру.</p>')
 const more=btn('Показать ещё 30','limit33+=30;render()')
 return box('Аналитика • '+s.year,controls+summary+intervals33(list,selected)+'<p class="mini">Счёт до серии пенальти. Посещаемость моделируется игрой.'+(list.some(m=>!m.rows)?' Есть упрощённые протоколы. В рейтинге игроков учитываются только полные матчи.':'')+'</p>')+
 box('Лидеры • '+players.length,playerView+(players.length>limit33?more:''))+
 box('Команды • все выбранные матчи',teamview)+
 box('Протоколы • '+list.length,table33('Тур или стадия|Матч|Зрители',games.reverse().slice(0,limit33).map(({m,j})=>[escapeText(String(m.r)),reportBtn33(idx,j,m),m.st[7].toLocaleString('ru-RU')]))+(list.length>limit33?more:''))
}
// Fixed width base-1000 UID and 13 unsigned counters. Fall back to arrays if the schema grows.
function pack33(rows){
 if(rows.some(side=>side.some(r=>r.length!==14||r.some((x,i)=>!Number.isInteger(x)||x<0||x>=(i?50000:1000000000)))))return rows
 return rows.map(side=>side.map(([id,...v])=>String.fromCharCode(...[Math.floor(id/1000000),Math.floor(id/1000)%1000,id%1000,...v].map(n=>n+100))).join(''))
}
function rowsFor33(m){
 if(!m.rows||typeof m.rows[0]!=='string')return m.rows
 return m.rows.map(str=>{
   const rows=[]
   for(let j=0;j<str.length;j+=16){
     const r=[(str.charCodeAt(j)-100)*1000000+(str.charCodeAt(j+1)-100)*1000+str.charCodeAt(j+2)-100]
     for(let i=3;i<16;i++)r.push(str.charCodeAt(j+i)-100)
     rows.push(r)
   }
   return rows
 })
}
function historyPlayer33(p){
 const history=(p.career||[]).filter(r=>r.apps!=null)
 const prizes=(s.history33||s.past||[]).flatMap(y=>(y.book33||[]).flatMap(c=>c.awards.flatMap(([title,places])=>places[0]?.[3]===p.uid?[[y.year,escapeText(c.name),escapeText(title),escapeText(String(places[0][2]))]]:[])))
 return (history.length?'<h3>История • все клубные турниры</h3>'+table33('Сезон|Клуб|И|Мин|Г|П|Оценка|MVP',history.slice().reverse().map(h=>[h.season,escapeText(h.club),h.apps,h.minutes??'—',h.goals,h.assists,h.avgRating,h.mvp??'—'])):'')+(prizes.length?'<h3>Личные награды</h3>'+table33('Сезон|Турнир|Награда|Результат',prizes):'')
}
function intervals33(list,club){
 const bins=Array.from({length:6},()=>[0,0])
 let full=0
 for(const m of list){
   if(!m.rows)continue
   full++
   for(const [i,minute] of m.g){
     const k=club===undefined?i:+((i?m.b:m.a)!==club)
     bins[Math.min(5,Math.max(0,Math.floor((minute-1)/15)))][k]++
   }
 }
 if(!full)return ''
 const largest=Math.max(1,...bins.flat())
 const labels=club===undefined?['Хозяева','Гости']:['Забито','Пропущено']
 return '<div style="margin:14px 0"><b>Голы по минутам</b><small style="display:block;margin:6px 0;color:inherit">По полным протоколам • '+full+' игр</small><div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px">'+
 bins.map((v,i)=>'<div style="text-align:center"><div style="height:74px;display:flex;align-items:end;justify-content:center;gap:3px">'+v.map((n,j)=>'<div style="width:42%;font-size:11px">'+n+'<div style="border-radius:3px 3px 0 0;height:'+Math.round(55*n/largest)+'px;background:'+(j?'#64b5f6':'#93d638')+'"></div></div>').join('')+'</div><small style="font-size:11px">'+['1–15','16–30','31–45','46–60','61–75','76–90+'][i]+'</small></div>').join('')+
 '</div><div style="display:flex;justify-content:center;gap:18px;margin-top:8px"><small><b style="color:#93d638">●</b> '+labels[0]+'</small><small><b style="color:#64b5f6">●</b> '+labels[1]+'</small></div></div>'
}
