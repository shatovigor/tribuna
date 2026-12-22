let anim,cam=0,clipIndex=0,slowMo=false
let liveTimer=null,livePlaying=false,liveSpeed=2,liveCursor=0,liveFilter='all',liveTab='stats'

function replay(){liveMatch(false)}
function stopLive(){if(liveTimer){clearInterval(liveTimer);liveTimer=null}livePlaying=false;cancelAnimationFrame(anim)}

function liveMatch(autoStart=true){
  if(!s.last)return toast('Сначала сыграйте хотя бы один тур')
  stopLive()
  liveFilter='all';liveTab='stats'
  liveCursor=autoStart?1:s.last.events.length
  livePlaying=autoStart
  renderLiveModal()
  if(autoStart)startLiveClock()
}

function startLiveClock(){
  if(liveTimer)clearInterval(liveTimer)
  livePlaying=true
  let ms=Math.max(120,Math.round(950/liveSpeed))
  liveTimer=setInterval(()=>{
    if(!D.open||!s.last){stopLive();return}
    if(liveCursor>=s.last.events.length){stopLive();updateLiveView();return}
    liveCursor++
    updateLiveView()
    let ev=s.last.events[liveCursor-1]
    if(ev&&ev.type==='ht'){stopLive();updateLiveView()}
  },ms)
  updateLiveView()
}

function toggleLivePlay(){
  if(!s.last)return
  if(livePlaying){stopLive();updateLiveView()}
  else{
    if(liveCursor>=s.last.events.length)liveCursor=1
    startLiveClock()
  }
}
function setLiveSpeed(sp){liveSpeed=sp;if(livePlaying)startLiveClock();else updateLiveView()}
function finishLiveNow(){stopLive();liveCursor=s.last.events.length;updateLiveView()}
function setLiveFilter(f){liveFilter=f;updateLiveView()}
function setLiveTab(t){liveTab=t;updateLiveView()}

function vipAction(kind){
  if(!s.last)return
  if(s.last.vipUsed)return toast('В этом матче указание из ложи владельца уже дано')
  s.last.vipUsed=true
  let msg='',dFan=0,dTrust=0,dMorale=0
  if(kind==='support'){msg='Владелец поддержал команду из ложи — игроки получили заряд уверенности (+3 морали).';dMorale=3;dTrust=2}
  if(kind==='attack'){msg='Владелец потребовал яркий атакующий футбол в стиле Галицкого! Болельщики в восторге (+3 доверия фанатов).';dFan=3;dMorale=2;if(s.phil)s.phil.attack=clip(s.phil.attack+2,0,100)}
  if(kind==='bonus'){
    if(s.cash<0.5)return toast('Недостаточно средств для премии (0,50 млн €)')
    money(-0.5,'Премия владельца в раздевалке')
    msg='Владелец пообещал премию 0,50 млн € за самоотдачу! (+5 морали составу).'
    dMorale=5;dTrust=3
  }
  if(kind==='youth'){msg='Владелец дал установку активнее доверять воспитанникам академии (+2 к курсу на молодёжь, +2 фанатам).';dFan=2;if(s.phil)s.phil.youth=clip(s.phil.youth+2,0,100)}
  s.fan=clip(s.fan+dFan,10,100)
  if(s.coachInfo)s.coachInfo.trust=clip(s.coachInfo.trust+dTrust,10,100)
  for(let p of mine().players)p.morale=clip((p.morale??76)+dMorale,35,99)
  let curEv=s.last.events[Math.max(0,liveCursor-1)]
  let minNow=curEv?curEv.m:45
  let scNow=curEv?curEv.score:[0,0]
  s.last.events.splice(liveCursor,0,{m:minNow,type:'vip',i:s.last.a===s.id?0:1,text:'🏛 Ложа владельца: '+msg,score:scNow,key:true})
  liveCursor++
  note('Ложа владельца • '+msg)
  toast('Указание передано команде')
  updateLiveView()
}

