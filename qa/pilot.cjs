'use strict';
// Regenerate the five-city comparison from the checked-out public snapshot.
global.window=global;
for(const f of ['data/coverage','data/markets','data/acquired','data/localStudy','data/nyCounts','data/buffaloWindow','finance','deals','rents','diligence'])require('../site/'+f);
const audit=[];
for(const id of Rents.focus){
 const c=Markets.find(m=>m.id===id),d=Acquired[id];
 const rows=(d.zips||d.areas).filter(a=>/^ZIP \d{5}$/.test(a[0])&&a[1]>0);
 const measured=rows.map(a=>Rents.screen(c,a)).filter(r=>r.room.every(Number.isFinite));
 const matched=measured.map(r=>({r,w:Rents.recent(c,d,r,25000)})).filter(({w})=>w?.room.every(Number.isFinite));
 const screened=matched.filter(({r,w})=>!r.flag&&w.n>=10);
 const both=i=>screened.filter(({r,w})=>r.room[i]>=0&&w.room[i]>=0);
 audit.push({market:c.n,asOf:d.asof,usable:measured.length,withRecent:matched.length,screened:screened.length,live:both(0).length,rental:both(1).length});
 for(const i of [0,1])for(const {r,w} of both(i)){
  const inv=!!i,x=Diligence.defaults(c,{rent:r.rate.low,price:w.p,work:25000});
  const s=Finance.run(Deals.stress({...Finance.defaults({...c,p:w.p},inv),reno:25000,r:r.rate.low,equiv:inv?0:r.rate.low}),true);
  console.log(c.n,r.zip,inv?'Rent both':'Live in one',{low:r.rate.low,pooled:r.p,latest:w.p,n:w.n,pooledRoom:r.room[i],latestRoom:w.room[i],monthlyCash:s.cashFlow,tenYearGap:s.gap});
  console.table(['plan','severe'].map(name=>{
   const {cash,gap,upfront,totalNeed,early,earlyGap}=Diligence.run(x,inv,name);
   return {name,cash,gap,upfront,totalNeed,early,earlyGap}
  }))
 }
}
console.table(audit);
const totals={};
for(const k of ['usable','withRecent','screened','live','rental'])totals[k]=audit.reduce((n,row)=>n+row[k],0);
console.log('Across the five markets',totals);
