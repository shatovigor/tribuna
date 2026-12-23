from pathlib import Path
import json, re

read = lambda f: Path(f).read_text(encoding='utf-8-sig')
load = lambda f: json.loads(read(f))
js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))

h = read('base.html')

def between(a, b, x):
    global h
    i = h.index(a)
    j = h.index(b, i + len(a))
    h = h[:i] + x + h[j:]

db = load('db.txt')
tem = load('temza.json')
r = load('ratings.json')
for pos, values in zip('взпн', r.values()):
    players = [p for p in tem[1] if p[1] == pos]
    assert len(players) == len(values)
    for p, n in zip(players, values):
        p.append(n)
db[16:16] = load('rus.json')[:3] + [tem]
assert len(set(c[0] for c in db)) == 40
world = load('world.json')

L = 'Россия · РПЛ|Англия · Премьер-лига|Испания · Ла Лига|Италия · Серия А|Германия · Бундеслига|Франция · Лига 1|Португалия · Примейра|Нидерланды · Эредивизи|Турция · Суперлига|Шотландия · Премьершип|Бразилия · Серия А|Аргентина · Примера|США и Канада · MLS|Саудовская Аравия · Про-лига|Австрия · Бундеслига|Швейцария · Суперлига|Япония · J1|Китай · Суперлига|Бельгия · Про-лига|Мексика · Лига MX'.split('|')
sizes = [20, 20] + [len(a) for k, a in world]
ids = [i for i, n in enumerate(sizes) for _ in range(n)]
rates = json.loads(h.split('const rates=')[1].splitlines()[0])
rates[16:16] = [71, 68, 70, 89]
colors = h.split("const colors='")[1].split("'")[0].split()
colors[16:16] = ['276bb4', '202b38', '389ce0', '087e72']
strengths = [76, 76, 76, 74, 71, 71, 71, 68, 74, 72, 71, 69, 68, 68, 69, 65, 71, 69]
leaders = [[12,15,6,18,14],[16,2,17,15,3,1],[11,5,9,15,13],[17,16,5,3,6],[4,6,7,10],[6,17,9,13],[4,18,1,10],[6,11],[8,3,9,4],[14,24,22,1],[17,9,20,22],[1,0,3,5],[9,4,2],[11,6,7],[9,3,4],[0,5,9],[5,10,6,3],[1,2,3,10]]

for j, (key, clubs) in enumerate(world):
    for k, (club, players) in enumerate(clubs):
        level = strengths[j] + (11 - 2 * leaders[j].index(k) if k in leaders[j] else (k * 7) % 6 - 3)
        if club in ['Барселона', 'Бавария', 'ПСЖ', 'Реал Мадрид']:
            level = 89
        rates.append(level)
        colors.append(colors[(k * 7 + j) % 36])
        top = max(p[2] for p in players)
        for p in players:
            p.append(min(94, round(level - 10 + 12 * p[2] / top)))
        db.append([club, players])

lower_leagues = load('lower_leagues.json')
PYRAMIDS = []
pyr_map = {}
for lg in lower_leagues:
    new_lg_idx = len(L)
    L.append(lg['name'])
    sizes.append(len(lg['clubs']))
    ids.extend([new_lg_idx] * len(lg['clubs']))
    parent_idx = lg['parent']
    pyr_map.setdefault(parent_idx, {'country': lg['country'], 'tiers': [parent_idx], 'promo': 2})
    pyr_map[parent_idx]['tiers'].append(new_lg_idx)
    for cl in lg['clubs']:
        rates.append(cl['rate'])
        colors.append(cl['color'])
        db.append([cl['name'], cl['players']])
for p_idx in sorted(pyr_map.keys()):
    PYRAMIDS.append(pyr_map[p_idx])

sources = ['russiapl5980', 'england6118'] + [k for k, _ in world] + ['russia1d6066'] + [lg['key'] for lg in lower_leagues]
sources = [re.sub(r'(\d{4})$', r'/tournament/\1/statistic/player/time/', k) for k in sources]
print('Tribuna v2.1 DB:', len(db), 'clubs,', sum(len(c[1]) for c in db), 'players')

