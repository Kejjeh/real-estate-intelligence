'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;
require('../site/data/coverage');
require('../site/data/context');
require('../site/move');
const {measure,compare,miles,totalCost,profile}=Move;
const ny=Coverage.metros.find(m=>m.id==='35620'),pit=Coverage.metros.find(m=>m.id==='38300');
assert.equal(miles(ny,ny),0);
assert.ok(miles(ny,pit)>300&&miles(ny,pit)<350);
assert.equal(miles(ny,pit),miles(pit,ny));
assert.equal(miles(ny,undefined),null);
const stub={rows:{'38300':{transit:3.1,transitMoe:.2,noCar:0,walked:null,broadband:104}}};
const p=profile(pit,ny,MetroContext,stub);
assert.equal(p.transit,3.1);assert.equal(p.transitMoe,.2);assert.equal(p.noCar,0);
assert.equal(p.walked,null);assert.equal(p.broadband,MetroContext.rows[pit.id].broadband);
assert.equal(profile(pit,ny,null,null).wfh,null);
assert.equal(profile(pit,ny,null,null).rent,null);
assert.equal(measure([2,3],[1,5]).score,68);
assert.equal(measure([0,3],[0,5]).score,100);
assert.equal(measure([5,5],[4,null]).score,null);
assert.equal(measure([5,5],[4,null]).low,40);
assert.equal(measure([5,5],[4,null]).high,90);
assert.equal(measure([0],[4]).score,null);
assert.equal(measure([0],[4]).low,null);
assert.deepEqual(measure([1,2],[2,0]).veto,[1]);
assert.equal(measure([3,4],[0,5]).score,null);
assert.throws(()=>measure([1],[6]));
assert.throws(()=>measure([1,2],[null]));
assert.throws(()=>measure([0,-1],[3,null]));
assert.equal(totalCost([100,0,0,75.5,24.5]),200);
assert.equal(totalCost([100,null,0,75,25]),null);
assert.equal(totalCost([100,-1,0,75,25]),null);
assert.equal(totalCost([100,NaN,0,75,25]),null);
assert.equal(totalCost([]),null);
const file=path.join(__dirname,'../site/data/localStudy.js');
if(fs.existsSync(file))require(file);
const profiles=Coverage.metros.map(m=>profile(m,ny,MetroContext,global.Mobility));
assert.equal(profiles.length,387);
for(const d of profiles){
 assert.ok(Number.isFinite(d.nyc)&&Number.isFinite(d.rent));
 assert.ok(Number.isFinite(d.wfh)&&Number.isFinite(d.broadband));
 if(global.Mobility){
  assert.ok(global.Mobility.rows[d.m.id]);
  for(const k of ['walked','transit','noCar']){
   const x=d[k];assert.ok(x==null||Number.isFinite(x)&&x>=0&&x<=100);
   assert.equal(x,global.Mobility.rows[d.m.id][k]??null)
  }
 }
}
if(global.Mobility)for(const k of ['walked','transit','noCar'])assert.ok(profiles.filter(p=>Number.isFinite(p[k])).length>350);
for(const asc of [true,false]){
 const a=[p,{...p,transit:0},{...p,transit:null}];
 const ordered=compare(a,'transit',asc);
 assert.equal(ordered[2].transit,null);
 assert.equal(ordered[0].transit,asc?3.1:0);
 assert.equal(a[0].transit,3.1)
}
console.log('Relocation checks passed for all 387 metros, two-person weights, incomplete evidence, costs, exclusions and ranking.',global.Mobility?'Mobility data present.':'Mobility schema tested on fixture.');
