'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/data/coverage.js');
require('../site/data/validation.js');
require('../site/validation.js');
const d=ValidationData;
assert.equal(d.sha,Coverage.hashes['hpi_at_metro.csv']);
assert.equal(d.count+d.noIndex,Coverage.metros.length);
assert.equal(d.start,2006);
assert.equal(d.rows.length,d.end-d.start+1);
assert.equal(d.names.length,6);
for(const [i,row] of d.rows.entries()){
 assert.equal(row.year,i+d.start);
 assert.equal(row.core.n,53);
 assert.equal(row.transfer.n+row.core.n+row.noFeatures+row.noOutcome,d.count);
 for(const c of [row.core,row.transfer]){
  assert.equal(c.metrics.length,d.names.length);
  assert.equal(c.k,Math.ceil(c.n/10));
  for(const m of c.metrics){
   assert.equal(m.length,10);
   assert.ok(m.every(Number.isFinite));
   assert.ok(m[0]>=0&&m[1]+1e-3>=m[0]**2&&m[0]+1e-4>=Math.abs(m[2])&&Math.abs(m[3])<=1);
   assert.ok(m[4]>=0&&m[4]<=c.n&&m[5]>=0&&m[6]>=m[5]);
   assert.ok([m[8],m[9]].every(n=>Number.isInteger(n)&&n>=0&&n<=c.k))
  }
 }
}
const test=Validation.aggregate('transfer',2006,2026);
assert.equal(test[0].n,6989);
assert.equal(Validation.aggregate('core',2006,2026)[0].n,1113);
assert.equal(test[5].wins,11);
assert.ok(Math.abs(test[5].mae-4.31490)<.0001&&Math.abs(test[0].mae-4.93731)<.0001);
assert.ok(Math.abs(test[5].coverage-78.80956)<.001);
assert.equal(Validation.aggregate('core',2009,2009)[3].count,1);
if(process.env.TEST_UI==='1'){
 const {JSDOM}=require('jsdom'),d=new JSDOM('<main></main>'),root=d.window.document.querySelector('main');
 Validation.render(root);
 const find=x=>root.querySelector('[data-'+x+']');
 assert.ok(find('results').textContent.includes('6,989'));
 root.querySelector('[data-era="crash"]').click();
 assert.equal(find('first').value,'2007');
 assert.ok(find('results').textContent.includes('4 annual blocks'));
 find('cohort').value='core';find('cohort').onchange();
 find('model').value='2';find('model').onchange();
 assert.ok(find('results').textContent.includes('212')&&find('results').textContent.includes('Ridge had'));
 find('first').value='2013';find('first').onchange();
 assert.equal(find('last').value,'2013');
 d.window.close()
}
console.log('Validation metrics, dates, sample integrity, intervals and selection counts passed.');

