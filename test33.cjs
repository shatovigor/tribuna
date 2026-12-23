const fs24=require('fs')
const head=fs24.readFileSync('verify_v2.cjs','utf8').split('const testTail =')[0]
eval(head+'\n'+ 'eval(source+"\\n("+test.toString()+")()")')
function test(){global.confirm=()=>true;
 start(19,[0]);s.autoLive=false
 const year=s.year
 const u=s.cups.find(x=>x.id==='ucl')
 for(let i=0;i<13;i++)drainRound(stepEuroCup(u,2*i+2))
 assert(u.done&&u.win&&u.pools33.length===8)
 assert.deepEqual(u.stages.map(x=>x.length),[16,16,16,16,16,16,8,8,4,4,2,2,1])
 for(const k of [6,8,10]){
  const first=s.tournLog.cup.ucl.filter(m=>m.r===u.stageNames[k])
  const back=s.tournLog.cup.ucl.filter(m=>m.r===u.stageNames[k+1])
  assert.equal(first.length,u.stages[k].length)
  for(const m of first)assert(back.some(n=>n.a===m.b&&n.b===m.a))
 }
 const check=()=>{
   const games=s.tournLog.cup.ucl
   let g=0,a=0
   for(const m of games){
     const rows=rowsFor33(m)
     assert.equal(rows.length,2)
     assert.equal(m.g.length,m.x+m.y)
     for(let i=0;i<2;i++){
       const side=rows[i]
       assert.equal(side.reduce((t,p)=>t+p[2],0),i?m.y:m.x)
       assert.equal(side.reduce((t,p)=>t+p[3],0),m.g.filter(p=>p[0]===i&&p[4]).length)
       for(const p of side){assert(s.tournLog.people[p[0]]);assert(p.every(Number.isFinite));g+=p[2];a+=p[3]}
     }
   }
   assert.equal(g,u.stats.goals);assert.equal(a,Object.values(u.stats.assists).reduce((x,y)=>x+y,0))
   assert.equal(g,Object.values(u.stats.scorers).reduce((x,y)=>x+y,0))
   assert(!/NaN|undefined/.test(v30MatchReportHtml(games[0],u.title)))
   filter33='cucl';prize33=filter33
   assert(!/NaN|undefined/.test(hub33()+honors33()+groups33(u)))
   console.log('125 matches OK',g,a)
 }
 check();s=JSON.parse(JSON.stringify(s));check()
 advance();const p=mine().players.find(p=>pst(p).apps>0),uid=p.uid
 const t=aggregate33(comps33().flatMap(c=>c.list),uid)[0]
 const saved=book33()
 assert(saved.find(c=>c.key==='cucl').awards.length>=9)
 s.past.unshift({year,book33:saved});s.year++;recordSeasonArchiveAndCareers(year)
 assert.equal(p.career.at(-1).apps,t.n);assert.equal(p.career.at(-1).goals,t.v[2]);assert.equal(p.career.at(-1).season,year)
 assert.equal(s.seasonArchive[0].gf,mine().f)
 resetTournLogForNewSeason();season33=String(year);assert(honors33().includes('Золотая бутса'));assert(!s.tournArchive.some(y=>y.year===s.year))
 console.log('career and award archive OK')
}
