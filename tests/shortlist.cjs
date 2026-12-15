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
const today='2026-12-14',e={k:'r2',status:'Reviewed',inv:false,asof:'2025-01-01',review:today,ref:'L2',pair:true,until:'2027-03-01',packet:{checks:[true,true],amounts:{rent:850,months:2,paid:1650,concession:50,utilities:0}},fields:{r2:825}};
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

assert.ok(t.issue({...e,packet:null},today));
assert.ok(t.issue({...e,until:''},today));
assert.ok(t.issue({...e,fields:{r2:826}},today));
assert.throws(()=>t.compute('r2',{...e.packet.amounts,paid:1649}));
const quote={limit:245000,deductible:2000,policy:1700,extras:150};
assert.equal(t.compute('ipremium',quote).fields.ipremium,1850);
assert.throws(()=>t.compute('premium',{...quote,extras:-5}));
const job={roof:2000,structure:0,wire:0,water:0,lead:0,asbestos:0,hvac:450,other:50,total:2500};
assert.equal(t.compute('work',job).fields.other,50);
assert.throws(()=>t.compute('work',{...job,total:2450}));
const close={lender:1800,title:700,recording:400,transfer:1000,other:500,credits:400,net:4000,deposit:2000,prepaid:1500,paid:500,plus:100,minus:100,cash:10000};
assert.equal(t.compute('buy',close,200000,false).fields.buy,2);
assert.throws(()=>t.compute('buy',close,200000,true));
assert.throws(()=>t.compute('buy',{...close,net:4001},200000,false));
assert.equal(t.compute('buy',{...close,cash:53000},200000,true).fields.buy,2);
assert.throws(()=>t.compute('buy',{...close,cash:10000.01},200000,false));
console.log('Document checks passed for leases, inspections, premiums and settlement.');

const original={...e,owner:'Both',due:'',invalid:false,packet:{...e.packet,price:x.p}};
const saved={version:3,marketCode:'12345',caseCode:'HOME_1',current:x,baseline:x,documents:[original]};
const copy=t.restore(saved,'12345',x);
assert.equal(t.queue(copy,false,today).length,4);
assert.equal(t.queue(copy,true,today).length,5);
assert.equal(t.queue(copy,false,today).some(row=>row.done),false);
assert.equal(copy.log[0].pair,false);
assert.equal(t.restore({...saved,version:2,market:'P'},'12345',x,'P').log[0].owner,'Unassigned');
assert.throws(()=>t.restore(saved,'54321',x));
assert.throws(()=>t.restore({...saved,documents:[{...original,status:'Bogus'}]},'12345',x));
assert.throws(()=>t.restore({...saved,current:{...x,p:'100000'}},'12345',x));
copy.log.push({...original,status:'Requested',due:'2026-12-01'});
assert.ok(t.queue(copy,false,today).find(row=>row.k==='r2').late);
console.log('Follow-up queue, market isolation and restore checks passed.');
