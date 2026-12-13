/* No browser or private inputs required. Synthetic starting values. */
'use strict';
const assert=require('node:assert/strict');
const S=require('../site/sim.js');
require('../site/finance.js');
const city={p:300000,r:1500,ins:2200,v:6,t:1.5,rate:7.23};
const near=(a,b,tol=.00001)=>assert(Math.abs(a-b)<=tol,a+' differs from '+b);
function check(z){
 assert.equal(z.bins.reduce((a,b)=>a+b),z.n);
 assert(z.bins.every(v=>Number.isInteger(v)&&v>=0));
 for(const series of z.bands){
  assert(series.every(Number.isFinite));assert.equal(series.length,7);
  assert.deepEqual(series,series.slice().sort((a,b)=>a-b));
 }
 for(const key of ['win','loss','negative','negEver','early','refi','failed','deficit','draw'])assert(z[key]>=0&&z[key]<=1);
 assert(z.negEver>=z.negative);
 assert(z.lo<=z.bands.at(-1)[0]&&z.hi>=z.bands.at(-1)[6]);
 assert(z.tail<=z.bands.at(-1)[0]+1e-5);
 assert(z.reserve>=0);
 near(z.avg,z.owner-z.renter);
 near(z.fixed.gap,z.fixed.owner-z.fixed.renter);
 assert.equal(z.sensitivity.length,7);
 for(let i=1;i<7;i++){
  const diff=i=>Math.abs(z.sensitivity[i].a-z.sensitivity[i].b);
  assert(diff(i)<=diff(i-1));
 }
}
for(const inv of [false,true]){
 const x=S.defaults(city,inv),z=S.simulate(x);
 assert.equal(z.n,10000);assert.equal(z.bands.length,10);check(z);
 assert.deepEqual(z,S.simulate(x));
 assert.notEqual(z.win,S.simulate({...x,seed:100},1000).win);
 assert.equal(z.win,inv?.6417:.7459);
 assert.equal(z.loss,inv?.0975:.1613);
 near(z.bands[9][3],inv?16925.34409:28239.16129);
 near(z.tail,inv?-83719.41096:-48335.32707);
 near(z.reserve,inv?12971.36519:25401.29868);
 const base=globalThis.Finance.defaults(city,inv);
 near(z.fixed.gap,globalThis.Finance.run(base,true).gap);
 for(const scenario of Object.keys(S.presets)){
  const result=S.simulate({...x,scenario},10000);
  check(result);
  if(scenario==='flat')assert.equal(result.draw,0);
  if(scenario==='exit')assert.equal(result.early,1);
  if(scenario==='noRefi')assert.equal(result.refi,0);
  if(scenario==='housing')assert(result.fixed.draw>.25);
  if(['repair','empty','cover','rates','bear'].includes(scenario))assert(result.fixed.gap<z.fixed.gap);
  if(scenario==='bull')assert(result.fixed.gap>z.fixed.gap);
 }
 // One-year hand calculation at a zero benchmark. Investors still pay the spread.
 const t={...x,years:1,rate:0,hg:0,stock:0};
 const p=S.path(t),loan=t.p*(inv?.75:.965),principal=loan*(inv?1:1.0175);
 const tax=t.p*t.t/100*(inv?1.15:1);
 const insurance=t.ins*(inv?1.25:1);
 const net=12*t.r*(2-(inv?2:1)*t.v/100)-tax-insurance-t.p*.018;
 const annualMIP=inv?0:loan*.0055*(1-5.5/360);
 const i=.0075/12;
 const payment=inv?principal*i/(1-(1+i)**-360):principal/360;
 const ending=inv?principal*(1+i)**12-payment*((1+i)**12-1)/i:principal*29/30;
 near(p.flow,(net-payment*12-annualMIP)/2);
 near(p.sale,(t.p*.94-ending)/2);
 near(p.gap,p.sale+p.flow-p.initial);
 assert.equal(p.loss,p.gap<0);
 const constant=S.simulate({...x,breakup:100,years:3},50);
 assert.equal(constant.early,1);
 assert.equal(S.simulate({...x,years:1,breakup:100},50).early,0);
 const blocked=S.simulate({...x,scenario:'ease',denied:100},1000);
 assert.equal(blocked.refi,0);assert(blocked.failed>0);
 const y30=S.simulate({...x,years:30,rate:0,local:0,r:0},100);
 check(y30);
 assert.equal(y30.bands.length,30);
 console.log(inv?'Rental':'Owner',z.n,'paths. Win share',z.win,'loss',z.loss,'P50',z.bands[9][3].toFixed(2));
}
for(const override of [{block:0},{years:0},{years:31},{v:101},{r:NaN},{scenario:'unknown'}]){
 assert.throws(()=>S.simulate({...S.defaults(city,false),...override}),/inputs/);
}
console.log('All 16 scenarios passed for each strategy at 10,000 paths each.');

