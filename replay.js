let anim,cam=0,clipIndex=0,liveActions=false,replaySpeed=1,replayPaused=false,replayProgress=0
let liveTimer=null,livePlaying=false,liveSpeed=2,liveCursor=0,liveFilter='all',liveTab='stats'

function replay(){liveMatch(false)}
let standAudio32=null,lastRoar32=null
function muteStand32(){
 if(standAudio32)standAudio32.ctx.close().catch(()=>{})
 standAudio32=null
}
function sound32(b){
 if(standAudio32){muteStand32();b.textContent='Звук трибун';return}
 try{
 const ctx=new AudioContext(),src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain()
 standAudio32={ctx,volume}
 const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=buf.getChannelData(0)
 for(let j=0;j<d.length;j++)d[j]=(Math.random()*2-1)*(.75+.2*Math.sin(12*Math.PI*j/d.length))
 src.buffer=buf;src.loop=true;filter.type='bandpass';filter.frequency.value=590;filter.Q.value=.75
 volume.gain.value=.08;src.connect(filter).connect(volume).connect(ctx.destination);src.start()
 b.textContent='Выключить звук'
 }catch(err){muteStand32();b.textContent='Звук недоступен'}
}
function stopLive(){muteStand32();if(liveTimer){clearInterval(liveTimer);liveTimer=null}livePlaying=false;cancelAnimationFrame(anim)}

function liveMatch(autoStart=true){
  if(!s.last)return toast('Сначала сыграйте хотя бы один тур')
  stopLive()
  liveFilter='all';liveTab='stats'
  liveActions=autoStart;  liveCursor=autoStart?1:s.last.events.length
  livePlaying=autoStart
  renderLiveModal()
  if(autoStart)startLiveClock()
}

