'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const n of ['data/coverage','data/markets','data/context','data/lending','data/districts','data/benchmarks','data/parcelStarts','finance','atlasstudy','research','parcels'])require('../site/'+n);
const {zone,world,place,arc,proposal,defaults}=Parcels;
for(const k of ['B25031','B25024'])assert.equal(ParcelStarts.hashes[k],Districts.hashes[k]);
const seen=new Set();let thresholds=0;
for(const m of Coverage.metros){
 const first=zone(m.id);
 assert.equal(zone(m.id,'<invalid>').geoid,first.geoid);
 assert.equal(zone(m.id,'99999000000').geoid,first.geoid);
 for(const c of first.all){
   const z=zone(m.id,c.fips);
   assert.equal(z.county,c);assert.ok(z.starts.length>0&&z.starts.length<=4);
   for(const [id,y,x,total,d,dm,f,fm,r,rm] of z.starts){
     const geo=c.fips+id;
     assert.match(geo,/^\d{11}$/);
     assert.equal(zone(m.id,geo).geoid,geo);
     assert.ok(!seen.has(geo));seen.add(geo);
     assert.ok(total>0&&y>=17&&y<=73&&x>=-179&&x<=-60);
     assert.ok([d,dm,f,fm,r,rm].every(v=>v===null||Number.isFinite(v)&&v>=0));
     const url=new URL(arc(y,x,17));
     assert.equal(url.hostname,'www.arcgis.com');
     assert.equal(url.searchParams.get('center'),x.toFixed(6)+','+y.toFixed(6));
     for(let zoom=15;zoom<=18;zoom++){
       const [lat,lng]=place(...world(y,x,zoom),zoom);
       assert.ok(Math.abs(x-lng)+Math.abs(y-lat)<1e-6)
     }
   }
 }
 for(const i of [false,true]){
  const x=defaults(m.id,i),p=proposal(x);
  const baseline=Research.estimate(m,i);
  assert.equal(p.base.gap,baseline.d.gap);assert.equal(p.stressed,baseline.bad);
  for(const [limit,test] of [[p.limit,y=>Finance.run(y,true).gap],[p.safe,Research.stress]]){
    if(limit==null){assert.ok(test({...x,p:1000,utilities:.25})<0);continue}
    assert.ok(test({...x,p:limit,utilities:limit*.003/12})>=0);
    assert.ok(test({...x,p:limit+1,utilities:(limit+1)*.003/12})<0);
    thresholds++
  }
  if(p.safe!==null)assert.ok(p.safe<=p.limit)
 }
}
assert.equal(Object.keys(ParcelStarts.rows).length,1186);
assert.equal(seen.size,4605);
assert.equal(new URL(arc(0,0,17,'123 A & B #1')).searchParams.get('find'),'123 A & B #1');
console.log('Parcel explorer verified 387 metros, 1186 counties,',seen.size,'tracts and',thresholds,'price crossings.');
