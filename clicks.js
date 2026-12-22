(()=>{try{
window.confirm=()=>true
start(19)
let errors=[],closed=0,count=0
window.onerror=(msg)=>{errors.push(msg);return true}
for(let pageIndex of [2,3]){
 go(pageIndex)
 const list=document.querySelector('#list')
 for(let i=0;i<30;i++){
 document.querySelectorAll('#list a')[i].click()
 const b=D.querySelector('[onclick^="orderStudy"]')
 if(!b)throw Error('button missing '+i+' '+D.innerText.slice(0,50))
 for(let n=0;n<10;n++)b.click()
 count++
 if(!b.disabled||list!==document.querySelector("#list"))throw Error("unstable");if(!D.open)closed++
 D.close()
 }
}
return {errors,closed,count,saved:JSON.parse(localStorage.getItem(key)).clubs.flatMap(c=>c.players).filter(p=>p.watch).length}
}catch(e){return String(e)+e.stack}})()