between('<script id="data"', '</script>', '<script id="data" type="application/json">' + js(db))
between('league=i=>', 'const coaches=', f"""L={js(L)},leagueIDs={js(ids)},sizes={js(sizes)},PYRAMIDS={js(PYRAMIDS)},league=i=>(typeof s!=='undefined'&&s&&s.leagueOf&&s.leagueOf[i]!=null)?s.leagueOf[i]:leagueIDs[i],rounds=i=>{{let n=(typeof s!=='undefined'&&s&&s.clubs?teams(league(i)).length:sizes[league(i)])||16;return 2*(n-1+n%2)}}
const sources={js(sources)},colors={js(colors)},rates={js(rates)}
""")

h = (h
    .replace(",key='tribuna01',", ";let key='tribunaTemza1';const ")
    .replace('v0.1', 'v2.1')
    .replace('if(!s)init(0)', 'if(!s)init(19)\nensureV2()')
    .replace('team(i).name.slice(0,2).toUpperCase()', "i===19?'ТМ':team(i).name.slice(0,2).toUpperCase()")
    .replace('([n,p,m,g],k)=>({n,p,m,g,r:clip', '([n,p,m,g,rate],k)=>({n,p,m,g,r:rate??clip')
    .replace('12*m/(rounds(i)*90)', '12*m/((i<16?30:i<20?34:38)*90)')
    .replace('s={id,year:', 's={id,trophies:[],strategy:0,limit:30,wallet:80,cap:2,mode:0,autoLive:true,year:')
    .replace('season();page=0;', 'ensureV2();season();initCups();page=0;')
)

between('function schedule(l){', 'function season(){', """function schedule(l){
  let a=teams(l).map(c=>c.i)
  for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  let out=[];if(a.length%2)a.push(-1)
  let n=a.length
  const baseFlip=Math.random()<0.5
  for(let k=0;k<n-1;k++){
    let r=[]
    for(let j=0;j<n/2;j++){
      let u=a[j],v=a[n-1-j]
      if(u===-1||v===-1)continue
      let flip=(j===0?(k%2===1):((j%2)===1))^baseFlip
      r.push(flip?[v,u]:[u,v])
    }
    out.push(r)
    a.splice(1,0,a.pop())
  }
  const secondHalf=out.map(r=>r.map(([u,v])=>[v,u]))
  return Math.random()<0.5?out.concat(secondHalf):secondHalf.concat(out)
}
""")

h = (h
    .replace('week:0,draw:[schedule(0),schedule(1)]', 'week:0,plan:null,bonus:0,spent:0,draw:L.map((_,i)=>schedule(i))')
    .replace('p.goals=0', '{p.goals=0;p.fit=100;p.byLeague={};p.st=ST_EMPTY()}')
)

between('function match(', 'function money(', read('season24.js')+'\n'+read('tasks.js')+'\n'+read('development.js') + '\n'+read('engine.js') + '\n')
between('function finish()', 'function fixture()', read('cups.js') + '\n')

h = h.replace(
    "const cost=()=>sum(mine().players.map(wage))+coaches[s.coach][2]+.12+s.seat*.005",
    "const cost=()=>sum(mine().players.map(wage))+(s.staff?sum(s.staff.map(x=>x.wage)):0)+coaches[s.coach][2]+.12+s.seat*.005+(typeof districtEffects==='function'?districtEffects().maint:0)+(typeof v25FacilityUpkeep==='function'?v25FacilityUpkeep():0)"
)

