const reporters35=['Алексей Смирнов','Мария Орлова','Илья Ветров']
const styles35={analytical:'Просит цифры и проверяет аргументы',fiery:'Ищет конфликт и задаёт острые вопросы',warm:'Ставит на первое место интересы игроков',formal:'Добивается официальной позиции',direct:'Требует прямого ответа'}
function getCharacterPersona(charId,ctx){
 const v=basePersona35(charId,ctx),id=String(charId)
 if(id==='assistant')Object.assign(v,{name:'Анна Лебедева',kind:'assistant',role:'Личный ассистент',archetype:'Координатор',story:'Ведёт календарь клуба и собирает отчёты отделов.',traits:['Внимание к деталям'],dims:{ambition:58,loyalty:92,professionalism:95,temperament:34,mediaStyle:52}})
 const reporter=id==='press1'||id==='press2'?pressTeam35()[+id.slice(-1)]:null
 if(reporter)Object.assign(v,{name:reporter.name,kind:'press',role:'Журналист',archetype:'Корреспондент',story:reporter.style,traits:[reporter.style]})
 const key=id.startsWith('p:')?'player:'+id.split(':').pop():v.name
 const h=_v30HashStr(office35().seed+':'+key)
 const dims={...v.dims}
 Object.keys(dims).forEach((k,i)=>dims[k]=clip(Math.round(dims[k]*.6+((h>>>(5*i))%32)*1.22),10,98))
 if(s.id===19&&(id==='coach'||id==='staff:manager')){dims.loyalty=98;dims.professionalism=Math.max(92,dims.professionalism)}
 const manner=reporter?.manner||_v30PickManner(dims,h)
 const role=_v30PickArchetype(dims,v.kind!=='player')
 return {...v,dims,manner,mannerLabel:V30_MANNER_LABELS[manner],archetype:role===v.archetype?role:v.archetype+' · '+role,traits:[...new Set([...v.traits,..._v30PickTraits(dims,!!v.ref?.academy)])].slice(-4)}
}
function pressTeam35(){
 const types=Object.keys(styles35),seed=office35().seed
 return reporters35.map((name,i)=>{
   const manner=i===0?getCharacterPersona('press').manner:types[(types.indexOf(getCharacterPersona('press').manner)+i*(seed%4+1))%5]
   return {name,manner,style:styles35[manner],tone:({analytical:'Дипломатично',fiery:'Жёстко',warm:'Дипломатично',direct:'Амбициозно',formal:'Дипломатично'})[manner]}
 })
}
function ask35(q,i){
 const r=pressTeam35()[i%3]
 const prefix={analytical:'Какие данные это подтверждают?',fiery:'Кто ответит за ошибку?',direct:'Какое решение вы примете?',formal:'Что вы готовы подтвердить официально?',warm:'Как это скажется на игроках?'}
 return {...q,journalist:r.name,reporter:r,question:q.question+' '+prefix[r.manner]}
}
function conference35(q,a){
 const before=[s.fan,s.coachInfo?.trust||0,...mine().players.map(p=>p.morale??76)]
 const aligned=q.reporter?.tone===a.tone
 applyInboxDelta({...a,fan:(Number(a.fan)||0)+(aligned?1:0)})
 const morale=mine().players.reduce((n,p,i)=>n+(p.morale??76)-before[i+2],0)/mine().players.length
 return q.journalist+' · '+(q.reporter?.style||'Пресса')+'\n'+q.question+'\n«'+a.text+'»\n'+(aligned?'Удачный тон. ':'')+'Болельщики '+(s.fan-before[0])+', доверие '+((s.coachInfo?.trust||0)-before[1])+', средняя мораль '+morale.toFixed(1)
}
function matchMail35(){
 const m=s.last
 if(!m||!m.teams||!m.ratings)return
 const o=office35(),key=[s.year,m.round,m.title,m.stage,m.a,m.b].join('|')
 if(o.match===key)return
 o.match=key
 send35('Матчи',getNpcProfile('coach').name,m.title||'Матч',titleOf(m.a)+' '+m.teams.map(t=>t.score).join(' : ')+' '+titleOf(m.b)+'\nУдары '+m.teams.map(t=>t.shots).join(' : ')+' · xG '+m.teams.map(t=>Number(t.xg||0).toFixed(2)).join(' : ')+(m.motm?.name?'\nИгрок матча — '+m.motm.name:''),11,date34(m.round,m.cup?3:7))
}
function staffNews35(w,t){w.changes.unshift(t);send35('Клуб','Анна Лебедева','Изменения в штабе',t,17)}
function clubNews35(t){
 if(!s?.clubs||!s.draw||!t)return
 const topic=t.split(' • ')[0].slice(0,65)
 const player=/развитие|травм|игрок|контракт|аренд|скаут|трансфер|подписа/i.test(t)
 send35(player?'Игроки':'Клуб','Анна Лебедева',topic,t,/аренд/i.test(t)?19:player?2:0)
}
function home35(){
 return box('Анна Лебедева · личный ассистент','<div class="row wrap"><div>'+E35(brief35()).replaceAll('\n','<br>')+'</div><div>'+btn('Письма · '+unread34(),'go(16)')+' '+btn('Поручения','go(17)')+' '+btn('Спросить Анну',"openNpc('ext','assistant')")+'</div></div>')+home()
}
function menu35(){
 const items=[0,16,13,2,9,18,19,20,21,17,12,3,4,5,11,6,15]
 const rest=[1,7,8,10,14]
 const names={0:'Кабинет',15:'Центр клуба',17:'Персонал',18:'Медцентр',19:'Аренда',21:'Молодёжь'}
 const button=i=>'<button class="'+(page===i?'active':'')+'" onclick="go('+i+')">'+(names[i]||tabs[i])+(i===16?'<b id="mailCount34" class="green">'+(unread34()||'')+'</b>':'')+'</button>'
 return '<div class="brand">ТРИБУНА <small>3.5</small></div>'+items.map(button).join('')+'<details '+(rest.includes(page)?'open':'')+'><summary>Ещё</summary>'+rest.map(button).join('')+'</details>'+(IS_GUEST?btn('Обновить','guestRefresh()')+btn('Выйти','guestLogout()'):btn('Главное меню','enterHub()'))
}
function keyboard35(e){
 if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||!hasCareer||!hub.hidden||e.target?.isContentEditable||e.target?.closest?.('input,textarea,select,[contenteditable=true],button:focus-visible,a:focus-visible'))return
 if(e.repeat){e.preventDefault();return}
 if(D.open){
  const b=D.querySelector('[data-skip-preview],[data-cup-start],button[onclick*="skipMatchPreview"],button[onclick^="startFixture"]')
  if(b&&!b.disabled){e.preventDefault();b.click()}
  return
 }
 if(roundFlow||pending||document.querySelector('dialog[open]'))return
 e.preventDefault()
 if(IS_GUEST)return toast('Подтвердите ход кнопкой комнаты')
 nextRound()
}
if(typeof document.addEventListener==='function')document.addEventListener('keydown',keyboard35)
let nameOwner35,dict35
function nameIndex35(){
 if(nameOwner35===s&&dict35&&dict35.year===s.year)return dict35
 nameOwner35=s;dict35=new Map();dict35.year=s.year
 function add(n,id){
  if(!n||n.length<3)return
  const key=n.split(' ')[0],list=dict35.get(key)||[]
  list.push([n,id]);dict35.set(key,list)
 }
 for(const c of s.clubs){
  add(c.name,'c'+c.i)
  for(const p of c.players)add(p.n,'p'+p.uid)
 }
 return dict35
}
function follow35(id,n){
 if(roundFlow||D.oncancel&&D.open)return
 if(id[0]==='c')return clubModal(+id.slice(1))
 if(id[0]==='n')return v30OpenStaffPersonaModal(id.slice(1))
 if(id[0]==='r'){
   const r=pressTeam35()[+id.slice(1)]
   return modal(E35(r.name),'<p>'+E35(r.style)+'</p>'+row('Манера',V30_MANNER_LABELS[r.manner])+row('Ценит тон',r.tone)+btn('Обсудить',"D.close();openNpc('ext','press"+(+id.slice(1)||'')+"')"))
 }
 if(id==='a')return modal('Анна Лебедева','<p>'+E35(brief35()).replaceAll('\n','<br>')+'</p>'+btn('Открыть почту','D.close();go(16)'))
 if(id==='l')return modal('Однофамильцы',s.clubs.flatMap(c=>c.players.filter(p=>p.n===n).map(p=>row(E35(c.name)+' · '+p.age+' лет',btn('Профиль','playerModal('+c.i+','+p.uid+')')))).join(''))
 const uid=+id.slice(1)
 const c=s.clubs.find(c=>c.players.some(p=>p.uid===uid))
 if(c)return playerModal(c.i,uid)
 const y=s.youth.find(p=>p.uid===uid)||s.trials?.find(t=>t.y.uid===uid)?.y
 if(y)return modal(E35(y.n),row('Возраст',y.age)+row('Позиция',y.p)+row('Рейтинг / потенциал',y.r+' / '+potentialText(y))+row('Характер',getCharacterPersona('p:'+s.id+':'+uid,{player:y}).archetype))
}
function links35(root){
 if(!root||!document.createTreeWalker||!s?.clubs||roundFlow)return
 const dict=nameIndex35(),extra=new Map()
 function add(n,id){if(!n)return;const k=n.split(' ')[0];extra.set(k,[...(extra.get(k)||[]),[n,id]])}
 for(const p of [...s.youth,...(s.trials||[]).map(t=>t.y)])add(p.n,'p'+p.uid)
 for(const st of s.staff)add(st.name,'nstaff:'+st.id)
 add(s.coachInfo?.name,'ncoach');add('Анна Лебедева','a')
 reporters35.forEach((n,i)=>add(n,'r'+i))
 for(const k of ['city','fans'])add(getNpcProfile(k).name,'n'+k)
 const walker=document.createTreeWalker(root,4),nodes=[]
 while(walker.nextNode())nodes.push(walker.currentNode)
 for(const node of nodes){
   if(node.parentElement?.closest('button,a,input,textarea,option,script,style,svg,[onclick],[contenteditable],.link35'))continue
   const t=node.data
   if(t.length<3)continue
   const re=/[\p{L}\d][\p{L}\d.\-’']*/gu
   let m,i=0,frag
   while((m=re.exec(t))){
     const arr=extra.has(m[0])?extra.get(m[0]).concat(dict.get(m[0])||[]):dict.get(m[0]);if(!arr)continue
     const matches=arr.filter(([n])=>t.startsWith(n,m.index)&&!/[\p{L}\d]/u.test(t[m.index+n.length]||'')).sort((a,b)=>b[0].length-a[0].length)
     if(!matches.length)continue
     const [name,id]=matches[0]
     const dest=matches[1]?.[0]===name&&id[0]==='p'&&!extra.has(m[0])?'l':id
     frag??=document.createDocumentFragment()
     frag.append(t.slice(i,m.index))
     const a=document.createElement('a');a.href='#';a.className='link35';a.textContent=name
     a.onclick=ev=>{ev.preventDefault();ev.stopPropagation();follow35(dest,name)}
     frag.append(a);i=re.lastIndex=m.index+name.length
   }
   if(frag){frag.append(t.slice(i));node.replaceWith(frag)}
 }
}
