'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const site=name=>fs.readFileSync(path.resolve(__dirname,'../site/'+name+'.js'),'utf8');
const win={}; vm.runInNewContext(site('property'),{window:win});
const {knn,parseCSV,underwriting}=win.Property;
const h='kind,date,address,zip,units,sqft,beds,baths,year,condition,price,rent,lat,lon,source';
const sample=[h,'subject,,"Target, A",01001,2,900,2,1,1950,good,180000,1250,42,-72,',
 ...['A','B','C','D','E'].flatMap((a,i)=>[
   'sale,2023-09-10,'+a+',01001,2,'+(900+i)+',2,1,1950,good,"$200,000",,42,-72,fixture',
   'rent,2023-09-10,'+a+',01001,2,'+(900+i)+',2,1,1950,good,,1000,42,-72,fixture']),
 'sale,2023-09-09,C,01001,2,900,2,1,1950,good,999999,,42,-72,fixture',
 'sale,2025-09-10,Future,01001,2,900,2,1,1950,good,999999,,42,-72,fixture',
 'sale,2023-09-10,Wrong,01001,3,900,2,1,1950,good,999999,,42,-72,fixture',
 'sale,2023-09-10,Target A,01001,2,900,2,1,1950,good,999999,,42,-72,fixture',
 'sale,2023-09-10,Far,01002,2,900,2,1,1950,good,999999,,42,-72,fixture'].join('\r\n');
const {rows,subject}=parseCSV(sample);
assert.equal(subject.zip,'01001');assert.equal(subject.address,'Target, A');
const opts={asof:'2023-10-01',k:4,days:180,radius:0,beds:0,size:25};
for(const kind of ['sale','rent']){
 const a=knn(subject,rows,kind,opts);
 assert.equal(a.matches.length,4);assert.equal(a.total,5);
 assert(Math.abs(a.est-(kind==='sale'?200000:1000))<1e-6);
 assert(a.matches[0].score<a.matches[2].score);
 assert.equal(knn(subject,rows.slice(0,4),kind,opts).est,null);
}
assert.equal(knn(subject,rows,'sale',{...opts,radius:1}).total,6);
assert.equal(knn(subject,rows,'sale',{...opts,asof:'2023-09-08'}).total,0);
const history=Array.from({length:20},(_,i)=>({...rows[0],address:'Test '+i,date:i<10?'2023-07-01':'2023-09-01',price:i<10?150000:155000}));
const v=win.Property.validation(subject,history,'sale',opts);
assert.equal(v.n,10);
assert(v.mae.every(err=>Math.abs(err-5000)<.001));
assert.equal(win.Property.validation(subject,history,'sale',{...opts,asof:'2023-08-01'}).n,0);
assert.throws(()=>parseCSV(sample.replace('1950','2200')));
assert.throws(()=>parseCSV(sample.replace('2025-09-10','2025-02-30')));
assert.throws(()=>parseCSV(sample.replace('kind','__proto__')));
assert.throws(()=>parseCSV(sample+'\n"bad'));
// Evidence and saved dates follow the calendar on the wall, not UTC.
{
 const zone=process.env.TZ;
 const at=(tz,utc)=>{process.env.TZ=tz;return win.Property.today(new Date(utc))};
 try{
  assert.equal(at('America/New_York','2026-12-25T01:30:00Z'),'2026-12-24');
  assert.equal(at('America/New_York','2026-12-25T05:00:00Z'),'2026-12-25');
  assert.equal(at('America/New_York','2026-07-01T03:59:00Z'),'2026-06-30');
  assert.equal(at('America/Los_Angeles','2027-01-01T07:59:00Z'),'2026-12-31');
  assert.equal(at('Asia/Tokyo','2026-12-24T15:00:00Z'),'2026-12-25');
  assert.equal(at('UTC','2026-12-25T01:30:00Z'),'2026-12-25');
 }finally{if(zone===undefined)delete process.env.TZ;else process.env.TZ=zone}
}
console.log('Property inputs, filtering, duplicate handling and weighted estimates passed');
const city={n:'Test market',p:180000,r:1250,t:1.2,v:6,ins:1800,rate:7};
const w={};w.window=w;w.globalThis=w;vm.runInNewContext(site('finance'),w);const F=w.Finance;
for(const inv of [false,true]){
 const x=F.defaults(city,inv);
 const a=underwriting(F,x,{target:0,minFlow:0,minReturn:0});
 assert(a.stress.gap<a.base.gap);assert(a.limits.offer>0);
 const edge=F.run({...x,p:a.limits.offer});
 assert(edge.gap>=-.01 && edge.first>=-.01);
 const high=F.run({...x,p:a.limits.offer+1});
 assert(high.gap<0||high.first<0||high.flows.reduce((a,b)=>a+b,0)<0);
}
console.log('Property offer and downside checks passed');
if(process.env.TEST_UI){
 const {JSDOM}=require('jsdom'),dom=new JSDOM('<main></main>',{runScripts:'outside-only',url:'https://local.invalid/'});
 const {window}=dom;window.HTMLElement.prototype.scrollIntoView=()=>{};
 const root=window.document.querySelector('main');window.eval(site('finance'));window.eval(site('property'));
 const el=s=>root.querySelector(s);
 const set=(name,value)=>{const t=el('[name="'+name+'"]');t.value=String(value);t.dispatchEvent(new window.Event('input',{bubbles:true}));};
 const act=cmd=>el('[data-action="'+cmd+'"]').click();
 window.Property.render(root,{city,inv:false});
 assert(el('#pr-results').textContent.includes('Offer ceiling'));
 set('address','<a>label</a>');set('units',4);assert(el('[name=rent4]'));act('save');
 assert.equal(el('#pr-list a'),null);assert(el('#pr-list').textContent.includes('<a>label</a>'));
 act('reset');assert.equal(el('[name=rent4]'),null);act('load-0');assert(el('[name=rent4]'));
 set('p','');assert(el('#pr-results').textContent.includes('Asking'));
 act('reset');assert(el('#pr-results').textContent.includes('Offer ceiling'));
 const f=el('#pr-load');Object.defineProperty(f,'files',{value:[{text:()=>sample,size:sample.length}]});
 f.onchange({target:f}).then(()=>{
   set('asof','2023-10-01');
   assert(el('#pr-neighbors').textContent.includes('$200,000'));
   assert(!/NaN|undefined/.test(root.textContent));act('clear');assert.equal(el('#pr-count').textContent,'0 comparable rows');
   console.log('Property UI checks passed');
 });
}