function startLiveClock(){
  if(liveTimer)clearInterval(liveTimer)
  livePlaying=true
  let ms=Math.max(100,Math.round(920/liveSpeed))
  liveTimer=setInterval(()=>{
    if(!D.open||!s.last){stopLive();return}
    if(onPitch){
      if(isSimPaused())return
      stepPitch();updateLiveView()
      if(!onPitch||s.last.events.at(-1)?.type==='ht'){stopLive();updateLiveView()}
      return
    }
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
    cancelAnimationFrame(anim);let panel=$('#panel3d');if(panel)panel.style.display='none'
    if(!onPitch&&liveCursor>=s.last.events.length){liveCursor=1;liveActions=false}
    startLiveClock()
  }
}
function setLiveSpeed(sp){liveSpeed=sp;if(livePlaying)startLiveClock();else updateLiveView()}
function finishLiveNow(){stopLive();if(onPitch)stepPitch(true);liveCursor=s.last.events.length;updateLiveView()}
function setLiveFilter(f){liveFilter=f;updateLiveView()}
function setLiveTab(t){liveTab=t;updateLiveView()}
function setReplayCam(c){cam=c;if(s.last)play(clipIndex,true)}
function setReplaySpeed(sp){replaySpeed=sp;if(s.last)play(clipIndex,true)}
function toggle3dPause(){replayPaused=!replayPaused;let b=$('#btn3dPause');if(b)b.textContent=replayPaused?'▶ Продолжить 3D':'⏸ Пауза 3D'}

function vipAction(kind){
  if(!s.last)return
  if(s.last.vipUsed)return toast('В этом матче указание из ложи владельца уже дано')
  if(!['support','youth','attack','bonus'].includes(kind)||!liveActions||(!onPitch&&liveCursor>=s.last.events.length)||![s.last.a,s.last.b].includes(s.id))return
  let msg='',dFan=0,dTrust=0,dMorale=0
  if(kind==='support'){msg='Владелец поддержал команду из ложи — игроки получили заряд уверенности (+3 морали).';dMorale=3;dTrust=2}
  if(kind==='attack'){msg='Владелец потребовал яркий атакующий футбол в стиле Галицкого! Болельщики в восторге (+3 доверия фанатов).';dFan=3;dMorale=2;if(s.phil)s.phil.attack=clip(s.phil.attack+2,0,100)}
  if(kind==='bonus'){
    if(s.cash<0.5)return toast('Недостаточно средств для премии (0,50 млн €)')
    money(-0.5,'Премия владельца в раздевалке')
    msg='Владелец пообещал премию 0,50 млн € за самоотдачу! (+5 морали составу).'
    dMorale=5;dTrust=3
  }
  if(onPitch)s.last.order=kind
  s.last.vipUsed=true
  if(kind==='youth'){msg='Владелец дал установку активнее доверять воспитанникам академии (+2 к курсу на молодёжь, +2 фанатам).';dFan=2;if(s.phil)s.phil.youth=clip(s.phil.youth+2,0,100)}
  s.fan=clip(s.fan+dFan,10,100)
  if(s.coachInfo)s.coachInfo.trust=clip(s.coachInfo.trust+dTrust,10,100)
  for(let p of mine().players)p.morale=clip((p.morale??76)+dMorale,35,99)
  let curEv=s.last.events[Math.max(0,liveCursor-1)]
  let minNow=s.last.minute??curEv?.m??45
  let scNow=curEv?curEv.score:[0,0]
  s.last.events.splice(liveCursor,0,{m:minNow,type:'vip',i:s.last.a===s.id?0:1,text:'🏛 Ложа владельца: '+msg,score:scNow,key:true})
  liveCursor++
  note('Ложа владельца • '+msg)
  toast('Указание передано команде')
  updateLiveView()
}

function shotMapSvg(r,maxMin){
  let dots=(r.shots||[]).filter(sh=>sh.m<=maxMin).map(sh=>{
    // Стандарты записаны относительно ворот, удары с игры в координатах поля.
    const relative=typeof sh.goal==='boolean'
    let x=10+3.1*(relative&&sh.i===1?100-sh.x:sh.x)
    let y=10+1.9*(relative?50+sh.y:sh.y)

    let rad=clip(4+(sh.xg||0.1)*13,4,13)
    let fill=(sh.goal||sh.kind==='Гол')?'#98e972':(sh.sot||sh.kind==='Сейв')?'#f4d06f':'#ff8a8a'
    let stroke=sh.i===0?'#'+colors[r.a]:'#'+colors[r.b]
    return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+rad.toFixed(1)+'" fill="'+fill+'" fill-opacity="0.86" stroke="'+stroke+'" stroke-width="2"><title>'+sh.m+'\' '+escapeText(sh.name)+' ('+(sh.kind||'')+', xG '+(sh.xg||0).toFixed(2)+')</title></circle>'
  }).join('')
  return '<svg viewBox="0 0 330 210" style="width:100%;border-radius:10px;background:#103826;border:1px solid #2b6447">'+
    '<rect x="10" y="10" width="310" height="190" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/>'+
    '<line x1="165" y1="10" x2="165" y2="200" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>'+
    '<circle cx="165" cy="105" r="24" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>'+
    '<rect x="10" y="55" width="46" height="100" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/>'+
    '<rect x="274" y="55" width="46" height="100" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/>'+
    '<rect x="10" y="82" width="16" height="46" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1"/>'+
    '<rect x="304" y="82" width="16" height="46" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1"/>'+
    dots+'</svg>'+
    '<div class="row mini" style="margin-top:4px"><span>🟢 Гол　🟡 В створ　🔴 Мимо/Блок</span><span>Размер круга = xG</span></div>'
}

function statBarRow(label,v1,v2,fmtFn=x=>x){
  let n1=Number(v1)||0,n2=Number(v2)||0,tot=n1+n2||1
  let p1=Math.round(100*n1/tot)
  return '<div class="stat-bar-wrap"><div class="row mini"><b>'+fmtFn(n1)+'</b><small>'+label+'</small><b>'+fmtFn(n2)+'</b></div><div class="stat-bar"><div style="width:'+p1+'%"></div></div></div>'
}

function renderLiveModal(){
  let r=s.last;if(!r)return
  let isHome=r.a===s.id,isIn=r.a===s.id||r.b===s.id

  D.className='cinema'
  D.innerHTML=
    '<style>dialog:has(#panel3d){width:min(1060px,95vw)!important}#panel3d .clips{max-height:110px;overflow:auto}#panel3d .clips [aria-current="true"]{outline:2px solid #98e972;outline-offset:-2px}#clipInfo{margin-top:8px;font-weight:600;color:#e2e8f0}</sty'+'le>'+
    '<div class="row"><h3>' +escapeText(r.title||('Матч-центр • Тур '+r.round))+(r.stage?' • '+escapeText(r.stage):'')+(r.crowd?' • '+r.crowd.toLocaleString('ru-RU')+' зрит.':'')+'</h3><button onclick="D.close()">Закрыть</button></div>'+
    '<div id="liveScoreboard" class="scoreboard"></div>'+
    '<div class="row wrap" style="margin:8px 0;gap:6px">'+
      '<button onclick="sound32(this)">Звук трибун</button><button id="btnLivePlay" class="primary" onclick="toggleLivePlay()">⏸ Пауза</button>'+
      '<button class="'+(liveSpeed===1?'playing':'')+'" onclick="setLiveSpeed(1)">1x</button>'+
      '<button class="'+(liveSpeed===2?'playing':'')+'" onclick="setLiveSpeed(2)">2x</button>'+
      '<button class="'+(liveSpeed===4?'playing':'')+'" onclick="setLiveSpeed(4)">4x</button>'+
      '<button onclick="finishLiveNow()">⏭ К итогу</button>'+
      '<button id="lastClip" disabled>🎬 Последний момент</button>'+
    '</div>'+
    (isIn?'<div class="vip-bar"><small>🏛 Ложа владельца ('+(isHome?'дома':'в гостях')+'):</small>'+
      '<button onclick="vipAction(\'support\')" '+(r.vipUsed?'disabled':'')+'>Поддержать команду</button>'+
      '<button onclick="vipAction(\'attack\')" '+(r.vipUsed?'disabled':'')+'>Атакующий стиль</button>'+
      '<button onclick="vipAction(\'bonus\')" '+(r.vipUsed?'disabled':'')+'>Премия 0,50 млн €</button>'+
      '<button onclick="vipAction(\'youth\')" '+(r.vipUsed?'disabled':'')+'>Ставка на академию</button>'+
    '</div>':'')+
    '<div id="panel3d" style="display:none;margin:8px 0;padding:10px;background:#081624;border:1px solid #223b4d;border-radius:12px">'+
      '<div class="row wrap" style="margin-bottom:6px;gap:6px">'+
        '<strong>3D-стадион • повтор момента</strong>'+
        '<div class="row wrap" style="gap:5px">'+
          '<button class="'+(cam===0?'playing':'')+'" onclick="setReplayCam(0)">3D ТВ</button>'+
          '<button class="'+(cam===1?'playing':'')+'" onclick="setReplayCam(1)">За воротами</button>'+
          '<button class="'+(cam===2?'playing':'')+'" onclick="setReplayCam(2)">Тактика 2D</button>'+
          '<button onclick="setReplaySpeed(0.5)">0.5x</button>'+
          '<button onclick="setReplaySpeed(1)">1x</button>'+
          '<button onclick="setReplaySpeed(2)">2x</button>'+
          '<button id="btn3dPause" onclick="toggle3dPause()">⏸ Пауза 3D</button>'+
          '<button onclick="document.getElementById(\'panel3d\').style.display=\'none\';cancelAnimationFrame(anim)">Скрыть 3D</button>'+
        '</div>'+
      '</div>'+
      '<div id="clipInfo"></div><canvas id="field" width="960" height="460"></canvas>'+
      '<div class="clips"></div>'+
    '</div>'+
    '<div id="liveBody"></div>'
  D.onclose=()=>{stopLive();D.className='';D.onclose=null;if(liveFromRoundFlow){liveFromRoundFlow=false;continueFixtures()}}
  if(!D.open)D.showModal()
  updateLiveView()
}

function updateLiveView(){
  let r=s.last;if(!r)return
  let shown=r.events.slice(0,liveCursor)
  let lastEv=shown[shown.length-1]||r.events[0]||{m:0,score:[0,0],type:'ko'}
  let finished=!onPitch&&liveCursor>=r.events.length
  let curMin=r.minute??lastEv.m??0
  const keyClips=shown.map((e,i)=>e.has3d?{e,i}:null).filter(Boolean)
  const available=finished?r.shots:(r.shots||[]).slice(0,keyClips.length)
  const latest=$('#lastClip'),strip=$('#panel3d .clips')
  if(latest){
    latest.disabled=!keyClips.length
    latest.onclick=()=>open3dEvent(keyClips.at(-1)?.i)
  }
  if(strip&&strip.childElementCount!==keyClips.length)strip.innerHTML=keyClips.map(({e,i})=>'<button onclick="open3dEvent('+i+')" class="'+(e.kind==='Гол'?'goal':'')+'">'+e.m+'\' '+(e.kind==='Гол'?'⚽ ':e.kind==='Сейв'?'🧤 ':e.kind==='Штанга'?'🪵 ':'🎯 ')+escapeText(e.name)+'</button>').join('')
  D.querySelectorAll?.('.vip-bar button').forEach(b=>b.disabled=finished||!liveActions||!!r.vipUsed)
  D.querySelectorAll?.('[onclick^="setLiveSpeed"]').forEach((b,i)=>b.classList.toggle('playing',liveSpeed===[1,2,4][i]))
  let sc=finished?[r.teams[0].score,r.teams[1].score]:(lastEv.score||[0,0])
  let sb=$('#liveScoreboard')
  if(sb){
    let stTxt=finished?(r.pen?'Матч завершён • '+escapeText(r.pen):'Матч завершён'):lastEv.type==='ht'?'Перерыв (45\')':livePlaying?'Идёт матч • '+curMin+'\'':'Пауза • '+curMin+'\''
    let goalsA=shown.filter(e=>e.type==='goal'&&e.i===0).map(e=>e.m+'\' '+escapeText(e.name)).join(', ')
    let goalsB=shown.filter(e=>e.type==='goal'&&e.i===1).map(e=>e.m+'\' '+escapeText(e.name)).join(', ')
    sb.innerHTML=
      '<div class="sb-team">'+club(r.a)+'<small class="mini">'+escapeText(r.teams[0].form)+' • '+escapeText(r.teams[0].style)+'</small>'+(goalsA?'<small class="green">'+goalsA+'</small>':'')+'</div>'+
      '<div class="sb-mid"><div class="sb-score">'+sc[0]+' : '+sc[1]+'</div><div class="sb-clock">'+stTxt+'</div>'+(r.motm&&finished?'<div class="mini green">★ Игрок матча: '+escapeText(r.motm.name)+' ('+r.motm.rating+')</div>':'')+'</div>'+
      '<div class="sb-team right">'+club(r.b)+'<small class="mini">'+escapeText(r.teams[1].form)+' • '+escapeText(r.teams[1].style)+'</small>'+(goalsB?'<small class="green">'+goalsB+'</small>':'')+'</div>'
  }
  if(standAudio32&&lastEv!==lastRoar32&&lastEv?.type==='goal'){
    const {ctx,volume}=standAudio32,t=ctx.currentTime
    volume.gain.cancelScheduledValues(t);volume.gain.setTargetAtTime(.31,t,.06);volume.gain.setTargetAtTime(.08,t+1,.65)
  }
  lastRoar32=lastEv
  let bp=$('#btnLivePlay')
  if(bp)bp.textContent=finished?'↺ Повторить матч':livePlaying?'⏸ Пауза':(lastEv.type==='ht'?'▶ 2-й тайм':'▶ Продолжить')
  let list=shown.filter(e=>liveFilter==='all'||e.key||e.type==='goal'||e.type==='ht'||e.type==='ft'||(e.type==='rc'||e.type==='red')||e.type==='vip').slice().reverse()
  let tickerHtml=list.map(e=>{
    let origIdx=r.events.indexOf(e)
    let cls=e.type==='goal'?'ev-goal':(e.type==='rc'||e.type==='red')?'ev-red':e.type==='vip'?'ev-vip':(e.type==='ht'||e.type==='ft')?'ev-mark':''
    return '<div class="ev-row '+cls+'"><span class="ev-min">'+e.m+'\'</span><span class="ev-txt">'+escapeText(e.text)+'</span>'+(e.has3d?'<button class="mini-btn" onclick="open3dEvent('+origIdx+')">3D</button>':'')+'</div>'
  }).join('')
  let t0=r.teams[0],t1=r.teams[1]
  let rightPanel=''
  if(liveTab==='stats'){
    if(!finished){
      rightPanel=['Удары','В створ','Ожидаемые голы (xG)','Явные моменты','Сейвы','Удаления'].map((title,k)=>{
        const value=i=>{
          const shots=available.filter(sh=>sh.i===i)
          return [shots.length,shots.filter(sh=>sh.goal||sh.sot||['Гол','Сейв'].includes(sh.kind)).length,
            shots.reduce((sum,sh)=>sum+(sh.xg||0),0),shots.filter(sh=>sh.xg>=0.3).length,
            available.filter(sh=>sh.i!==i&&sh.kind==='Сейв').length,
            shown.filter(e=>e.i===i&&['red','rc'].includes(e.type)).length][k]
        }
        return statBarRow(title,value(0),value(1),k===2?x=>x.toFixed(2):undefined)
      }).join('')+'<p class="mini">Полная статистика после финального свистка</p>'
    }else rightPanel=
        statBarRow('Владение мячом',t0.ball,t1.ball,x=>x+'%')+
      statBarRow('Ожидаемые голы (xG)',(t0.xg).toFixed(2),(t1.xg).toFixed(2),x=>Number(x).toFixed(2))+
      statBarRow('Удары (всего)',Math.round(t0.shots),Math.round(t1.shots))+
      statBarRow('Удары в створ',Math.round(t0.sot),Math.round(t1.sot))+
      statBarRow('Явные моменты',Math.round((t0.bigChances||0)),Math.round((t1.bigChances||0)))+
      statBarRow('Передачи (точность)',t0.passAcc,t1.passAcc,x=>x+'%')+
      statBarRow('Передачи (всего)',Math.round((t0.passes||360)),Math.round((t1.passes||360)))+
      statBarRow('Отборы',Math.round((t0.tackles||14)),Math.round((t1.tackles||14)))+
      statBarRow('Перехваты',Math.round((t0.interceptions||10)),Math.round((t1.interceptions||10)))+
      statBarRow('Сейвы вратарей',Math.round(t0.saves),Math.round(t1.saves))+
      statBarRow('Угловые',Math.round(t0.corners),Math.round(t1.corners))+
      statBarRow('Фолы',Math.round(t0.fouls),Math.round(t1.fouls))+
      statBarRow('Жёлтые карточки',Math.round(t0.yc),Math.round(t1.yc))+
      ((t0.rc||t1.rc)?statBarRow('Красные карточки',t0.rc,t1.rc):'')
  }else if(liveTab==='shots'){
    rightPanel=shotMapSvg({...r,shots:available},finished?Infinity:curMin)
  }else if(!finished){rightPanel='<p>Оценки игроков появятся после финального свистка.</p>'}else{
    let ratTbl=sideIdx=>{
      let arr=(r.ratings?.[sideIdx]||[]).slice().sort((a,b)=>b.r-a.r)
      return '<div style="margin-bottom:8px"><b>'+escapeText(team(sideIdx===0?r.a:r.b).name)+'</b>'+
        tbl('Игрок|Поз|Мин|Г/А|Оц.',arr.map(x=>'<tr><td>'+escapeText(x.n)+(x.acad?' <small class="green">★</small>':'')+'</td><td>'+x.p.toUpperCase()+'</td><td>'+x.mins+'\'</td><td>'+x.g+'/'+x.a+'</td><td><b class="'+(x.r>=7.5?'green':x.r<6?'red':'')+'">'+x.r.toFixed(1)+'</b></td></tr>').join(''))+
      '</div>'
    }
    rightPanel=ratTbl(0)+ratTbl(1)
  }
  let body=$('#liveBody')
  if(body){
    body.innerHTML='<div class="live-grid">'+
      '<div class="ticker-box">'+
        '<div class="row wrap"><b>Текстовая трансляция</b><div><button class="'+(liveFilter==='all'?'playing':'')+'" onclick="setLiveFilter(\'all\')">Все события</button> <button class="'+(liveFilter==='key'?'playing':'')+'" onclick="setLiveFilter(\'key\')">Только ключевые</button></div></div>'+
        '<div class="ticker">'+tickerHtml+'</div>'+
      '</div>'+
      '<div class="stats-box">'+
        '<div class="row wrap" style="margin-bottom:8px">'+
          '<button class="'+(liveTab==='stats'?'playing':'')+'" onclick="setLiveTab(\'stats\')">Статистика</button>'+
          '<button class="'+(liveTab==='shots'?'playing':'')+'" onclick="setLiveTab(\'shots\')">Карта ударов</button>'+
          '<button class="'+(liveTab==='ratings'?'playing':'')+'" onclick="setLiveTab(\'ratings\')">Оценки</button>'+
        '</div>'+rightPanel+
      '</div>'+
    '</div>'
  }
}

function open3dEvent(idx){
  if(!(idx>=0&&idx<liveCursor&&s.last?.events[idx]?.has3d))return
  stopLive();updateLiveView()
  replayPaused=false;let pause=$('#btn3dPause');if(pause)pause.textContent='⏸ Пауза 3D'
  let p=$('#panel3d');if(p)p.style.display='block'
  play(idx)
}

function play(index,resume=false){
  if(!(index>=0&&index<liveCursor&&s.last?.events[index]?.has3d))return
  cancelAnimationFrame(anim)
  let r=s.last;if(!r)return
  let e=r.events[index]
  D.querySelectorAll?.('[onclick^="setReplayCam"]').forEach((b,i)=>b.classList.toggle('playing',i===cam))
  D.querySelectorAll?.('[onclick^="setReplaySpeed"]').forEach((b,i)=>b.classList.toggle('playing',[0.5,1,2][i]===replaySpeed))




  clipIndex=index
  let info=$('#clipInfo')
  if(info)info.textContent=e.m+"' • "+team(e.i?r.b:r.a).name+' • '+e.name+' • '+(e.kind||'Момент')+((e.chance??e.xg)!=null?' • xG '+Number(e.chance??e.xg).toFixed(2):'')
  D.querySelectorAll?.('.clips button').forEach(b=>b.setAttribute('aria-current',String(b.getAttribute('onclick')==='open3dEvent('+index+')')))
  let p=$('#panel3d');if(p)p.style.display='block'
  let c=$('#field');if(!c)return
  let g=c.getContext('2d'),W=c.width,H=c.height,i=e.i,dir=i?-1:1
  let col=['#'+colors[r.a],'#'+colors[r.b]]
  let dur=4600/replaySpeed
  let lastTs=performance.now()
  if(!resume||replayProgress>=1)replayProgress=0
  let ease=t=>t*t*(3-2*t)
  let lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
  let sideInit=r.initial[i]||[]
  let defInit=r.initial[1-i]||[]
  let shooterSlot=sideInit[e.idx]||[e.name,3,0.5]
  let passerSlot=sideInit[e.from]||sideInit[Math.min(5,sideInit.length-1)]||['Партнёр',2,0.4]
  let passFrom=[dir*(10+(e.quality||0.5)*16),(passerSlot[2]-.5)*42,0]
  let shotFrom=[dir*(30+(e.quality||0.5)*17),(shooterSlot[2]-.5)*28+(e.lane||0)*4,0]
  let goalX=dir*52.5
  let goalEnd=[
    goalX+(e.kind==='Гол'?dir*2.4:e.kind==='Штанга'?-dir*1.2:0),
    e.kind==='Гол'?(e.target||0)*0.55:e.kind==='Штанга'?3.66*((e.target||0)>=0?1:-1):e.kind==='Сейв'?(e.target||0)*0.48:(e.target||0)*1.45,
    e.kind==='Гол'?1.25:e.kind==='Штанга'?2.35:e.kind==='Мимо'?3.2:1.15
  ]
  let saveTo=[goalX-dir*4.8,(e.lane||0)*11,1.6]
  let ballTrail=[]

  let norm=v=>{let l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]}
  let cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

  // Pre-seed deterministic crowd dots on stands
  let crowdDots=[]
  for(let k=0;k<180+Math.floor(480*Math.min(1,r.capacity?r.crowd/r.capacity:(r.heat||45)/100));k++){
    let h=(k*2654435761)>>>0
    let side=k%2===0
    let cx=side?(-54+(h%108)):(dir*(56+((h>>8)%10)))
    let cy=side?(38+((h>>6)%13)):(-34+((h>>4)%68))
    let cz=side?(2+((cy-38)*1.15)):(2+(Math.abs(cx-dir*56)*1.2))
    let clr=(h%5===0)?col[0]:(h%5===1)?col[1]:(h%3===0)?'#cbd5e1':'#64748b'
    crowdDots.push([cx,cy,cz,clr])
  }

  let frame=now=>{
    let dt=Math.min(50,now-lastTs);lastTs=now
    if(!replayPaused)replayProgress=Math.min(1,replayProgress+dt/dur)
    let t=replayProgress

    // Compute 3D ball position (x,y,z) with realistic parabolic arcs
    let ball=[0,0,0.22]
    if(t<0.38){
      let u=ease(t/0.38)
      ball=lerp3(passFrom,shotFrom,u)
      ball[2]=0.22+Math.sin(Math.PI*u)*(1.1+(e.quality||0.4)*1.4)
    }else if(t<0.74){
      let u=(t-0.38)/0.36
      ball=lerp3(shotFrom,goalEnd,u)
      let peak=e.kind==='Мимо'?3.4:e.kind==='Гол'?2.1:1.6
      ball[2]=Math.max(0.22,ball[2]+Math.sin(Math.PI*u)*peak)
    }else{
      let u=ease((t-0.74)/0.26)
      if(e.kind==='Гол'){
        ball=[goalX+dir*(2.1+u*1.2),goalEnd[1]*(1-u*0.2),Math.max(0.22,goalEnd[2]*(1-u*0.85))]
      }else if(e.kind==='Сейв'){
        ball=lerp3(goalEnd,saveTo,u)
        ball[2]=Math.max(0.22,ball[2]+Math.sin(Math.PI*u)*1.4)
      }else{
        ball=lerp3(goalEnd,[goalX-dir*9,goalEnd[1]*1.25,0.22],u)
        ball[2]=Math.max(0.22,Math.sin(Math.PI*u)*1.8)
      }
    }
    if(t>0.36&&t<0.82){
      ballTrail.push([ball[0],ball[1],ball[2]])
      if(ballTrail.length>14)ballTrail.shift()
    }else if(t<=0.05)ballTrail.length=0

    // Dynamic tracking camera smoothly following the ball & zooming on shot/goal
    let zoomBoost=(t>0.38&&t<0.85)?Math.sin(((t-0.38)/0.47)*Math.PI):0
    let camPos,camTgt
    if(cam===1){
      camPos=[goalX+dir*(16-zoomBoost*3),ball[1]*0.25+(e.lane||0)*8,8.5-zoomBoost*1.2]
      camTgt=[ball[0]*0.65+shotFrom[0]*0.35,ball[1]*0.6,1.1]
    }else if(cam===2){
      camPos=[ball[0]*0.55+dir*18,-2,58-zoomBoost*8]
      camTgt=[ball[0]*0.7+dir*14,ball[1]*0.35,0]
    }else{
      camPos=[ball[0]*0.55-dir*(10-zoomBoost*4),-52+zoomBoost*7,22-zoomBoost*3.5]
      camTgt=[ball[0]*0.8+dir*8,ball[1]*0.4,1.1]
    }
    let f=norm([camTgt[0]-camPos[0],camTgt[1]-camPos[1],camTgt[2]-camPos[2]])
    let right=norm(cross(f,[0,0,1])),up=cross(right,f)
    let focal=cam===2?640:(710+zoomBoost*65)
    let proj=([x,y,z])=>{
      let vx=x-camPos[0],vy=y-camPos[1],vz=z-camPos[2]
      let d=Math.max(1.5,vx*f[0]+vy*f[1]+vz*f[2]),k=focal/d
      return [W/2+(vx*right[0]+vy*right[1]+vz*right[2])*k,H/2-(vx*up[0]+vy*up[1]+vz*up[2])*k,k,d]
    }
    let poly=(pts,fill,stroke,w=1.6)=>{
      g.beginPath()
      for(let k=0;k<pts.length;k++){let [X,Y]=proj(pts[k]);k?g.lineTo(X,Y):g.moveTo(X,Y)}
      g.closePath()
      if(fill){g.fillStyle=fill;g.fill()}
      if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
    }
    let line3=(a,b,stroke,w=1.8)=>{let [x1,y1]=proj(a),[x2,y2]=proj(b);g.strokeStyle=stroke;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}

    // 1. Night stadium sky
    let sky=g.createLinearGradient(0,0,0,H)
    sky.addColorStop(0,'#05101d');sky.addColorStop(0.45,'#112a40');sky.addColorStop(1,'#0b1d17')
    g.fillStyle=sky;g.fillRect(0,0,W,H)

    // 2. Stadium stands & roof rim
    poly([[-58,36,0],[58,36,0],[64,54,19],[-64,54,19]],'#122335','#254159',1.2)
    poly([[-64,54,19],[64,54,19],[66,57,22],[-66,57,22]],'#1a3047','#335775',1)
    poly([[dir*55,-37,0],[dir*55,37,0],[dir*70,44,17],[dir*70,-44,17]],'#0f1f2f','#254159',1.2)
    // Crowd specks
    for(let cd of crowdDots){
      let [cx,cy,ck]=proj(cd)
      if(cx>0&&cx<W&&cy>0&&cy<H){
        g.fillStyle=cd[3];g.fillRect(cx,cy,Math.max(2,ck*0.28),Math.max(2,ck*0.35))
      }
    }
    // Floodlights with glow
    for(let lx of [-42,0,42]){
      let [fx,fy]=proj([lx,52,23])
      let gr=g.createRadialGradient(fx,fy,2,fx,fy,70)
      gr.addColorStop(0,'rgba(235,252,255,.65)');gr.addColorStop(0.4,'rgba(150,220,255,.2)');gr.addColorStop(1,'rgba(100,190,255,0)')
      g.fillStyle=gr;g.beginPath();g.arc(fx,fy,70,0,Math.PI*2);g.fill()
    }
    // Perimeter LED ad boards
    poly([[-53,35.2,0],[53,35.2,0],[53,35.2,1.3],[-53,35.2,1.3]],'#0c1e2e','#38bdf8',1)
    poly([[dir*53.5,-34,0],[dir*53.5,34,0],[dir*53.5,34,1.3],[dir*53.5,-34,1.3]],'#0c1e2e','#98e972',1)

    // 3. Mowed 3D pitch with alternating stripes
    poly([[-56,-36,0],[56,-36,0],[56,36,0],[-56,36,0]],'#144d2d',null)
    for(let sx=-52.5;sx<52.5;sx+=10.5){
      let idxS=Math.round((sx+52.5)/10.5)
      poly([[sx,-34,0],[sx+10.5,-34,0],[sx+10.5,34,0],[sx,34,0]],idxS%2===0?'#1b6a3c':'#175c34',null)
    }
    // Crisp pitch markings
    let lw='rgba(255,255,255,.82)'
    poly([[-52.5,-34,0],[52.5,-34,0],[52.5,34,0],[-52.5,34,0]],null,lw,2)
    line3([0,-34,0],[0,34,0],lw,1.6)
    // Center circle
    g.beginPath();g.strokeStyle=lw;g.lineWidth=1.5
    for(let a=0;a<=32;a++){let ang=a*Math.PI*2/32;let [X,Y]=proj([Math.cos(ang)*9.15,Math.sin(ang)*9.15,0]);a?g.lineTo(X,Y):g.moveTo(X,Y)}
    g.stroke()
    // Penalty boxes & 6-yard boxes
    for(let sd of [-1,1]){
      poly([[sd*52.5,-20.16,0],[sd*36,-20.16,0],[sd*36,20.16,0],[sd*52.5,20.16,0]],null,lw,1.7)
      poly([[sd*52.5,-9.16,0],[sd*47,-9.16,0],[sd*47,9.16,0],[sd*52.5,9.16,0]],null,lw,1.4)
      let [px,py,pk]=proj([sd*41.5,0,0])
      g.fillStyle='#fff';g.beginPath();g.arc(px,py,Math.max(1.8,pk*0.18),0,Math.PI*2);g.fill()
    }

    // 4. 3D Goalposts + dynamic rippling net on goal
    let ripple=(e.kind==='Гол'&&t>=0.72)?Math.sin((t-0.72)*48)*0.65*(1-(t-0.72)/0.28):0
    let gx=goalX,gxBack=goalX+dir*2.5
    // Net mesh back & roof
    for(let ny=-3.66;ny<=3.66;ny+=0.915){
      let rp=ripple*Math.cos(ny*0.6)
      line3([gx,ny,2.44],[gxBack+dir*rp,ny,2.44],'rgba(230,245,255,.35)',1)
      line3([gxBack+dir*rp,ny,0],[gxBack+dir*rp,ny,2.44],'rgba(230,245,255,.32)',1)
    }
    for(let nz=0.4;nz<=2.44;nz+=0.5){
      line3([gxBack+dir*ripple,-3.66,nz],[gxBack+dir*ripple,3.66,nz],'rgba(230,245,255,.3)',1)
    }
    // Goal frame posts & crossbar
    line3([gx,-3.66,0],[gx,-3.66,2.44],'#f8fafc',3.4)
    line3([gx,3.66,0],[gx,3.66,2.44],'#f8fafc',3.4)
    line3([gx,-3.66,2.44],[gx,3.66,2.44],'#f8fafc',3.4)
    line3([gxBack,-3.66,0],[gxBack,-3.66,2.44],'rgba(220,235,245,.6)',1.6)
    line3([gxBack,3.66,0],[gxBack,3.66,2.44],'rgba(220,235,245,.6)',1.6)

    // 5. Build 22 animated 3D players and depth-sort them
    let entities=[]
    let addPlayer=(sideIdx,slotIdx,slot,isCarrier,isGkDive)=>{
      let teamDir=sideIdx===0?1:-1
      let baseX=slot[1]===0?(teamDir*-49):slot[1]===1?(teamDir*-22):slot[1]===2?(teamDir*6):(teamDir*28)
      let baseY=(slot[2]-0.5)*52
      let px=baseX,py=baseY,dive=0
      if(sideIdx===i&&slotIdx===e.from){
        px=passFrom[0]-dir*(t<0.38?(1-t/0.38)*4:0);py=passFrom[1]
      }else if(sideIdx===i&&slotIdx===e.idx){
        let u=Math.min(1,t/0.4)
        px=shotFrom[0]-dir*(1-u)*7;py=shotFrom[1]+(1-u)*3
      }else if(isGkDive){
        px=goalX-dir*1.4
        let du=t>0.46?Math.min(1,(t-0.46)/0.28):0
        py=goalEnd[1]*0.65*du
        dive=(e.kind==='Сейв'||e.kind==='Гол')?du*(goalEnd[1]>=0?1:-1):0
      }else{
        let shift=(ball[0]-px)*0.22
        px=clip(px+shift*Math.min(1,t*1.4),-50,50)
        py=clip(py+(ball[1]-py)*0.12*t,-31,31)
      }
      let [sx,sy,sk,sd]=proj([px,py,0])
      entities.push({kind:'player',x:px,y:py,z:0,d:sd,sx,sy,sk,color:col[sideIdx],num:slotIdx+1,name:slot[0],carrier:isCarrier,dive,stride:Math.sin(t*22+slotIdx*1.7)})
    }
    sideInit.forEach((sl,idx)=>addPlayer(i,idx,sl,(idx===e.from&&t<0.35)||(idx===e.idx&&t>=0.35&&t<0.48),false))
    defInit.forEach((sl,idx)=>addPlayer(1-i,idx,sl,false,idx===0))
    let [bx,by,bk,bd]=proj(ball)
    entities.push({kind:'ball',d:bd,sx:bx,sy:by,sk:bk})
    entities.sort((a,b)=>b.d-a.d)

    // Draw ball shadow & trail first on turf
    let [bsx,bsy,bsk]=proj([ball[0],ball[1],0])
    g.fillStyle='rgba(0,0,0,.38)'
    g.beginPath();g.ellipse(bsx,bsy,Math.max(3,bsk*0.36),Math.max(1.5,bsk*0.18),0,0,Math.PI*2);g.fill()
    if(ballTrail.length>1){
      for(let k=1;k<ballTrail.length;k++){
        let [tx1,ty1]=proj(ballTrail[k-1]),[tx2,ty2]=proj(ballTrail[k])
        let alpha=(k/ballTrail.length)*0.65
        g.strokeStyle=e.kind==='Гол'?'rgba(152,233,114,'+alpha+')':'rgba(255,255,255,'+alpha+')'
        g.lineWidth=Math.max(1.5,(k/ballTrail.length)*4.5)
        g.beginPath();g.moveTo(tx1,ty1);g.lineTo(tx2,ty2);g.stroke()
      }
    }

    // Draw depth-sorted players & ball
    for(let ent of entities){
      if(ent.kind==='ball'){
        let br=Math.max(3.5,ent.sk*0.26)
        g.fillStyle='#ffffff';g.strokeStyle='#1e293b';g.lineWidth=1.2
        g.beginPath();g.arc(ent.sx,ent.sy,br,0,Math.PI*2);g.fill();g.stroke()
        continue
      }
      let hBody=Math.max(10,ent.sk*1.85),wBody=Math.max(4.5,hBody*0.42)
      // Turf shadow
      g.fillStyle='rgba(0,0,0,.34)'
      g.beginPath();g.ellipse(ent.sx,ent.sy,wBody*0.85,wBody*0.35,0,0,Math.PI*2);g.fill()
      // Active ball-carrier ring
      if(ent.carrier){
        g.strokeStyle='#98e972';g.lineWidth=2
        g.beginPath();g.ellipse(ent.sx,ent.sy,wBody*1.3,wBody*0.55,0,0,Math.PI*2);g.stroke()
      }
      g.save()
      g.translate(ent.sx,ent.sy)
      if(ent.dive)g.rotate(ent.dive*0.95)
      // Running legs stride
      let legOff=ent.stride*wBody*0.35
      g.strokeStyle='#e2e8f0';g.lineWidth=Math.max(1.5,wBody*0.22)
      g.beginPath();g.moveTo(-wBody*0.2,-hBody*0.35);g.lineTo(-wBody*0.25+legOff,0);g.stroke()
      g.beginPath();g.moveTo(wBody*0.2,-hBody*0.35);g.lineTo(wBody*0.25-legOff,0);g.stroke()
      // Jersey torso
      g.fillStyle=ent.color
      g.fillRect(-wBody*0.5,-hBody*0.82,wBody,hBody*0.52)
      // Head
      g.fillStyle='#f1c27d'
      g.beginPath();g.arc(0,-hBody*0.95,wBody*0.36,0,Math.PI*2);g.fill()
      // Jersey number
      if(hBody>=14){
        g.fillStyle='#fff';g.font='bold '+Math.round(Math.max(8,wBody*0.8))+'px sans-serif';g.textAlign='center'
        g.fillText(String(ent.num),0,-hBody*0.48)
      }
      g.restore()
      if(ent.carrier&&ent.name){
        g.fillStyle='rgba(8,22,36,.78)';g.fillRect(ent.sx-38,ent.sy-hBody-20,76,14)
        g.fillStyle='#98e972';g.font='bold 10px sans-serif';g.textAlign='center'
        g.fillText(String(ent.name).slice(0,14),ent.sx,ent.sy-hBody-10)
      }
    }

    // 6. HUD overlay + Goal celebration banner
    if(e.kind==='Гол'&&t>=0.72){
      let alpha=Math.min(1,(t-0.72)*4)
      g.fillStyle='rgba(16,48,30,'+(0.88*alpha)+')'
      g.fillRect(W/2-175,H/2-46,350,86)
      g.strokeStyle='rgba(152,233,114,'+alpha+')';g.lineWidth=2.5
      g.strokeRect(W/2-175,H/2-46,350,86)
      g.fillStyle='#98e972';g.font='900 32px sans-serif';g.textAlign='center'
      g.fillText('⚽ ГОЛ!',W/2,H/2-8)
      g.fillStyle='#f8fafc';g.font='bold 14px sans-serif'
      g.fillText(e.name+' ('+e.m+"')",W/2,H/2+20)
    }

    g.save()
    if(r.weather==='Дождь'){
      g.strokeStyle='rgba(209,236,255,.43)';g.beginPath()
      for(let j=0;j<110;j++){let x=(j*349+W-220*t)%W,y=(j*147+t*970)%H;g.moveTo(x,y);g.lineTo(x-3,y+10)}
      g.stroke()
    }
    if(e.type==='goal'&&t>.78){
      const u=(t-.78)/.22
      for(let j=0;j<72;j++){g.fillStyle=['#ffe487','#48eaae','#fff'][j%3];g.fillRect((j*157+Math.sin(j+u*8)*14+W)%W,H*(u*(.6+j%7*.08)-j%9*.04),4,7)}
    }
    g.fillStyle='rgba(3,14,24,.83)';g.fillRect(12,12,158,30)
    g.font='bold 14px Segoe UI';g.fillStyle='#fff';g.textAlign='left';g.fillText(e.m+'′  •  '+(r.weather||'Повтор'),24,32)
    g.restore()
    if(t<1)anim=requestAnimationFrame(frame)
  }
  anim=requestAnimationFrame(frame)
}