function shotMapSvg(r,maxMin){
  let list=(r.shots||[]).filter(x=>x.m<=maxMin)
  let dots=list.map(sh=>{
    let cx=(sh.x*3.6).toFixed(1),cy=(sh.y*2.2).toFixed(1)
    let rad=(3.5+Math.min(7,sh.xg*14)).toFixed(1)
    let fill=sh.kind==='Гол'?'#98e972':sh.i===0?'#5bc8ff':'#ff8a65'
    let stroke=sh.kind==='Гол'?'#0b1b12':'#ffffff'
    let sw=sh.kind==='Гол'?2:1
    return '<circle cx="'+cx+'" cy="'+cy+'" r="'+rad+'" fill="'+fill+'" fill-opacity="0.88" stroke="'+stroke+'" stroke-width="'+sw+'"><title>'+sh.m+'′ '+escapeText(sh.name)+' ('+sh.kind+', xG '+sh.xg.toFixed(2)+')</title></circle>'
  }).join('')
  return '<svg viewBox="0 0 360 220" class="shotmap">'+
    '<rect x="0" y="0" width="360" height="220" rx="10" fill="#185a3f"/>'+
    '<rect x="10" y="10" width="340" height="200" fill="none" stroke="#c8f5df" stroke-width="1.5" opacity=".8"/>'+
    '<line x1="180" y1="10" x2="180" y2="210" stroke="#c8f5df" stroke-width="1.5" opacity=".8"/>'+
    '<circle cx="180" cy="110" r="28" fill="none" stroke="#c8f5df" stroke-width="1.5" opacity=".8"/>'+
    '<rect x="10" y="54" width="52" height="112" fill="none" stroke="#c8f5df" stroke-width="1.5" opacity=".8"/>'+
    '<rect x="298" y="54" width="52" height="112" fill="none" stroke="#c8f5df" stroke-width="1.5" opacity=".8"/>'+
    '<rect x="10" y="82" width="18" height="56" fill="none" stroke="#c8f5df" stroke-width="1.2" opacity=".7"/>'+
    '<rect x="332" y="82" width="18" height="56" fill="none" stroke="#c8f5df" stroke-width="1.2" opacity=".7"/>'+
    dots+'</svg>'+
    '<div class="row wrap mini" style="margin-top:6px">'+
    '<span><b style="color:#98e972">●</b> Гол</span>'+
    '<span><b style="color:#5bc8ff">●</b> '+escapeText(team(r.a).name)+'</span>'+
    '<span><b style="color:#ff8a65">●</b> '+escapeText(team(r.b).name)+'</span>'+
    '<span>Размер круга = xG</span></div>'
}

function statBarRow(label,a,b){
  let na=parseFloat(a)||0,nb=parseFloat(b)||0,tot=Math.max(0.01,na+nb)
  let pa=Math.round(100*na/tot)
  return '<div class="sbar"><div class="row mini"><b>'+a+'</b><span>'+label+'</span><b>'+b+'</b></div><div class="track"><div class="fillA" style="width:'+pa+'%"></div></div></div>'
}

function renderLiveModal(){
  let r=s.last
  let heading=r.title?('Матч-центр • '+r.title):('Матч-центр • Тур '+r.round)
  modal(heading,'<div id="liveWrap"></div>')
  D.classList.add('cinema')
  D.onclose=()=>{
    stopLive()
    D.classList.remove('cinema')
    if(typeof liveFromRoundFlow!=='undefined'&&liveFromRoundFlow){
      liveFromRoundFlow=false
      if(typeof roundFlow!=='undefined'&&roundFlow)continueFixtures()
    }
  }
  updateLiveView()
}

