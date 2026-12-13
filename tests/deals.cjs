'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../site/data/markets.js');
require('../site/finance.js');
require('../site/property.js');
require('../site/deals.js');
const D=Deals,F=Finance,c=Markets.find(x=>x.id===28),csv='id,cbsa,price,units,rent,rent1,insurance,reno,tax\n"Test, ""one""",,"$240,000",2,1600,1700,2200,3500,1.3\nTestB,38300,190000,1,1100,,,,';
const parse=(s,inv=false)=>D.fromCSV(s,Markets,c,inv,F);
const ds=parse(csv),r=D.run(F,ds[0]),rent=parse(csv,true);
assert.equal(ds.length,2);assert.equal(r.x.p,240000);
assert.equal(r.label,'Test, "one"');assert.equal(r.x.equiv,1700);assert.equal(r.x.r,1600);
assert.equal(rent[0].x.r,1650);assert.equal(rent[0].x.ins,2200);assert.equal(rent[0].x.t,1.3);
assert.equal(r.x.utilities,60);
assert.equal(D.match(r,{max:240000,gap:r.gap,monthly:r.monthly,floor:r.stress}),true);
assert.equal(D.match(r,{floor:r.stress+.01}),false);
assert.equal(r.stress,Property.underwriting(F,r.x,{}).stress.gap);
for(const x of [r.x,rent[0].x]){
 const price=D.target(F,x,{gap:0,monthly:0,floor:0});
 assert(price>0&&price<=D.target(F,x,{}));
 const q=F.run({...x,p:price}),s=F.run({...D.stress(x),p:price});
 assert(q.gap>=0&&q.first>=0&&s.gap>=0);
}
let bad=['id,price,units,rent\nX,100000,2,0',csv.replace('38300','90000'),csv.replace('190000','1'),csv.replace('240,000','24,00'),csv.replace('TestB','"Test, ""one"""'),csv.replace('1600',''),csv.replace('2,1600','5,1600'),csv.replace('2200','-9'),csv.replace('units','url,units')];
for(const text of bad)assert.throws(()=>parse(text));
const code='45'.repeat(12),pack=D.fileDeal(r,code);
assert.equal(Object.hasOwn(pack,'label'),false);
assert.equal(JSON.stringify(pack).includes('Test'),false);
pack.terms.address='Private';pack.terms.buy=-100;
const review=D.readPacket(JSON.stringify(pack),Markets,F).d;
assert.equal(review.x.address,undefined);assert.equal(review.x.buy,3);
assert.equal(D.run(F,review).gap,r.gap);
pack.terms.p=0;
assert.throws(()=>D.readPacket(JSON.stringify(pack),Markets,F));
const watch=D.fromWatch([{d:{address:'Local',p:240000,rent1:1650,rent2:1600},metro:c.n,inv:false}],Markets,false,F);
assert.equal(watch[0].x.equiv,1650);assert.equal(watch[0].x.r,1600);
for(const m of Markets)for(const i of [false,true]){
 const d=D.run(F,{x:F.defaults(m,i)});
 assert.equal(Math.round(d.gap),m.cases[Number(i)].gap);
}
console.log('Deal Room terms, constraints, 106 benchmark gaps, parsing and handoffs passed.');
if(process.env.TEST_UI==='1'){
 const fs=require('node:fs'),{JSDOM}=require('jsdom');
 const mk=()=>{
  const dom=new JSDOM('<main></main>',{url:'https://example.test/',runScripts:'outside-only'});
  const w=dom.window,root=w.document.querySelector('main');
  const ctx={city:c,cities:Markets,inv:false,go:()=>{}};
  let exported;
  w.URL.createObjectURL=file=>{exported=file;return 'blob:x'};w.URL.revokeObjectURL=()=>{};
  w.HTMLAnchorElement.prototype.click=()=>{};
  for(const f of ['finance','deals'])w.eval(fs.readFileSync(require.resolve('../site/'+f+'.js'),'utf8'));
  const display=()=>w.Deals.render(root,ctx);
  const q=s=>root.querySelector(s),click=k=>q('[data-dr="'+k+'"]').click();
  const blob=async()=>new Promise(resolve=>{const r=new w.FileReader;r.onload=()=>resolve(r.result);r.readAsText(exported)});
  const open=async s=>{const t=q('#dr-json');await t.onchange({target:{files:[{text:async()=>s,size:s.length}],isConnected:true}})};
  return {ctx,display,q,click,w,blob,open};
 };
 (async()=>{
   const a=mk(),b=mk();
   a.display();
   assert.equal(a.q('#dr-list tbody').children.length,53);
   a.w.Deals.load(csv.replace('TestB','<b>alert</b>'),a.ctx);
   a.display();
   assert.equal(a.q('#dr-list tbody').children.length,2);
   assert.equal(a.q('#dr-list button b'),null);
   a.click('pick-0');a.click('compare-1');assert(a.q('#dr-pick').textContent.includes('Compare two deals'));
   a.click('score-4');a.click('invite');
   const out=await a.blob();assert(!out.includes('rating')&&!out.includes('Test'));
   b.display();await b.open(out);
   b.click('score-2');b.click('reply');
   await a.open(await b.blob());
   assert(a.q('#dr-vote').textContent.includes('4 / 5')&&a.q('#dr-vote').textContent.includes('2 / 5'));
   a.w.close();b.w.close();
   console.log('Successful vote exchange in two separate local UI sessions.');
 })().catch(e=>{console.error(e);process.exitCode=1});
}
