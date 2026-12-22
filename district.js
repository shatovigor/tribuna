const DISTRICT_COLS=6,DISTRICT_ROWS=4
const BUILDINGS={
  empty:{name:'Свободный участок',icon:'◻',cost:0,up:0,turns:0,maint:0,desc:'Участок под застройку в клубном квартале вокруг арены.'},
  stadium:{name:'Стадион',icon:'🏟',cost:14,up:10,turns:3,maint:0.14,max:3,desc:'Домашняя арена: вместимость (+8 000 за ур.), атмосфера, билетный доход.'},
  park:{name:'Парк Галицкого',icon:'🌳',cost:9,up:6,turns:2,maint:0.06,max:3,desc:'Знаковый городской парк: репутация, доверие фанатов и посещаемость. Синергия со Стадионом и Фан-площадью.'},
  academy:{name:'Академия футбола',icon:'🎓',cost:10,up:7,turns:2,maint:0.09,max:3,desc:'Выпуск своих воспитанников с высоким потенциалом. Синергия с Интернатом и Полями.'},
  fields:{name:'Тренировочные поля',icon:'⚽',cost:6,up:5,turns:2,maint:0.05,max:3,desc:'Ускоряет рост молодёжи и снижает усталость команды. Синергия с Академией и Медцентром.'},
  dorms:{name:'Интернат и школа',icon:'🏫',cost:7,up:5,turns:2,maint:0.06,max:3,desc:'Собирает таланты по всему региону. Синергия с Академией.'},
  medical:{name:'Медцентр и спортнаука',icon:'🏥',cost:8,up:6,turns:2,maint:0.07,max:3,desc:'Быстрое восстановление игроков и меньше травм. Синергия с Тренировочными полями.'},
  fanplaza:{name:'Фан-площадь и музей',icon:'🎉',cost:7,up:5,turns:2,maint:0.05,max:3,desc:'Рост лояльности болельщиков и продажи атрибутики. Синергия со Стадионом и Парком.'},
  commercial:{name:'Коммерческий квартал',icon:'🏢',cost:11,up:8,turns:3,maint:0.04,max:3,desc:'Отель, рестораны и офисы: стабильный неспортивный доход каждый тур. Путь к самоокупаемости.'},
  transport:{name:'Транспортный узел',icon:'🚇',cost:6,up:4,turns:2,maint:0.04,max:3,desc:'Парковка и развязка: выше заполняемость стадиона на каждом матче. Синергия со Стадионом.'},
  analytics:{name:'Аналитический центр',icon:'📊',cost:8,up:6,turns:2,maint:0.06,max:3,desc:'Скаутинг-хаб: ускоряет изучение игроков и усиливает ИИ-отчёты.'}
}
const SYNERGY_PAIRS=[
  ['stadium','park','Аллея к арене','+4 атмосферы, +4% заполняемости'],
  ['stadium','fanplaza','Праздник в день матча','+0.18 млн € мерча за тур, +3% фанатов'],
  ['stadium','transport','Удобный подъезд','+6% заполняемости стадиона'],
  ['park','fanplaza','Городская точка притяжения','+4 репутации, +0.12 млн € дохода'],
  ['academy','dorms','Полный цикл подготовки','+4 к потенциалу выпускников'],
  ['academy','fields','Игровая практика молодёжи','+25% скорости роста талантов'],
  ['fields','medical','Научное восстановление','−15% усталости и травм'],
  ['commercial','transport','Деловой трафик','+0.22 млн € коммерческого дохода'],
  ['commercial','park','Премиальный квартал','+0.18 млн € коммерческого дохода'],
  ['analytics','academy','Умный скаутинг','+3 к потенциалу талантов']
]
let selTile=8

