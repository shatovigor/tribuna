const offices={'coach':'План развития игроков до 22 лет','staff:sd':'Проверить сроки контрактов','staff:manager':'План на следующий тур','staff:scout':'Изучить трёх молодых кандидатов','staff:acad':'Оценить воспитанников','staff:doc':'Проверить здоровье состава','staff:comm':'Аудит доходов стадиона'}
function staffOverview(buy){
 let targets=s.clubs.flatMap(c=>c.players.filter(p=>p.studied||p.watch).map(p=>({p,c}))).filter(x=>buy?x.c!==mine():x.c===mine())
 let studied=targets.filter(x=>x.p.studied).length
 return box('Скаутинг · '+studied+' изучен(о)','<details open><summary>Изучается • '+(targets.length-studied)+'　 /　 Изучен • '+studied+'</summary>'+ (targets.map(({p,c})=>row(btn(escapeText(p.n),'playerModal('+c.i+','+p.uid+')')+(p.studied?' <span class="badge-acad" style="background:#133d2c;border:1px solid #2d8a62;color:#7ef2ba">Изучен</span>':' <span class="badge-acad" style="background:#3a2a12;border:1px solid #b59452;color:#ffda88">Изучается • осталось '+p.watch+' т.</span>'),p.studied?'Рейтинг '+p.r+' → пот. '+p.pot:'Осталось '+p.watch+' т.')).join('')||'<p>Откройте карточку игрока и нажмите «Изучить».</p>')+'</details>'+row('Скаут',btn('Дать поручение',"openNpc(\'staff\',\'staff:scout\')")))
}
function mandatePanel(prof){
 let player=prof.type==='player'&&mine().players.includes(prof.ref)
 let title=player?'Обещать 90 минут за 3 тура':offices[prof.id]
 if(!title)return ''
 let m=s.jobs?.[prof.id]
 return '<div class="devPanel">'+(m?.left?row(escapeText(m.title),'Осталось туров '+m.left)+(m.promise?'':btn('Отменить','cancelJob(event)')):((m?.result?'<p>'+escapeText(m.result)+'</p>':'')+btn(title,'giveJob(event)')))+'</div>'
}
function cancelJob(event){
 if(event?.detail>1)return
 const j=s.jobs?.[npcSel]
 if(!j?.left)return
 if(j.promise)return toast('Данное игроку обещание действует до конца срока')
 if(j.uids)for(const p of [...s.youth,...s.clubs.flatMap(c=>c.players)])if(j.uids.includes(p.uid)&&p.watch)delete p.watch
 delete s.jobs[npcSel];note('Снято поручение • '+j.title);render()
}
function giveJob(event){
 if(event?.detail>1)return
 const who=getNpcProfile(npcSel),id=who.id
 s.jobs??={}
 if(s.jobs[id]?.left)return toast('Поручение уже выполняется · осталось '+s.jobs[id].left+' т. (дубль не создан)')
 const p=who.ref
 const promise=who.type==='player'&&mine().players.includes(p)
 if(!promise&&!offices[id])return
 let j={title:promise?'90 минут за 3 тура':offices[id],left:promise?3:1,promise,name:who.name}
 if(promise){j.uid=p.uid;j.minutes=0}
 if(id==='staff:scout'||id==='staff:acad'){
   let pool=id==='staff:acad'?s.youth:s.clubs.filter(c=>c!==mine()).flatMap(c=>c.players.filter(p=>p.age<=21))
   let picked=pool.filter(p=>!p.watch&&!p.studied).sort((a,b)=>b.r-a.r).slice(0,3)
   if(!picked.length)return toast('Нет новых кандидатов для изучения')
   j.left=scoutDuration();j.uids=picked.map(p=>p.uid)
   for(let p of picked)p.watch=j.left
 }
 s.jobs[id]=j;send35("Отчёты",j.name,"Принято · "+j.title,"Срок выполнения — "+j.left+" т.",17)
 note(who.name+' • '+j.title+' · туров '+j.left)
 render()
}
function runJobs(){
 for(const [id,j] of Object.entries(s.jobs||{})){
   if(!j.left||--j.left)continue
   let list=mine().players,result=''
   if(j.promise){
     let p=list.find(p=>p.uid===j.uid)
     let ok=j.minutes>=90
     if(p)p.morale=clip((p.morale??76)+(ok?5:-7),20,99)
     result='Сыграно '+j.minutes+' из 90 мин. '+(!p?'Игрок покинул клуб.':ok?'Обещание выполнено. Мораль +5.':'Обещание нарушено. Мораль −7.')
   }else if(j.uids){
     result=[...s.youth,...s.clubs.flatMap(c=>c.players)].filter(p=>j.uids.includes(p.uid)).map(p=>p.n+' · '+p.r+' → '+potentialText(p)).join(', ')||'Кандидаты покинули академию.'
   }else if(id==='staff:sd')result=contractReview()
   else if(id==='staff:manager'){
     const plan=staff()
     result=plan?plan.formation+' • '+styles[plan.style]+' • '+plan.reason:'Нет ближайшей встречи.'
     if(plan&&!s.plan)s.plan=plan
   }else if(id==='coach'){
     let young=list.filter(p=>p.age<=22).sort((a,b)=>b.r-a.r).slice(0,4)
     for(let p of young)p.focus=({'в':'phys','з':'def','п':'pass','н':'att'})[p.p]
     result=young.map(p=>p.n+' · '+FOCUS_LABELS[p.focus]).join(', ')||'В составе нет игроков до 22 лет включительно.'
   }else if(id==='staff:doc'){
     result=list.filter(p=>p.inj>0||fresh(p)<75).map(p=>p.n+' · '+(p.inj?'травма, туров '+p.inj:'свежесть '+Math.round(fresh(p))+'%')).join(', ')||'Травм и выраженной усталости нет.'
   }else result='При полной трибуне до '+fmt(s.ticket*s.seat/1000)+' за домашний матч. Цена билета '+s.ticket+' €. Болельщики '+s.fan+'%.'
   j.finished=s.week;j.result=result
   report35(id,j);s.log.unshift(j.name+' • '+result);s.log.length=Math.min(s.log.length,70)
   const log=s.npcChat[id]??=[]
   log.push({role:'npc',text:result,source:'Итог поручения',week:s.week})
   s.npcChat[id]=log.slice(-20)
 }
}