function updateLiveView(){
  let wrap=$('#liveWrap');if(!wrap||!s.last)return
  let r=s.last,shown=r.events.slice(0,liveCursor)
  let lastEv=shown[shown.length-1]||{m:0,score:[0,0]}
  let done=liveCursor>=r.events.length
  let sc=done?[r.teams[0].score,r.teams[1].score]:lastEv.score
  let minLabel=done?(r.pen?'FT · пен. '+r.pen:'FT'):(lastEv.m>90?'90+'+(lastEv.m-90)+'′':lastEv.m+'′')
  let filtered=shown.filter(e=>liveFilter==='all'?true:liveFilter==='key'?e.key:e.type==='goal')
  let shotEvents=r.events.map((e,idx)=>({...e,_idx:idx})).filter(e=>e.has3d)

  let tickerHtml=filtered.slice().reverse().map(e=>{
    let idx=r.events.indexOf(e)
    let cls='evline'+(e.type==='goal'?' ev-goal':e.type==='red'?' ev-red':e.type==='vip'?' ev-vip':e.type==='ht'||e.type==='ft'?' ev-break':'')
    let tag=e.type==='goal'?'⚽':e.type==='save'?'🧤':e.type==='wood'?'🥅':e.type==='red'?'🟥':e.type==='yellow'?'🟨':e.type==='sub'?'🔄':e.type==='injury'?'🩹':e.type==='vip'?'🏛':'•'
    let playBtn=e.has3d?'<button class="mini-btn" onclick="open3dEvent('+idx+')">▶ 3D</button>':''
    return '<div class="'+cls+'"><span class="evmin">'+e.m+'′</span><span class="evtag">'+tag+'</span><span class="evtxt">'+escapeText(e.text)+'</span>'+playBtn+'</div>'
  }).join('')||'<p class="mini">Нажмите «Старт», чтобы запустить живую трансляцию матча.</p>'

  let t0=r.teams[0],t1=r.teams[1]
  let ratio=done?1:Math.max(0.08,lastEv.m/90)
  let liveStatsHtml=
    statBarRow('Владение, %',t0.ball,t1.ball)+
    statBarRow('Удары',Math.round(t0.shots*ratio),Math.round(t1.shots*ratio))+
    statBarRow('В створ',Math.round((t0.sot||0)*ratio),Math.round((t1.sot||0)*ratio))+
    statBarRow('xG',(t0.xg*ratio).toFixed(2),(t1.xg*ratio).toFixed(2))+
    statBarRow('Угловые',Math.round((t0.corners||0)*ratio),Math.round((t1.corners||0)*ratio))+
    statBarRow('Сейвы',Math.round((t0.saves||0)*ratio),Math.round((t1.saves||0)*ratio))+
    statBarRow('Точность паса, %',t0.passAcc||78,t1.passAcc||78)+
    statBarRow('Фолы',Math.round((t0.fouls||0)*ratio),Math.round((t1.fouls||0)*ratio))+
    statBarRow('ЖК / КК',t0.yc+'/'+t0.rc,t1.yc+'/'+t1.rc)+
    (done&&r.motm&&r.motm.name?'<div class="line" style="margin-top:8px"><b>★ Игрок матча:</b> '+escapeText(r.motm.name)+' ('+r.motm.rating.toFixed(1)+')</div>':'')

  let ratingsHtml=''
  if(r.ratings){
    ratingsHtml='<div class="rcols">'+[0,1].map(si=>{
      let list=[...(r.ratings[si]||[])].sort((a,b)=>b.r-a.r)
      return '<div><label>'+escapeText(team(si?r.b:r.a).name)+'</label>'+list.map(p=>'<div class="row mini line"><span>'+p.p.toUpperCase()+' '+escapeText(p.n)+(p.acad?' <small class="green">В</small>':'')+(p.g?' ⚽'+p.g:'')+(p.a?' 👟'+p.a:'')+'</span><b class="'+(p.r>=7.4?'green':p.r<6.0?'red':'')+'">'+p.r.toFixed(1)+'</b></div>').join('')+'</div>'
    }).join('')+'</div>'
  }

  let rightPanel=liveTab==='stats'?liveStatsHtml:liveTab==='shots'?shotMapSvg(r,done?120:lastEv.m):ratingsHtml

  wrap.innerHTML=
    '<div class="scoreboard">'+
      '<div class="sb-team">'+club(r.a)+'<small>'+t0.form+' • '+styles[t0.style]+'</small></div>'+
      '<div class="sb-mid"><div class="sb-score">'+sc[0]+' : '+sc[1]+'</div><div class="sb-clock">'+minLabel+' • '+(r.crowd||20000).toLocaleString('ru-RU')+' зр.</div></div>'+
      '<div class="sb-team right">'+club(r.b)+'<small>'+t1.form+' • '+styles[t1.style]+'</small></div>'+
    '</div>'+
    '<div class="row wrap" style="margin:8px 0;gap:6px">'+
      '<button class="primary" onclick="toggleLivePlay()">'+(livePlaying?'⏸ Пауза':done?'↻ Повтор лайва':'▶ Старт')+'</button>'+
      [1,2,4,8].map(sp=>'<button class="'+(liveSpeed===sp?'playing':'')+'" onclick="setLiveSpeed('+sp+')">'+sp+'x</button>').join('')+
      (!done?'<button onclick="finishLiveNow()">⏭ Сразу к итогу</button>':'')+
      '<span style="margin-left:auto" class="row wrap">'+
        '<button class="'+(liveFilter==='all'?'playing':'')+'" onclick="setLiveFilter(\'all\')">Все</button>'+
        '<button class="'+(liveFilter==='key'?'playing':'')+'" onclick="setLiveFilter(\'key\')">Ключевые</button>'+
        '<button class="'+(liveFilter==='goal'?'playing':'')+'" onclick="setLiveFilter(\'goal\')">Голы</button>'+
      '</span>'+
    '</div>'+
    '<div class="vip-bar">'+
      '<small>🏛 Ложа владельца'+(r.vipUsed?' (указание передано)':'')+':</small>'+
      '<button '+(r.vipUsed?'disabled':'')+' onclick="vipAction(\'support\')">Поддержать</button>'+
      '<button '+(r.vipUsed?'disabled':'')+' onclick="vipAction(\'attack\')">Атакующий стиль</button>'+
      '<button '+(r.vipUsed?'disabled':'')+' onclick="vipAction(\'bonus\')">Премия 0,5 млн</button>'+
      '<button '+(r.vipUsed?'disabled':'')+' onclick="vipAction(\'youth\')">Шанс воспитаннику</button>'+
    '</div>'+
    '<div id="panel3d" style="display:none;margin:10px 0">'+
      '<canvas id="field" width="960" height="460"></canvas>'+
      '<div class="row wrap" style="margin-top:4px">'+
        '<div class="row wrap">'+
          ['Трибуна','За воротами','Сверху'].map((t,i)=>'<button class="'+(cam===i?'playing':'')+'" onclick="cam='+i+';play(clipIndex)">'+t+'</button>').join('')+
          '<button class="'+(slowMo?'playing':'')+'" onclick="slowMo=!slowMo;play(clipIndex)">0.5x Слоу-мо</button>'+
        '</div>'+
        '<button onclick="$(\'#panel3d\').style.display=\'none\';cancelAnimationFrame(anim)">Скрыть 3D</button>'+
      '</div>'+
      '<div class="clips">'+shotEvents.map(e=>'<button class="'+(e.kind==='Гол'?'goal':'')+'" onclick="play('+e._idx+')">'+e.m+'′ '+escapeText(e.name.split(' ')[0])+' · '+e.kind+'</button>').join('')+'</div>'+
    '</div>'+
    '<div class="live-grid">'+
      '<div class="ticker-box"><label>Текстовая трансляция ('+shown.length+'/'+r.events.length+')</label><div class="ticker">'+tickerHtml+'</div></div>'+
      '<div class="stats-box">'+
        '<div class="row wrap" style="margin-bottom:8px">'+
          '<button class="'+(liveTab==='stats'?'playing':'')+'" onclick="setLiveTab(\'stats\')">Статистика</button>'+
          '<button class="'+(liveTab==='shots'?'playing':'')+'" onclick="setLiveTab(\'shots\')">Карта ударов</button>'+
          '<button class="'+(liveTab==='ratings'?'playing':'')+'" onclick="setLiveTab(\'ratings\')">Оценки</button>'+
        '</div>'+rightPanel+
      '</div>'+
    '</div>'
}

