(()=>{try{
 window.confirm=()=>true
 start(19)
 let errors=[]
 window.onerror=m=>{errors.push(m);return true}
 const click=q=>document.querySelector(q).click()
 click('#practice button:last-child')
 go(1)
 click('[onclick="pickSponsor(3)"]')
 go(3)
 click('#list a')
 click('dialog [onclick^="toggleWatch"]')
 click('dialog [onclick^="orderStudy"]')
 D.close()
 const comparison=document.querySelector('#compare24').innerText
 go(6)
 const sel=document.querySelector('main select')
 sel.value='48'
 sel.dispatchEvent(new Event('change'))
 const projected=document.querySelectorAll('#cashTable tr').length
 const persisted=JSON.parse(localStorage.getItem(key))
 go(0)
 const overflow=document.documentElement.scrollWidth>window.innerWidth
 advance()
 return {errors,comparison,projected,price:s.ticket,load:persisted.load,after:s.load,shortlist:persisted.shortlist,sponsor:s.sponsor,week:s.week,overflow}
}catch(e){return String(e)+e.stack}})()
