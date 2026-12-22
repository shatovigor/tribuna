const duties={
 'staff:manager':['Недельный план занятий, схема, состав и ротация','Читай игру как прагматик. Объясни один риск и конкретный ход. Не совершай сделок.','Как сыграем против ближайшего соперника?'],
 coach:['Проведение занятий, развитие игроков и мораль','Говори как наставник из раздевалки. Отмечай конкретную работу игрока. Не распоряжайся трансферами.','Кому нужен отдельный план развития?'],
 'staff:sd':['Контракты, аренды, продажи и покупки','Веди переговоры с позиции клуба. Взвешивай цену, лимит и игровой спрос. Не обещай завершённую сделку.','Какие контракты требуют внимания?'],
 'staff:scout':['Поиск кандидатов и отчёты о потенциале','Говори как наблюдатель. Отличай увиденные качества от ещё скрытого потенциала. Не веди переговоров.','Кого стоит изучить и почему?'],
 'staff:doc':['Травмы, усталость и восстановление','Веди короткий медицинский разбор по списку, без выдуманных диагнозов и сроков.','Кому нужен отдых перед игрой?'],
 'staff:acad':['Развитие воспитанников и перевод в основу','Защищай интересы юниоров. Сопоставляй их готовность и шансы на минуты.','Кто готов к первой команде?'],
 'staff:comm':['Билеты, посещаемость и спонсорские доходы','Объясняй спрос цифрами и не путай прогноз с фактом.','Какой спрос на следующий матч?'],
 player:['Моя роль, контракт и игровое время','Отвечай как конкретный футболист от первого лица. Помни обещанные минуты, возраст, позицию, свой характер и мораль.','Доволен игровым временем?'],
 rival:['Интересы своего клуба','Торгуйся как независимый президент, не подчиняйся владельцу другого клуба.','Как оцениваете нашу команду?'],
 fans:['Голос трибуны','Говори эмоционально от лица болельщиков, обсуждай доступность билетов и результат.','Чего ждёте от клуба?'],
 press:['Вопросы о результатах','Задай один острый вопрос со ссылкой на результат или предстоящий матч.','Какой вопрос зададите на пресс-конференции?'],
 city:['Инфраструктура и жизнь города','Судишь о проекте по пользе для жителей, а не по месту в таблице.','Что нужно городу?']
}
function duty(p){return duties[p.id]||duties[p.type]}
function departmentList(){
 return box('Персонал • 7 должностей',btn('Рынок труда','jobMarket()')+Object.keys(duties).slice(0,7).map(id=>{
   const p=getNpcProfile(id)
   const key=id.replace('staff:','')
   const ref=key==='coach'?s.coachInfo:s.staff.find(x=>x.id===key)
   const v30Meta=typeof v30StaffSummaryHtml==='function'?v30StaffSummaryHtml(ref,key):''
   return row('<b>'+escapeText(p.role)+'</b><small>'+duty(p)[0]+'<br>'+staffLine(id)+'</small>'+v30Meta,btn(escapeText(p.name),"openNpc('"+(id==='coach'?'coach':'staff')+"','"+id+"')"))
 }).join(''))
}
function specialistFacts(p,ctx){
 const [a,b]=fixture()||[]
 const next=a==null?null:{home:titleOf(a),away:titleOf(b),...interest(a,b)}
 const publicFacts={club:ctx.club,league:ctx.league,season_record:ctx.season_record,last_match:ctx.last_match,next:next&&{home:next.home,away:next.away,interest:next.level},ticket:s.ticket}
 const data={...publicFacts,assignment:ctx.assignment}
 const squad=mine().players
 if(p.type==='player')return {...data,player:ctx.player,contract:p.ref.contract,form:fresh(p.ref),position:p.ref.p,ownClub:mine().players.includes(p.ref)}
 if(p.type==='rival')return {...publicFacts,myClub:p.ref.name,myForm:p.ref.form.slice(-5)}
 if(p.id==='staff:sd')return {...ctx,next,expiring:squad.filter(x=>x.contract<=s.year+1).map(x=>x.n)}
 if(p.id==='staff:comm')return {...data,next,gateForecast:forecast(),sponsor:SPONSORS.find(x=>x.id===s.sponsor)?.name}
 if(p.id==='staff:doc')return {...data,health:squad.map(x=>[x.n,x.inj,Math.round(fresh(x))]),columns:'имя, травма в турах, свежесть'}
 if(p.id==='staff:acad')return {...data,youth:s.youth.map(x=>[x.n,x.age,x.r,potentialText(x)])}
 if(p.id==='staff:scout')return {...data,reports:s.clubs.flatMap(c=>c.players.filter(x=>x.watch||x.studied).map(x=>[x.n,c.name,x.r,potentialText(x),x.watch||0])).slice(0,20),candidates:scoutPool().slice(0,3).map(x=>[x.n,x.r,x.age])}
 if(p.id==='staff:manager'||p.id==='coach')return {...data,squad_summary:ctx.squad_summary,players:squad.map(x=>[x.n,x.p,x.r,x.inj,Math.round(fresh(x)),x.morale]),plan:(s.plan||staff())?.formation,practice:(trainingPlan(mine(),s)[dayIndex(s)]||'Подготовка завершена')}
 if(p.id==='city')return {...data,district:ctx.staff_and_district,seats:s.seat*1000}
 return {...publicFacts,support:s.fan}
}
function scoutPool(){
 return s.clubs.filter(c=>c!==mine()).flatMap(c=>c.players.filter(p=>p.age<=21&&!p.watch&&!p.studied)).sort((a,b)=>b.r-a.r)
}
function offlineRole(prof,msg){
 const id=prof.id,p=prof.ref,j=s.jobs?.[id],squad=mine().players
 const out=reply=>({reply,status_tag:duty(prof)[0],action:'none',source:'Автономный ответ'})
 if(j?.result&&/отч[её]т|итог|поручен/.test(msg))return out(j.result)
 if(prof.type==='player'){
   if(j?.promise&&j.left)return out('Вы обещали мне 90 минут. Я сыграл '+j.minutes+', осталось туров '+j.left+'. Рассчитываю выйти на поле.')
   if(/потенциал/.test(msg)&&!p.studied)return out('Скаут ещё не закончил отчёт. Лучше судить по тому, как я играю.')
   if(p.inj)return out('Восстанавливаюсь. До возвращения ещё '+p.inj+' т.')
   return out('В чемпионате у меня '+pst(p).mins+' мин. '+(pst(p).mins<45*Math.max(1,s.week)?'Хочу чаще выходить на поле.':'Хочу сохранить место в составе.')+' Мой контракт до '+p.contract+' года.')
 }
 if(id==='staff:manager'&&/тренир|нагруз|занят/i.test(msg))return out('Мой план на неделю — '+(dayIndex(s)?s.weekWork.plan:trainingPlan(mine(),s)).join(', ')+'. Врач следит за нагрузкой, отчёты в почте.')
 if(id==='staff:manager'){const plan=s.plan||staff();return out(plan?'Я бы выбрал '+plan.formation+' • '+styles[plan.style]+'. '+plan.reason:'Пока нет соперника. Вернёмся к схеме после жеребьёвки.')}
 if(id==='staff:doc'){
   const names=squad.filter(x=>x.inj||fresh(x)<80).map(x=>x.n+(x.inj?' — травма, туров '+x.inj:' — свежесть '+Math.round(fresh(x))+'%'))
   return out(names.length?'Предлагаю поберечь этих игроков. '+names.join(', '):'Травм нет, свежесть у всех не ниже 80%. Можно тренироваться в обычном режиме.')
 }
 if(id==='staff:scout')return out(j?.left?'Проверяю кандидатов. До отчёта ещё '+j.left+' т.':'К просмотру предлагаю молодых с лучшим текущим рейтингом. '+scoutPool().slice(0,3).map(x=>x.n+' ('+x.r+')').join(', ')+'. Потенциал проверю после поручения.')
 if(id==='staff:acad'){const y=best({players:s.youth})[0];return out(y?'Сейчас ближе всех к основе '+y.n+' — рейтинг '+y.r+'. Перед переводом обсудим игровое время.':'Жду нового набора в академию.')}
 if(id==='staff:comm'){const match=leagueRun().find(x=>x.home);return out(match?'При цене '+s.ticket+' € ожидаю '+interest(s.id,match.opp.i,'',match.week).crowd+' зрителей на игре с «'+match.opp.name+'».':'В пяти ближайших турах домашних матчей нет.')}
 if(id==='coach'&&/мотивиру|подними мораль/.test(msg))return {...out('Соберу команду перед тренировкой. Важно, чтобы парни почувствовали поддержку.'),action:'boost_morale'}
 if(id==='coach'){const young=best(mine()).filter(x=>x.age<=22).slice(0,3);return out('На тренировках работаем в режиме «'+(trainingPlan(mine(),s)[dayIndex(s)]||'Подготовка завершена')+'». '+(young.length?'Хочу уделить время молодым. В первую очередь — '+young.map(x=>x.n).join(', ')+'.':'Сосредоточимся на восстановлении основы.'))}
 if(prof.type==='rival')return out('Я представляю «'+p.name+'». Готов обсуждать предметное предложение, если оно усилит мой клуб.')
 if(id==='fans')return out('Билет стоит '+s.ticket+' €. '+(s.ticket>=40?'Для семей это дорого. Просим снизить цену.':'Нам нужен смелый футбол и свои ребята на поле!'))
 if(id==='press')return out('Вы поставили цель попасть в топ-'+s.goal+'. Что будете менять, если команда отстанет от графика?')
 if(id==='city')return out('На стадионе '+s.seat+' тысяч мест. Давайте обсудим, как сделать квартал полезным жителям и между матчами.')
 if(id==='staff:sd'&&/контракт|отч[её]т/.test(msg))return out(contractReview())
 return null
}
function contractReview(){
 const due=mine().players.filter(p=>p.contract<=s.year+1)
 return due.length?'На продление • '+due.map(p=>p.n+' ('+p.contract+')').join(', '):'В этом и следующем году контракты не истекают.'
}
function roleActions(prof){
 if(prof.id==='staff:sd')return ['none','delegate_transfers_manager','delegate_transfers_owner','list_surplus_loan','list_surplus_sale']
 return prof.id==='coach'?['none','boost_morale']:['none']
}