function open3dEvent(idx){
  stopLive()
  let p=$('#panel3d');if(p)p.style.display='block'
  play(idx)
}

function play(index){
  cancelAnimationFrame(anim)
  let r=s.last;if(!r)return
  let e=r.events[index]
  if(!e||!e.has3d){
    let fallback=r.events.findIndex(x=>x.has3d)
    if(fallback<0)return
    index=fallback;e=r.events[index]
  }
  clipIndex=index
  let p=$('#panel3d');if(p)p.style.display='block'
  let c=$('#field');if(!c)return
  let g=c.getContext('2d'),W=c.width,H=c.height,i=e.i,dir=i?-1:1
  let col=['#'+colors[r.a],'#'+colors[r.b]],start=performance.now()
  let dur=slowMo?8200:4400
  let ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
  let sideInit=r.initial[i]||[]
  let shooterSlot=sideInit[e.idx]||[e.name,3,0.5]
  let passerSlot=sideInit[e.from]||sideInit[Math.min(5,sideInit.length-1)]||['Партнёр',2,0.4]
  let passFrom=[dir*(12+e.quality*16),(passerSlot[2]-.5)*40,0]
  let shotFrom=[dir*(31+e.quality*16),(shooterSlot[2]-.5)*28+e.lane*4,0]
  let goalX=dir*52.5,goalEnd=[goalX+(e.kind==='Гол'?dir*2.2:e.kind==='Штанга'?-dir*1.4:0),e.kind==='Гол'?e.target*0.58:e.kind==='Штанга'?3.66*(e.target>=0?1:-1):e.kind==='Сейв'?e.target*0.5:e.target*1.45,e.kind==='Гол'?1.2:e.kind==='Штанга'?2.3:e.kind==='Мимо'?3.1:1.1]
  let saveTo=[goalX-dir*4.5,e.lane*11,2.2]
  let cams=[[dir*22,-54,23,dir*36,0,1.2],[goalX+dir*16,e.lane*10,9.5,shotFrom[0],shotFrom[1]*.3,1],[dir*24,-3,60,dir*34,0,0]]
  let [cx,cy,cz,tx,ty,tz]=cams[cam]||cams[0]
  let norm=v=>{let l=Math.hypot(...v)||1;return v.map(x=>x/l)}
  let cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  let f=norm([tx-cx,ty-cy,tz-cz]),right=norm(cross(f,[0,0,1])),up=cross(right,f)
  let proj=([x,y,z])=>{let v=[x-cx,y-cy,z-cz],d=Math.max(1.5,v[0]*f[0]+v[1]*f[1]+v[2]*f[2]),k=680/d;return [W/2+(v[0]*right[0]+v[1]*right[1]+v[2]*right[2])*k,H/2-(v[0]*up[0]+v[1]*up[1]+v[2]*up[2])*k,k]}
  let poly=(pts,fill,stroke,w=1.8)=>{g.beginPath();pts.forEach((pt,k)=>{let [X,Y]=proj(pt);k?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
  let line3=(a,b,stroke,w=2)=>{let [x1,y1]=proj(a),[x2,y2]=proj(b);g.strokeStyle=stroke;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
  let frame=now=>{
    let t=clip((now-start)/dur,0,1)
    let sky=g.createLinearGradient(0,0,0,H)
    sky.addColorStop(0,'#061322');sky.addColorStop(.45,'#153048');sky.addColorStop(1,'#0c1e18')
    g.fillStyle=sky;g.fillRect(0,0,W,H)
    poly([[-56,36,0],[56,36,0],[60,52,18],[-60,52,18]],'#132536','#243c52',1.2)
    poly([[dir*54,-36,0],[dir*54,36,0],[dir*68,42,16],[dir*68,-42,16]],'#102030','#243c52',1.2)
    for(let lx of [-38,0,38]){let [fx,fy]=proj([lx,48,22]);let gr=g.createRadialGradient(fx,fy,2,fx,fy,58);gr.addColorStop(0,'rgba(220,250,255,.55)');gr.addColorStop(1,'rgba(120,210,255,0)');g.fillStyle=gr;g.beginPath();g.arc(fx,fy,58,0,Math.PI*2);g.fill()}
    for(let k=0;k<12;k++)poly([[-52.5+k*8.75,-34,0],[-52.5+(k+1)*8.75,-34,0],[-52.5+(k+1)*8.75,34,0],[-52.5+k*8.75,34,0]],k%2?'#1f724d':'#288057')
    poly([[-52.5,-34,0],[52.5,-34,0],[52.5,34,0],[-52.5,34,0]],null,'#e2fbee',2)
    line3([0,-34,0],[0,34,0],'#e2fbee',1.8)
    for(let d of [-1,1]){
      poly([[d*52.5,-20.16,0],[d*36,-20.16,0],[d*36,20.16,0],[d*52.5,20.16,0]],null,'#e2fbee',1.8)
      poly([[d*52.5,-9.16,0],[d*47,-9.16,0],[d*47,9.16,0],[d*52.5,9.16,0]],null,'#e2fbee',1.5)
      let gx=d*52.5
      poly([[gx,-3.66,0],[gx+d*2.4,-3.66,0],[gx+d*2.4,3.66,0],[gx,3.66,0]],'rgba(255,255,255,.10)','#dce9f4',1.3)
      poly([[gx,-3.66,2.44],[gx+d*2.4,-3.66,2.44],[gx+d*2.4,3.66,2.44],[gx,3.66,2.44]],'rgba(255,255,255,.08)','#dce9f4',1.3)
      for(let sgn of [-1,1]){line3([gx,sgn*3.66,0],[gx,sgn*3.66,2.44],'#ffffff',3);line3([gx+d*2.4,sgn*3.66,0],[gx+d*2.4,sgn*3.66,2.44],'#c9d9e6',1.3)}
      line3([gx,-3.66,2.44],[gx,3.66,2.44],'#ffffff',3)
    }
    let ball=t<.38?lerp(passFrom,shotFrom,ease(t/.38)):t<.78?lerp(shotFrom,goalEnd,ease((t-.38)/.40)):e.kind==='Сейв'?lerp(goalEnd,saveTo,ease((t-.78)/.22)):e.kind==='Штанга'?lerp(goalEnd,[goalX-dir*7,e.target*1.2,0.5],ease((t-.78)/.22)):goalEnd
    if(t>=.38&&t<.78)ball[2]+=Math.sin((t-.38)/.40*Math.PI)*(e.gtype==='головой'?2.8:1.5)
    let objects=[]
    r.initial.forEach((arr,side)=>{
      let d=side?-1:1
      arr.forEach(([name,k,y],idx)=>{
        let pos=[d*[-49,-28,-8,14][k],(y-.5)*52,0]
        if(side===i&&idx===e.idx)pos=lerp([shotFrom[0]-dir*9,shotFrom[1]-e.lane*4,0],shotFrom,ease(Math.min(1,t/.42)))
        else if(side===i&&idx===e.from)pos=lerp([passFrom[0]-dir*4,passFrom[1],0],passFrom,ease(Math.min(1,t/.32)))
        else if(side!==i&&k===0)pos=lerp([goalX-dir*2.2,0,0],[goalX-dir*2.2,clip(goalEnd[1]*.82,-3.3,3.3),t>.48&&t<.82?0.5:0],ease(clip((t-.35)/.42,0,1)))
        else pos[0]=clip(pos[0]+(ball[0]-pos[0])*.26,-50,50)
        let [X,Y,sz]=proj(pos)
        objects.push([Y,()=>{
          let r0=Math.max(4,.52*sz),h0=Math.max(10,1.72*sz)
          g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(X,Y,r0*.9,r0*.4,0,0,Math.PI*2);g.fill()
          g.fillStyle=col[side];g.strokeStyle='#ffffff';g.lineWidth=1.5
          g.beginPath();g.roundRect(X-r0*.55,Y-h0*.8,r0*1.1,h0*.62,3);g.fill();g.stroke()
          g.fillStyle='#f4d5b6';g.beginPath();g.arc(X,Y-h0*.96,r0*.38,0,Math.PI*2);g.fill()
          if(side===i&&(idx===e.idx||idx===e.from)){
            g.font='bold 12px Segoe UI';g.textAlign='center';g.fillStyle='#f2ffe0'
            g.fillText(name.split(' ')[0],X,Y-h0*1.25)
          }
        }])
      })
    })
    objects.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]())
    let [BX,BY,bsz]=proj(ball),[SX,SY]=proj([ball[0],ball[1],0])
    g.fillStyle='rgba(0,0,0,.38)';g.beginPath();g.ellipse(SX,SY,Math.max(3,.18*bsz),Math.max(1.5,.09*bsz),0,0,Math.PI*2);g.fill()
    g.fillStyle='#fff';g.strokeStyle='#162937';g.lineWidth=1.6;g.beginPath();g.arc(BX,BY,Math.max(3.5,.16*bsz),0,Math.PI*2);g.fill();g.stroke()
    if(e.kind==='Гол'&&t>=.74){
      g.fillStyle='rgba(152,233,114,'+(0.22*Math.sin((t-.74)/.26*Math.PI))+')';g.fillRect(0,0,W,H)
    }
    g.textAlign='left';g.fillStyle='rgba(8,20,34,.9)';g.fillRect(18,16,520,48)
    g.font='bold 18px Segoe UI';g.fillStyle=e.kind==='Гол'?'#98e972':'#e5f4ff'
    g.fillText(e.m+'′  '+team(i?r.b:r.a).name+'  •  '+e.name+'  ('+(t<.72?'Атака':e.kind)+')  xG '+e.chance.toFixed(2),32,46)
    if(t<1&&D.open)anim=requestAnimationFrame(frame)
  }
  anim=requestAnimationFrame(frame)
}
