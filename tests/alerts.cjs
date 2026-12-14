'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const f of ['alerts','finance','deals'])require('../site/'+f);
const today='2026-12-14',stamp=new Date('2026-12-14T12:30:00Z');
const row=(inv,patch={},terms={})=>{
 const x={...Finance.defaults({p:120000,r:2500,v:5,t:1.5,ins:1500,rate:6},inv),...terms};
 const current={verified:true,reviewed:true,x,date:'2026-12-14',result:{edge:0},...patch};
 const prior={...current,date:'2026-12-11',result:{edge:-1500},x:{...x,p:123000}};
 return {label:'Private 919 Name\r\nURL:https://example.invalid',events:[prior,current],inv}
};
const reasons=(r)=>Alerts.queue([r],r.inv,today)[0]?.messages.join(' ')||'';
for(const inv of [false,true]){
 const r=row(inv);
 assert.match(reasons(r),/Price cut.*Stress threshold/);
 assert.equal(reasons({...r,outcome:{status:'Sold'}}),'');
 assert.equal(Alerts.queue([r],!inv,today).length,0);
 for(const patch of [{verified:false},{reviewed:false},{costProxy:true},{date:'2026-10-10'}]){
  const txt=reasons(row(inv,patch));assert.match(txt,/Price cut.*Verify/);assert.doesNotMatch(txt,/threshold crossed/)
 }
 const unchanged={...r,events:[r.events[1]]};
 assert.equal(reasons(unchanged),'');
 unchanged.events[0].date='2026-12-07';assert.match(reasons(unchanged),/today/);
 unchanged.events[0].date='2026-12-06';assert.match(reasons(unchanged),/1 day$/);
 unchanged.events[0].date='2026-11-14';assert.doesNotMatch(reasons(unchanged),/Stale/);
 unchanged.events[0].date='2026-11-13';assert.match(reasons(unchanged),/Stale/);
}
assert.doesNotMatch(reasons(row(false,{},{units:3})),/threshold crossed/);
assert.doesNotMatch(reasons(row(false,{},{units:4})),/threshold crossed/);
assert.doesNotMatch(reasons(row(true,{},{r:50})),/threshold crossed/);
const r=Alerts.queue([row(false),row(false)],false,today);
const file=Alerts.calendar(r.map(a=>a.id+1),'2028-02-29',true,stamp);
assert.match(file,/DTEND;VALUE=DATE:20280301/);
assert.match(file,/DTSTAMP:20261214T123000Z/);
assert.equal(new Set(file.match(/UID:[^\r]+/g)).size,2);
assert.match(file,/CLASS:PRIVATE/);
assert.equal(file.match(/BEGIN:VALARM/g).length,2);
assert.doesNotMatch(file.replace(/^UID:.*$/gm,''),/919|example\.invalid|https:|URL:|ATTENDEE|ORGANIZER|LOCATION|PROPERTY|threshold|price cut/i);
assert.ok(file.split('\r\n').every(l=>Buffer.byteLength(l)<=75));
assert.equal(file.replaceAll('\r\n','').includes('\n'),false);
assert.doesNotMatch(Alerts.calendar([1],'2026-12-31',false,stamp),/VALARM/);
assert.match(Alerts.calendar([1],'2026-12-31',false,stamp),/DTEND;VALUE=DATE:20270101/);
for(const date of ['2023-12-01','2026-12-77','2027-02-29','2026-12-30\r\nURL:x'])assert.throws(()=>Alerts.calendar([1],date,false,stamp));
for(const ids of [[],['KEY'],['77\r\nATTENDEE:x'],[0],[-1]])assert.throws(()=>Alerts.calendar(ids,'2027-01-01',false,stamp));
console.log('Local alerts passed evidence, stale, status, strategy, ICS date, redaction and injection checks.');
