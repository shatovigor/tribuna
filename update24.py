from pathlib import Path
def edit(f,*pairs):
 p=Path(f);s=p.read_text(encoding='utf-8-sig')
 for a,b in pairs:
  if isinstance(a,tuple):a=s[s.index(a[0]):s.index(a[1],s.index(a[0]))]
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s,encoding='utf8')
edit('base.html',(("box('Генеральный спонсор'", "+box('Главный тренер'"),'sponsorPanel()'),(("if(k===0){s.sponsor","if(k===1){s.coach"),"if(k===0)return pickSponsor(i)\n"),('Два предложения о спонсорстве','Три предложения о спонсорстве'),('стабильный доход или премию за выход в еврокубок','стабильный доход, премию за топ-4 или бонусы за голы и воспитанников'),('s.goal=Math.min','s.gradApps=[];s.paidAward=null;s.load=0\ns.goal=Math.min'))
edit('owner_npc.js',('и премию за воспитанников','и премия, если два воспитанника сыграют в лиге за клуб'),('  if(!s.phil)s.phil=',"""  s.shortlist??=[]
  s.gradApps??=mine().players.filter(p=>p.academy&&p.st?.[0]>0).map(p=>p.uid)
  s.load??=0
  if(s.sponsor===2&&!s.bonus&&!s.done)s.bonus=bonusFor(SPONSORS[1])
  if(!s.phil)s.phil="""),("devPanel(p)+'<div", """'<button class="mini-btn" onclick="toggleWatch('+p.uid+',this)">'+watchLabel(p.uid)+'</button>'+devPanel(p)+'<div"""))
edit('development.js',(" if(menuSaveOK)toast(", " if(page===2||page===3)refreshCompare()\n if(menuSaveOK)toast("))
edit('engine.js',('      recordPlayerMatch(t.p,mins,t,r,lg,cup)',"""      if(!cup&&c===mine()&&mins>0&&t.p.academy&&!s.gradApps.includes(t.p.uid))s.gradApps.push(t.p.uid)
      recordPlayerMatch(t.p,mins,t,r,lg,cup)"""),("crowd:Math.round(s.seat*1000*clip(.45+s.fan*.0085-(s.ticket-20)*.013+(typeof districtEffects==='function'?districtEffects().fill*0.01:0),.2,1))","crowd:ticketCrowd(s.ticket)"))
edit('integration.js',(("  let spBox=box('Спонсорские", "  let limitsBox"),"  let spBox=sponsorPanel()\n"),('function pickSponsor(id){','function pickSponsor(id){\n  if(s.done||s.sponsor)return'),('s.bonus=sp.bonus*(rounds(s.id)-s.week)/Math.max(1,rounds(s.id))','s.bonus=bonusFor(sp)'),("    grid(\n      box('Структура экономики'", "    cashPanel()+grid(\n      box('Структура экономики'"),("function summary(){return row","function summary(){return row('Премия спонсора',s.paidAward==null?'Нет данных':fmt(s.paidAward))+row"),('О версии v2.0','О версии v2.4'),('Трибуна v2.0','Трибуна v2.4'))
edit('cups.js',('function finish(){','function finish(){\n  if(s.done)return'),("+(s.sponsor===2&&r<=4?s.bonus:0)\n  money(bonus,'Призовые и бонусы')",""" 
  money(bonus,'Призовые лиги')
  s.paidAward=sponsorAward(r)
  if(s.paidAward)money(s.paidAward,'Премия спонсора')"""))
edit('assemble.py',("read('tasks.js')", "read('season24.js')+'\\n'+read('tasks.js')"),("dashboard()+grid(box('Повестка","weekDesk()+dashboard()+grid(box('Повестка"),("function roster(buy=false){return \\'<div","function roster(buy=false){return squadTools(buy)+\\'<div"),('let crowd=Math.round(s.seat*1000*clip(.43+s.fan*.009-(s.ticket-20)*.014+effD.fill*.01,.18,1))','let crowd=ticketCrowd(s.ticket)'),("assert 'function saveCareer()", """h=h.replace('let l=league(s.id),w=s.week,pair=fixture()', 'applyLoad();let l=league(s.id),w=s.week,pair=fixture()')
assert 'applyLoad();let l=' in h and 'weekDesk()+dashboard()' in h
assert 'function saveCareer()"""))
edit('package.py',('tasks.js npc-test.cjs','tasks.js season24.js npc-test.cjs'))
for f in ['package.py','menu.js','assemble.py','START-RU.txt']:edit(f,('2.3.1','2.4'))
