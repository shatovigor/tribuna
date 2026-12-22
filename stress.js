(()=>{try{
 const errors=[]
 window.onerror=m=>{errors.push(m);return true}
 window.confirm=()=>true
 const click=q=>{const e=document.querySelector(q);if(!e)throw Error(q+' '+D.innerText.slice(0,250));e.click()}
 choose();selectLeagues(false);click('#clubPick button')
 s.autoLive=false
 const active=s.activeLeagues
 chooseOwner();click('dialog button.primary')
 const id=s.second.id
 const steps=[]
 for(let i=0;i<rounds(s.id);i++){
   nextRound();click('[onclick="confirmSeat()"]')
   nextRound()
   click('dialog [onclick^="startFixture"]')
   let cups=0
   while(roundFlow&&++cups<12)click('dialog [onclick^="continueFixtures"]')
   steps.push([s.week,cups,s.last.crowd])
 }
 const award=[s.done,s.week,rounds(s.id),D.innerText.slice(0,120),s.past[0]?.awards?.length];D.close();const report=[s.second.last,team(id).form.length,s.meetings.length]
 go(5);cupSelId='ucl';render()
 const groups=document.querySelector('main').innerText.includes('Группа A')
 openNpc('staff','staff:doc')
 const roles=document.querySelector('main').innerText.includes('7 должностей')
 go(0)
 return {award,steps:steps.slice(-2),active,errors,report,groups,roles,other:team(35).form.length}
}catch(e){return String(e)+e.stack}})()


