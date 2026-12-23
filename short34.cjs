const fs24=require('fs')
const head=fs24.readFileSync('verify_v2.cjs','utf8').split('const testTail =')[0]
eval(head+'\n'+ 'eval(source+"\\n("+test.toString()+")()")')
function test(){global.confirm=()=>true;
 for(const lg of [9,17,0]){
  start(19,[0]);start(teams(lg)[0].i,[lg])
  const weeks=euroWeeks34()
  assert.equal(new Set(weeks).size,17);assert(weeks.every(w=>!domestic34(w)&&w<=rounds(s.id)))
  const u=s.cups.find(c=>c.id==='ucl')
  for(let i=1;i<=rounds(s.id);i++){
    s.week=i-1
    if(euro34(i))drainRound(advanceCupsWindow(i))
  }
  assert(u.done&&u.stages.length===13)
  console.log('UCL OK',lg,rounds(s.id),weeks)
 }
}
