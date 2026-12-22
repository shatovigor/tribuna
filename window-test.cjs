const fs=require('fs'),assert=require('assert'),events=[],btn={},side={contains(){return false},insertBefore(){}}
let modal=false,key,report
const document={createElement:()=>btn,querySelector:s=>s==='aside'?side:modal,addEventListener:(n,fn)=>key=fn}
const window={addEventListener(){},chrome:{webview:{postMessage:s=>events.push(s),addEventListener:(n,fn)=>report=fn}}}
class MutationObserver {observe(){}}
eval(fs.readFileSync('desktop.js','utf8'))
const press=(k,r=false)=>key({key:k,repeat:r,preventDefault(){}})
press('F11');report({data:'full'});press('F11',true);modal=true;press('Escape');modal=false;press('Escape');report({data:'window'});press('F11');btn.onclick()
assert.deepEqual(events,['toggle','exit','toggle','toggle'])
console.log('Window events OK')
