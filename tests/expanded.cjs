'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['data/coverage','data/markets','data/context','data/districts','data/local','finance','evidence','compare','atlasstudy'])require('../site/'+file+'.js');
assert.equal(Object.keys(LocalChecks).length,53);
for(const c of Markets){
 const [office,url,question]=LocalChecks[c.id];
 assert.ok(office.length>3&&question.length>30);
 assert.ok(new URL(url).protocol==='https:'&&!/[<>"\\]/.test(url));
 assert.ok(Math.min(...c.cases.flatMap(p=>p.shocks))<0);
}
const cities=AtlasStudy.censusCities();
assert.equal(cities.length,387);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' differs from '+y);
const money=n=>Number.isFinite(n);
for(const c of [...Markets,...cities]){
 const m=Coverage.metros.find(m=>m.rank===c.id);
 assert.equal(c.cbsa,m.id);
 const paths=Compare.active(Compare.model(c),10,false);
 for(const [i,p] of paths.entries()){
  const d=Finance.run(p.x);
  const units=[1,2,0,1][i];
  const y=d.years[0];
  near(d.tenantYield,1200*c.r*units/c.p);
  near(d.potentialYield,2400*c.r/c.p);
  near(d.effectiveYield,d.tenantYield*(1-c.v/100));
  near(d.savedEach,(2-units)*c.r/2);
  near(d.cashFlow,(y.noi-y.debt-y.mip)/24);
  near(d.cashFlow+d.savedEach,d.first);
  near(d.coc,1200*d.cashFlow/d.cash);
  near(d.economicReturn,1200*d.first/d.cash);
  near(d.coc,p.first.coc);
  near(d.gap,p.current.matched);
  if(i===2)assert.equal(y.depreciation,0);
  if(i===3){near(d.years[2].saved,0);near(d.years[2].income,c.r*24*(1-c.v/100)*1.03**2)}
  if(c.census&&i<2)near(d.gap,AtlasStudy.scenario(MetroContext.rows[c.cbsa],!!i).gap);
  if(!c.census&&i<2)assert.equal(Math.round(d.gap),c.cases[i].gap);
  assert.ok(p.years.every(t=>[t.flow,t.common,t.matched,t.monthly,t.scheduleYield,t.saved].every(money)));
 }
}
assert.equal(Compare.rows(cities,2,10,false).length,1549);
console.log('All 1,548 Census scenarios and 212 sale-based cases reconcile to the source market, rent roll, costs and year-end ledger.');
