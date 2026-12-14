'use strict';
global.window=global;
const assert=require('node:assert/strict');
for(const k of ['data/markets','data/localStudy','data/listingWatch','rents','finance','diligence','basis','watch'])require('../site/'+k);
const L=ListingWatch,d=ListingSnapshot;
for(const a of d.rows)for(const inv of [false,true]){
 const v=L.evaluate(a,inv,d.run);
 if(v.x){
 assert.equal(v.h.length,0);assert.ok(a.status==='listed'&&L.same(a,a.record));
 assert.ok(v.x.tax>=a.tax&&v.x.tax===v.x.itax&&v.x.other===25000);
 assert.ok(v.plan.gap>v.flat.gap&&v.flat.gap>v.severe.gap);
 console.log('SCREEN',a.address,inv,...[v.x.r1,v.x.r2,v.x.tax,v.plan.cash,v.plan.gap,v.flat.gap,v.severe.gap].map(Math.round));
 }else if(!inv)console.log('HELD',a.address,v.h.join(' / '))
}
const a={market:35,parcel:'00123123',address:'121 W 43rd St',zip:'44109',ask:139000,event:'2026-12-08',first:'2026-12-10',seen:'2026-12-14',status:'listed',tax:3200,occupancy:'one vacant',beds:[2,2],events:[['2026-12-10',149000,'listed','2026-12-08'],['2026-12-14',139000,'listed','2026-12-12']],record:{key:'00123123',address:'121 W 43 ST',zip:'44109',kind:'2-FAMILY PLATTED LOT',lead:[['Certified','1','2027-02-11']],notices:[],transfer:'2024-01-01'}};
const ev=(data,inv=false,day='2026-12-14')=>L.evaluate(data,inv,day);
assert.equal(ev(a).delta.delta,-10000);assert.ok(ev(a).x);
for(const change of [{record:null},{status:'pending'},{status:'contingent'},{status:'off'},{status:'sold'},{status:'conflict'},{beds:null},{occupancy:'occupied'},{seen:'2026-12-06'},{parcel:'00123124'},{address:'121 W 44th St'}])assert.ok(!ev({...a,...change}).x);
for(const change of [{transfer:'2026-12-10'},{lead:[]},{notices:[['A','Yes']]},{kind:'1-FAMILY'}])assert.ok(!ev({...a,record:{...a.record,...change}}).x);
assert.ok(ev({...a,occupancy:'occupied'},true).x);
console.log('Watch gates and dated changes passed.');

{
 const {estimate,revise}=PropertyBasis,now='2026-12-14',base=ev(a).x;
 const calc=(market,parcel,ask,assessed,netTax)=>estimate({market,parcel,ask,record:{assessed,netTax}},{tax:1000,itax:1100},now);
 assert.equal(calc(35,'01104061',179900,48650,3254.36).tax,4212);
 assert.equal(calc(41,'3070375000',160000,164200).tax,4804);
 assert.equal(calc(28,'0047N00328000000',220000,51100).tax,2858);
 assert.equal(calc(28,'other',220000,51100).tax,1100);
 const data={r2:975,r2Offsets:300,policy:1700,extras:200,until:now,tax:5010,replace:true,roof:1000,water:0,wire:0,structure:0,lead:0,asbestos:0,hvac:0,other:200,delay:2};
 for(const inv of [false,true]){
  const y=revise(base,inv,data,now);
  assert.equal(y.r2,950);assert.equal(y.equiv,base.equiv);
  assert.equal(y[inv?'ipremium':'premium'],1900);
  assert.equal(y[inv?'premium':'ipremium'],base[inv?'premium':'ipremium']);
  assert.equal(y[inv?'itax':'tax'],5010);
  assert.equal(Diligence.run(y,inv).rehab,1380);
  assert.equal(Diligence.run(y,inv,'severe').months,5);
  assert.ok(Diligence.run(revise(base,inv,{r2:base.r2+100,r2Offsets:0},now),inv).cash>Diligence.run(base,inv).cash);
 }
 for(const patch of [{until:'2026-12-13'},{roof:NaN},{delay:1.2},{extras:-1},{r2Offsets:12000},{tax:0}])assert.throws(()=>revise(base,false,{...data,...patch},now));
 assert.equal(base.other,25000)
}
