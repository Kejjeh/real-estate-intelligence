'use strict';
// Check the end-wealth recursion using discounted monthly differences and an annuity balance.
global.window=global;
const assert=require('node:assert/strict');
for(const k of ['data/markets','data/localStudy','data/duplex','rents','finance','diligence','shortlist'])require('../site/'+k);
let count=0;
for(const a of Shortlist.listings){
 if(a.hold==='block')continue;
 for(const mode of ['low','base',...(a.rents?['claim']:[]),...(a.hold?['deed']:[])]){
  const {x}=Shortlist.example(a,mode);
  const p=x.p;
  const upkeep=Math.max(3000,Math.round(.015*a.ask));
  assert.equal(x.maint,upkeep);
  for(const rental of [false,true])for(const scenario of ['plan','flat','severe']){
   const severe=scenario==='severe',offline=severe?4:1;
   const rate=(rental?7.98:7.23)/1200;
   const loan=p*(rental?.75:.965*1.0175);
   const annuity=n=>(1-(1+rate)**-n)/rate;
   const service=loan/annuity(360);
   const balance=paid=>service*annuity(360-paid);
   const entry=p*(rental?.28:.065)+(severe?37500:28750);
   let pv=-entry,cash=0;
   for(let m=1;m<=120;m++){
    const year=Math.floor((m-1)/12),inflation=1.03**year;
    const rentFactor=m<=offline?0:severe?.9:inflation;
    const receipts=rentFactor*(x.r2+(rental?x.r1:0))*(1-x.v/100-(severe?.03:0))*.92;
    const expenses=inflation*((x.tax*(severe?1.15:1)+upkeep*(severe?1.25:1))/12+150)
      +1.04**year*(rental?x.ipremium:x.premium)*(severe?1.25:1)/12+service
      +(rental?0:balance(m-1)/1.0175*.0055/12)+(severe&&m===24?15000:0);
    if(m<=12)cash+=receipts-expenses;
    pv+=(receipts-expenses+(rental?0:x.equiv*rentFactor))/1.08**(m/12)
   }
   const growth=severe?.99:scenario==='flat'?1:1.03;
   const gap=(pv*1.08**10+p*.94*growth**10-balance(120))/2;
   const result=Diligence.run(x,rental,scenario);
   for(const [field,amount] of Object.entries({gap,cash:cash/24,upfront:entry/2}))
    assert.ok(Math.abs(result[field]-amount)<.005,[a.name,mode,rental,scenario,field].join(' '));
   count++
  }
 }
}
assert.equal(count,192);
console.log(count+' discounted comparisons agree within half a cent.');
