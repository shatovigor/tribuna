function shirt(i){return i===0?20:i===19?35:i+1}
function shirtName(p,ci){return (ci===19&&p.uid>=1900&&p.uid<1934?'№'+shirt(p.uid-1900)+' ':'')+escapeText(p.n)}
function potentialText(p){return p.studied?String(p.pot):'Скрыт'}
function scoutDuration(){
  const facScout=typeof v25FacilityLevel==='function'?Math.max(0,v25FacilityLevel('scout')-1):0
  const scoutAttrBonus=typeof staffAttr==='function'&&((staffAttr(s,'scout','judgeAbility')+staffAttr(s,'scout','judgePotential'))/2>=82)?1:0
  return Math.max(1,3-districtEffects().scout-((s.staff.find(x=>x.id==='scout')?.lvl||1)-1)-Math.floor(facScout/2)-(jobScore(s,"scout")>=84||scoutAttrBonus?1:0))
}
function scoutControl(p){
 if(p.studied)return '<span class="badge-acad" style="background:#133d2c;border:1px solid #2d8a62;color:#7ef2ba">Изучен</span> <small class="green">Потенциал '+p.pot+'</small>'
 if(p.watch)return '<span class="badge-acad" style="background:#3a2a12;border:1px solid #b59452;color:#ffda88">Изучается • осталось '+p.watch+' т.</span>'
 return '<button class="mini-btn" type="button" onclick="orderStudy('+p.uid+',this)">Изучить · туров '+scoutDuration()+'</button>'
}
function orderStudy(uid,button){
 if(button&&(button.disabled||!button.isConnected))return
 const p=s.youth.find(x=>x.uid===uid)||trialPool.find(x=>!x.signed&&x.y.uid===uid)?.y||s.clubs.find(c=>c.players.some(x=>x.uid===uid))?.players.find(x=>x.uid===uid)
 if(!p)return
 if(p.studied){if(button)button.disabled=true;return toast('Игрок уже изучен · потенциал '+p.pot)}
 if(p.watch){if(button){button.disabled=true;button.textContent='Изучается • осталось '+p.watch+' т.'};return toast('Уже изучается · осталось '+p.watch+' т. (дубль не создан)')}
 p.watch=scoutDuration()
 if(button)button.disabled=true
 saveCareer()
 if(button)button.textContent='Изучается • осталось '+p.watch+' т.'
 const panel=document.getElementById('scoutOverview')
 if(panel&&(page===2||page===3)){
   const expanded=panel.querySelector('details')?.open
   panel.innerHTML=staffOverview(page===3)
   if(expanded)panel.querySelector('details').open=true
 }
 if(page===2||page===3)refreshCompare()
 if(menuSaveOK)toast('Изучается · '+p.n+' · осталось '+p.watch+' т.')
 else if(button)button.textContent+=' · Не сохранено!'
}
function attr(p,i){
 const offsets=p.p==='в'?[2,1,-2,0,-6,-1]:p.p==='з'?[-22,-6,-3,2,3,0]:p.p==='п'?[-6,2,0,-2,-9,1]:[3,-5,2,-5,-23,-3]
 const jitter=((Math.imul(p.uid+31,i*721+353)>>>3)%9)-4
 return clip(Math.round(p.r+offsets[i]+jitter+(p.training?.[i]||0)),1,99)
}
function devPanel(p){
 if(typeof v30PlayerAttrsPanel==='function')return v30PlayerAttrsPanel(p)
 const labels=p.p==='в'?['Реакция','Позиция','Игра на выходах','Прыжок','Пас','Ловля']:['Удар','Пас','Скорость','Сила','Отбор','Выносливость']
 const diff=p.r-(p.seasonBase??p.r)
 const stage=p.age<=22?'Рост (молодёжь)':p.age<=29?'Пик карьеры':'Ветеран'
 const hist=(p.career&&p.career.length)?('<div style="margin-top:8px"><small><b>История карьеры по сезонам:</b></small>'+
   tbl('Сезон|Клуб|И|Г|А|Оц.|Рейт.',p.career.slice(-6).reverse().map(h=>'<tr><td>'+h.season+'</td><td>'+escapeText(h.club)+'</td><td>'+h.apps+'</td><td>'+h.goals+'</td><td>'+h.assists+'</td><td>'+h.avgRating+'</td><td><b>'+h.ovr+'</b></td></tr>').join(''))+'</div>'):''
 const valTrend=(p.valHistory&&p.valHistory.length>1)?'<small>Динамика цены: '+p.valHistory.slice(-4).map(v=>v.season+': '+fmt(v.val)).join(' → ')+'</small>':''
 return '<section class="devPanel"><div class="row wrap"><b>Текущие характеристики</b><span class="badge-acad">'+stage+'</span>'+scoutControl(p)+'</div><div class="devGrid">'+labels.concat(skillNames).map((n,i)=>'<div><div class="row"><small>'+n+'</small><b>'+(i<6?attr(p,i):mental(p,i-6))+'</b></div><meter min="0" max="99" value="'+(i<6?attr(p,i):mental(p,i-6))+'"></meter></div>').join('')+'</div><div class="row wrap"><small>Рейтинг за сезон '+(diff>0?'+':'')+diff+'</small><small>Тренировочный цикл '+Math.floor((p.xp||0)/10)+'%</small></div>'+valTrend+hist+'<small>Рост зависит от возраста (16–22 активный рост, 23–29 пик, 30+ плавный спад с учётом позиции), практики, оценок, морали и уровня тренировочной базы.</small></section>'
}
function progressRound(){
 const facilities=districtEffects().growth
 const baseLvl=typeof v25FacilityLevel==='function'?v25FacilityLevel('base'):1
 const loadBonus=0
 function processPlayer(p,own,junior=false,profile=null){
   if(p.watch>0&&--p.watch===0){p.studied=true;note('Отчёт скаута • '+p.n+' · рейтинг '+p.r+' · потенциал '+p.pot)}
   if(!own&&!p.playXP&&!junior&&p.age>24)return
   p.seasonBase??=p.r
   const play=p.playXP||0
   delete p.playXP
   if(p.inj>0||p.age>31)return
   // Realistic age curve: 16-22 high growth, 23-29 prime micro-growth, 30-31 minimal
   const speed=p.age<=19?1.22:p.age<=22?1.0:p.age<=25?.78:p.age<=29?.34:.12
   const moraleMult=clip(((p.morale??76)-50)/50+0.55,0.7,1.25)
   const facBonus=own?(Math.min(15,facilities*2)+(baseLvl-1)*6+loadBonus):0
   const mentoring=junior?jobScore(s,'acad'):profile?jobScore(profile,'coach'):70
   const skill=clip(.67+mental(p,3)*.003+mentoring*.0018,.75,1.13)
   const room=Math.max(0,p.pot-p.r)
   if(!room||p.r-p.seasonBase>=growthLimit(p)){p.xp=0;return}
   const taper=room<3?.76:1
   p.xp=(p.xp||0)+Math.round(skill*taper*speed*moraleMult*((junior?54:7)+play+facBonus))
   if(p.xp<1000)return
   p.xp-=1000
   ++p.r
   if(p.attrs&&typeof V30_POS_WEIGHTS!=='undefined'){const _w=V30_POS_WEIGHTS[p.p]||V30_POS_WEIGHTS['п'];for(const _k in _w)_v30NudgePlayerAttr(p,_k,0.9)}
   if(p.focus&&p.focus!=='all'){
     const slot=({pass:p.p==='в'?4:1,att:0,def:p.p==='в'?1:4,phys:p.p==='в'?3:5})[p.focus]
     if(slot!=null){p.training??={};p.training[slot]=Math.min(5,(p.training[slot]||0)+1)}
   }
   if(own)note('Развитие • '+p.n+' · '+(p.r-1)+' → '+p.r)
 }
 for(const c of s.clubs){const o=squadOwner(c.i);for(const p of c.players){processPlayer(p,c===mine(),false,o);if(typeof updatePlayerAttributesRound==='function')updatePlayerAttributesRound(p,c,o,{junior:false})}}
 for(const y of s.youth){processPlayer(y,true,true);if(typeof updatePlayerAttributesRound==='function')updatePlayerAttributesRound(y,mine(),s,{junior:true})}
 for(const t of trialPool)if(!t.signed)processPlayer(t.y,false,false)
 if(typeof fmProgressRound==='function')fmProgressRound()
}