h = (h
    .replace('if(s.done){s.year++;ensureV2();season();initCups();page=0;render();return}', 'if(s.done){s.year++;seasonProgression();season();initCups();page=0;render();return}')
    .replace('home=pair[0]', 'home=pair?.[0]')
    .replace('for(let j of [0,1])', 'for(let j=0;j<L.length;j++)')
    .replace('let [a,b,x,y,names]=pair,result=', """s.plan=null
tickDistrict()
if(typeof tickFinancesV25==='function')tickFinancesV25()
if(typeof tickTransferMarketV25==='function')tickTransferMarketV25()
if(!pair){note('Свободный тур • восстановление');for(let p of mine().players)p.fit=100;if(s.week===rounds(s.id))finish();render();return}
let [a,b,x,y,names]=pair,result=""")
    .replace("let crowd=Math.round(s.seat*1000*clip(.43+s.fan*.009-(s.ticket-20)*.014,.18,1))",
             "let effD=districtEffects(),commMult=1+((s.staff?.find(x=>x.id==='comm')?.lvl||1)-1)*0.1;let crowd=ticketCrowd(s.ticket)")
    .replace("money(.42+league(s.id)*.33+[0,.28,.08][s.sponsor],'ТВ и спонсор')",
             "let spObj=SPONSORS.find(z=>z.id===s.sponsor);let spPay=(spObj?spObj.perRound:0)+(spObj&&spObj.rule==='attack'&&home?(x*0.12):0);money(((typeof tvRightsByTier==='function'?tvRightsByTier(s.id):(.42+(league(s.id)===1?.33:.12)))+spPay)*commMult,'ТВ и спонсор');if(effD.income>0)money(effD.income*commMult,'Доход клубного квартала')")
    .replace("s.fan=clip(s.fan+2*result+(home?(s.ticket>38?-2:s.ticket<20?1:0):0),10,100)",
             "let acadPlayed=mine().players.filter(p=>p.academy&&pst(p).apps>0).length;s.fan=clip(s.fan+2*result+(home?(s.ticket>38?-2:s.ticket<20?1:0):0)+(acadPlayed>=2&&result>=0?1:0),10,100)")
    .replace("money(5,'Экстренный взнос владельца')", "s.wallet-=5;money(5,'Экстренный взнос владельца')")
)

DLR = chr(36)
h = (h
    .replace('onclick="advance()"', 'onclick="nextRound()"')
    .replace('Кубок двух лиг', 'континентальный кубок')
    .replace("'Карьера']", "'Карьера','Стратегия','Менеджер','Квартал','Статистика','Общение','Календарь','Сетевая игра','FM27 Хаб']")
    .replace("'◫','◎']", "'◫','◎','◇','✦','⬡','▦','◈','◷','⊕','⚡']")
    .replace(
        "tabs.map((t,i)=>(i===0?'<label>Клуб</label>':i===4?'<label>Сезон</label>':'')+'<button class=\"'+(i===page?'active':'')+'\" onclick=\"go('+i+')\"><span style=\"font-size:19px;width:20px\">'+['⊞','☷','♙','⇄','▤','☆','◫','◎','◇','✦','⬡','▦','◈','◷'][i]+'</span>'+t+'</button>').join('')",
        "[0,15,13,14,10,8,12,9,11,2,3,1,4,5,6,7].map((i,idx)=>{let t=tabs[i];let lbl=idx===0?'<label>Владелец</label>':idx===6?'<label>Команда</label>':idx===10?'<label>Сезон</label>':'';return lbl+'<button class=\"'+(i===page?'active':'')+'\" onclick=\"go('+i+')\"><span style=\"font-size:18px;width:20px\">'+['⊞','☷','♙','⇄','▤','☆','◫','◎','◇','✦','⬡','▦','◈','◷','⊕','⚡'][i]+'</span>'+t+(i===0&&s.unreadEvents?' <span class=\"badge-acad\">'+s.unreadEvents+'</span>':'')+'</button>'}).join('')"
    )
    .replace('finance,career][page]()', 'finance,career,owner,manager,districtPage,statsPage,npcPage,calendarPage,multiplayerPage,fmHubPage][page]()')
    .replace(":'Сезон завершён • '+rank()+' место'", ":s.done?'Сезон завершён • '+rank()+' место':'Свободный тур'")
    .replace('<label>' + DLR + '{L[l]}</label>', '<label>' + DLR + '{L[l]}' + DLR + "{s.id===19?'　/　Юрга • Кемеровская область':''}</label>")
    .replace("grid(box('Повестка владельца'", "weekDesk()+dashboard()+grid(box('Повестка владельца'")
)

