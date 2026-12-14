'use strict';
global.window=global;
const assert=require('node:assert/strict');
for(const f of ['data/markets','data/replay','data/history','finance','diligence','review'])require('../site/'+f);
const R=ResearchReview;
let worst=0,count=0;
for(const inv of [false,true]){
 for(const c of Markets){
  const x=Diligence.defaults(c,{work:25000});
  for(const a of [x,{...x,rate:0,invest:0,stock:0,delay:0},{...x,p:810000,roof:25000,management:8,delay:6,replacement:7000,replaceMonth:9,r2:1700,v:99}]){
   for(const s of ['plan','flat','severe']){
    const {error}=R.reconcile(a,inv,s);
    assert.ok(error<.005,c.n+' '+s+' '+error);
    worst=Math.max(worst,error);count++
   }
  }
 }
 for(const years of [5,10]){
  const rows=R.history(inv,years),recent=rows.filter(r=>r.year>=2015);
  assert.equal(rows.length,(26-years)*Markets.length);
  assert.equal(R.stats(rows).n,rows.length);
  assert.ok(rows.every(r=>r.year+years<=2025));
  for(const yr of new Set(rows.map(r=>r.year))){
   const sample=rows.filter(r=>r.year===yr);
   assert.ok(Math.min(...sample.filter(r=>r.chosen).map(r=>r.yield))>Math.max(...sample.filter(r=>!r.chosen).map(r=>r.yield)));
  }
  const r=rows[0],gaps=LegacyHistory.rows[r.id][+inv].gaps[years-1];
  const old=gaps[0];gaps[0]=-1e8;
  assert.deepEqual(R.history(inv,years).map(a=>a.chosen),rows.map(a=>a.chosen));gaps[0]=old;
  for(const group of [rows,recent])console.log(inv,years,group[0].year,R.stats(group.filter(a=>a.chosen)),R.stats(group.filter(a=>!a.chosen)))
 }
}
assert.deepEqual(R.stats([{gap:null},{gap:10},{gap:-6},{gap:NaN}]),{wins:1,n:2,median:2});
console.log('Independent cases',count,'worst',worst);

for(const inv of [true,false]){
 const a=R.history(inv,5,2000,'prior');
 assert.equal(a.length,16*Markets.length);
 for(const r of a)assert.equal(r.chosen,LegacyHistory.rows[r.id][+inv].gaps[4][r.year-2005]>0);
 console.log('Prior winner strategy',inv,R.stats(a.filter(r=>r.chosen)),R.stats(a.filter(r=>!r.chosen)));
}
