exec(open('update24.py',encoding='utf8').read().split("edit('base.html'")[0])
edit('cups.js',("let arr=teams(l).slice().sort((a,b)=>power(b)-power(a))","let arr=s.qualification?.[l]?.map(team)||teams(l).slice().sort((a,b)=>power(b)-power(a))"),(('  let uclList=','  let list=['),"""  const entries=euro.map(l=>seedClubsByLeague([l],0,6))
  const uclList=entries.map(p=>p.shift())
  const additional=entries.slice().sort((a,b)=>power(team(b[0]))-power(team(a[0])))
  for(const row of additional.slice(0,16-uclList.length))uclList.push(row.shift())
  const uelList=entries.map(p=>p.shift())
  for(const row of additional.slice(0,16-uelList.length))uelList.push(row.shift())
  const ueclList=entries.map(p=>p.shift())
  for(const row of additional.slice(0,16-ueclList.length))ueclList.push(row.shift())
"""),('  if(r===1)s.trophies',"""  s.qualification=tables.map((t,i)=>activeLeague(i)?t.map(c=>c.i):null)
  if(r===1)s.trophies"""),("  if(!windows.includes(week))return","  if(!windows.includes(week))return"),("if(l!==myL&&activeLeague(l))","if(l!==myL&&activeLeague(l))"))
edit('tournaments.js',("'<details class=\"line\"><summary>Регламент • '","'<details class=\"line\"><summary>Регламент • '"),("+'</summary><p>'+text", "+'</summary><p>'+text") if False else ("' участников</summary><p>'+text","' участников</summary><p>'+(['ucl','uel','uecl'].includes(c.id)?'В каждой из трёх европейских лиг по 16 мест. Чемпионы проходят в ЛЧ. Три дополнительные путёвки получают сильнейшие вице-чемпионы. Далее ЛЕ и ЛК получают по одной команде от каждой лиги плюс по три дополнительные путёвки для тех же лиг. В первом сезоне и для фоновых лиг используется сила составов. ':'')+text"))
edit('base.html',('s.gradApps=[];s.paidAward=null;s.load=0','s.gradApps=[];s.paidAward=null;s.load=0;s.last=null;s.cupLog=[];s.cupWindowDone=0'))
edit('owner_npc.js',('  if(!s.phil)s.phil=',"""  if(s.dilemma&&!s.dilemma.choices?.[0]?.fn)s.dilemma=DILEMMAS.find(d=>d.id===s.dilemma.id)||null
  if(!s.phil)s.phil="""),(('  let low=msg.toLowerCase()', 'function applyNpcEffect'),"""  const low=msg.toLowerCase(),players=getSurplusPlayers().slice(0,3)
  const names=players.map(x=>x.n).join(', ')
  let action='none',reply='На трансферы доступно '+fmt(buyLimit())+'. '+contractReview()
  if(/верни|отмен|забираю/.test(low)&&/аренд|делег|полномоч/.test(low)){
    action='delegate_transfers_owner';reply='Возвращаю вам контроль над трансферами и арендой.'
  }else if(/делегир|передаю|выбирает директор/.test(low)&&/аренд|трансфер|рынок/.test(low)){
    action='delegate_transfers_manager';reply='Беру на себя аренды и разгрузку состава. '+(names?'Сначала рассмотрю этих игроков — '+names+'.':'Избыточных игроков сейчас нет.')
  }else if(/аренд|продаж|продай|избыт/.test(low)){
    reply=names?'Для разгрузки состава рассмотрю этих игроков — '+names+'.':'Не вижу лишних игроков в заявке.'
    if(names&&/выстав|пометь/.test(low))action=low.includes('аренд')?'list_surplus_loan':'list_surplus_sale'
  }
  return {reply,action,status_tag:'Рынок'}
}

"""),("let res=null\n  const career=s","let res=null\n  const turnAtSend=s.week,yearAtSend=s.year\n  const career=s"),("  if(res&&prof.type==='player'", """  if(turnAtSend!==s.week||yearAtSend!==s.year){npcBusy=false;npcStatus='Тур сменился. Запросите свежий отчёт.';render();return}
  if(res&&prof.type==='player'"""),("let actNote=applyNpcEffect(prof,res)","""if(res.action&&res.action!=='none'&&(!roleActions(prof).includes(res.action)||!/делегир|переда|выстав|пометь|верни|отмен|подними|мотивиру/i.test(text)))res.action='none'
  let actNote=applyNpcEffect(prof,res)"""))
edit('roles.js',('if(id===\'staff:sd\'&&/контракт',"""if(id==='staff:sd'&&/контракт"""))
edit('assemble.py',("s.week++;settleSecond(secondMatch);progressRound()","s.week++;settleSecond(secondMatch);progressRound()"),("h = h.replace('</script></html>', read('desktop.js')", """h=h.replace('progressRound();runJobs()\\ns.plan=null','progressRound();s.plan=null;runJobs()')
h=h.replace('function saveCareer(){if(roundFlow)return;', 'function saveCareer(){if(roundFlow)return;')
h = h.replace('</script></html>', read('desktop.js')"""))
edit('preview.js',("if(s.done){advance();return}","if(s.done){advance();return}"),(" if(!fixture()){beginFixtures();return}",""" if(!fixture()){beginFixtures();return}"""),(" if(session24&&!s.done)openRoom(false)"," if(session24&&!s.done)openRoom(false)"))
edit('menu.js',('лимиты для менеджера','лимиты для спортивного директора'),('составе','составе') if False else ('Выберите клуб.', 'В новой карьере отметьте активные лиги, затем выберите клуб. Второй владелец подключается из кабинета.'))
edit('package.py',('friend.html room.py','friend.html room.py test_room.py'))