h = (h
    .replace("return tbl('Игрок|Сила|'", "let count=a.length;if(buy)a=a.slice(0,100);return (buy&&typeof incomingOffersPanel==='function'?incomingOffersPanel():'')+(buy?'<small>Найдено '+count+' • показаны первые 100. Уточните имя или клуб.</small>':'')+tbl('Игрок|Сила|Свежесть|'")
    .replace("'<span class=\"chip\">'+p.p.toUpperCase()+'</span> '+p.n", "'<span class=\"chip\">'+p.p.toUpperCase()+'</span> <a href=\"#\" onclick=\"event.preventDefault();playerModal('+c.i+','+p.uid+')\">'+p.n+'</a>'+(p.academy?' <small class=\"green\">★В</small>':'')")
    .replace("p.r+'</b></td><td>'", "p.r+'</b></td><td>'+Math.round(fresh(p))+'%</td><td>'")
    .replace("s.cash<price(p)||", "!afford(p)||")
    .replace("if(!canSell(c,p)||", "if(typeof transferBlockReason==='function'){const _br=transferBlockReason(c,p,buy);if(_br)return toast(_br);}else if(buy&&typeof transferWillingness==='function'){const _tw=transferWillingness(p,s.id);if(!_tw.willing)return toast(_tw.reason);}if(buy&&!afford(p))return toast('Недостаточно средств');if(!canSell(c,p)||")
    .replace('c.players.splice(c.players.indexOf(p),1);', 'if(buy)s.spent+=price(p);s.plan=null;c.players.splice(c.players.indexOf(p),1);')
    .replace('Сила зависит от 11 лучших рейтингов и тренера.', 'Нажмите на любого игрока, чтобы открыть полную карточку статистики или поговорить с ним через ИИ.')
    .replace("if(k===1){s.coach=i;v=1;t='Назначение • '+coaches[i][0]}", "if(k===1){if(s.id===19){toast('Александр Геннадьевич Жданов — незаменимый менеджер ФК «Темза»');return}s.coach=i;v=1;if(s.coachInfo){s.coachInfo.name=coaches[i][0];s.coachInfo.trust=75;s.coachInfo.seasons=1};t='Назначение • '+coaches[i][0]}")
    .replace("box('Главный тренер','<p>Смена тренера стоит 1 млн €.</p>'+coaches.map(([n,b,w],i)=>row(n+'<small>Сила +'+b+' • '+fmt(w)+' за тур</small>',btn(i===s.coach?'В клубе':'Нанять','act(1,'+i+')',i===s.coach||s.cash<1))).join(''))", "box('Главный тренер',s.id===19?('<p><b>Александр Геннадьевич Жданов</b> — незаменимый менеджер ФК «Темза». Увольнение и замена недоступны.</p>'+row('Александр Геннадьевич Жданов<small>Менеджер и главный тренер • незаменим</small>',btn('Незаменим','act(1,0)',true))):('<p>Смена тренера стоит 1 млн €.</p>'+coaches.map(([n,b,w],i)=>row(n+'<small>Сила +'+b+' • '+fmt(w)+' за тур</small>',btn(i===s.coach?'В клубе':'Нанять','act(1,'+i+')',i===s.coach||s.cash<1))).join('')))")
)

between(
    'function standings(){',
    'try{s=JSON.parse(localStorage',
    read('district.js') + '\n' + read('v25_systems.js') + '\n' + read('v30_attributes.js') + '\n' + read('stats33.js') + '\n' + read('v30_tournaments.js') + '\n' + read('v30_personas.js') + '\n' + read('v31_fm_core.js') + '\n' + read('v36_staff_delegation.js') + '\n' + read('v31_fm_ui.js') + '\n' + read('events_interactive.js') + '\n' + read('owner_npc.js') + '\n' + read('integration.js') + '\n' + read('replay.js') + '\n'
)

