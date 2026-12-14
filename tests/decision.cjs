'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const f of ['data/coverage','data/districts','data/markets','data/acquired','data/localStudy','data/nyCounts','data/buffaloWindow','finance','deals','rents','matches','move','diligence'])require('../site/'+f);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b);
assert.deepEqual(Diligence.bills([100,200,300,45.12,20,1234,85]),{tax:625.12,premium:1319});
for(const a of [[100,0,0,0,101,1234,0],[100,0,null,0,0,1234,0],[100,0,0,0,0,0,100]])assert.equal(Diligence.bills(a),null);
const all=Rents.coverage();
assert.ok(all.filter(a=>a.roll).length>=25);
assert.ok(all.filter(a=>a.points).length>=7);
assert.equal(new Set(all.map(a=>a.id)).size,all.length);
let two=0,three=0;
for(const [cbsa,areas] of Object.entries(NYCounts)){
 assert.ok(!LocalStudy.more[cbsa]);
 const counties=Districts.rows[cbsa].counties.map(c=>c.name);
 assert.deepEqual(areas.map(a=>a[0]+', New York').sort(),counties.sort());
 for(const [name,x,y,amount] of areas){
  assert.ok(Number.isSafeInteger(x)&&x>0&&Number.isSafeInteger(y)&&y>0);
  assert.equal(amount,null);
  two+=x;three+=y
 }
 assert.equal(Rents.rollFor(cbsa).year,2025)
}
assert.deepEqual([two,three],[26044,4019]);
const buf=Acquired[51],bc=Markets.find(c=>c.id===51);
for(const row of buf.zips.filter(a=>a[7]>=5)){
 const item=Rents.screen(bc,row),z=Rents.recent(bc,buf,item,25000);
 assert.ok(z&&z.linked<=row[7]&&(z.n>=5||z.p==null));
 assert.equal(Rents.recent(bc,{...buf,asof:'2001-01-01'},item,25000),null)
}
const city=Markets.find(c=>c.id===54);
const ref={zip:'14621',p:85000,rate:{low:899}};
const sales=Array.from({length:5},(_,i)=>['ZIP 14621','2026-12-14',92000+i*1000,null,null,43.17+i*.001,-77.61]);
const recent=rows=>Rents.recent(city,{samples:rows,asof:'2026-12-14'},ref,25000);
assert.equal(recent(sales.slice(0,4)).p,null);
assert.equal(recent([['Other',...sales[0].slice(1)]]),null);
const dated=date=>['ZIP 14621',date,40000,null,null,43.5,-77.6];
const q=recent([...sales,dated('2025-12-14'),dated('2026-12-15'),dated('2026-02-30'),sales[0]]);
assert.equal(q.n,5);assert.equal(q.excluded,1);assert.equal(q.p,94000);
assert.deepEqual(q.room,[2,-80]);assert.deepEqual(q.required,[897,979]);
assert.equal(recent([...sales,dated('2025-12-15')]).n,6);
assert.equal(recent([...sales,sales[0].map((a,i)=>i===2?150000:a)]).p,null);
const used=sales.map(a=>({s:{price:a[2]}}));
assert.equal(Matches.influence({used}),null);
assert.deepEqual(Matches.influence({used:[...used,{s:{price:300000}}]}),{min:94000,max:95000});
assert.deepEqual(Move.stability([1,1],[5,4],[1,4]),[0]);
assert.deepEqual(Move.stability([1,1],[5,5],[1,1]),[]);
assert.equal(Move.stability([1,1],[5,0],[1,1]),null);
assert.equal(Move.stability([1,1],[5,null],[1,1]),null);

// Independent severe path. Use discounted remaining payments to value debt,
// a single signed future-value ledger and an explicit closing cash call.
function verify(x,inv){
 const rate=(inv?x.invest:x.rate)/1200,loan=x.p*(inv?.75:.965);
 const disc=Array.from({length:360},(_,i)=>(1+rate)**(-i-1));
 const annuity=n=>disc.slice(0,n).reduce((s,v)=>s+v,0);
 const pmt=loan*(inv?1:1.0175)/annuity(360);
 const start=x.p*((inv?.25:.035)+x.buy/100)+1.5*x.roof;
 const r=Diligence.run(x,inv,'severe');
 near(r.upfront,start/2);
 const monthly=(1+x.stock/100)**(1/12);
 let total=0,need=0,loss=0;
 const flows=[];
 for(let t=1;t<=120;t++){
  const y=Math.ceil(t/12)-1;
  const active=t>x.delay+3;
  const scheduled=t===x.replaceMonth?x.replacement:0;
  const gross=(inv?x.r1:0)+x.r2+(x.units===3?x.r3:0);
  const collected=active?gross*.9*(1-(x.v+3)/100):0;
  const tax=(inv?x.itax:x.tax)*1.15,ins=(inv?x.ipremium:x.premium)*1.25;
  const mip=inv?0:annuity(361-t)*pmt/1.0175*(loan>726200?.0075:.0055)/12;
  const ops=((tax+x.maint*1.25)/12+x.common)*1.03**y+ins*1.04**y/12;
  const flow=collected*(1-x.management/100)-pmt-mip-ops-scheduled-(t===24?x.shock:0);
  total+=flow;need=Math.max(need,-total);loss=Math.max(loss,-flow);
  flows.push(flow+(active&&!inv?.9*x.equiv:0));
  if(t===24||t===120){
   const proceeds=x.p*.99**(t/12)*(1-x.sell/100)-pmt*annuity(360-t);
   const gap=proceeds-start*monthly**t+flows.reduce((s,v,i)=>s+v*monthly**(t-i-1),0);
   near(t===24?r.early:r.sale,proceeds/2);
   near(t===24?r.earlyGap:r.gap,gap/2);
   near(t===24?r.upfront+r.exitNeed:r.totalNeed,(start+Math.max(need,-total-proceeds))/2)
  }
 }
 near(r.worst,loss/2);near(r.peak,need/2)
}
for(const inv of [false,true])for(const p of [94000,900000])for(const month of [1,24,25,120]){
 const x={...Diligence.defaults(city,{price:p,rent:899}),roof:25000,management:8,replacement:12000,replaceMonth:month};
 verify(x,inv);
 verify({...x,units:3,r3:3200,rate:0,invest:0},inv)
}
console.log('Decision checks passed for coverage, price windows, omitted evidence and 32 independent severe paths at both exits.');
