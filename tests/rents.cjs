'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const f of ['data/coverage','data/markets','data/acquired','data/localStudy','finance','property','deals','acquire','rents','inbox'])require('../site/'+f);
assert.equal(Object.keys(LocalStudy.zips).length,23611);
assert.equal(Object.keys(LocalStudy.tracts).length,25);
assert.equal(Object.values(LocalStudy.tracts).flat().length,9901);
assert.deepEqual(Rents.localRate(LocalStudy.zips['15210'],2,150),{base:783,low:660,high:906,gross:933,moe:123});
assert.equal(Rents.localRate([500,190],1,50).low,null);
assert.equal(Rents.localRate([500,null],1,0).base,null);
assert.equal(Rents.localRate(undefined,1,50).low,null);
assert.equal(Object.keys(LocalStudy.mix).length,23611);
assert.equal(Rents.represent('44114').weak,true);
assert.equal(Rents.represent('14621').weak,false);
assert.equal(Rents.represent('00000').weak,true);
let tested=0;
for(const id of Rents.focus){
 const c=Markets.find(m=>m.id===id),d=Acquired[id];
 const rows=(d.zips||d.areas).filter(a=>/^ZIP \d{5}$/.test(a[0])&&a[7]>=5);
 assert.ok(rows.length>0,'no ZIP sales for '+id);
 for(const row of rows){
  const r=Rents.screen(c,row);
  for(const inv of [false,true]){
   const x=Finance.defaults({...c,p:r.p},inv),cut=r.required[+inv];
   const gap=rent=>Finance.run(Deals.stress({...x,reno:25000,r:rent,equiv:inv?0:rent}),true).gap;
   assert.ok(Number.isInteger(cut)&&gap(cut)>=-.0001&&(!cut||gap(cut-1)<.0001),JSON.stringify([id,r.zip,cut]));
   tested++
  }
  if(r.zip==='15210') console.log('Pittsburgh reference',r.p,r.area[7],r.required)
 }
}
const now='2026-12-14',leases=[['a',now,'1500'],['b','2026-10-03','1100'],['c','2026-11-05','1250']];
assert.equal(Rents.leases(leases,now).median,1250);
assert.equal(Rents.leases(leases.slice(1),now).median,null);
for(const row of [['A',now,'1600'],['d','2025-01-01','1000'],['e','2026-12-15','1400']])assert.throws(()=>Rents.leases([...leases,row],now));
const city=Markets.find(m=>m.id===28),raw='id,price,units,rent,date\nUnitA,250000,2,1025,2026-12-14',check=(csv,items=[])=>LiveInbox.diff(csv,city,false,items,now);
const original=check(raw).adds[0].d,ledger=[{...original,events:[original]}];
assert.equal(check(raw,ledger).adds.length,0);
assert.equal(check(raw.replace('250000','200000'),ledger).cuts,1);
assert.equal(check(raw.replace(now,'2026-11-01'),ledger).adds.length,0);
assert.throws(()=>check(raw.replace(now,'2027-01-01')));
assert.throws(()=>check(raw.replace(now,'')));
console.log('Local evidence checked',tested,'rent thresholds across the five priority markets, survey suppression, leases and read-only watch updates.');
