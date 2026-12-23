const fs24=require('fs')
const head=fs24.readFileSync('verify_v2.cjs','utf8').split('const testTail =')[0]
eval(head+'\n'+ 'eval(source+"\\n("+test.toString()+")()")')
function test(){global.confirm=()=>true;
 start(19,[0]);s.autoLive=false
 for(const i of [0,16,17,18,19,20,21,12,13,15,2])go(i)
 const profiles=['coach','staff:manager','press','city','fans','p:19:1926','club:1']
 const all=profiles.map(k=>getCharacterPersona(k).manner)
 const rates35=Array.from({length:5000},()=>makeYouth(61,82))
 assert(rates35.every(y=>y.pot>=y.r&&y.pot<=95))
 assert(rates35.filter(y=>y.pot>=90).length<400)
 console.log('90+',rates35.filter(y=>y.pot>=90).length,'/ 5000')
 const reporters=pressTeam35();assert.equal(new Set(reporters.map(r=>r.manner)).size,3)
 openPressConference();answerPress(0);answerPress(1)
 assert(office35().m.some(x=>x.title==='Итоги пресс-конференции'&&x.body.includes('Мария Орлова')))
 for(let i=0;i<7;i++)assign35(i)
 s=JSON.parse(JSON.stringify(s));assert.deepEqual(all,profiles.map(k=>getCharacterPersona(k).manner))
 go(0);nextRound();assert.equal(dayIndex(s),3);assert.equal(s.trainingMail.length,3)
 console.log('mail',office35().m.length,reporters.map(r=>r.manner))
 for(let i=0;i<5;i++)advance()
 for(const [k,j] of Object.entries(s.jobs))console.log(k,j.left)
 const reports=office35().m.filter(x=>x.cat==='Отчёты'&&!x.title.startsWith('Принято'))
 console.log('reports',reports.map(r=>r.title))
 assert(reports.length>=7)
 assert(office35().m.some(x=>x.cat==='Матчи'))
 assert(juniors35().every(t=>t.round===1))
 while(!s.done)advance()
 for(const t of juniors35()){
  assert(t.teams.every(x=>x.p===14))
  assert.equal(t.teams.reduce((n,x)=>n+x.f-x.a,0),0)
 }
 console.log('OK season',s.week,office35().m.length)
 advance();assert(juniors35().every(t=>t.round===0))
 console.log('OK rollover')
}