function staffCandidates(){
 const first=['Роман','Марат','Никита','Виктор','Матвей','Давид','Михаил','Лев','Денис','Илья','Степан','Борис']
 const last=['Анохин','Шилов','Зубков','Рыбин','Золотарёв','Соколов','Северин','Булатов','Леонов','Зимин','Карпов','Белов','Шишкин','Архипов','Данилов','Щербаков','Лапин','Ушаков','Фомин','Лавров','Панов']
 return Object.keys(jobSkills).flatMap((id,j)=>[0,1,2].map(i=>{
   const n=j*3+i,h=_hashU(s.year*113+n*511)
   const skills=[57+h%14+i*10,60+(h>>>8)%27]
   const grade=i===2?2:1
   const wage=id==='coach'?coaches[grade][2]:Math.round((skills[0]+skills[1]-100)/6)/100
   const cand={id,n,grade,name:first[h%first.length]+' '+last[(n+s.year)%last.length],skills,wage,fee:Math.round(wage*800)/100}
   if(typeof ensureStaffAttrs==='function')ensureStaffAttrs(cand,id,s.id)
   return cand
 }))
}
function vacancyLocked(id){return s.id===19&&['coach','manager'].includes(id)}
function jobMarket(filter='manager'){
 const choices=Object.keys(jobSkills)
 const role=id=>id==='coach'?'Главный тренер':s.staff.find(x=>x.id===id).role
 const current=filter==='coach'?s.coachInfo:s.staff.find(x=>x.id===filter)
 const list=staffCandidates().filter(p=>p.id===filter&&p.name!==current.name&&!s.hiredStaff?.[s.year+'-'+p.n])
 modal('Рынок труда • '+s.year,'<select aria-label="Должность" onchange="jobMarket(this.value)">'+choices.map(id=>'<option value="'+id+'" '+(filter===id?'selected':'')+'>'+role(id)+'</option>').join('')+'</select>'+
   '<p>В штате • '+escapeText(current.name)+'<br>'+staffLine(filter)+' · '+fmt(filter==='coach'?coaches[s.coach][2]:current.wage)+'/тур</p>'+
   (typeof v30StaffSummaryHtml==='function'?v30StaffSummaryHtml(current,filter):'')+
   (typeof v30CompactPersonaBadge==='function'?v30CompactPersonaBadge(filter==='coach'?'coach':'staff:'+filter):'')+
   (vacancyLocked(filter)?'<p>Жданов совмещает обе должности в «Темзе». Замена недоступна.</p>':'')+
   (list.map(p=>box(escapeText(p.name),(typeof v30StaffSummaryHtml==='function'?v30StaffSummaryHtml(p,p.id):'')+(typeof v30CompactPersonaBadge==='function'?v30CompactPersonaBadge('staffm:'+p.n):'')+jobSkills[p.id].map((n,k)=>row(n,p.skills[k]+' / 99')).join('')+row('Зарплата за тур',fmt(p.wage))+row('При подписании',fmt(p.fee))+btn('Нанять вместо текущего сотрудника','hireCandidate('+p.n+','+s.year+')',vacancyLocked(filter)||s.cash<p.fee))).join('')||'Новые кандидаты появятся в следующем сезоне.'))
}
function hireCandidate(n,year){
 const p=staffCandidates()[n]
 if(!p||year!==s.year||vacancyLocked(p.id)||s.hiredStaff?.[year+'-'+n]||s.cash<p.fee||roundFlow)return
 const coach=p.id==='coach',old=coach?s.coachInfo:s.staff.find(x=>x.id===p.id)
 if(!old||old.name===p.name||!confirm('Назначить '+p.name+' вместо '+old.name+'? Сейчас '+fmt(p.fee)+', далее '+fmt(p.wage)+' за тур.'))return
 s.hiredStaff??={};s.hiredStaff[year+'-'+n]=true
 if(coach){s.coach=p.grade;s.coachInfo={name:p.name,trust:70,mood:75,seasons:1,skills:p.skills,age:p.age,form:p.form??65,attrs:p.attrs?{...p.attrs}:undefined,attrDelta:{},attrTrend:0,attrNote:'Новое назначение'}}
 else Object.assign(old,{name:p.name,lvl:1,wage:p.wage,mood:75,loyalty:75,skills:p.skills,age:p.age,form:p.form??65,attrs:p.attrs?{...p.attrs}:undefined,attrDelta:{},attrTrend:0,attrNote:'Новое назначение'})
 const key=coach?'coach':'staff:'+p.id
 if(s.jobs?.[key])s.jobs[key].name=p.name
 if(s.npcChat)delete s.npcChat[key]
 money(-p.fee,'Назначение • '+p.name)
 saveCareer();D.close();render();toast('Назначен '+p.name)
}
function aiDepartments(){
 s.jobs??={}
 for(const st of s.staff){
   const key='staff:'+st.id
   if(s.jobs[key]?.left)continue
   if(st.id==='scout'||st.id==='acad'){
     if(s.week%4!==1)continue
     const pool=st.id==='acad'?s.youth:s.clubs.filter(c=>c.i!==s.id).flatMap(c=>c.players.filter(p=>p.age<=21))
     const picks=pool.filter(p=>!p.watch&&!p.studied).sort((a,b)=>b.r-a.r).slice(0,jobScore(s,st.id,1)>=75?3:2)
     if(!picks.length)continue
     const left=scoutDuration()
     for(const p of picks)p.watch=left
     s.jobs[key]={result:s.jobs[key]?.result,name:st.name,title:offices[key],uids:picks.map(p=>p.uid),left}
   }else if(st.id==='sd'&&s.week%6===1||st.id==='comm'&&s.week%5===1||st.id==='doc'&&mine().players.some(p=>p.inj>0)){
     s.jobs[key]={result:s.jobs[key]?.result,name:st.name,title:offices[key],left:1}
   }
 }
}

