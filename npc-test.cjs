const head=require('fs').readFileSync('verify_v2.cjs','utf8').split('const testTail =')[0]
eval(head+'\n'+ 'eval(source+"\\n"+run.toString().replace("async function run()", "void async function()")+"().catch(e=>{console.error(e);process.exitCode=1})")')
async function run(){
 start(19)
 hosted=true
 aiCfg.ready=true
 let calls=0
 global.fetch=async(url,req)=>{
   assert.equal(url,'/npc')
   const body=JSON.parse(req.body)
   assert(body.npc.name && body.npc.role && Array.isArray(body.history) && body.npc.voice && body.npc.allowed.includes("none"))
   if(body.club_context.player)assert.equal(body.club_context.player.potential,'Скрыт')
   calls++
   return {ok:true,json:async()=>({reply:'Тестовая реплика',source:'Mock',action:'none'})}
 }
 const ids=['coach',...s.staff.map(t=>'staff:'+t.id),...mine().players.map(p=>'p:19:'+p.uid),'press','fans','city','club:0']
 for(const id of ids){
   npcSel=id
   await sendNpcMessage('Отчёт')
   assert.equal(s.npcChat[id].at(-1).source,'Mock')
 }
 assert.equal(calls,ids.length)
 npcSel='p:19:1926'
 global.fetch=async()=>{throw Error('offline')}
 await sendNpcMessage('Обсудим форму')
 assert(s.npcChat[npcSel].at(-1).source.includes('без нейросети'))
 console.log('Mock NPC routes, hidden potential, offline fallback OK',calls)
}
