const fs24=require('fs')
const head=fs24.readFileSync('verify_v2.cjs','utf8').split('const testTail =')[0]
eval(head+'\n'+ 'eval(source+"\\n("+test.toString()+")()")')
function test(){global.confirm=()=>true;
 start(19,[0])
 const rival=teams(0).find(c=>c.i!==19)
 rival.form=['П','П','В','П','П']
 s.week=4
 worldRound32()
 assert(rival.hire32)
 const w=worldState32()
 assert(w.offer)
 const before=s.cash
 retain32();assert(!w.offer);assert(Math.abs(before-s.cash-.25)<.001)
 const p=rival.players[0];s.fm??={};s.fm.transferRoom??={}
 s.fm.transferRoom.sellOns=[{uid:p.uid,clubId:rival.i,pct:10}]
 const cash=s.cash
 sellOn32(p,rival,20);sellOn32(p,rival,20);assert(Math.abs(s.cash-cash-2)<.001)
 console.log('coach replacement, retention, resale once OK')
}
