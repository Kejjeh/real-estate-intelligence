'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/data/coverage.js');
require('../site/data/context.js');
require('../site/data/markets.js');
require('../site/data/districts.js');
require('../site/districts.js');
const D=Districts, H=MetroContext;
const counties=new Set();
for(const t of ['B25024','B25031'])assert.equal(D.hashes[t],H.hashes[t]);
assert.equal(D.year,H.year);
assert.deepEqual(Object.keys(D.rows).sort(),Coverage.metros.map(m=>m.id).sort());
for(const c of Markets)assert.ok(D.rows[c.cbsa]);
const validQ=q=>{
 assert.ok(Number.isInteger(q[0])&&Number.isInteger(q[1])&&q[0]>=q[1]&&q[1]>=0);
 if(q[1]<5)assert.ok(q.slice(2).every(v=>v===null));
 else assert.ok(q[2]>0&&q[2]<=q[3]&&q[3]<=q[4]&&q[4]<10000);
};
let tracts=0,usable=0;
for(const [id,metro] of Object.entries(D.rows)){
 const stats=H.rows[id],cs=metro.counties,sum=fn=>cs.reduce((s,c)=>s+fn(c),0);
 validQ(metro.q);
 assert.equal(sum(c=>c.q[0]),metro.q[0]);
 assert.equal(sum(c=>c.q[1]),metro.q[1]);
 assert.ok(metro.q[1]>=5);
 tracts+=metro.q[0];usable+=metro.q[1];
 assert.equal(sum(c=>c.stock[0]),stats.units,id);
 assert.equal(sum(c=>c.stock[1]),stats.duplex,id);
 assert.equal(sum(c=>c.stock[1]+c.stock[3]),stats.small,id);
 const rows=DistrictView.ledger({cbsa:id},metro);
 assert.equal(rows.length,cs.length+1);
 assert.ok(rows.every(r=>r.length===rows[0].length));
 for(const c of cs){
  assert.match(c.fips,/^\d{5}$/);
  assert.ok(!counties.has(c.fips));counties.add(c.fips);
  assert.equal(c.rent.length,4);
  assert.equal(c.stock.length,5);
  assert.ok(c.rent.concat(c.stock).every(v=>v===null||Number.isInteger(v)&&v>=0));
  assert.ok(DistrictView.share(c)>=0 && DistrictView.share(c)<=1);
  validQ(c.q);
 }
}
assert.equal(counties.size,1186);
assert.equal(tracts,70440);
assert.equal(usable,41639);
if(process.env.TEST_UI==='1'){
 const {JSDOM}=require('jsdom');
 const root=new JSDOM('<main></main>').window.document.querySelector('main');
 let saved;global.Exports={save:(_,rows)=>{saved=rows}};
 for(const m of Coverage.metros){
  const city={cbsa:m.id,n:m.n};
  DistrictView.render(root,{city});
  const pick=root.querySelector('#ct-pick');
  const n=D.rows[m.id].counties.length;
  assert.equal(pick.options.length,n);
  pick.selectedIndex=n-1;pick.onchange();
  assert.ok(root.querySelector('#ct-focus').textContent.includes(pick.selectedOptions[0].textContent));
  if(n>1){
   const select=root.querySelector('#ct-sort');select.value='share';select.onchange();
   assert.equal(root.querySelectorAll('tbody tr').length,n);
  }
  root.querySelector('#ct-export').click();
  assert.equal(saved.length,n+1);
  assert.doesNotMatch(root.textContent,/undefined|NaN/);
 }
}
console.log('All 387 metros reconcile across 1,186 counties, 70,440 tracts and 41,639 usable two-bedroom estimates.');
