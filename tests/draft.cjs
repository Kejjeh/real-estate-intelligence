'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/data/markets.js');
require('../site/finance.js');
require('../site/draft.js');

function close(actual,expected){assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected)}
for(const c of Markets){
 const both=[];
 for(const inv of [false,true]){
  for(const shock of [false,true]){
   const x=Finance.defaults(c,inv);
   if(shock){x.r*=.9;x.ins*=1.25;x.v+=2;x.repairs=2;x.floor=4000;x.reno=25000}
   const d=Finance.run(x),y=d.years[0],m=Draft.metrics(x,d);
   const rent=x.r*12*(inv?2:1),collected=rent*(1-x.v/100);
   const noi=collected-y.tax-y.insurance-y.repairs-y.common;
   const flow=(noi-y.debt-y.mip)/x.owners;
   close(m.tenant,rent*100/x.p);
   close(m.potential,x.r*2400/x.p);
   close(m.effective,collected*100/x.p);
   close(m.noi,noi);
   close(m.flow,flow/12);
   close(m.saved,inv?0:x.r/2);
   close(m.benefit,m.flow+m.saved);
   close(m.cashReturn,100*flow/d.cash);
   const parity=d.years.findIndex(v=>v.gap>=0);
   assert.equal(m.crossing,parity<0?null:parity+1);
   if(!shock)both.push(m)
  }
 }
 close(both[0].tenant*2,both[1].tenant);
 close(both[0].potential,both[1].potential);
}
console.log('Draft tenant income, avoided rent, debt service, cash returns and break-even years reconciled in 212 scenarios.');

if(process.env.TEST_UI==='1'){
 const {JSDOM}=require('jsdom');
 const w=new JSDOM('<div id="root"></div>',{url:'https://example.org/'}).window;
 global.window=w;w.scrollTo=()=>{};
 const root=w.document.getElementById('root');
 const controller=new w.AbortController();
 let selected;
 Draft.render(root,{cities:Markets,city:Markets.find(c=>c.id===14),inv:true,reflect:(...args)=>selected=args,signal:controller.signal});
 const el=k=>root.shadowRoot.getElementById(k);
 const change=(k,v,ev='input')=>{el(k).value=v;el(k).dispatchEvent(new w.Event(ev))};
 assert.equal(el('yield0').textContent,'21.26%');
 assert.equal(el('potential0').textContent,'Full potential 21.26%');
 el('next').click();
 assert.match(el('reveal0').textContent,/\+\$349/);
 assert.match(el('reveal0').textContent,/21.36%/);
 assert.equal(el('reveal0').querySelector('a').hash,'#compare/14/rental');
 el('live').click();
 assert.deepEqual(selected,[14,false]);
 assert.equal(el('yield0').textContent,'10.63%');
 assert.equal(el('potential0').textContent,'Full potential 21.26%');
 assert.match(el('reveal0').textContent,/−\$285/);
 assert.match(el('reveal0').textContent,/\+\$620/);
 assert.match(el('reveal0').textContent,/\+\$335/);
 assert.equal(el('reveal0').querySelector('a').hash,'#compare/14/owner');
 change('exit',6);change('editdiscount',20);change('editreno',40000);
 assert.equal(Draft.setStrategy(root,true),true);
 assert.deepEqual(selected,[14,true]);
 assert.equal(el('editreno').value,'40000');
 assert.equal(el('unit0').textContent,'$992');
 assert.equal(el('out').textContent,'Year 6');
 el('undo').click();
 for(let i=1;i<5;i++)el('next').click();
 assert.match(el('insight').textContent,/Renting and investing wins/);
 assert.equal(el('out').textContent,'Year 3');
 change('city0',54,'change');
 assert.ok(el('reveal0').hidden);
 assert.equal(el('city0').options.length,53);
 controller.abort();w.close();
 console.log('Draft game, user edits, defaults, comparison links and both toggles passed.');
}
