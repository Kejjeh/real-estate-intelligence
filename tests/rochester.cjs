'use strict';
global.window=global;
const assert=require('node:assert/strict');
for(const k of ['data/markets','data/localStudy','data/acquired','data/rochester','rents','finance','diligence','matches','fieldwork'])require('../site/'+k);
const f=RochesterStudy;
assert.equal(new Set(RochesterRecords.map(r=>r.key)).size,5);
assert.equal(RochesterRecords.length,5);
assert.equal(new Set(f.stock.map(row=>row[0])).size,5);
assert.equal(RochesterRecords.reduce((s,r)=>s+r.violations,0),41);
assert.equal(RochesterRecords.reduce((s,r)=>s+r.health,0),25);
const expected=[
 ['544-546 Remington St',18,10,'Expired',3247,899,1022],
 ['88-90 Fairbanks St',2,2,'Pending',2837,899,899],
 ['597 Avenue D',0,0,'Active',2472,1022,1022],
 ['16-18 Carthage Dr',0,0,'Active',3106,1022,1022],
 ['82 Avenue C',21,13,'Pending',3506,899,1022]
];
let count=0;
for(const [i,row] of expected.entries()){
 const {r,x,listed,levies,claims}=f.example(i);
 assert.deepEqual([r.address,r.violations,r.health,r.certificate,x.tax,x.r1,x.r2],row);
 assert.equal(x.equiv,x.r1);
 assert.equal(x.itax,x.tax);
 assert.equal(x.tax,Math.ceil(Math.max(listed,r.city+r.assessed*(5.656700+1.279001)/1000)));
 assert.ok(!Object.keys(r).some(k=>/owner|tenant|contact|mail|phone/i.test(k)));
 const m=f.comps(r);assert.ok(m.used.every(a=>a.age>=0&&a.age<=365&&a.d>.01&&a.d<=.5));
 if(!claims)assert.throws(()=>f.example(i,'seller'));
 for(const inv of [false,true])for(const variant of ['low','ask','high',...(claims?['seller']:[])]){
  const a=f.example(i,variant),v=f.metrics(a,inv);
  assert.equal(a.x.equiv,x.equiv);
  const fixed={...a.x,r1:0,r2:0};
  for(const [metric,threshold] of [['cash',v.cashRent],['gap',v.plan.rent]]){
   const val=r=>Diligence.run({...fixed,r1:r,r2:r},inv)[metric];
   assert.ok(val(threshold)>=-1e-6&&val(threshold-1)<0)
  }
  const max=v.flat.maxWork;
  const flat=q=>Diligence.run({...a.x,other:q},inv,'flat').gap;
  if(max==null)assert.ok(flat(0)<0);
  else assert.ok(flat(max)>=-1e-6&&flat(max+1)<0);
  assert.ok(v.severe.gap<0&&v.vacant.gap<v.plan.gap);
  assert.ok(Diligence.gates(a.x,inv).length>=5);
  count++
 }
}
assert.equal(f.example(2).r.milestone,'Exemption Approved');
assert.equal(f.metrics(f.example(2),true).flat.maxWork,27922);
assert.equal(f.metrics(f.example(2),false).flat.maxWork,41174);
assert.equal(count,34);
console.log('Rochester passed five parcel reconciliations, occupancy and tax checks, and 34 paired cash and investment thresholds.');
