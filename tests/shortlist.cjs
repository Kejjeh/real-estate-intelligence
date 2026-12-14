'use strict';
global.window=global;
const assert=require('node:assert/strict');
for(const k of ['data/markets','data/localStudy','data/acquired','data/duplex','rents','finance','diligence','matches','fieldwork','shortlist','transaction'])require('../site/'+k);
const f=Shortlist,t=Transaction;
assert.equal(f.listings.length,12);
assert.deepEqual(Object.keys(DuplexRoll).sort(),f.listings.map(a=>a.key).sort());
let scenarios=0,entered=0;
for(const a of f.listings){
 const r=DuplexRoll[a.key];
 assert.equal(a.name.toUpperCase().replace(a.id===51?/ AVE$/:/^$/,''),r.address);
 assert.equal(r.zip,({28:'15210',35:'44105',51:'14215',41:'53206'})[a.id]);
 assert.ok(r.xy[0]<-78&&r.xy[0]>-89&&r.xy[1]>40&&r.xy[1]<44);
 assert.ok(!Object.keys(r).some(k=>/owner|mail|phone|tenant/i.test(k)));
 if(a.hold==='block'){assert.equal(r.kind,'SINGLE FAMILY');assert.equal(f.example(a),null);continue}
 assert.equal(r.kind,({28:'TWO FAMILY',35:'2-FAMILY PLATTED LOT',41:'2 units',51:'220'})[a.id]);
 if(a.hold)assert.ok(r.transfer>'2026-10-27'&&r.amount<a.ask);
 else entered++;
 const m=f.nearby(a);
 assert.ok(m.used.every(q=>q.age<=365&&q.age>=0&&q.d>.01&&q.d<=.5));
 if(m.used.length<5)assert.equal(m.median,null);
 for(const name of ['low','base',...(a.rents?['claim']:[]),...(a.hold?['deed']:[])]){
  const {x,survey,proxy}=f.example(a,name);
  assert.equal(x.tax,Math.ceil(Math.max(a.history,r.netTax||0,proxy)));
  assert.equal(x.itax,x.tax);
  assert.equal(x.equiv,survey[0].gross-150-survey[0].moe);
  assert.equal(x.p,name==='deed'?r.amount:a.ask);
  if(name==='claim')for(let i=0;i<2;i++)assert.equal(x['r'+(i+1)],a.rents[i]??survey[i].low);
  for(const inv of [true,false]){
   const {plan,flat,severe,cashRent}=RochesterStudy.metrics({x},inv);
   if(name==='low'&&!a.hold)assert.ok(plan.gap<0&&plan.cash<0);
   assert.ok(severe.gap<flat.gap&&flat.gap<plan.gap);
   for(const [metric,root] of [['cash',cashRent],['gap',plan.rent]]){
    const test=p=>Diligence.run({...x,r1:p,r2:p},inv)[metric];
    assert.ok(test(root)>=-1e-6&&test(root-1)<0)
   }
   scenarios++
  }
 }
}
assert.equal(entered,9);assert.equal(scenarios,64);
const x=f.example(f.listings[4],'claim').x;
assert.deepEqual([x.r1,x.r2,x.p],[950,825,118900]);
const today='2026-12-14',e={k:'r2',status:'Reviewed',inv:false,asof:'2025-01-01',review:today,ref:'L2',pair:true,fields:{r2:825}};
const d={x,log:[e]};
assert.equal(t.state(d,'r2',false,today),'Recorded');
assert.equal(t.state(d,'r2',true,today),'Unconfirmed');
for(const patch of [{asof:'2026-12-15'},{review:'2026-09-14'},{asof:'2026-02-29'},{pair:false},{ref:'wrong@code'},{until:'2026-12-13'},{k:'premium',fields:{premium:1234}}])assert.ok(t.issue({...e,...patch},today));
t.invalidate(d,'r2');
assert.match(t.state(d,'r2',false,today),/Changed/);
d.log.push({...e,status:'Conflict'});
assert.equal(t.state(d,'r2',false,today),'Conflict');
assert.ok(t.missing(d,false,today).includes('r2'));
assert.ok(!t.keys(x,false).includes('r1')&&t.keys(x,true).includes('r1'));
console.log('12 subjects, 64 financial scenarios, parcel controls, evidence expiry and invalidation passed');
