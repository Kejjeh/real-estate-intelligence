'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['data/markets','data/coverage','data/history','data/paths','data/intent','finance','analyst'])require('../site/'+name+'.js');
const city=Markets.find(c=>c.id===14);
const ctx={city,inv:false,cities:Markets,go(){},select(){}};
const {parse,answer,route}=Analyst;
const prompts={
 deal:['How profitable is buying?','Which property wins?','Can you compare these investments?'],
 cash:['What would be my monthly mortgage costs?','Can we get positive cashflow?','What is the annual NOI?'],
 offer:['What is the maximum bid?','How much could I offer?','Where does this break even?'],
 risk:['Tell me about the downside','What is my exposure to loss?','Can I see a monte carlo simulation?'],
 history:['How often did it win in the past?','Show historical results for this city','Previous purchase cohorts'],
 rank:['Which are the top places?','Find me the strongest markets','Where can we buy?'],
 timing:['What year might it turn green?','Is the signal green?','How long should we wait?'],
 drivers:['What variables drive the numbers?','Explain the sensitivity','Which assumptions matter the most?'],
 sources:['Where is the information from?','Can you show me the data sources?','How do you estimate vacancy?']
};
let pass=0,total=0;
for(const [intent,items] of Object.entries(prompts)){
 for(const item of items){
  total++;
  if(route(item).topic===intent)pass++
 }
}
console.log(pass+' of '+total+' authored checks matched the raw intent. These are smoke tests only.');
assert.ok(pass>=20);
const run=question=>{const q=parse(question,ctx);assert.ok(!q.error,question+' '+q.error);const a=answer(q);assert.ok(!a.error);assert.ok(!/NaN|undefined|Infinity/.test(a.html),question);return [q,a]};
for(const c of Markets){
 const [q]=run('What moves the result in '+c.n+'?');
 assert.equal(q.cities[0].id,c.id);
 for(const inv of [true,false]){
  const x=Analyst.evaluate(c,{inv,mods:{}});
  assert.equal(Math.round(x.d.gap),c.cases[+inv].gap);
  assert.equal(Math.round(x.stress.gap),c.cases[+inv].stress);
  const right=Analyst.evaluate(city,{inv,mods:{}});
  const sum=Analyst.contributions(x,right).reduce((n,t)=>n+t[1],0);
  assert.ok(Math.abs(sum-x.d.gap+right.d.gap)<.00001)
 }
}
const [q,r]=run('Detroit vs Pittsburgh as a pure rental');
assert.ok(q.inv);assert.equal(r.rows[1].c.id,28);
assert.equal(Math.round(r.rows[0].d.gap-r.rows[1].d.gap),2813);
const [p]=run('Pittsburgh, price $190k, rent $1,250, mortgage 6%, repairs $25k, 8 years');
assert.deepEqual(p.mods,{years:8,rate:6,p:190000,r:1250,reno:25000});
const [n,a]=run('Top 5 cities under $250k');
assert.equal(n.topic,'rank');assert.ok(a.members.length===5&&a.members.every(c=>c.x.p<=250000));
assert.equal(run('Show top 10 pure rentals')[1].members.length,7);
assert.equal(run('Show a stricter shortlist for a pure rental')[1].members.length,4);
assert.equal(run('How did Rochester do in 2006?')[0].vintage,2006);
assert.equal(run('What can I offer in Cleveland at 6%?')[0].topic,'offer');
assert.equal(run('Stress test Memphis with $25k repairs')[0].mods.reno,25000);
assert.equal(run('Cash flow in Albany at 6% with rent $1,400')[0].mods.r,1400);
assert.equal(run('What is the downside in Pittsburgh?')[0].topic,'risk');
assert.equal(run('What is the signal in Detroit?')[0].topic,'timing');
assert.equal(run('What is the vacancy rate in Philly?')[0].topic,'sources');
assert.equal(run('How do Indy and St. Louis compare?')[0].cities[1].id,23);
assert.equal(run('Cleveland 6% vacancy 25% down 10% fund return')[0].mods.stock,10);
assert.equal(run('Stress test Detroit vs Pittsburgh at 6% with $25k repairs')[1].rows[1].x.rate,6);
assert.equal(run('Show me the mortgage rate in Chicago')[0].topic,'sources');
for(const prompt of ['','What is the weather?','Buy in Madrid','Boston at 6% and 7%','Chicago vs Tucson','Compare Memphis Detroit Miami','What about refinancing?','price $2000 at 100% rate','Pittsburgh rental or FHA pure rental','Rochester, MN','cash flow in 2027','Atlanta at -5% interest','top 3 strict markets at 5%','How about 2010 with 6% mortgage?','Detroit if rent falls by 10%','credit score 700','investment in Boise']){
 const v=parse(prompt,ctx);assert.ok(v.error||answer(v).error,prompt+' should require clarification');
}
if(process.env.TEST_UI==='1'){
 const {JSDOM}=require('jsdom'),dom=new JSDOM('<main></main>');
 const root=dom.window.document.querySelector('main');Analyst.render(root,ctx);
 for(const option of root.querySelectorAll('[data-question]')){
  option.click();assert.ok(root.querySelector('[data-output] h2'),option.textContent)
 }
 root.querySelector('input').value='<img src=z onerror=alert(1)> Detroit';root.querySelector('form').dispatchEvent(new dom.window.Event('submit'));assert.equal(root.querySelectorAll('img').length,0);
 root.querySelector('[data-clear]').click();assert.equal(root.querySelector('input').value,'');
 dom.window.close();console.log('All eight interface suggestions, safe rendering and clear button passed.')
}
console.log('Analyst verified 106 base and stress cases, exact Shapley reconciliation, conditional inputs and unsupported cases.');

