const fs32=require('fs')
const pre=fs32.readFileSync('verify_v2.cjs','utf8').split('const testTail =')[0]
eval(pre+'\n'+ 'eval(source+"\\n("+exercise.toString()+")().catch(e=>{console.error(e.message.slice(0,150));process.exitCode=1})")')
async function exercise(){
 global.performance=require("node:perf_hooks").performance;global.confirm=()=>true
 const arg=JSON.parse(require('fs').readFileSync(0,'utf8'))
 if(arg.port){
  IS_GUEST=true
  const send=global.fetch
  global.fetch=(url,req)=>send('http://127.0.0.1:'+arg.port+url,req)
  const post=async data=>{const res=await fetch('/turn',{method:'POST',body:JSON.stringify({code:arg.code,...data})});return [res.status,await res.json()]}
  const [_,lobby]=await post({lobby:true})
  assert.equal(lobby.lobby.length,3)
  const [status,d]=await post({claim:true,slotId:arg.slotId})
  assert.equal(status,200)
  assert.equal(d.meta.clubId,arg.id)
  const auth={seat:d.seat,slotId:d.slotId}
  assert.equal((await post({claim:true,slotId:arg.slotId}))[0],403)
  assert.equal((await post({...auth,claim:true,pollOnly:true}))[0],200)
  guestState.slotId=d.slotId;guestState.seat=d.seat;guestState.code=arg.code
  try{
    hydrateGuestState(d)
    assert.equal(s.id,arg.id)
    assert.equal(rowsFor33(s.tournLog.league[0][0]).length,2)
    filter33='l0';assert(hub33().includes('Голы по минутам'))
    trainDay()
    assert.equal(s.trainingMail.length,1)
    s.fm.medical.light[mine().players[0].uid]=true
    mine().players[0].morale=80+arg.slotId
    await guestSubmitTurn()
    assert(guestState.ready)
    if(arg.slotId===1)await post({...auth,chat:{to:2,text:'direct'},pollOnly:true})
    const [,check]=await post({...auth,pollOnly:true})
    assert.equal(check.messages.some(m=>m.text==='direct'),arg.slotId!==3)
    console.log('OK seat',d.slotId,'club',s.id)
  }finally{stopGuestPoll()}
  return
 }
 start(19,[0]);match(19,10);addOwner('net',10);addExtraOwner('B',25);addExtraOwner('C',380)
 if(arg.commits){
  for(const [id,cm] of Object.entries(arg.commits)){
   assert(acceptCommitForSlot(Number(id),cm))
   const owner=getAllHumanOwners().find(o=>o.slotId===Number(id))
   assert.equal(owner.trainingMail.length,1)
   assert.equal(team(owner.id).players[0].morale,80+Number(id))
   assert(owner.fm.medical.light[team(owner.id).players[0].uid])
  }
  assert(getReadinessSummary().allReady)
  console.log('All 3 moves, squads and mail applied')
 }else{
  global.fetch=async(url,req)=>{process.stdout.write(req.body);return {ok:true,json:async()=>({})}}
  await roomRequest('open',ownerBoard(),buildGuestSnapshot(),buildGuestMeta())
 }
}


