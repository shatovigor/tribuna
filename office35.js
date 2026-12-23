const E35=val=>escapeText(String(val??''))
let boxTab35='Все',query35='',selected35='',inboxOwner35=null,offset35=0
function office35(){
 if(!s.office35){
   s.office35={m:[],serial:0,auto:{},seed:Math.floor(Math.random()*2147483646)+1}
   for(const x of (s.trainingMail||[]).slice().reverse())send35('Занятия',x.manager,x.topic,x.text,2,x.date,x.read)
   for(const [id,j] of Object.entries(s.jobs||{}))if(j.result&&!j.left)send35('Отчёты',j.name,j.title,j.result,17)
   for(const t of (s.log||[]).slice(0,15).reverse())send35('Клуб','Архив клуба','Из журнала',t,0,'До обновления',true)
   send35('Ассистент','Анна Лебедева','Сводка по клубу',brief35(),0)
 }
 return s.office35
}
function send35(cat,who,title,body,target=0,date='',read=false){
 if(!s||!s.clubs||!body)return
 const o=office35()
 const stamp=date||date34(Math.max(1,Math.min(rounds(s.id),s.week+1)),Math.max(1,dayIndex(s)))
 o.m.unshift({id:'m'+(++o.serial),cat,who:who||'Клуб',title:title||cat,body:String(body),target,date:stamp,read:!!read})
 if(o.m.length>1000){let i=o.m.findLastIndex(x=>!x.star&&x.read);if(i<0)i=o.m.findLastIndex(x=>!x.star);if(i>=0)o.m.splice(i,1)}
}
function brief35(){
 const a=mine().players,b=a.filter(p=>p.inj>0),c=a.filter(p=>p.contract<=s.year+1),p=fixture()
 return [mine().name+' · '+rank()+' место в '+L[league(s.id)]+'. Баланс '+fmt(s.cash)+'.',
 (s.inbox||[]).filter(e=>!e.resolved).length+' вопросов ждут решения.',
 b.length?'В лазарете '+b.map(x=>x.n).join(', ')+'.':'Лазарет пуст.',
 c.length?'Проверьте контракты — '+c.slice(0,5).map(x=>x.n).join(', ')+'.':'Ближайшие контракты в порядке.',
 p?'Чемпионат · '+date34(s.week+1,7)+' · '+team(p[0]).name+' — '+team(p[1]).name+'.':'Нет ближайшей игры чемпионата.',
 mid34()?'В среду открывается кубковое окно.':''].filter(Boolean).join('\n')
}
function notices35(){
 const o=office35()
 return (s.inbox||[]).filter(e=>!e.resolved).map(e=>({id:'e'+e.id,cat:'Решения',who:e.source||'Правление',date:'Тур '+e.week,title:e.title,body:e.text,event:e})).concat(o.m)
}
function unread34(){return notices35().filter(x=>!x.read&&!x.archive).length}
function read34(i){
 if(i===-1){for(const x of s.trainingMail||[])x.read=true;for(const x of office35().m)if(x.cat==='Занятия')x.read=true;render()}
}
function list35(){
 const q=query35.trim().toLocaleLowerCase()
 return notices35().filter(x=>(boxTab35==='Архив'?x.archive:!x.archive&&(boxTab35==='Все'||x.cat===boxTab35||boxTab35==='Новые'&&!x.read||boxTab35==='Важные'&&x.star))&&(!q||[x.who,x.title,x.body].join(' ').toLocaleLowerCase().includes(q)))
}
function filter35(i){boxTab35=folders35[i];selected35='';offset35=0;render()}
const folders35=['Все','Новые','Решения','Важные','Ассистент','Отчёты','Клуб','Игроки','Матчи','Академия','Пресса','Занятия','Архив']
function open35(i){
 const x=list35()[i];if(!x)return
 selected35=x.id
 if(boxTab35==='Новые'&&!x.event){boxTab35='Все';offset35=Math.floor(notices35().filter(m=>!m.archive).indexOf(x)/18)*18}
 if(!x.event){x.read=true;if(x.cat==='Занятия'){const rec=(s.trainingMail||[]).find(t=>t.date===x.date&&t.topic===x.title);if(rec)rec.read=true}}
 render()
}
function search35(v){query35=v;offset35=0;selected35='';paint35()}
function action35(k){
 const x=office35().m.find(x=>x.id===selected35)
 if(k==='mark'){for(const m of list35())if(!m.event)m.read=true}
 else if(x){x[k]=!x[k];if(k==='archive')selected35=''}
 render()
}
function paint35(){
 const el=document.getElementById('post35')
 if(el){el.innerHTML=mailBody35();links35(el)}
}
function mailBody35(){
 const list=list35(),n=18
 offset35=Math.min(offset35,Math.max(0,Math.floor((list.length-1)/n)*n))
 const x=list.find(m=>m.id===selected35)||list[0]
 const lines=list.slice(offset35,offset35+n).map((m,j)=>'<button class="letter35 '+(x===m?'chosen ':'')+(!m.read?'new35':'')+'" onclick="open35('+(j+offset35)+')"><small>'+E35(m.date)+' · '+E35(m.cat)+'</small><b>'+(!m.read?'● ':'')+(m.star?'★ ':'')+E35(m.who)+'</b><span>'+E35(m.title)+'</span></button>').join('')
 const nav=row(btn('‹','offset35-=18;paint35()',offset35===0), (list.length?offset35+1:0)+'–'+Math.min(list.length,offset35+n)+' / '+list.length+' '+btn('›','offset35+=18;paint35()',offset35+n>=list.length))
 let body='<p>В этой папке нет писем.</p>'
 if(x){
   selected35=x.id
   const items=x.event?x.event.choices.map((c,i)=>btn(E35(c.label),'resolveInboxEvent(s.inbox['+s.inbox.indexOf(x.event)+'].id,'+i+')')).join(' '):
   btn(x.star?'★ Снять отметку':'☆ Важное',"action35('star')")+' '+btn(x.archive?'Вернуть':'В архив',"action35('archive')")+' '+btn(x.read?'Как новое':'Прочитано',"action35('read')")+' '+btn('Открыть · '+tabs[x.target],'go('+x.target+')')
   body='<small>'+E35(x.date)+' · '+E35(x.cat)+'</small><h2>'+E35(x.title)+'</h2><b class="green">'+E35(x.who)+'</b><p style="white-space:pre-line;line-height:1.62">'+E35(x.body)+'</p><div class="row wrap">'+items+'</div>'
 }
 return '<div class="mail35"><div>'+nav+lines+'</div><article>'+body+'</article></div>'
}
function letters34(){
 if(inboxOwner35!==s){inboxOwner35=s;boxTab35='Все';selected35=query35='';offset35=0}
 const all=notices35()
 return '<section><div class="row wrap"><input type="search" id="find35" placeholder="Отправитель, тема или текст" oninput="search35(this.value)" value="'+E35(query35).replace(/"/g,'&quot;')+'">'+btn('Прочитать подборку',"action35('mark')")+btn('Поручения','go(17)')+'</div><div class="folders35">'+folders35.map((t,i)=>'<button class="'+(boxTab35===t?'primary':'')+'" onclick="filter35('+i+')">'+t+(i===1?' '+unread34():i===2?' '+all.filter(x=>x.event).length:'')+'</button>').join('')+'</div><div id="post35">'+mailBody35()+'</div></section>'
}
const defaults35={coach:3,'staff:manager':1,'staff:doc':2,'staff:comm':5,'staff:sd':6,'staff:acad':4,'staff:scout':4}
function schedule35(id){return office35().auto[id]??defaults35[id]??0}
function setAuto35(i,v){const id=Object.keys(offices)[i];office35().auto[id]=+v;render()}
function departments35(){
 const delBanner=(typeof fmStaffDelegationQuickBar==='function'?fmStaffDelegationQuickBar():'');
 return delBanner+box('План работы штаба','<p class="mini">Проверка после каждого тура. Занятый специалист завершит текущее поручение. Отчёты придут в почту. Подписание и продажа игроков в эти поручения не входят.</p>'+Object.entries(offices).map(([id,t],i)=>{
 const p=getNpcProfile(id),j=s.jobs?.[id]
 return '<div class="row line wrap"><div><b>'+E35(p.name)+'</b><small>'+t+' · '+(j?.left?'до отчёта '+j.left+' т.':'свободен')+'</small></div><div><select onchange="setAuto35('+i+',this.value)">'+[0,1,2,3,4,5,6,8].map(n=>'<option value="'+n+'" '+(schedule35(id)===n?'selected':'')+'>'+(n?'Каждые '+n+' т.':'Вручную')+'</option>').join('')+'</select> '+btn('Поручить','assign35('+i+')',!!j?.left||s.done)+' '+btn('Диалог',"openNpc('"+(id==='coach'?'coach':'staff')+"','"+id+"')")+'</div></div>'
 }).join(''))+departmentList()
}
function assign35(i){const prev=npcSel;try{npcSel=Object.keys(offices)[i];giveJob()}finally{npcSel=prev}}
function automate35(){
 worldRound32()
 if(typeof v36RunRoundStaff==='function')v36RunRoundStaff()
 s.jobs??={}
 if(s.week>=rounds(s.id))return
 for(const [id,title] of Object.entries(offices)){
  const interval=schedule35(id)
  if(!interval||s.jobs[id]?.left||s.jobs[id]?.finished===s.week)continue
  const urgent=id==='staff:doc'&&mine().players.some(p=>p.inj>0)
  if(!urgent&&(s.week-1)%interval)continue
  const j={name:getNpcProfile(id).name,title,left:1,auto:true,result:s.jobs[id]?.result}
  if(['staff:acad','staff:scout'].includes(id)){
    const pool=id==='staff:acad'?s.youth:s.clubs.filter(c=>c.i!==s.id).flatMap(c=>c.players.filter(p=>p.age<=21))
    const picks=pool.filter(p=>!p.watch&&!p.studied).sort((a,b)=>b.r-a.r).slice(0,jobScore(s,id.slice(6),1)>=75?3:2)
    if(!picks.length)continue
    j.left=scoutDuration();j.uids=picks.map(p=>p.uid)
    for(const p of picks)p.watch=j.left
  }
  s.jobs[id]=j
 }
}
function week35(){
 const o=office35()
 if(o.last===dayKey())return
 const health=mine().players.filter(p=>p.inj>0).map(p=>p.uid)
 for(const p of mine().players)if(o.health?.includes(p.uid)&&!p.inj)send35('Игроки','Медцентр','Возвращение в строй',p.n+' снова доступен для выбора в состав.',18)
 o.health=health
 o.last=dayKey()
 youthWeek35()
 if(s.week<rounds(s.id))send35('Ассистент','Анна Лебедева','План на неделю · тур '+(s.week+1),brief35(),13)
}
function report35(id,j){
 const page={'staff:doc':18,'staff:scout':3,'staff:sd':19,'staff:acad':20,'staff:manager':9,coach:2}[id]??(j.promise?2:6)
 send35('Отчёты',j.name,j.title,j.result,page,date34(Math.max(1,s.week),7))
}
