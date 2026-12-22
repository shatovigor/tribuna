exec(open('update24.py',encoding='utf8').read().split("edit('base.html'")[0])
edit('owners.js',(' const plan=other?localPlan',' const plan=other?localPlan'),(" const facts=['Тур", """ const home=pair?.[0]===o.id
 const pressure=pair?(shared?interest(...pair.slice(0,2)):secondDemand(pair[0],pair[1],o.ticket)):null
 const facts=['Тур"""),(" 'Место '+(table", """ pressure?pressure.level+' • '+pressure.heat+'/100 • '+pressure.crowd+' зр.':'',
 'Место '+(table"""),(" o.ready=false;delete o.move"," o.ready=false;o.cupPlan=o.move;delete o.move"),("const revenue=home?Math.round(Math.max(12000,(rates[o.id]-44)*1000)*clip(.85-(o.ticket-24)*.014,.25,1))*o.ticket/1e6:0","const revenue=home?o.gate||0:0"),(' o.ticket=move.ticket',""" o.ticket=move.ticket
 o.gate=pair?secondDemand(pair[0],pair[1],o.ticket).gate:0"""))
edit('engine.js',('c.i===s.second?.id&&s.second.move?.formation?s.second.move:localPlan','c.i===s.second?.id&&c!==mine()&&(cup?s.second.cupPlan:s.second.move)?.formation?(cup?s.second.cupPlan:s.second.move):localPlan'))
edit('cups.js',("    if(a===s.id||b===s.id)yield matchBrief(a,b,stName,cup.title)","""    if(a===s.id||b===s.id)yield matchBrief(a,b,stName,cup.title)
    else if(secondCup(a,b))yield secondPreview(a,b,stName,cup.title)"""),('    next.push(win)','    secondCupResult(a,b,x,y,stName)\n    next.push(win)'))
edit('tournaments.js',('   const crowd=own?',"""   else if(secondCup(a,b))yield secondPreview(a,b,stage,c.title+' · '+label)+(first?row('Первая встреча',titleOf(b)+' '+first.x+' : '+first.y+' '+titleOf(a)):'')
   const crowd=own?"""),('   let win=x===y?', '   secondCupResult(a,b,x,y,stage)\n   let win=x===y?'))
edit('package.py',('test_room.py HANDOFF','test_room.py test24.cjs HANDOFF'))
edit('preview.js',(' if(!s.plan)s.plan=staff()',""" if(s.second?.id===s.id&&s.second.ready)s.plan={...s.second.move,source:'Совладелец',reason:'Совместное управление'}
 if(!s.plan)s.plan=staff()"""),(" if(s.auto&&!s.plan&&opponent()", " if(s.auto&&!s.plan&&opponent()"))
edit('roles.js',("if(id==='coach'){const young","if(id==='coach'&&/мотивиру|подними мораль/.test(msg))return {...out('Соберу команду перед тренировкой. Важно, чтобы парни почувствовали поддержку.'),action:'boost_morale'}\n if(id==='coach'){const young"))
edit('integration.js',('Трибуна v2.4 • 372 клуба, 20 лиг.',"Трибуна v2.4 • 372 клуба, 20 лиг."))
edit('owner_npc.js',('  if(!s.phil)s.phil=',"""  if(s.jobs?.['staff:sd']?.uids&&!s.jobs['staff:scout']){
    s.jobs['staff:scout']=s.jobs['staff:sd'];delete s.jobs['staff:sd']
  }
  if(!s.phil)s.phil="""))
