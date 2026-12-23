function potential35(r,base,bonus){
 const quality=clip((base-78)*.3+bonus*.35+(jobScore(s,'acad',1)-70)/12,0,5)
 const q=Math.random(),elite=.012+quality*.006
 const raw=q<elite?90+Math.floor(Math.random()*6):q<.15+quality*.015?83+Math.floor(Math.random()*7):Math.floor(65+quality+Math.random()*13)
 return clip(Math.max(r+2+Math.floor(Math.random()*5),raw),r,95)
}
function juniors35(){
 const o=office35()
 if(o.j?.year!==s.year){
   if(o.j)o.champs=o.j.series.map(t=>[t.age,rank35(t)[0].id,o.j.year])
   const ids=[s.id,...shuffle(teams(league(s.id)).map(c=>c.i).filter(i=>i!==s.id)).slice(0,7)]
   const series=[18,21].map(age=>{
     const ring=ids.slice(),games=[]
     for(let k=0;k<7;k++){
       games.push(ring.slice(0,4).map((x,i)=>k%2?[ring[7-i],x]:[x,ring[7-i]]))
       ring.splice(1,0,ring.pop())
     }
     return {age,teams:ids.map(id=>({id,p:0,f:0,a:0,pts:0})),games:games.concat(games.map(g=>g.map(([a,b])=>[b,a]))),round:0,stats:{}}
   })
   o.j={year:s.year,series}
 }
 return o.j.series
}
function rank35(t){return [...t.teams].sort((x,y)=>y.pts-x.pts||(y.f-y.a)-(x.f-x.a)||y.f-x.f||x.id-y.id)}
function juniorSquad35(id,age){
 const c=team(id)
 return (id===s.id?s.youth:[]).concat(c.players.filter(p=>!p.loan&&fresh(p)>70&&!(s.last?.ratings||[]).some(t=>t.some(v=>v.uid===p.uid&&v.mins>0))&&p.r<74)).filter(p=>!p.inj&&p.age<=age&&(age===18||p.age>18)).sort((a,b)=>b.r-a.r).slice(0,11)
}
function youthWeek35(history=false){
 for(const t of juniors35()){
   const goal=Math.min(14,Math.floor(s.week*14/rounds(s.id)))
   if(t.round>=goal||t.last===s.week||t.round>=14)continue
   // Older careers join in progress. Simulate historical results without awarding retroactive XP.
   while(t.round<goal){
    const current=!history&&t.round===goal-1&&Math.ceil(goal*rounds(s.id)/14)===s.week
    const game=t.games[t.round++]
    for(const g of game){
     const [a,b]=g,home=a===s.id,own=home||b===s.id
     const sides=[a,b].map(id=>juniorSquad35(id,t.age))
     const power=sides.map((teamList,i)=>(teamList.reduce((z,p)=>z+p.r,0)+(11-teamList.length)*(46+(rates[g[i]]-55)*.38+(t.age-18)*1.8))/11)
     const scores=[0,1].map(i=>Array.from({length:7},()=>Math.random()<clip(.18+(i?0:.03)+(power[i]-power[1-i])*.008,.055,.49)).filter(Boolean).length)
     g.push(...scores)
     for(const i of [0,1]){
       const r=t.teams.find(x=>x.id===g[i]),x=scores[i],y=scores[1-i]
       r.p++;r.f+=x;r.a+=y;r.pts+=x>y?3:x===y?1:0
     }
     if(own&&current){
       const line=sides[home?0:1]
       const scorers=[]
       for(const p of line){
        const st=t.stats[p.uid]??={n:p.n,min:0,g:0}
        st.min+=90;p.playXP=(p.playXP||0)+6
        if(!s.youth.includes(p))p.fit=clip(fresh(p)-3,40,100)
       }
       for(let k=0;k<scores[home?0:1];k++){
         const p=pick([...line.filter(p=>p.p!=='в'),...Array(11-line.length).fill(null),null])
         if(p){t.stats[p.uid].g++;p.playXP+=2;scorers.push(p.n)}
       }
       send35('Академия','Тренер U'+t.age,'U'+t.age+' · тур '+t.round+' из 14',team(a).name+' '+scores.join(' : ')+' '+team(b).name+'\nПо 90 минут — '+(line.map(p=>p.n).join(', ')||'резерв школы')+'.\nГолы воспитанников и резерва — '+(scorers.join(', ')||'нет')+'.',21,date34(s.week,6))
     }
    }
    if(!history&&t.round===14)send35('Академия','Анна Лебедева','Итоги первенства U'+t.age,'Чемпион — '+team(rank35(t)[0].id).name+'. Наше место — '+(rank35(t).findIndex(x=>x.id===s.id)+1)+'.',21,date34(s.week,6))
   }
   t.last=s.week
 }
}
function youthPage35(){
 const series=juniors35()
 return (office35().champs||[]).map(([age,id,year])=>row('Чемпион U'+age+' · '+year,club(id))).join('')+'<p>Региональные первенства · 8 клубов, два круга. U18 — до 18 лет включительно, U21 — от 19 до 21 года. Свободные места занимает резерв школы. За 90 минут игрок получает 6 опыта, за гол ещё 2.</p>'+grid(...series.map(t=>box('U'+t.age+' · '+t.round+' / 14',tbl('Клуб|И|Мячи|О',rank35(t).map(r=>'<tr class="'+(r.id===s.id?'green':'')+'"><td>'+club(r.id)+'</td><td>'+r.p+'</td><td>'+r.f+'–'+r.a+'</td><td>'+r.pts+'</td></tr>').join(''))+'<details><summary>Матчи клуба</summary>'+t.games.map((g,i)=>{const [a,b,x,y]=g.find(v=>v.slice(0,2).includes(s.id));return row(date34(Math.ceil((i+1)*rounds(s.id)/14),6)+' · '+team(a).name+' — '+team(b).name,x==null?'—':x+':'+y)}).join('')+'</details><h3>Практика</h3>'+ (Object.values(t.stats).map(p=>row(E35(p.n),p.min+' мин · '+p.g+' гол.')).join('')||'Нет матчей с участием игроков клуба.'))))
}
function academy35(){
 return box('Академия · '+s.youth.length,btn('День просмотра','openYouthTrialDay()')+' '+btn('Первенства U18 и U21','go(21)')+' '+btn('Руководитель',"openNpc('staff','staff:acad')")+s.youth.map((y,i)=>row('<b>'+E35(y.n)+'</b><small>'+y.age+' лет · '+y.p.toUpperCase()+' · '+y.r+' / '+potentialText(y)+'</small>',scoutControl(y)+btn('В основу','promoteYouth('+i+')'))).join(''))
}
function loans35(){
 return box('Центр аренды',loanRegister().replace('<details>','<details open>')+btn('Поиск усиления','go(3)'))+box('Кандидаты на игровую практику',getSurplusPlayers().filter(p=>canSell(mine(),p)).map(p=>row(E35(p.n)+' · '+p.age+' лет',btn('Профиль','playerModal('+s.id+','+p.uid+')')+btn('Предложить аренду','offer35('+p.uid+')'))).join('')||'Нет лишних игроков доступных позиций.')
}
function offer35(uid){
 const p=mine().players.find(x=>x.uid===uid)
 if(!p)return
 modal('Аренда · '+E35(p.n),'<p>До конца сезона. Доход клуба '+fmt(Math.max(.2,Math.round(price(p)*12)/100))+'. Выберите клуб для оформления аренды.</p>'+teams(league(s.id)).filter(c=>c.i!==s.id).map(c=>row(club(c.i),btn('Оформить','D.close();loanOutPlayer('+uid+','+c.i+')'))).join(''))
}
