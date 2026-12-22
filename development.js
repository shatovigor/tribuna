function shirt(i){return i===0?20:i===19?35:i+1}
function shirtName(p,ci){return (ci===19&&p.uid>=1900&&p.uid<1934?'№'+shirt(p.uid-1900)+' ':'')+escapeText(p.n)}
function potentialText(p){return p.studied?String(p.pot):'Скрыт'}
function scoutDuration(){return Math.max(1,3-districtEffects().scout-((s.staff.find(x=>x.id==='scout')?.lvl||1)-1))}
function scoutControl(p){
 if(p.studied)return '<small class="green">Отчёт готов · Потенциал '+p.pot+'</small>'
 if(p.watch)return '<small>Изучение · осталось туров '+p.watch+'</small>'
 return '<button class="mini-btn" type="button" onclick="orderStudy('+p.uid+',this)">Изучить · туров '+scoutDuration()+'</button>'
}
function orderStudy(uid,button){
 if(button&&(button.disabled||!button.isConnected))return
 const p=s.youth.find(x=>x.uid===uid)||trialPool.find(x=>!x.signed&&x.y.uid===uid)?.y||s.clubs.find(c=>c.players.some(x=>x.uid===uid))?.players.find(x=>x.uid===uid)
 if(!p||p.studied||p.watch)return
 p.watch=scoutDuration()
 if(button)button.disabled=true
 saveCareer()
 if(button)button.textContent='Изучение · осталось туров '+p.watch
 const panel=document.getElementById('scoutOverview')
 if(panel&&(page===2||page===3)){
   const expanded=panel.querySelector('details')?.open
   panel.innerHTML=staffOverview(page===3)
   if(expanded)panel.querySelector('details').open=true
 }
 if(page===2||page===3)refreshCompare()
 if(menuSaveOK)toast('Скаут изучает игрока · '+p.n+' · туров '+p.watch)
 else if(button)button.textContent+=' · Не сохранено!'
}
function attr(p,i){
 const offsets=p.p==='в'?[2,1,-2,0,-6,-1]:p.p==='з'?[-22,-6,-3,2,3,0]:p.p==='п'?[-6,2,0,-2,-9,1]:[3,-5,2,-5,-23,-3]
 const jitter=((Math.imul(p.uid+31,i*721+353)>>>3)%9)-4
 return clip(Math.round(p.r+offsets[i]+jitter+(p.training?.[i]||0)),1,99)
}
function devPanel(p){
 const labels=p.p==='в'?['Реакция','Позиция','Игра на выходах','Прыжок','Пас','Ловля']:['Удар','Пас','Скорость','Сила','Отбор','Выносливость']
 const diff=p.r-(p.seasonBase??p.r)
 return '<section class="devPanel"><div class="row wrap"><b>Текущие характеристики</b>'+scoutControl(p)+'</div><div class="devGrid">'+labels.map((n,i)=>'<div><div class="row"><small>'+n+'</small><b>'+attr(p,i)+'</b></div><meter min="0" max="99" value="'+attr(p,i)+'"></meter></div>').join('')+'</div><div class="row wrap"><small>Рейтинг за сезон '+(diff>0?'+':'')+diff+'</small><small>Тренировочный цикл '+Math.floor((p.xp||0)/10)+'%</small></div><small>Рост зависит от возраста, практики, оценок и здоровья. Тренировочный цикл не гарантирует прибавку.</small></section>'
}
function progressRound(){
 const facilities=districtEffects().growth
 function processPlayer(p,own,junior=false){
   if(p.watch>0&&--p.watch===0){p.studied=true;note('Отчёт скаута • '+p.n+' · рейтинг '+p.r+' · потенциал '+p.pot)}
   if(!own&&!p.playXP&&!junior)return
   if(own)p.seasonBase??=p.r
   const play=p.playXP||0
   delete p.playXP
   if(p.inj>0||p.age>30)return
   const speed=p.age<=20?1:p.age<=23?.78:p.age<=26?.5:.28
   p.xp=(p.xp||0)+Math.round(speed*((junior?42:22)+play+(own?Math.min(15,facilities*2):0)))
   if(p.xp<1000)return
   p.xp-=1000
   if(p.r>=p.pot)return
   ++p.r
   if(p.focus&&p.focus!=='all'){
     const slot=({pass:p.p==='в'?4:1,att:0,def:p.p==='в'?1:4,phys:p.p==='в'?3:5})[p.focus]
     if(slot!=null){p.training??={};p.training[slot]=Math.min(4,(p.training[slot]||0)+1)}
   }
   if(own)note('Развитие • '+p.n+' · '+(p.r-1)+' → '+p.r)
 }
 for(const c of s.clubs)for(const p of c.players)processPlayer(p,c===mine())
 for(const y of s.youth)processPlayer(y,true,true)
 for(const t of trialPool)if(!t.signed&&t.y.watch)processPlayer(t.y,false)
}
