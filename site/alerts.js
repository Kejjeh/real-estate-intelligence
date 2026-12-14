/* Joint review queue. No network access or background notification permission. */
(function(w){
'use strict';
const ms=86400000;
const localDay=(t=new Date())=>new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,10);
function asDay(s){
 if(typeof s!=='string'||!/^20\d\d-\d\d-\d\d$/.test(s))return NaN;
 const n=Date.parse(s);
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n/ms:NaN
}
const iso=n=>new Date(n*ms).toISOString().slice(0,10);
const age=(e,now)=>now-asDay(e?.date);
const recent=(e,now)=>age(e,now)>=0&&age(e,now)<=30;
function qualified(e,inv,now){
 const x=e?.x;
 if(e?.verified!==true||!recent(e,now)||!x||x.inv!==inv||!Number.isFinite(e.result?.edge))return false;
 if(e.reviewed!==true||e.proxy||e.costProxy||x.proxy||x.costProxy)return false;
 if(![x.t,x.ins,x.p,x.rate,x.r].every(v=>Number.isFinite(v)&&v>0)||!Number.isInteger(x.units)||x.units<2||x.units>4)return false;
 if(!inv&&x.units>2&&x.fha!==false)return false;
 if(inv){
   try{
    const cash=w.Finance.run(w.Deals.stress(x),true).cashFlow;
    if(!Number.isFinite(cash)||cash<0)return false
   }catch{return false}
 }
 return true
}
function queue(items,inv,today=localDay()){
 const now=asDay(today),out=[];
 if(!Number.isFinite(now))throw Error('Invalid review day.');
 items.forEach((t,id)=>{
   if(t?.inv!==inv||t.outcome||!Array.isArray(t.events)||!t.events.length)return;
   const a=t.events.at(-1),b=t.events.at(-2),days=age(a,now);
   const messages=[];
   if(Number.isFinite(b?.x?.p)&&a?.x?.p>0&&a.x.p<b.x.p)messages.push('Price cut since last entry');
   const crossed=b?.result?.edge<0&&Number.isFinite(a?.result?.edge)&&a.result.edge>=0;
   if(crossed)messages.push(qualified(a,inv,now)&&qualified(b,inv,now)?'Stress threshold crossed. Recheck the figures.':'Verify terms before comparing limits');
   if(!Number.isFinite(days)||days<0)messages.push('Check observation date');
   else if(days>=7)messages.push((days>30?'Stale evidence. ':'')+(days===7?'Follow up today':'Follow-up overdue by '+(days-7)+(days===8?' day':' days')));
   if(messages.length)out.push({id,label:String(t.label||'Unnamed record'),messages,days})
 });
 return out.sort((a,b)=>b.days-a.days||a.id-b.id)
}
// Whitelisted text only. Calendar generation never receives the ledger.
function calendar(numbers,date,alarm=false,stamp=new Date()){
 const d=asDay(date);
 if(!Number.isFinite(d)||d<asDay(localDay(stamp))||d>=asDay('2099-12-31'))throw Error('Choose today or a future date through December 30, 2099.');
 if(!numbers.length||numbers.some(n=>!Number.isSafeInteger(n)||n<1))throw Error('Select at least one review.');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Joint Review//Reminders 1//EN','CALSCALE:GREGORIAN'];
 const utc=stamp.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const batch=w.crypto.randomUUID();
 for(const n of new Set(numbers)){
  lines.push('BEGIN:VEVENT','UID:'+batch+'-'+n+'@review.invalid','DTSTAMP:'+utc,
    'DTSTART;VALUE=DATE:'+date.replaceAll('-',''),'DTEND;VALUE=DATE:'+iso(d+1).replaceAll('-',''),
    'CLASS:PRIVATE','TRANSP:TRANSPARENT','SUMMARY:Joint review #'+n,
    'DESCRIPTION:Check the private review list together.');
  if(alarm)lines.push('BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT9H','DESCRIPTION:Joint review','END:VALARM');
  lines.push('END:VEVENT')
 }
 return [...lines,'END:VCALENDAR',''].join('\r\n')
}
function render(root,items,inv){
 const rows=queue(items,inv);
 const triggered=rows.length;
 const ids=new Set(rows.map(a=>a.id));
 items.forEach((t,id)=>{
  if(t.inv===inv&&!t.outcome&&t.events?.length&&!ids.has(id))rows.push({id,label:t.label,messages:['Schedule a check-in']})
 });
 root.innerHTML='<details class="panel"><summary>Review reminders ('+triggered+' alerts, '+rows.length+' open)</summary><div class="stack"><p>Select any open record to schedule a private joint review. Compare the last two observations and follow up after seven days. A change can come from edited assumptions. Review alerts never establish a buy signal.</p></div></details>';
 const body=root.querySelector('.stack');
 if(!rows.length){body.insertAdjacentHTML('beforeend','<small>No price cuts, threshold reviews or overdue follow-ups right now.</small>');return}
 const choices=document.createElement('div');choices.className='stack';
 for(const row of rows){
  const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');
  input.type='checkbox';input.value=row.id+1;
  text.style.overflowWrap='anywhere';text.textContent='#'+(row.id+1)+' · '+row.label+' — '+row.messages.join(' · ');
  label.append(input,text);choices.append(label)
 }
 body.append(choices);
 body.insertAdjacentHTML('beforeend','<label>Joint review date<input type="date" required max="2099-12-30"></label><label><input data-alert-time type="checkbox"> Request an alert nine hours after the day starts, if supported</label><button type="button">Download selected reminders (.ics)</button><small>Share the same file privately and import once per calendar. Events use local record numbers that can change if you clear the tracker. Calendar apps can sync externally and may ignore alerts. No invites are sent. Update or remove imported events yourself.</small><small role="status"></small>');
 const day=body.querySelector('input[type=date]'),btn=body.querySelector('button'),message=body.querySelector('[role=status]');
 day.min=localDay();day.value=iso(asDay(day.min)+1);
 const refresh=()=>{btn.disabled=!choices.querySelector(':checked')||!day.validity.valid};
 body.onchange=refresh;refresh();
 btn.onclick=()=>{
  try{
   const selected=Array.from(choices.querySelectorAll(':checked'),c=>Number(c.value));
   const content=calendar(selected,day.value,body.querySelector('[data-alert-time]').checked);
   const a=document.createElement('a');
   a.download='joint-review.ics';a.href=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
   message.textContent='Calendar file created. Import it to schedule reminders.'
  }catch(e){message.textContent=e.message}
 }
}
w.Alerts={render,calendar,queue,eligible:(e,inv)=>qualified(e,inv,asDay(localDay()))};
})(typeof window==='undefined'?globalThis:window);