v2_css = """
summary{cursor:pointer}
.cinema{width:min(1100px,96vw);max-width:96vw}
#field{width:100%;border-radius:12px;margin:8px 0;background:#071422}
.clips{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}
.clips button{padding:5px 8px;font-size:12px}
.goal{color:var(--green)}
.playing{outline:2px solid #98e972;background:#1a362a}
aside{gap:2px;padding-top:14px}
aside button{padding:8px 11px;font-size:13px}
.brand{margin-bottom:6px}
.hero{min-height:195px}
select,input{max-width:100%}
.banner{background:#162b30;border-color:#24514c}
.dilemma-box{background:#231f16;border-color:#6e5624;margin-bottom:12px}
.mini{font-size:12px}
.mini-btn{padding:3px 8px;font-size:12px;border-radius:7px}
.card strong{font-size:17px}
.club svg{min-width:22px}
aside label{margin-top:8px}
.row strong{text-align:right}
.row button{flex-shrink:0}
a{color:var(--green);text-decoration:none}
a:hover{text-decoration:underline}
.badge-acad{display:inline-block;background:#193e2e;color:#98e972;border:1px solid #2c6d4e;border-radius:999px;padding:1px 8px;font-size:11px;margin-left:6px}
.scoreboard{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;background:#0e1d2a;border:1px solid #223b4d;border-radius:12px;padding:12px 16px}
.sb-team{display:flex;flex-direction:column;gap:4px}
.sb-team.right{align-items:flex-end;text-align:right}
.sb-mid{text-align:center}
.sb-score{font-size:30px;font-weight:900;color:#98e972;line-height:1.1}
.sb-clock{font-size:12px;color:#9eb8ca;margin-top:3px}
.vip-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;background:#142530;border:1px solid #274454;border-radius:10px;padding:8px 10px;margin:8px 0}
.vip-bar button{padding:5px 9px;font-size:12px}
.live-grid{display:grid;grid-template-columns:1.25fr 1fr;gap:12px;margin-top:10px}
.ticker-box,.stats-box{background:#0e1c28;border:1px solid #203647;border-radius:12px;padding:10px}
.ticker{max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;margin-top:6px}
.evline{display:flex;align-items:center;gap:7px;padding:6px 8px;border-radius:8px;background:#122332;font-size:13px}
.ev-goal{background:#163827;border:1px solid #2c6d4e;color:#eaffea;font-weight:600}
.ev-red{background:#3a1920;border:1px solid #7c2d3c}
.ev-vip{background:#2a2515;border:1px solid #6c5a25}
.ev-break{background:#182a3b;color:#a9c8df;font-weight:600}
.evmin{font-weight:700;color:#98e972;min-width:30px}
.evtag{min-width:18px;text-align:center}
.evtxt{flex:1}
.sbar{margin:6px 0}
.track{height:6px;background:#24394a;border-radius:999px;overflow:hidden;margin-top:3px}
.fillA{height:100%;background:#5bc8ff}
.shotmap{width:100%;height:auto;border-radius:10px;display:block}
.rcols{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-height:320px;overflow-y:auto}
.dgrid{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;margin-top:10px}
.dtile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:82px;padding:6px 4px;border-radius:10px;border:1px solid #243c4d;background:#10202d;color:#dceaf5;cursor:pointer;text-align:center;font-size:11px}
.dtile.empty{background:#0c1822;border-style:dashed;opacity:.82}
.dtile.built{background:#132a36;border-color:#2c5968}
.dtile.main{background:#16382b;border-color:#3a8a63}
.dtile.building{background:#2a2414;border-color:#8a6c27}
.dtile.sel{outline:2px solid #98e972;opacity:1}
.dicon{font-size:20px;line-height:1}
.build-list{display:flex;flex-direction:column;gap:8px;max-height:430px;overflow-y:auto;margin-top:8px}
.brow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px;border-radius:9px;background:#112230;border:1px solid #1e3748}
.brow small{display:block;opacity:.8}
.npc-list{display:flex;flex-direction:column;gap:6px;max-height:460px;overflow-y:auto}
.chatlog{display:flex;flex-direction:column;gap:8px;max-height:310px;overflow-y:auto;background:#0c1823;border:1px solid #1d3242;border-radius:10px;padding:10px;margin:8px 0}
.msg{padding:8px 11px;border-radius:10px;max-width:88%;font-size:13px;line-height:1.45}
.msg.user{align-self:flex-end;background:#1c4734;color:#ecfff2}
.msg.npc{align-self:flex-start;background:#172b3b;color:#e3f0fa}
@media(max-width:860px){.live-grid{grid-template-columns:1fr}.dgrid{grid-template-columns:repeat(3,1fr)}aside{position:sticky;top:0;z-index:3}.row{flex-wrap:wrap}}
</style>"""

