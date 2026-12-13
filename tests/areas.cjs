'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/data/areas.js');
const d=DetroitAreas;
assert.equal(d.areas.length,96);
assert.equal(Object.keys(d.shapes).length,205);
assert.equal(d.city.n,d.types['TWO FAMILY'].n+d.types.DUPLEX.n);
assert.equal(d.city.sn,1878);
assert.equal(d.city.n,17752);
assert.equal(d.areas.reduce((s,a)=>a.n+s,0),17079);
assert.equal(d.areas.filter(a=>a.quart[1]).length,33);
const key=a=>a.name.toLowerCase().replace(/[^a-z0-9]/g,'');
assert.equal(new Set(d.areas.map(key)).size,d.areas.length);
for(const a of d.areas){
 assert.ok(d.shapes[key(a)]);
 assert.ok(a.n>=25 && a.name.length<66);
 assert.deepEqual(Object.keys(a).sort(),'an area assessed en latest n name one quart sn year yn'.split(' ').sort())
}
for(const a of [d.city,...d.areas,...Object.values(d.types)]){
 assert.ok(a.one<=a.n&&a.sn<=a.latest&&a.latest<=a.n);
 assert.ok(a.sn>=15?a.quart.every((v,i,s)=>v>=10000&&v<=2000000&&(!i||s[i-1]<=v)):a.quart.every(v=>v===null));
 for(const [k,z] of [['area','an'],['year','yn'],['assessed','en']]){
   assert.ok(a[z]<=a.n);
   assert.equal(a[k]!=null,a[z]>=10)
 }
}
for(const path of Object.values(d.shapes))assert.match(path,/^[MZ0-9, -]+$/);
console.log('Detroit evidence passed. 96 neighborhoods, 205 outlines, 33 reportable price distributions.');
if(process.env.TEST_UI){
 const {JSDOM}=require('jsdom');
 require('../site/areas.js');require('../site/finance.js');require('../site/data/markets.js');
 const doc=new JSDOM('<div id="root"></div>').window.document,root=doc.querySelector('#root');
 const $=s=>doc.querySelector(s);
 for(const inv of [false,true]){
  Areas.render(root,{cities:Markets,city:Markets[0],inv});
  assert.equal(doc.querySelectorAll('#dt-shapes path[data-place]').length,96);
  assert.ok($('#dt-out .kpi'));
  $('#dt-priced').checked=true;$('#dt-priced').onchange();
  assert.equal(doc.querySelectorAll('#dt-list tbody tr').length,33);
  $('#dt-layer').value='price';$('#dt-layer').onchange();
  $('#dt-select').value=key(d.areas.find(a=>a.sn<15));$('#dt-select').onchange();
  assert.equal(+$('#dt-price').value,140000);
  $('#dt-price').value='';$('#dt-price').oninput();
  assert.equal($('#dt-out .kpi'),null);
  $('[data-dt-reset]').click();
  assert.ok($('#dt-out .kpi'));assert.ok(!root.textContent.includes('NaN'));
 }
 console.log('Both strategies, controls and missing price behavior passed.');
}
