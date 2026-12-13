
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/finance.js');
require('../site/data/markets.js');
require('../site/building.js');
const F=global.Finance, B=global.Building;
for(let n=1;n<=4;n++){
 for(const angle of [8,36,53,82])for(const space of [0,.85,1.9]){
  const svg=B.scene(n,angle,space,-1);
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
  assert.equal(svg.match(/data-floor=/g).length,2*n);
  const coords=[...svg.matchAll(/(-?\d+\.\d+),(-?\d+\.\d+)/g)];
  assert.ok(coords.length>100);
  for(const [,x,y] of coords)assert.ok(+x>=-20&&+x<=640&&+y>=0&&+y<=515);
 }
 assert.equal(B.scene(n,36,.85,0,true).match(/data-floor=/g).length,n);
}
const cents=v=>Math.round(v).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const seed=Markets.find(c=>c.id===28);
const rents=[1240,1400,1720,980];
const fixtures=[];
for(const inv of [false,true])for(let units=1;units<=4;units++){
 const input=rents.slice(0,units),leased=inv?input:input.slice(1),gross=leased.reduce((a,b)=>a+b,0);
 const x={...F.defaults(seed,inv),units,mgmt:8,loss:3,turn:40,leasing:.7,p:215000.4};
 const annual=12*gross*(1-x.v/100)*.97*.92-gross*.40*.7;
 const expected=annual-x.p*x.t/100-x.ins-Math.max(.015*x.p,3000)-x.utilities*12;
 const owner=inv?0:input[0];
 const d=F.run({...x,r:leased.length?gross/leased.length:owner,equiv:owner});
 assert.ok(Math.abs(d.noi-expected)<1e-6);
 assert.ok(Math.abs(d.years[0].saved-12*owner)<1e-6);
 fixtures.push({input,inv,x,d});
}
if(process.env.TEST_UI){
 const {JSDOM}=require('jsdom');
 const dom=new JSDOM('<main></main>'),w=dom.window,root=w.document.querySelector('main');
 const q=selector=>root.querySelector(selector),field=id=>q('#bx-'+id);
 function edit(el,val,event='input'){
  el.value=val;el.dispatchEvent(new w.Event(event,{bubbles:true}));
 }
 for(const {input,inv,x,d} of fixtures){
  let report,route;
  global.Briefing={inputs:()=>[{title:'Metro',x:F.defaults(seed,inv)},{title:'Custom',x,rents:input}],fromBuilding:o=>report=o};
  B.render(root,{inv,city:seed,go:tab=>route=tab});
  assert.ok(field('result').textContent.includes(cents(seed.cases[+inv].gap)));
  edit(field('source'),1,'change');
  assert.deepEqual([...field('result').querySelectorAll('b')].map(v=>v.textContent),[d.noi,d.first,d.gap].map(cents));
  input.forEach((amount,i)=>{
   const net=!inv&&!i?amount:amount*((1-x.v/100)*.97*.92-.4*.7/12);
   assert.ok(field('net'+i).textContent.startsWith(cents(net)+' / mo'));
  });
  const unit=q('[data-unit="0"]');unit.click();assert.equal(unit.getAttribute('aria-pressed'),'true');
  field('all').click();assert.equal(unit.getAttribute('aria-pressed'),'false');
  const old=field('drawing').innerHTML;edit(field('rotate'),68);edit(field('open'),1.8);
  assert.notEqual(old,field('drawing').innerHTML);
  field('go').click();
  assert.equal(route,'report');assert.deepEqual(report.rents,input);assert.equal(report.cityId,seed.id);
  assert.ok(Math.abs(F.run(report.x).gap-d.gap)<1e-5);
  edit(q('[data-month="0"]'),0);assert.equal(field('go').disabled,!inv);
  edit(field('price'),-1);assert.ok(field('go').disabled);
  field('reset').click();assert.ok(!field('go').disabled);
  edit(field('count'),4,'change');assert.equal(root.querySelectorAll('[data-month]').length,4);
 }
 dom.window.close();
 console.log('Building DOM, selection, rotation, invalid rent and report handoff passed.');
}
console.log('Checked floor geometry, leased cash, turnover, losses, management and rent saved for 1–4 units.');

