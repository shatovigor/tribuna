const fs24=require('fs')
const head=fs24.readFileSync('verify_v2.cjs','utf8').split('const testTail =')[0]
eval(head+'\n'+ 'eval(source+"\\n("+test.toString()+")()")')
function test(){
 global.confirm=()=>true
 D.showModal=function(){this.open=true}
 D.close=function(){this.open=false}
 function drain(){
  let n=0
  while(roundFlow||(D.open&&/data-cup-start|Превью|Сыграть кубков/.test(D.innerHTML||''))){
   if(++n>80)assert.fail('drain exceeded 80 steps')
   if(roundFlow)continueFixtures(D.open?{disabled:false}:undefined)
   else if(D.open)continueFixtures({disabled:false})
   else break
  }
 }
 function toMatchDay(){
  let guard=0
  while(dayIndex(s)<7){
   assert(++guard<120,'toMatchDay stuck day='+dayIndex(s))
   if(roundFlow||D.open)drain()
   else nextRound()
  }
  assert.equal(dayIndex(s),7)
 }
 start(19,[0]);s.autoLive=false;s.auto=false
 assert.equal(typeof wantSkipPreview,'function')
 assert.equal(typeof skipMatchPreview,'function')
 assert.equal(wantSkipPreview(),false,'skip off by default')

 toMatchDay()
 nextRound()
 assert(D.open,'preview modal must open when skip is off')
 assert(D.innerHTML.includes('Превью матча'),'title')
 assert(D.innerHTML.includes('Пропустить превью'),'skip button present')
 assert(D.innerHTML.includes('Пропускать превью автоматически'),'auto checkbox on preview')
 assert(D.innerHTML.includes('data-skip-preview'),'skip button marker')
 const weekBefore=s.week
 skipMatchPreview()
 assert.equal(D.open,false,'modal closed after skip')
 drain()
 assert.equal(s.week,weekBefore+1,'week advanced after skipped preview match')

 setSkipPreview(true)
 assert.equal(wantSkipPreview(),true)
 assert.equal(localStorage.getItem('tribuna.skipPreview'),'1','persisted in localStorage')
 assert.equal(s.skipPreview,true,'persisted on career object')
 toMatchDay()
 const w2=s.week
 nextRound()
 assert.equal(D.open,false,'auto-skip must not open preview modal')
 drain()
 assert.equal(s.week,w2+1,'auto-skip played the match')

 setSkipPreview(false)
 assert.equal(localStorage.getItem('tribuna.skipPreview'),'0')
 toMatchDay()
 nextRound()
 assert(D.open&&D.innerHTML.includes('Превью матча'),'preview returns when auto-skip off')
 previewHotkeys({key:'Escape',preventDefault(){},stopPropagation(){},target:{closest:()=>null}})
 assert.equal(D.open,false,'Esc skips preview')
 drain()

 assert(manager().includes('Пропускать превью автоматически'),'toggle in Менеджер settings')
 console.log('OK skip preview: button, Esc, auto-skip, localStorage, manager toggle')
}
