exec(open('update24.py',encoding='utf8').read().split("edit('base.html'")[0])
edit('owner_npc.js',('const STAFF_DEFS=[',"""const STAFF_DEFS=[
  {id:'manager',role:'Менеджер',name:'Роман Крылов',trait:'Планирует схему и ротацию',lvl:1,wage:0,loyalty:76,mood:74},
  {id:'scout',role:'Скаут',name:'Никита Зорин',trait:'Повышение ускоряет отчёты',lvl:1,wage:0,loyalty:74,mood:75},"""),('  if(!s.coachInfo)',"""  for(const st of STAFF_DEFS)if(!s.staff.some(x=>x.id===st.id))s.staff.push({...st})
  if(!s.coachInfo)"""),('meRow.pts','pts(c)'),('meRow.gf','c.f'),('meRow.ga','c.a'),('Менеджер (уполномочен','Спортивный директор (уполномочен'),('менеджеру','спортивному директору'),("if(!['coach','staff:sd'].includes(prof.id)&&!(prof.id==='staff:acad'&&action==='scout_report'))","if(!roleActions(prof).includes(action))"),(("  if(action==='scout_report'){","  return ''\n}"),''),('  let low=msg.toLowerCase()',"""  const specialized=offlineRole(prof,msg.toLowerCase())
  if(specialized)return specialized
  let low=msg.toLowerCase()"""),("low.includes('менеджер')","low.includes('директор')"),("club_context:clubCtx,","club_context:specialistFacts(prof,clubCtx),"),("npc:{name:prof.name","npc:{duty:duty(prof)[0],voice:duty(prof)[1],allowed:roleActions(prof),name:prof.name"),("s.npcChat[prof.id].slice(-6)","s.npcChat[prof.id].slice(-9,-1)"),(("  let chips=prof.type","  let chatHtml"),"""  let chips=[duty(prof)[2],'Дай отчёт по своему направлению']
  if(prof.id==='staff:sd')chips.push('Делегирую вам аренды и разгрузку состава')
"""),(("'. ИИ читает точные", "</p>')"),"'. '+duty(prof)[0]+'."),("box('Собеседники',catNav","box('Собеседники',catNav"),("  return grid(\n    box('Собеседники'","  return (npcCat==='staff'?departmentList():'')+grid(\n    box('Собеседники'"),("  if(df)s.fan","  if(df&&['fans','press','city'].includes(prof.type))s.fan"))
edit('tasks.js',("'staff:sd':'Изучить","'staff:sd':'Проверить сроки контрактов','staff:manager':'План на следующий тур','staff:scout':'Изучить"),("row('Спортивный директор'","row('Скаут'"),("staff:sd\\'","staff:scout\\'"),("if(id==='staff:sd'||","if(id==='staff:scout'||"),("   }else if(id==='coach'){","""   }else if(id==='staff:sd')result=contractReview()
   else if(id==='staff:manager'){
     const plan=staff()
     result=plan?plan.formation+' • '+styles[plan.style]+' • '+plan.reason:'Нет ближайшей встречи.'
     if(plan&&!s.plan)s.plan=plan
   }else if(id==='coach'){"""))
edit('development.js',('3-districtEffects().scout',"3-districtEffects().scout-((s.staff.find(x=>x.id==='scout')?.lvl||1)-1)"))
edit('engine.js',('effUser.fatigue*0.18',"effUser.fatigue*0.18+(s.staff.find(x=>x.id==='doc')?.lvl||1)"))
edit('integration.js',("?'Менеджер':'Владелец'","?'Спортивный директор':'Владелец'"),('>Менеджер (разгрузка','>Спортивный директор (разгрузка'),('Полномочия менеджера','Полномочия директора'),('if(tired>4)','if(tired>5-(s.staff.find(x=>x.id===\'manager\')?.lvl||1))'))
edit('events_interactive.js',('Менеджер (делегирование)','Спортивный директор (делегирование)'),('трансферов менеджеру','трансферов спортивному директору'))
edit('Tribuna.py',('Ты главный футбольный тренер и спортивный директор.', 'Ты менеджер по тактике. Трансферами занимается директор, всегда выбирай target=0.'),('Ты управляешь живым персонажем (NPC) в футбольном менеджере «Трибуна» (роль владельца клуба).','Ты персонаж npc. Собеседник — владелец. Говори от первого лица и не выходи из роли. Следуй npc.voice и npc.duty. Выбирай action только из npc.allowed. Учитывай характер, настроение, отношения, прежние разговоры и обещания. Не представляйся повторно. Если вопрос вне полномочий, укажи к кому обратиться. '),(('    "4) Если владелец','    "5) Отвечай'),'''    "4) Только спортивный директор обсуждает делегирование и распоряжается списками. Для действия нужно прямое поручение владельца. "
'''),('    if action not in NPC_ACTIONS:',"    if action not in NPC_ACTIONS or action not in payload.get('npc', {}).get('allowed', []):"))
edit('verify_v2.cjs',("npcSel='staff:sd';giveJob()","npcSel='staff:scout';giveJob()"),("['staff:doc','staff:comm','staff:acad','staff:sd']","['staff:doc','staff:comm','staff:acad','staff:scout']"),('делегирование трансферов менеджеру','делегирование трансферов директору'))
edit('npc-test.cjs',('body.history.length','Array.isArray(body.history) && body.npc.voice && body.npc.allowed.includes("none")'),("'press','city'","'press','fans','city'"))
edit('assemble.py',("read('preview.js')","read('roles.js')+'\\n'+read('preview.js')"))
edit('package.py',('preview.js npc','preview.js roles.js npc'))
