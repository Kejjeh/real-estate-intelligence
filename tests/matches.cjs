'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['property','data/acquired','data/parcelStarts','matches'])require('../site/'+file);
const {prepare,find,audit,parse}=Matches;
const asof=Date.parse('2026-12-14')/86400000;
const base={y:40,x:-80,size:2000,year:1920,radius:1,days:365,asof};
const date=n=>new Date((asof-n)*86400000).toISOString().slice(0,10);
const sale=(id,price=100000+id*10000,age=30,size=2000,year=1920)=>['Area',date(age),price,year,size,40+id*.0005,-80];
const list=Array.from({length:5},(_,j)=>sale(j+1));
const data=prepare([...list,sale(1,999000,32),sale(6,250000,366),sale(7,260000,-1),sale(0),sale(30),
 sale(8,120000,30,0),sale(9,170000,30,2401),sale(10,160000,30,2000,1899),sale(11,180000,30,1400),sale(12,9999),
 sale(13,2000001),['fake','2025-02-30',150000,1925,2000,40.004,-80],sale(15,210000),sale(15,500000),
 ['Area',date(2),300000,1920,2000,999,-80]]);
const q=find(data,base);
assert.equal(q.count,5);
assert.equal(q.median,130000);
assert.equal(q.low,120000);
assert.equal(q.high,140000);
assert.deepEqual(q.dropped,{invalid:4,outside:1,period:2,subject:1,repeated:1,dimensions:4,conflict:2});
assert.equal(find(prepare([sale(1),sale(1),sale(1),sale(1),sale(1)]),base).median,null);
assert.equal(find(prepare([...list,sale(1,300000)]),base).median,null);
assert.equal(find(prepare([sale(5,100000,365,1600,1940)]),base).count,1);
assert.equal(find(prepare([sale(1,250000,365,2400,1900)]),base).count,1);
assert.equal(find(prepare([sale(1,220000,10,0,0)]),{...base,year:null,size:null}).count,1);
assert.throws(()=>find(data,{...base,x:Infinity}));
assert.throws(()=>find(data,{...base,radius:0}));
const many=Array.from({length:20},(_,i)=>sale(i+1,180000,i));
const db=prepare(many),top=find(db,base);
assert.equal(top.used.length,9);
assert.equal(top.count,20);
assert.equal(top.median,180000);
const score=audit(db,base,top);
assert.deepEqual(score,{tried:20,n:15,abs:0,pct:0,bias:0});
const allToday=prepare(many.map(r=>[r[0],date(0),...r.slice(2)]));
assert.deepEqual(audit(allToday,base,find(allToday,base)),{tried:20,n:0,abs:null,pct:null,bias:null});
const later=prepare([...many,sale(21,1200000,-1),sale(22,1200000,-2)]);
assert.deepEqual(audit(later,base,find(later,base)),score);
assert.deepEqual(find(prepare(many.map((s,i)=>[s[0],s[1],100000+i*50000,...s.slice(3)])),base).used.map(a=>a.s.pt),top.used.map(a=>a.s.pt));
const h='kind,date,address,zip,units,sqft,beds,baths,year,price,lat,lon,source';
const r='sale,2026-01-03,LOT1,15210,2,2000,4,2,1920,250000,40.002,-80,Agent';
const subject='subject,,Lot1,15210,2,2000,4,2,1920,240000,40,-80,';
const input=s=>parse(s,'2026-12-14',Property.parseCSV);
const batch=input([h,r,subject].join('\n'));
assert.equal(find(batch.db,{...base,...batch.subject}).count,0);
assert.throws(()=>input([h,r,r].join('\n')));
assert.throws(()=>input([h,r.replace('40.002','')].join('\n')));
assert.throws(()=>input([h,r.replace('sale','rent')].join('\n')));
assert.throws(()=>input([h,r.replace('2026-01-03','2027-01-03')].join('\n')));
assert.throws(()=>input([h,r.replace(',2,2000',',4,2000')].join('\n')));
assert.throws(()=>input([h,r.replace(',Agent',',')].join('\n')));
let n=0;
for(const [key,d] of Object.entries(Acquired)){
 if(!d.samples?.length)continue;
 const src=prepare(d.samples);
 const t=src.sales[0];
 assert.ok(t);
 const opts={...base,size:null,year:null,asof:Date.parse(d.asof)/86400000,y:t.y,x:t.x};
 const m=find(src,opts);
 const replay=audit(src,opts,m);
 assert.ok(m.used.every(a=>a.s.pt!==t.pt&&a.d<=1&&a.age<=365&&a.age>=0));
 assert.ok(new Set(m.used.map(a=>a.s.pt)).size===m.used.length);
 assert.ok(replay.tried<=20&&replay.n<=replay.tried);
 assert.equal(m.count<5,m.median===null);
 n++
}
assert.ok(n>=6);
console.log('Comparable sales passed calendar, repeated-sale, similarity, interval, source, private CSV and prior-only checks across '+n+' sources.');