h = h.replace('</style>', v2_css)

h=h.replace('</style>',read('menu.css')+'\n</style>').replace('<aside></aside>','<div id="startHub" hidden></div><aside></aside>').replace("Владелец • v2.1","Владелец • v2.4")
between('function choose(){','function act(k,i){','')
h=h.replace('<button onclick="choose()">⇄　Выбрать клуб</button>', '<button onclick="enterHub()">☰　Главное меню</button>')
h=h.replace('s.week++','s.week++;progressRound();runJobs()').replace('function roster(buy=false){return box(', 'function roster(buy=false){return squadTools(buy)+\'<div id="scoutOverview">\'+staffOverview(buy)+\'</div>\'+box(')
h=h.replace("""</span> '+p.n+'</td><td><b>'+p.r+""","""</span> <a href="#" onclick="event.preventDefault();playerModal('+c.i+','+p.uid+')">'+shirtName(p,c.i)+'</a> <small>'+p.age+' л.</small></td><td><b>'+p.r+""")
h=h.replace("""btn(buy?'Купить':'Продать','deal('+c.i+','+p.uid+')',buy?!afford(p)||!canSell(c,p):!canSell(c,p))""","""btn('Профиль','playerModal('+c.i+','+p.uid+')')""")
ages=load('ages.json')
assert len(ages)==len(tem[1]) and all(14<=a<=55 for a in ages)
between('try{s=JSON.parse(localStorage.getItem(key))}', '</script></html>', 'const defaultAges='+js(ages)+'\n'+read('menu.js')+'\n')
h=h.replace('uid:i*100+k','age:i===19?startAges[k]:undefined,uid:i*100+k')
h=h.replace('try{localStorage.setItem(key,JSON.stringify(s))}catch{toast','try{if(hasCareer){localStorage.setItem(key,JSON.stringify(s));menuSaveOK=true}}catch{menuSaveOK=false;toast')
h=h.replace('function render(){\ntry{if(hasCareer)', 'function saveCareer(){\ntry{if(hasCareer)').replace("toast('Сохранение недоступно')}\n$('aside').innerHTML", "toast('Сохранение недоступно')}\n}\nfunction render(){\nif(typeof ensureFmState==='function')ensureFmState()\nif(typeof fmApplyTheme==='function')fmApplyTheme()\nsaveCareer()\n$('aside').innerHTML")
h=h.replace('</header>'+chr(96)+'+', '</header>'+chr(96)+(chr(43)+"(typeof fmTopBarHtml==='function'?fmTopBarHtml():'')+"))
h=h.replace('let l=league(s.id),w=s.week,pair=fixture()', 'applyLoad();let l=league(s.id),w=s.week,pair=fixture()')
assert 'applyLoad();let l=' in h and 'weekDesk()+dashboard()' in h
assert 'function saveCareer()' in h and 'function render()' in h
assert 'age:i===19'  in h and 'onclick="enterHub()"' in h and 'if(hasCareer){localStorage' in h
h=h.replace('function advance(){','function* playRound(){').replace('applyLoad();let l=',"const gateInfo=fixture()?interest(fixture()[0],fixture()[1]):null;applyLoad();let l=")
h=h.replace('for(let j=0;j<L.length;j++){','for(let j=0;j<L.length;j++){if(!activeLeague(j))continue;')
h=h.replace('let crowd=ticketCrowd(s.ticket)','let crowd=gateInfo.crowd;s.last.crowd=crowd;s.last.heat=gateInfo.heat;recordMeeting(a,b,x,y)')
h=h.replace("if(s.week===rounds(s.id))finish();","if(s.week===rounds(s.id))yield* finishSeason();")
h=h.replace("if(s.week===rounds(s.id))finish()","render();toast(line);yield {kind:'live'};maybeTriggerDilemma();yield* advanceCupsWindow(s.week);maybeGenerateRoundEvents();if(s.week===rounds(s.id))yield* finishSeason()")
h=h.replace('''render();if(s.done)modal('Итоги сезона',summary()+'<button class="primary" onclick="D.close();go(5)">Сетки турниров →</button>');else toast(line)''','''render();if(s.done)modal('Итоги сезона',summary()+'<button class="primary" onclick="D.close();go(5)">Сетки турниров →</button>')''')
h=h.replace('''function modal(t,h){D.innerHTML='<div class="row"><h2>'+t+'</h2><button onclick="D.close()">×</button></div>'+h;D.showModal()}''','''function modal(t,h){if(typeof stopLive==='function')stopLive();D.innerHTML='<div class="row"><h2>'+t+'</h2><button onclick="D.close()">×</button></div>'+h;if(!D.open)D.showModal()}''')
h=h.replace('function saveCareer(){','function saveCareer(){if(roundFlow)return;').replace('const hub=',read('v36_freepick_lobby.js')+'\n'+read('owners.js')+'\n'+read('tournaments.js')+'\n'+read('roles.js')+'\n'+read('preview.js')+'\nconst hub=')
h=h.replace('weekDesk()+dashboard()', 'ownerDesk()+weekDesk()+dashboard()').replace('const gateInfo=fixture()', 'const secondMatch=s.second?otherPair():null;prepareSecond();const gateInfo=fixture()').replace('s.week++;progressRound()', 's.week++;settleSecond(secondMatch);progressRound()')
h=h.replace('if(s.done){s.year++;seasonProgression();season();initCups();page=0;render();return}', 'if(s.done){s.year++;seasonProgression();season();initCups();page=0;render();if(session24)openRoom(false);return}')
h=h.replace('progressRound();runJobs()\ns.plan=null','progressRound();s.plan=null;runJobs();aiDepartments()')
h=h.replace('function saveCareer(){if(roundFlow)return;', 'function saveCareer(){if(roundFlow)return;')
# Guest mode & mobile drawer hooks (v2.4 full 2nd owner)
h = h.replace('<aside></aside>', '<div id="mobBackdrop" onclick="toggleMobNav(false)"></div><aside></aside>')
h = h.replace('function saveCareer(){if(roundFlow)return;', 'function saveCareer(){if(roundFlow||IS_GUEST)return;')
h = h.replace('function go(i){page=i;', 'function go(i){toggleMobNav(false);page=i;')
h = h.replace('<button onclick="enterHub()">☰　Главное меню</button>', "'+(IS_GUEST?'<button onclick=\"guestRefresh()\">🔄　Обновить</button><button onclick=\"guestLogout()\">↩　Выйти из комнаты</button>':'<button onclick=\"enterHub()\">☰　Главное меню</button>')+'")
h = h.replace('<header><div><small>Сезон', '<header><div><button class="mobMenuBtn" onclick="toggleMobNav()" aria-label="Меню">☰</button><div><small>Сезон')
h = h.replace("из '+rounds(s.id)}</small>", "из '+rounds(s.id)}" + '$' + "{IS_GUEST&&guestState.meta?.autoAdvance?'　•　<span class=\"badge-auto\">Автономный режим</span>':''}</small>")
h = h.replace('</h1></div><button class="primary" onclick="nextRound()">' + '$' + "{s.done?'Новый сезон':'Сыграть тур'}　→</button></header>", '</h1></div></div>' + '$' + "{IS_GUEST?('<button class=\"primary\" onclick=\"guestSubmitTurn()\" '+(guestState.ready||s.done?'disabled':'')+'>'+(guestState.ready?(guestState.meta?.autoAdvance?'⏳ Расчёт тура…':'✓ Ход отправлен'):(guestState.meta?.autoAdvance?'Сыграть тур →':'Подтвердить ход →'))+'</button>'):('<button class=\"primary\" onclick=\"nextRound()\">'+(s.done?'Новый сезон':'Сыграть тур')+'　→</button>')}</header>")
h = h.replace('</script></html>', read('desktop.js') + '\n</script></html>')
h=h.replace('p.push(...match(...p))','p.push(...(p===pair?yield* timedMatch(p[0],p[1],false,gateInfo):match(...p)))')
h=h.replace('ensureV2();season();initCups();page=0;view=league(id)', 'seedProspects();ensureV2();season();initCups();page=0;view=league(id)')
h=h.replace('s.coach=i;v=1;', 's.coach=i;v=1;if(s.coachInfo)delete s.coachInfo.skills;')
between('function saveCareer(){', 'function render(){', 'function saveCareer(){persistCareer()}\n')
h=h.replace('if(buy)s.spent+=price(p);','if(buy){sellOn32(p,c,price(p));s.spent+=price(p)}')
h=h.replace('ВЛАДЕЛЕЦ КЛУБА　 /　 2.4','ВЛАДЕЛЕЦ КЛУБА　 /　 3.2').replace('FM27 Портал','Центр клуба').replace('Глобальный поиск FM27','Поиск по футбольному миру')
h=h.replace('yield* advanceCupsWindow(s.week);','').replace('const secondMatch=s.second?', 'yield* cupPeriod34();const secondMatch=s.second?')
h=h.replace("function dayKey(){",read('periods34.js')+"\nfunction dayKey(){")
h=h.replace("'FM27 Хаб']","'FM27 Хаб','Письма']").replace("'⊕','⚡'][i]","'⊕','⚡','✉'][i]").replace('fmHubPage][page]','fmHubPage,letters34][page]')
h=h.replace("+'</span>'+t+'</button>'", """+'</span>'+t+(i===16?'<b class="green" id="mailCount34">'+(unread34()||'')+'</b>':'')+'</button>'""")
h=h.replace("rounds(s.id)}"+'$'+"{IS_GUEST", "rounds(s.id)}"+'$'+"{today34()}"+'$'+"{IS_GUEST")
h=h.replace('onclick="nextRound()"','onclick="nextRound(event)"').replace("(s.done?'Новый сезон':'Сыграть тур')","period34()")
h=h.replace('ВЛАДЕЛЕЦ КЛУБА　 /　 3.2','ВЛАДЕЛЕЦ КЛУБА　 /　 3.4').replace('Владелец • v2.4','Владелец • v3.4')
h=h.replace('</style>','</style>'+read('ui35.html'),1)
h=h.replace("function dayKey(){","\n".join(read(x) for x in ['office35.js','junior35.js','people35.js'])+"\nfunction dayKey(){")
h=h.replace("'FM27 Хаб','Письма']","'Центр клуба','Письма','Персонал','Медицинский центр','Центр аренды','Академия','Молодёжные лиги']")
h=h.replace('[home,manage,','[home35,manage,').replace('fmHubPage,letters34][page]()','fmHubPage,letters34,departments35,fmMedicalView,loans35,academy35,youthPage35][page]()\nlinks35($("main"))')
between("$('aside').innerHTML='<div class=","$('main').innerHTML=`<header>", "$('aside').innerHTML=menu35()\n")
h=h.replace('if(!D.open)D.showModal()}', 'if(!D.open)D.showModal();links35(D)}')
h=h.replace("function note(t){s.log.unshift(t);","function note(t){clubNews35(t);s.log.unshift(t);")
h=h.replace('yield {kind:\'live\'}','matchMail35();yield {kind:\'live\'}')
h=h.replace('maybeGenerateRoundEvents();if(s.week===','maybeGenerateRoundEvents();week35();if(s.week===').replace("note('Свободный тур • восстановление');","note('Свободный тур • восстановление');week35();")
h=h.replace('mine().players.filter(p=>p.r<90)','mine().players.filter(p=>p.age<=22&&p.r<p.pot&&p.r-(p.seasonBase??p.r)<growthLimit(p))').replace('p.r=Math.min(92,p.r+s.academy)','p.r=Math.min(p.pot,p.r+1)')

h=h.replace('ВЛАДЕЛЕЦ КЛУБА　 /　 3.4','ВЛАДЕЛЕЦ КЛУБА　 /　 3.6').replace('Владелец • v3.4','Владелец • v3.6')
h=h.replace('onclick="nextRound(event)"','title="Следующее действие · Пробел" onclick="nextRound(event)"')
h=h.replace('function render(){\nif(typeof ensureFmState','function render(){\noffice35()\nif(typeof ensureFmState')
Path('index.html').write_text(h, encoding='utf8')
Path('Owner.html').write_text(h, encoding='utf8')
print('Successfully built Owner.html v2.5 (', len(h), 'bytes)')


