const duties={
 'staff:manager':['Схема, стартовый состав и ротация','Читай игру как прагматик. Объясни один риск и конкретный ход. Не совершай сделок.','Как сыграем против ближайшего соперника?'],
 coach:['Тренировки, развитие, мораль команды','Говори как наставник из раздевалки. Отмечай конкретную работу игрока. Не распоряжайся трансферами.','Кому нужен отдельный план развития?'],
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
 return box('Персонал • 7 должностей',Object.keys(duties).slice(0,7).map(id=>{
   const p=getNpcProfile(id)
   return row('<b>'+escapeText(p.role)+'</b><small>'+duty(p)[0]+'</small>',btn(escapeText(p.name),"openNpc('"+(id==='coach'?'coach':'staff')+"','"+id+"')"))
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
 if(p.id==='staff:manager'||p.id==='coach')return {...data,squad_summary:ctx.squad_summary,players:squad.map(x=>[x.n,x.p,x.r,x.inj,Math.round(fresh(x)),x.morale]),plan:(s.plan||staff())?.formation,practice:loads[s.load||0]}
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
 if(id==='staff:manager'){const plan=s.plan||staff();return out(plan?'Я бы выбрал '+plan.formation+' • '+styles[plan.style]+'. '+plan.reason:'Пока нет соперника. Вернёмся к схеме после жеребьёвки.')}
 if(id==='staff:doc'){
   const names=squad.filter(x=>x.inj||fresh(x)<80).map(x=>x.n+(x.inj?' — травма, туров '+x.inj:' — свежесть '+Math.round(fresh(x))+'%'))
   return out(names.length?'Предлагаю поберечь этих игроков. '+names.join(', '):'Травм нет, свежесть у всех не ниже 80%. Можно тренироваться в обычном режиме.')
 }
 if(id==='staff:scout')return out(j?.left?'Проверяю кандидатов. До отчёта ещё '+j.left+' т.':'К просмотру предлагаю молодых с лучшим текущим рейтингом. '+scoutPool().slice(0,3).map(x=>x.n+' ('+x.r+')').join(', ')+'. Потенциал проверю после поручения.')
 if(id==='staff:acad'){const y=best({players:s.youth})[0];return out(y?'Сейчас ближе всех к основе '+y.n+' — рейтинг '+y.r+'. Перед переводом обсудим игровое время.':'Жду нового набора в академию.')}
 if(id==='staff:comm'){const match=leagueRun().find(x=>x.home);return out(match?'При цене '+s.ticket+' € ожидаю '+interest(s.id,match.opp.i,'',match.week).crowd+' зрителей на игре с «'+match.opp.name+'».':'В пяти ближайших турах домашних матчей нет.')}
 if(id==='coach'&&/мотивиру|подними мораль/.test(msg))return {...out('Соберу команду перед тренировкой. Важно, чтобы парни почувствовали поддержку.'),action:'boost_morale'}
 if(id==='coach'){const young=best(mine()).filter(x=>x.age<=22).slice(0,3);return out('На тренировках работаем в режиме «'+loads[s.load||0]+'». '+(young.length?'Хочу уделить время молодым. В первую очередь — '+young.map(x=>x.n).join(', ')+'.':'Сосредоточимся на восстановлении основы.'))}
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
