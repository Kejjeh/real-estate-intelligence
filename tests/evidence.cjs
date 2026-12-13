'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/data/markets.js');
require('../site/data/coverage.js');
require('../site/evidence.js');
const before=JSON.stringify(Markets), counts={A:0,B:0,C:0,D:0};
let regional=0,shared=0,division=0,differentCodes=0;
for(const m of Markets){
 const e=Evidence.get(m);
 assert.ok(Object.hasOwn(counts,e.grade));
 counts[e.grade]++;
 assert.equal(e.score,e.sales+e.geography+e.history+e.tax);
 assert.ok(e.score>=0&&e.score<=100);
 assert.equal(e.penalty,'ABCD'.indexOf(e.grade)*5);
 assert.equal(e.sales===0,m.thin);
 if(m.thin)assert.equal(e.grade,'D');
 if(!e.history)regional++;
 if(e.history===5)shared++;
 if(e.division)division++;
 if(m.rid!==m.area)differentCodes++;
 const badge=Evidence.badge(m),panel=Evidence.panel(m);
 assert.ok(badge.includes(e.label)&&badge.includes(e.grade));
 assert.ok(panel.includes(badge)&&panel.includes(m.cbsa)&&panel.includes(m.cpi));
 assert.ok(panel.includes(String(m.rid))&&panel.includes(String(m.area)));
 assert.doesNotMatch(panel,/undefined|NaN|Infinity|null|<15/);
 for(const info of m.cases){
  const adjusted=Evidence.adjust(m,info);
  assert.equal(adjusted,Evidence.adjust({...m,...info}));
  assert.ok(Math.abs(adjusted-(info.score-e.penalty))<1e-8);
  assert.ok(adjusted<=info.score);
  assert.ok(Math.abs(adjusted-(100*info.stress/m.p-e.penalty))<.01);
  assert.equal(Evidence.adjust(m,{score:-1}),-1-e.penalty);
 }
}
assert.deepEqual(counts,{A:8,B:28,C:14,D:3});
assert.deepEqual([regional,shared,division,differentCodes],[37,4,13,4]);
const city=n=>Markets.find(m=>m.n.startsWith(n+','));
for(const [name,points,grade] of [
 ['Pittsburgh',90,'A'],['Detroit',60,'B'],['Memphis',50,'C'],['Atlanta',30,'D'],
 ['Cleveland',90,'A'],['Washington',35,'C'],['New York',70,'B'],['Rochester',60,'B']
]){
 const q=Evidence.get(city(name));
 assert.deepEqual([q.score,q.grade],[points,grade]);
}
assert.equal(Evidence.get({...city('Houston'),sample:'<15'}).grade,'D');
assert.throws(()=>Evidence.get({...city('Detroit'),sample:''}));
assert.throws(()=>Evidence.adjust(city('Detroit'),{}));
assert.throws(()=>Evidence.get(Coverage.metros[0]));
assert.equal(JSON.stringify(Markets),before);
console.log('Evidence grades passed for 53 markets and both strategies. Checked geography, history, thresholds and negative margins.');
