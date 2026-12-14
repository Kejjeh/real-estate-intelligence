'use strict';
global.window=global;
const assert=require('node:assert/strict');
for(const f of ['data/markets','data/acquired','finance','deals','acquire'])require('../site/'+f);
const A=Acquire;
for(const i of [28,35,23,51,54,41,14,22,33]){
 const d=Acquired[i]; assert.ok(d.areas.length>=5&&d.sources.every(s=>s.startsWith('https://')));
 for(const a of d.areas){
  assert.equal(a.length,11);
  assert.ok(a[7]>=5?a[8]>=10000:a[8]===null)
 }
 for(const a of d.samples)assert.ok(a[5]>25&&a[5]<50&&a[6]<-65&&a[6]>-126&&a[2]>=10000)
}
assert.ok(Acquired[28].points.length>=15000);
assert.ok(Acquired[45].tracts.length>80);
assert.ok(Acquired.feed.leads.length&&Acquired.feed.leads.every(a=>a[3]>=2&&a[3]<=4&&a.length===4));
for(const m of Markets)for(const inv of [false,true]){
 const x=Finance.defaults(m,inv);x.equiv=inv?0:x.r;
 const r=A.score(x);
 for(const [z,p] of [[x,r.base],[Deals.stress(x),r.floor]]){
  if(p==null)continue;
  assert.ok(Finance.run({...z,p},true).gap>=0);
  assert.ok(Finance.run({...z,p:p+1},true).gap<0);
 }
}
const c=Markets.find(m=>m.id===28),d={cityId:28,label:'Test listing',x:Finance.defaults(c,false),inv:false};
let a=A.capture([],[d],'2026-01-03',true);
const old=JSON.stringify(a),limit=a[0].events[0].result.floor;
assert.equal(A.capture(a,[d],'2026-01-03',true)[0].events.length,1);
d.x.p-=30000;d.x.r-=100;
let b=A.capture(a,[d],'2026-02-01',true);
assert.equal(JSON.stringify(a),old);
assert.equal(b.length,1);assert.equal(b[0].events.length,2);
assert.throws(()=>A.settle(b[0],'Sold','2026-01-20',limit-500,null,null,'2026-02-11'));
const final=A.settle(b[0],'Sold','2026-02-11',limit-500,a[0].events[0].x.r+25,4,'2026-02-11');
assert.deepEqual(A.evaluate(final),{delta:500,days:39,rent:25,growth:1});
assert.throws(()=>A.capture([final],[d]));
assert.equal(A.evaluate(A.settle(b[0],'Withdrawn','2026-02-11',null,null,null,'2026-02-11')).delta,null);
const r=Acquired[28].samples[0];assert.equal(A.near([r],r[5],r[6],1,0)[0][0],0);
console.log('Acquisitions passed public evidence, dual price thresholds, snapshot isolation, outcomes and nearby transfer tests.');
