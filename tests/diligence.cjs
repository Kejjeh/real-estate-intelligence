'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const f of ['data/coverage','data/markets','data/districts','data/context','data/benchmarks','finance','atlasstudy','parcels','diligence'])require('../site/'+f);
const D=Diligence;
const close=(a,b,msg)=>assert.ok(Math.abs(a-b)<0.00001,(msg||'Mismatch')+' '+a+' vs '+b);
const pgh=Markets.find(c=>c.id===28),sample=D.defaults(pgh,{rent:1350,price:201234});
assert.equal(sample.r2,1350);
assert.equal(sample.p,201234);
const next={...sample,roof:8571,delay:0};
for(const inv of [false,true]){
 const a=D.run(next,inv);
 const legacy=Finance.run({...Finance.defaults(pgh,inv),p:next.p,r:next.r1,t:(inv?next.itax:next.tax)*100/next.p,
   ins:inv?next.ipremium:next.premium,floor:next.maint,repairs:0,utilities:next.common,reno:1.15*next.roof},true);
 close(a.gap,legacy.gap,'Reconcile ten-year gap');
 close(a.cash,legacy.cashFlow,'First-year cash');
 close(a.saved,legacy.savedEach,'Avoided rent');
 close(a.piti,legacy.piti,'PITI');
 close(a.upfront,legacy.cash,'Cash');
 const extra=D.run({...next,delay:2},inv);
 close(a.cash-extra.cash,next.r1*(inv?2:1)*(1-next.v/100)/12);
 close(a.saved-extra.saved,inv?0:next.equiv/12);
 const off=D.run({...next,delay:12},inv);
 close(off.cash,-off.carry/12);
 close(off.saved,0);
 const s=D.run({...next,shock:0},inv,'severe'),shock=D.run({...next,shock:10000},inv,'severe');
 close(s.gap-shock.gap,5000*1.08**8);
 const a0=D.run({...next,tax:0,itax:0},inv,'flat');
 assert.ok(a0.gap>D.run(next,inv,'flat').gap);
 assert.ok(D.run({...next,units:3,r3:900},inv).cash>a.cash);
}
const tests={rent:true,bids:true,fin:true,contract:true,resident:true,investor:true,date:'2026-01-01'};
const flagged={...next,limit:120000};
assert.deepEqual(D.gates(next,true,tests,'2026-03-01'),[]);
assert.equal(D.gates(next,true,tests,'2026-04-05').length,1);
assert.equal(D.gates(next,true,tests,'2025-12-01').length,1);
assert.equal(D.gates(flagged,false,tests,'2026-02-01').length,1);
assert.equal(D.gates({...flagged,units:3},false,tests,'2026-02-01').length,2);
assert.equal(D.gates({...next,limit:300000,units:4,appraiser:1000},false,tests,'2026-02-01').length,1);
assert.equal(D.gates({...next,limit:300000,units:4,appraiser:8000},false,tests,'2026-02-01').length,0);
const z={...next,invest:0,units:2,p:200000,delay:0,r1:0,r2:0,buy:0,tax:0,itax:0,premium:0,ipremium:0,maint:0,common:0,roof:0,sell:0};
const x=D.run(z,true,'flat');
close(x.balance,100000);
close(x.gap,50000-25000*1.08**10-(150000/720)*(1.08**10-1)/(1.08**(1/12)-1),'Zero-interest loan / closed-form annuity');
let n=0;
for(const c of Coverage.metros){
 const a=D.defaults(Markets.find(m=>m.id===c.rank)||{cbsa:c.id});
 assert.ok(Object.values(a).every(Number.isFinite));
 for(const inv of [false,true]){
  const cases=[];
  for(const name of ['best','plan','flat','severe']){
   const q=D.analyze(a,inv,name);cases.push(q.gap);n++;
   assert.ok(Object.values(q).every(v=>v==null||Number.isFinite(v)),c.n);
   close(q.gap,q.sale+q.ownerFund-q.fund);
   if(q.ceiling!=null){
    assert.ok(D.run(a,inv,name,q.ceiling).gap>=0);
    assert.ok(D.run(a,inv,name,q.ceiling+1).gap<0)
   }
   if(q.rent!=null){
    const rentGap=r=>D.run({...a,r1:r,r2:r,r3:r,r4:r},inv,name).gap;
    assert.ok(rentGap(q.rent)>=-1e-6);
    if(q.rent>0)assert.ok(rentGap(q.rent-1)<0);
   }
   if(q.maxWork!=null){
    assert.ok(D.run(a,inv,name,a.p,q.maxWork).gap>=-1e-6);
    assert.ok(D.run(a,inv,name,a.p,q.maxWork+1).gap<0)
   }
  }
  for(let i=1;i<cases.length;i++)assert.ok(cases[i]<=cases[i-1]+.00001,c.n)
 }
}
console.log('Diligence passed '+n+' metro scenarios, offer and work thresholds, cash-flow reconciliation, coverage gates and independent annuity test.');