function defaultDistrict(){
  let arr=Array.from({length:DISTRICT_COLS*DISTRICT_ROWS},(_,i)=>({type:'empty',level:0,buildLeft:0,id:i}))
  arr[8]={type:'stadium',level:1,buildLeft:0,id:8}
  arr[14]={type:'fields',level:1,buildLeft:0,id:14}
  if(s.academy>0)arr[9]={type:'academy',level:clip(s.academy,1,3),buildLeft:0,id:9}
  return arr
}
function neighbors(idx){
  let r=Math.floor(idx/DISTRICT_COLS),c=idx%DISTRICT_COLS,out=[]
  if(r>0)out.push(idx-DISTRICT_COLS)
  if(r<DISTRICT_ROWS-1)out.push(idx+DISTRICT_COLS)
  if(c>0)out.push(idx-1)
  if(c<DISTRICT_COLS-1)out.push(idx+1)
  return out
}
function tileSynergies(idx){
  let d=s.district||[],t=d[idx]
  if(!t||t.type==='empty'||t.buildLeft>0)return []
  let list=[]
  for(let ni of neighbors(idx)){
    let nt=d[ni]
    if(!nt||nt.type==='empty'||nt.buildLeft>0)continue
    for(let [a,b,title,eff] of SYNERGY_PAIRS){
      if((t.type===a&&nt.type===b)||(t.type===b&&nt.type===a)){
        list.push({title,eff,with:BUILDINGS[nt.type].name,pair:a+':'+b,ni})
      }
    }
  }
  return list
}
function districtEffects(){
  let d=s.district||[]
  let eff={seats:0,atm:0,rep:0,acad:0,growth:0,fatigue:0,inj:0,fill:0,income:0,maint:0,scout:0,synergies:[]}
  let seen=new Set()
  for(let i=0;i<d.length;i++){
    let t=d[i];if(!t||t.type==='empty')continue
    let b=BUILDINGS[t.type];if(!b)continue
    eff.maint+=b.maint*Math.max(1,t.level)
    if(t.buildLeft>0)continue
    let lv=t.level
    if(t.type==='stadium'){eff.seats+=(lv-1)*8;eff.atm+=lv*4}
    if(t.type==='park'){eff.rep+=lv*6;eff.fill+=lv*4;eff.atm+=lv*2}
    if(t.type==='academy'){eff.acad+=lv*3}
    if(t.type==='fields'){eff.growth+=lv*3;eff.fatigue+=lv*5}
    if(t.type==='dorms'){eff.acad+=lv*2}
    if(t.type==='medical'){eff.fatigue+=lv*7;eff.inj+=lv*12}
    if(t.type==='fanplaza'){eff.rep+=lv*3;eff.income+=lv*0.14;eff.atm+=lv*2}
    if(t.type==='commercial'){eff.income+=lv*0.38}
    if(t.type==='transport'){eff.fill+=lv*6}
    if(t.type==='analytics'){eff.scout+=lv}
    for(let syn of tileSynergies(i)){
      let key=[Math.min(i,syn.ni),Math.max(i,syn.ni),syn.pair].join('-')
      if(seen.has(key))continue;seen.add(key)
      eff.synergies.push(syn)
      if(syn.pair==='stadium:park'){eff.atm+=4;eff.fill+=4}
      if(syn.pair==='stadium:fanplaza'){eff.income+=0.18;eff.rep+=3}
      if(syn.pair==='stadium:transport'){eff.fill+=6}
      if(syn.pair==='park:fanplaza'){eff.rep+=4;eff.income+=0.12}
      if(syn.pair==='academy:dorms'){eff.acad+=4}
      if(syn.pair==='academy:fields'){eff.growth+=4}
      if(syn.pair==='fields:medical'){eff.fatigue+=8;eff.inj+=10}
      if(syn.pair==='commercial:transport'){eff.income+=0.22}
      if(syn.pair==='commercial:park'){eff.income+=0.18}
      if(syn.pair==='analytics:academy'){eff.acad+=3}
    }
  }
  return eff
}
function tickDistrict(){
  if(!s.district)return
  for(let t of s.district){
    if(t.buildLeft>0){
      t.buildLeft--
      if(t.buildLeft===0){
        let b=BUILDINGS[t.type]
        if(t.type==='stadium')s.seat+=8
        if(t.type==='academy')s.academy=Math.max(s.academy,t.level)
        if(t.type==='park')s.fan=clip(s.fan+4,10,100)
        note('Квартал • Завершено: '+b.name+' (ур. '+t.level+')')
      }
    }
  }
}
function selectTile(i){selTile=i;render()}
function buildTile(i,type){
  let t=s.district[i],b=BUILDINGS[type]
  if(!t||t.type!=='empty'||!b)return
  if(type==='stadium'&&s.district.some(x=>x.type==='stadium'))return toast('Стадион уже построен — улучшайте его')
  if(s.cash<b.cost)return toast('Недостаточно средств в кассе клуба ('+fmt(b.cost)+')')
  money(-b.cost,'Стройка • '+b.name)
  Object.assign(t,{type,level:1,buildLeft:b.turns})
  note('Квартал • Начато строительство: '+b.name+' ('+b.turns+' тур.)')
  toast('Строительство начато: '+b.name)
  render()
}
function upgradeTile(i){
  let t=s.district[i],b=BUILDINGS[t.type]
  if(!t||t.type==='empty'||t.buildLeft>0)return
  if(t.level>=(b.max||3))return toast('Максимальный уровень')
  let cost=Math.round((b.up*(t.level))*100)/100
  if(s.cash<cost)return toast('Нужно '+fmt(cost)+' в кассе клуба')
  money(-cost,'Улучшение • '+b.name+' ур.'+(t.level+1))
  t.level++;t.buildLeft=b.turns
  note('Квартал • Улучшение: '+b.name+' до ур. '+t.level)
  toast('Улучшение начато')
  render()
}
function demolishTile(i){
  let t=s.district[i]
  if(!t||t.type==='empty'||t.type==='stadium')return toast('Стадион нельзя снести')
  if(!confirm('Освободить участок и снести «'+BUILDINGS[t.type].name+'»?'))return
  Object.assign(t,{type:'empty',level:0,buildLeft:0})
  note('Квартал • Участок освобождён')
  render()
}
function districtPage(){
  let eff=districtEffects(),t=s.district[selTile]||s.district[0],b=BUILDINGS[t.type],syns=tileSynergies(selTile)
  let cityTitle=s.id===19?'Юрга • Клубный квартал «Темзы»':mine().name+' • Клубный квартал'
  let mapHtml='<div class="dgrid">'+s.district.map((cell,i)=>{
    let cb=BUILDINGS[cell.type]
    let cls='dtile'+(i===selTile?' sel':'')+(cell.type==='empty'?' empty':' built')+(cell.buildLeft>0?' building':'')+(cell.type==='stadium'?' main':'')
    let tag=cell.type==='empty'?'Свободно':cell.buildLeft>0?'Стройка ('+cell.buildLeft+'т)':'Ур. '+cell.level
    return '<button class="'+cls+'" onclick="selectTile('+i+')"><span class="dicon">'+cb.icon+'</span><b>'+cb.name+'</b><small>'+tag+'</small></button>'
  }).join('')+'</div>'

  let inspector=''
  if(t.type==='empty'){
    let opts=Object.entries(BUILDINGS).filter(([k])=>k!=='empty'&&!(k==='stadium'&&s.district.some(x=>x.type==='stadium')))
    inspector='<b>'+b.icon+' Свободный участок #'+(selTile+1)+'</b><p>Выберите объект для строительства. Соседние объекты дают синергии!</p><div class="build-list">'+
      opts.map(([k,v])=>'<div class="brow"><div><b>'+v.icon+' '+v.name+'</b><small>'+v.desc+'</small><small>Цена: '+fmt(v.cost)+' • '+v.turns+' тур. • Содержание: '+fmt(v.maint)+'/тур</small></div>'+btn('Построить','buildTile('+selTile+',\''+k+'\')',s.cash<v.cost)+'</div>').join('')+'</div>'
  }else{
    let upCost=Math.round((b.up*t.level)*100)/100
    inspector='<b>'+b.icon+' '+b.name+' • Ур. '+t.level+'/'+(b.max||3)+'</b><p>'+b.desc+'</p>'+
      row('Статус',t.buildLeft>0?'Строится (осталось '+t.buildLeft+' тур.)':'Работает')+
      row('Содержание',fmt(b.maint*Math.max(1,t.level))+' / тур')+
      (syns.length?'<div style="margin:10px 0"><label>Активные синергии</label>'+syns.map(x=>'<div class="line"><span class="green">✦ '+x.title+'</span> ('+x.with+'): '+x.eff+'</div>').join('')+'</div>':'<small>Постройте рядом профильные объекты, чтобы открыть синергии.</small>')+
      '<div class="row wrap" style="margin-top:12px">'+(t.level<(b.max||3)&&t.buildLeft===0?btn('Улучшить до ур.'+(t.level+1)+' ('+fmt(upCost)+')','upgradeTile('+selTile+')',s.cash<upCost):'')+(t.type!=='stadium'?btn('Снести','demolishTile('+selTile+')'):'')+'</div>'
  }

  let summaryBox=box('Эффект квартала',
    row('Коммерческий доход','<span class="green">+'+fmt(eff.income)+' / тур</span>')+
    row('Содержание объектов','<span class="red">−'+fmt(eff.maint)+' / тур</span>')+
    row('Атмосфера арены','+'+eff.atm+' • Заполняемость +'+eff.fill+'%')+
    row('Потенциал академии','+'+eff.acad+' • Рост молодёжи +'+eff.growth)+
    row('Восстановление / Травмы','+'+eff.fatigue+'% / −'+eff.inj+'%')+
    row('Скаутинг-уровень',eff.scout>0?'Сокращает срок изучения':'Постройте Аналитический центр')+
    (eff.synergies.length?'<label>Синергии квартала ('+eff.synergies.length+')</label>'+eff.synergies.map(x=>'<div class="line"><span class="green">✦ '+x.title+'</span> — '+x.eff+'</div>').join(''):'')
  )
  return '<div class="stats">'+
    card('Касса клуба',fmt(s.cash),'Личный капитал '+fmt(s.wallet))+
    card('Доход квартала','+'+fmt(eff.income),'Содержание −'+fmt(eff.maint))+
    card('Репутация города','+'+eff.rep,'Атмосфера +'+eff.atm)+
    card('Синергии',String(eff.synergies.length),'Активных связок')+'</div>'+
    grid(box(cityTitle,'<p>Развивайте район вокруг стадиона в духе Сергея Галицкого: парк, академию, интернат, медцентр и коммерческий квартал.</p>'+mapHtml)+summaryBox,box('Инспектор участка',inspector))
}
