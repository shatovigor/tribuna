function groupRank(g){
 return g.slice().sort((a,b)=>b.points-a.points||b.gf-b.ga-a.gf+a.ga||b.gf-a.gf||titleOf(a.id).localeCompare(titleOf(b.id),'ru'))
}
function seedGroups(c){
 c.groups=Array.from({length:4},(_,i)=>c.participants.slice(i*4,i*4+4).map(id=>({id,n:0,points:0,gf:0,ga:0})))
 c.startWeek=2
}
function* champions(c,week){
 const n=c.stages.length,group=n<6,second=n===7||n===9
 const stage=group?'Группы · тур '+(n+1):n<8?'Четвертьфинал':'Полуфинал'
 const label=stage+(group?'':second?' · ответные матчи':' · первые матчи')
 const pairs=[],lines=[],winners=[]
 if(group){
   const order=[[[0,3],[1,2]],[[2,0],[3,1]],[[0,1],[2,3]]][n%3]
   for(const g of c.groups)for(const [i,j] of order)pairs.push([g[n<3?i:j].id,g[n<3?j:i].id,g])
 }else if(second){
   for(const m of c.first)pairs.push([m.b,m.a,null,m])
 }else{
   c.first=[]
   for(let i=0;i<c.active.length;i+=2)pairs.push([c.active[i],c.active[i+1]])
 }
 for(const [a,b,g,first] of pairs){
   const own=a===s.id||b===s.id
   const crowd=own?interest(a,b,stage):null
   if(own)yield {kind:'preview',html:matchBrief(a,b,stage,c.title+' · '+label)+(first?row('Первая встреча',titleOf(b)+' '+first.x+' : '+first.y+' '+titleOf(a)):''),note:c.title+' · '+label}
   else if(secondCup(a,b))yield {kind:'preview',html:secondPreview(a,b,stage,c.title+' · '+label)+(first?row('Первая встреча',titleOf(b)+' '+first.x+' : '+first.y+' '+titleOf(a)):''),note:'Второй клуб · '+c.title}
   const [x,y]=match(a,b,true,own?{title:c.title+' · '+label,stage:label,crowd:crowd.crowd,heat:crowd.heat}:null)
   secondCupResult(a,b,x,y,stage)
   let win=x===y?null:x>y?a:b,pen='',suffix=''
   if(group){
     for(const [id,f,against] of [[a,x,y],[b,y,x]]){
       const t=g.find(v=>v.id===id)
       t.n++;t.gf+=f;t.ga+=against;t.points+=f>against?3:f===against?1:0
     }
   }else if(!second)c.first.push({a,b,x,y})
   else{
     const A=x+first.y,B=y+first.x
     win=A===B?pick([a,b]):A>B?a:b
     if(A===B)pen=titleOf(win)
     winners.push(win)
     suffix=' • сумма '+A+':'+B+(pen?' • пен. '+pen:'')+' → '+titleOf(win)
   }
   c.stats.matches++;c.stats.goals+=x+y
   const scorers=[]
   for(const [side,total] of [[a,x],[b,y]])for(let i=0;i<total;i++){
     const scorer=pickCupScorer(side)
     recordCupStat(c,scorer);scorers.push(scorer.name)
     if(Math.random()<.75)recordCupStat(c,pickCupScorer(side),true)
   }
   const line=titleOf(a)+' '+x+' : '+y+' '+titleOf(b)+suffix
   lines.push(line)
   if(own){
     recordMeeting(a,b,x,y,pen)
     if(a===s.id)money(crowd.gate,'Билеты • ЛЧ • '+crowd.crowd+' зр.')
     const rec={week,stage:label,title:c.title,a:titleOf(a),b:titleOf(b),x,y,pen,win:win===s.id,scorers,crowd:crowd.crowd}
     c.stats.userMatches.push(rec);s.cupLog.unshift(rec);s.cupLog=s.cupLog.slice(0,25)
     if(win===s.id&&(group||second))money(1.8,'ЛЧ • '+label)
     note('ЛЧ • '+line)
     if(s.last&&s.last.cup){
       s.last.pen=pen
       if(pen){
         const lastM=s.last.events[s.last.events.length-1]?.m||90
         s.last.events.push({m:lastM,type:'ft',i:win===a?0:1,text:'Серия пенальти! Побеждает '+pen+'!',score:[x,y],key:true})
       }
       render();toast('ЛЧ • '+line)
       yield {kind:'live'}
     }
   }
 }
 if(n===5){
   const [A,B,C,D]=c.groups.map(groupRank)
   c.active=[A[1],B[0],C[1],D[0],B[1],A[0],D[1],C[0]].map(v=>v.id)
 }else if(second){c.active=winners;c.first=[]}
 c.stages.push(lines);c.stageNames.push(label)
 return true
}
function regulations(c){
 const text=c.groups?'Четыре группы по четыре клуба, каждый играет дома и в гостях. Победа — 3 очка, ничья — 1. При равенстве учитываются разница мячей, забитые голы, затем название клуба. Два лучших выходят в четвертьфинал. В четвертьфинале и полуфинале считаем сумму двух матчей без правила выездного гола. При равенстве — пенальти. Финал состоит из одного матча.':'Игра на вылет до одного победителя. При неполной сетке часть участников по жребию пропускает первый раунд. При ничьей победителя определяет серия пенальти. В следующем раунде проводится новая жеребьёвка.'
 return '<details class="line"><summary>Регламент • '+c.participants.length+' участников</summary><p>'+(['ucl','uel','uecl'].includes(c.id)?'В каждой из трёх европейских лиг по 16 мест. Чемпионы проходят в ЛЧ. Три дополнительные путёвки получают сильнейшие вице-чемпионы. Далее ЛЕ и ЛК получают по одной команде от каждой лиги плюс по три дополнительные путёвки для тех же лиг. В первом сезоне и для фоновых лиг используется сила составов. ':'')+text+'</p></details>'+(c.groups?c.groups.map((g,i)=>'<h3>Группа '+('ABCD'[i])+'</h3>'+tbl('Клуб|И|Мячи|О',groupRank(g).map((t,k)=>'<tr><td class="'+(k<2?'green':'')+'">'+titleOf(t.id)+'</td><td>'+t.n+'</td><td>'+t.gf+' : '+t.ga+'</td><td><b>'+t.points+'</b></td></tr>').join(''))).join(''):'')
}
function seasonAwards(l){
 const teamsByRank=table(l)
 const eligible=teamsByRank.flatMap(c=>c.players.map(p=>({p,c,st:pst(p)}))).filter(x=>x.st.mins>0)
 const minimum=Math.floor(rounds(s.id)*30)
 const awards=teamsByRank.slice(0,3).map((c,i)=>[['🥇 Чемпион','🥈 Серебро','🥉 Бронза'][i],c.name,pts(c)+' очк.'])
 function prize(name,filter,value,unit){
   const first=eligible.filter(filter).sort((a,b)=>value(b)-value(a)||a.st.mins-b.st.mins||a.p.uid-b.p.uid)[0]
   if(first)awards.push([name,first.p.n+' · '+first.c.name,value(first)+unit])
 }
 prize('Золотая бутса',t=>t.st.g>0,t=>t.st.g,' гол.')
 prize('Лучший ассистент',t=>t.st.a>0,t=>t.st.a,' асс.')
 prize('Игрок сезона',t=>t.st.mins>=minimum,t=>+t.st.avg.toFixed(2),' балла')
 prize('Лучший молодой игрок',t=>t.p.age<=21&&t.st.mins>=minimum,t=>+t.st.avg.toFixed(2),' балла')
 prize('Лучший вратарь',t=>t.p.p==='в'&&t.st.mins>=minimum,t=>+t.st.avg.toFixed(2),' балла')
 return awards
}
function ceremony(year){
 if(!year?.awards)return ''
 return '<section class="awards24"><small>'+L[league(s.id)]+' · '+year.year+'/'+(year.year+1)+'</small><h2>Награды сезона</h2>'+year.awards.map(([award,winner,value])=>row(award,'<b>'+escapeText(winner)+'</b><small>'+value+'</small>')).join('')+'<small>Оценки учитываются от '+Math.floor(rounds(s.id)*30)+' минут в лиге. Молодые игроки — до 21 года включительно. При равенстве показателей выше игрок с меньшим числом минут, затем с меньшим номером в базе.</small></section>'
}
