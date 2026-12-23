function date34(w,d){
 const first=new Date(Date.UTC(s.year,7,1))
 first.setUTCDate(1+(8-first.getUTCDay())%7+7*(w-1)+d-1)
 return ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'][first.getUTCDay()]+' '+first.toISOString().slice(0,10).split('-').reverse().join('.')
}
function euroWeeks34(){
 const n=rounds(s.id)
 if(s.euroSchedule34?.year===s.year)return s.euroSchedule34.weeks
 const weeks=Array.from({length:Math.min(17,n/2)},(_,i)=>2*i+2)
 for(let w=5;weeks.length<17&&w<n;w+=4)if(w>s.week)weeks.push(w)
 if(weeks.length<17&&!s.week)weeks.push(1)
 weeks.sort((a,b)=>a-b)
 s.euroSchedule34={year:s.year,weeks}
 return weeks
}
function euro34(w){return euroWeeks34().includes(w)}
function domestic34(w){return [3,7,11,15,19,23,27,31,35].includes(w)}
function mid34(){
 const w=s.week+1
 if(s.done||s.mid34===dayKey())return false
 return domestic34(w)||euro34(w)&&(s.cups||[]).some(c=>(c.format==='uefa_league'||c.groups)&&!c.done&&(w>=c.startWeek||w===1)&&c.lastWindow!==w)
}
function period34(){
 if(s.done)return 'Новый сезон'
 const d=dayIndex(s)
 if(d<3)return 'До среды'
 if(mid34())return 'Кубки • среда'
 if(d<5)return 'До пятницы'
 if(d<7)return 'До воскресенья'
 return fixture()?'Играть • чемпионат':'Завершить неделю'
}
function today34(){
 if(s.done)return ''
 return ' · '+date34(s.week+1,Math.max(1,dayIndex(s)))+(mid34()&&dayIndex(s)>=3?' · Кубки':'')
}
function prepare34(stop){
 for(const c of s.clubs){
   const o=squadOwner(c.i)
   if(!o&&!activeLeague(league(c.i)))continue
   const from=o?dayIndex(o):s.workKey34===dayKey()?s.workDay34:0
   if(from>=stop)continue
   const plan=o&&from?o.weekWork.plan:trainingPlan(c,o)
   for(let d=from;d<stop;d++)trainOne(c,o,plan,!!o,d)
 }
 s.workDay34=Math.max(stop,s.workKey34===dayKey()?s.workDay34:0);s.workKey34=dayKey()
}
function* cupPeriod34(){
 if(!s.cups?.length)initCups()
 if(!mid34())return
 prepare34(3)
 yield* advanceCupsWindow(s.week+1)
 s.mid34=dayKey()
}
let midFlow34=false
function tick34(single=false){
 if(s.done||roundFlow||pending||D.open||IS_GUEST||airBlocked())return false
 if(isSimPaused())return toast("Симуляция на паузе")
 const d=dayIndex(s)
 if(d>=3&&mid34()){
   if(single)return toast('Сначала завершите кубковый день')
   liveFromRoundFlow=false
   midFlow34=true;roundFlow=cupPeriod34()
   continueFixtures()
   return true
 }
 if(d>=7)return false
 prepare34(single?d+1:d<3?3:d<5?5:7)
 render()
 toast(today34().slice(3)+' · Письма штаба обновлены')
 return true
}
