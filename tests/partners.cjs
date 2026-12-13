
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/data/markets.js');
require('../site/finance.js');
require('../site/partners.js');
const P=global.Partners,F=global.Finance;
const close=(a,b)=>assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<Math.max(1e-6,Math.abs(b)*1e-9),`${a} != ${b}`);
for(const c of Markets)for(const inv of [false,true]){
 const x={...P.defaults(c,inv),max:1,years:10},s=P.simulate(x);
 const expected=F.run(F.defaults(c,inv));
 close(s.opening,expected.cash);
 for(const [j,r] of s.rows.entries()){
  close(r.gap[0],expected.years[j].gap);
  close(r.gap[0],r.gap[1]);
  assert.equal(P.values(r).length,P.labels.length);
 }
 assert.equal(Math.round(s.end.gap[0]),c.cases[+inv].gap);
 for(const mode of Object.keys(P.strategies)){
  if(inv&&mode==='move')continue;
  const v=P.simulate(P.defaults(c,inv),mode);
  assert.ok(v.peak>=1&&v.peak<=4);
  for(const a of v.rows){
   assert.ok(a.pool.every(t=>t>=0));
   assert.ok(P.values(a).every(n=>typeof n==='string'||Number.isFinite(n)));
   close(a.owner[0]+a.owner[1],a.pool[0]+a.pool[1]+a.liquid);
  }
 }
}
const city=Markets.find(c=>c.id===28),x={...P.defaults(city,false),max:1,years:10,event:4};
const base=P.simulate(x),event=x.event-1,tail=x.years-x.event;
const b=P.simulate(x,'buyout'),a=base.shock;
const pay=Math.max(0,a.value-a.debt)/2;
close(b.shock.buyout,pay);
close(b.shock.gap[0],base.shock.gap[0]+a.liquid/2-pay);
close(b.end.gap[0]+b.end.gap[1],base.end.gap[0]*2);
close(b.end.gap[1],b.shock.gap[1]*1.08**tail);
close(b.end.gap[0],F.run({...F.defaults(city,false),buyout:x.event}).gap);
const w=P.simulate(x,'cover');
const recovery=Array.from({length:x.support},(_,i)=>x.save*1.08**((11-i)/12+tail)).reduce((l,r)=>l+r);
close(w.end.gap[0],base.end.gap[0]-recovery);
close(w.end.gap[1],base.end.gap[1]+recovery);
const sell=P.simulate(x,'sell');
close(sell.end.gap[0],(base.shock.gap[0]-a.value*.94*x.discount/200)*1.08**tail);
assert.equal(sell.shock.count,0);assert.equal(sell.end.value,0);assert.equal(sell.end.flow,0);
const m=P.simulate(x,'move');
close(m.shock.housing,a.housing);
close(m.rows[event+1].housing,0);
close(m.end.gap[0],F.run({...F.defaults(city,false),convert:x.event}).gap);
// Independent two-building check with a flat fund and 0.75% note. $120k property, 75% LTV,
// flat $2k monthly gross minus $3k upkeep, 0.3% utilities and fixed debt service.
const zero={...P.defaults(city,true),years:4,event:2,rate:0,p:120000,r:1000,g:0,ig:0,hg:0,t:0,v:0,
 ins:0,stock:0,inflation:0,save:4000,max:2,interval:1,buffer:0};
const z=P.simulate(zero);
const loan=90000,note=.0075/12,pmt=loan*note/(1-(1+note)**-360);
const gap=h=>{
 const bal=loan*(1+note)**(12*h)-pmt*((1+note)**(12*h)-1)/note;
 return (.94*120000-bal+(24000-3000-360-12*pmt)*h-120000*.28)/2;
};
close(z.end.gap[0],gap(4)+gap(3));
assert.deepEqual(z.rows.map(a=>a.operating),[1,2,2,2]);
assert.equal(P.simulate({...zero,buffer:500000}).peak,1);
assert.equal(P.simulate({...zero,save:0,buffer:50000}).missed,3);
const vacant=P.simulate({...zero,r:0,save:0},'cover');
assert.ok(vacant.shock.calls[0]>0&&vacant.shock.calls[1]===0);
const neg=P.simulate({...zero,r:0,save:0,hg:-10,years:30,event:8},'buyout');
assert.equal(neg.shock.buyout,0);assert.ok(neg.shock.value<neg.shock.debt);
assert.throws(()=>P.simulate({...x,event:x.years}));
assert.throws(()=>P.simulate(x,'unknown'));
assert.throws(()=>P.simulate(zero,'move'));
assert.throws(()=>P.simulate({...x,v:NaN}));
if(process.env.TEST_UI){
 const {JSDOM}=require('jsdom');
 const dom=new JSDOM('<div id="test"></div>'),node=dom.window.document.getElementById('test');
 const q=s=>node.querySelector(s);
 for(const c of Markets) {
  P.render(node,{city:c,inv:false});
  assert.ok(q('[data-pt-slider]'),c.n);
 }
 P.render(node,{city,inv:false});
 q('[data-pt-mode="cover"]').click();
 assert.ok(q('[data-pt-out]').textContent.includes('A contributes'));
 q('[data-pt-mode="sell"]').click();
 assert.ok(q('[data-pt-out]').textContent.includes('Both owners sell'));
 q('[data-pt-one]').click();
 const slider=q('[data-pt-slider]');slider.value=8;slider.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
 assert.ok(q('[data-pt-detail]').textContent.includes('Year 8'));
 let rows=0;global.Exports={save:(file,grid)=>rows=grid.length};
 q('[data-pt-download="xlsx"]').click();
 assert.equal(rows,11);
 const n=q('[name=event]');n.value=15;n.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
 assert.ok(q('[role=alert]'));
 q('[data-pt-reset]').click();
 assert.equal(q('[name=event]').value,'5');
 dom.window.close();
 console.log('Partners DOM, controls, input validity, slider and export checked');
}
console.log('Partnership scenarios passed. Checked 106 ten-year gaps and annual exit paths against the monthly engine.');

