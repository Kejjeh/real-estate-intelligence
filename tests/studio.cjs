'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
global.window=global;
require('../site/data/markets.js');
require('../site/finance.js');
require('../site/report.js');
require('../site/offers.js');
require('../site/deals.js');
const reports=[];
for(const city of Markets)for(const inv of [false,true]){
 const item=Briefing.inputs({city,inv})[0];
 const d=Briefing.inspect(city,item),expected=city.cases[+inv];
 assert.equal(Math.round(d.a.gap),expected.gap);
 assert.equal(Math.round(d.stress.gap),expected.stress);
 const file=Briefing.pdf(d);
 assert.equal(Buffer.byteLength(file),file.length);
 assert.ok(file.includes('/Count 3 '));
 assert.ok(file.startsWith('%PDF-1.4'));
 assert.equal(file.indexOf('xref\n'),+file.split('startxref\n')[1].split('\n')[0]);
 for(const [i,row] of file.split('xref\n')[1].split('\n').slice(2).entries()){
    if(!row.includes(' 00000 n '))break;
    assert.ok(file.slice(+row.slice(0,10)).startsWith((i+1)+' 0 obj'))
 }
 if(city.id===28&&inv){d.s.label='private (label)';assert.ok(!Briefing.pdf(d).includes('private'));assert.ok(Briefing.pdf(d,true).includes('private'));reports.push(file)}
}
if(process.argv.includes('--sample'))fs.writeFileSync('test-memo.pdf',reports[0]);
assert.equal(PublicOffers.rows.length,8);
const c=Markets.find(m=>m.id===41);
for(const [place,p,invest] of PublicOffers.rows){
 for(const inv of [false,true]){
 if(inv&&!invest)continue;
 const sample='id,cbsa,date,price,units,rent,reno,tax,insurance\n'+[place,c.cbsa,'2026-12-13',p,2,1200,30000,2,2000].join(',');
 assert.equal(Deals.load(sample,{city:c,cities:Markets,inv}),1);
 const active=Deals.selected();assert.equal(active.cityId,c.id);assert.equal(active.x.p,p);
 }
}
console.log('106 report summaries reconcile. PDF object tables, private labels and 14 inventory handoffs passed.');
