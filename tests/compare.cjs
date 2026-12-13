'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const mod of ['data/markets','data/coverage','evidence','finance','compare'])require('../site/'+mod+'.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
const {model,active,winner,rows}=Compare;
for(const c of Markets){
 const m=model(c);
 for(const stress of [false,true]){
  const paths=active(m,10,stress);
  for(const [i,p] of paths.entries()){
   const x=p.x,unit=c.r*(stress?.9:1);
   close(p.cash,c.p*(i===1?.28:.065)/2);
   assert.equal(p.blocked,!!(i!==1&&c.cases[0].limit));
   if(i<2)assert.equal(Math.round(p.current.common),c.cases[i][stress?'stress':'gap']);
   let inv=0;
   const check=Finance.run(x),rate=x.rate/1200,pay=Finance.pay(check.loan,x.rate,360);
   let outstanding=check.loan;
   for(const [j,y] of p.years.entries()){
    const leased=i===2?0:i===1||i===3&&j>=2?2:1;
    const rent=unit*1.03**j;
    assert.equal(y.tenants,leased);
    close(y.scheduleYield,1200*leased*rent/c.p);
    close(y.effectiveYield,y.scheduleYield*(1-(c.v+(stress?2:0))/100));
    close(y.saved,rent*(2-leased)/2);
    close(y.flow+y.saved,y.monthly);
    close(y.shared,rent/2-y.netHousing);
    close(y.collected,rent*leased*(1-x.v/100));
    close(y.flow*1200/p.cash,y.coc);
    close(y.economic,y.monthly*1200/p.cash);
    if(i<3)close(y.matched,Finance.run({...x,years:j+1},true).gap);
    if(i===3&&j<2)close(y.common,paths[0].years[j].common);
    if(i===3&&j>=2)close(y.noi,paths[1].years[j].noi);
    // Rebuild common gap as a single signed account with constant total cash.
    const f=1.08**(1/12);
    for(let t=0;t<12;t++){
     const mi=x.fha?outstanding/1.0175*check.mi/1200:0;
     const contribution=(y.noi/12-pay-mi)/2+(leased===2?0:rent/2);
     inv=inv*f+contribution;
     outstanding=outstanding*(1+rate)-pay;
    }
    close(y.common,y.sale-p.cash*1.08**(j+1)+inv);
    if(i!==2)close(y.matched,y.common);
   }
  }
  if(c.cases[0].limit)assert.ok(['Rent both units','Rent & invest'].includes(winner(paths)));
 }
 for(const z of [1,4,9]){
  const p=model(c,z)[3];
  assert.equal(p.years[z].tenants,2);
  assert.equal(p.years[z-1].tenants,1);
 }
}
assert.throws(()=>model(Markets[0],10));
assert.throws(()=>model(Markets[0],1.5));
const dt=Markets.find(c=>c.id===14),result=active(model(dt),10,false);
assert.equal(winner(result),'Share one unit');
assert.equal(winner(active(model(dt),2,false)),'Share until sale');
assert.equal(Math.round(result[2].current.common),-16717);
assert.equal(Math.round(result[3].current.common),81901);
for(const stress of [true,false]){
 const output=rows(Markets,7,5,stress);
 assert.equal(output.length,213);
 assert.equal(new Set(output.slice(1).map(r=>[r[0],r[3]].join())).size,212);
 for(const r of output.slice(1)){
  assert.equal(r.length,output[0].length);
  assert.ok(r.every(v=>typeof v==='string'||Number.isFinite(v)));
  assert.equal(r[6],5);
  assert.ok(['A','B','C','D'].includes(r.at(-1)));
 }
}
if(process.env.TEST_UI==='1'){
 const {JSDOM}=require('jsdom'),dom=new JSDOM('<main></main>'),root=dom.window.document.querySelector('main');
 const el=k=>root.querySelector('[data-cp-'+k+']');
 let chosen,output;
 global.Exports={save:(n,data,xlsx)=>output={n,data,xlsx}};
 Compare.render(root,{city:dt,cities:Markets,select:id=>chosen=id});
 assert.equal(root.querySelectorAll('[data-cp-grid] tbody tr').length,53);
 assert.equal(root.querySelectorAll('.cp-card').length,4);
 assert.ok(!/NaN|undefined|Infinity/.test(root.textContent));
 el('year').value=3;el('year').oninput({target:el('year')});
 el('move').value=4;el('move').onchange({target:el('move')});
 assert.equal(root.querySelector('.cp-head h2').textContent,'Share until sale');
 el('case').value='stress';el('case').onchange({target:el('case')});
 el('sort').value=0;el('sort').onchange({target:el('sort')});
 el('id').click();assert.ok(chosen);
 root.querySelector('[data-cp-file="xlsx"]').click();
 assert.equal(output.data[1][6],3);assert.equal(output.data[1][4],'Operating stress');assert.ok(output.xlsx);
 el('reset').click();assert.equal(el('year').value,'10');
 console.log('Comparison UI, four paths, 53-market selector, reset and exports passed.');
}
console.log('Comparison verified for 212 scenarios and operating shocks, four conversion dates and ten exits.');
