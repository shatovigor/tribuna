exec(open('update24.py',encoding='utf8').read().split("edit('base.html'")[0])
edit('cups.js',('  let active=cup.active',"""  if(cup.groups&&cup.stages.length<10)return yield* champions(cup,weekLabel)
  let active=cup.active"""),('  let uclList=seedClubsByLeague(euro,0,2)','  let uclList=seedClubsByLeague(euro,0,2).slice(0,16)'),("uelList[0]=s.id","uelList[0]=s.id"),('  s.cups=list',"""  seedGroups(list.find(c=>c.id==='ucl'))
  s.cups=list"""),('  const windows=[4',"""  const cl=s.cups.find(c=>c.id==='ucl')
  if(cl?.groups&&!cl.done&&week%2===0&&cl.lastWindow!==week){
    cl.lastWindow=week
    yield* stepCupRound(cl,week)
  }
  const windows=[4"""),('if(!c.done&&week>=c.startWeek)','if(!c.groups&&!c.done&&week>=c.startWeek)'),('guard<8','guard<16'),('s.past.unshift({year:s.year','s.past.unshift({awards:seasonAwards(l),year:s.year'),('      stagesHtml+','      regulations(sel)+stagesHtml+'),('Кубки стран, еврокубки,','Лига чемпионов проходит каждые два тура. Кубки стран, остальные еврокубки,'))
edit('integration.js',("function summary(){return row","function summary(){return ceremony(s.past[0])+row"),("+'</summary>'+row('Чемпион',p.league)","+'</summary>'+ceremony(p)+row('Чемпион',p.league)"),("box('Турнирная таблица','<select","box('Турнирная таблица','<details><summary>Регламент чемпионата</summary><p>Два круга, дома и в гостях. За победу 3 очка, за ничью 1. При равенстве — разница мячей, забитые голы, затем название. Призовые за место равны 0,85 млн € за каждую команду ниже плюс 0,85 млн €.</p></details><select"))
edit('preview.js',("if(stage)reasons.push(stage+' • игра на вылет')","if(stage)reasons.push(stage+(stage.startsWith('Группы')?' • борьба за выход':' • игра на вылет'))"))
edit('assemble.py',("read('roles.js')","read('tournaments.js')+'\\n'+read('roles.js')"))
edit('package.py',('roles.js npc','roles.js tournaments.js HANDOFF.md npc'))
edit('verify_v2.cjs',('const finalCash=s.cash;',"""assert.equal(ucl.stats.matches,61);assert(ucl.groups.flat().every(t=>t.n===6));assert.equal(ucl.stages.length,11);assert(s.past[0].awards.length>=6);const finalCash=s.cash;"""))
