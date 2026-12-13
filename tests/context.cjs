'use strict';
const assert = require('node:assert/strict');
global.window = global;
require('../site/data/coverage.js');
require('../site/data/context.js');

const {year,period,source,hashes,rows} = MetroContext;
assert.equal(year,2024);
assert.equal(period,'2020\u201324');
assert.match(source,/^https:\/\/www2\.census\.gov\/programs-surveys\/acs\/summary_file\/2024\//);
assert.deepEqual(Object.keys(hashes).sort(),['B08301','B25003','B25004','B25024','B25031','B25077','B25103','B28002']);
for(const h of Object.values(hashes))assert.match(h,/^[0-9a-f]{64}$/);
assert.equal(Object.keys(rows).length,387);
assert.deepEqual(Object.keys(rows).sort(),Coverage.metros.map(m=>m.id).sort());
const keys=['rent','rent1','rent2','value','tax','units','duplex','small',
            'vacancy','broadband','wfh','rentMOE','rent2MOE','valueMOE','taxMOE','duplexMOE'];
const coverage=Object.fromEntries(keys.map(key=>[key,0]));
for(const [cbsa,row] of Object.entries(rows)){
  assert.deepEqual(Object.keys(row).sort(),keys.slice().sort());
  for(const key of keys){
    const v=row[key];
    if(v===null)continue;
    assert.ok(Number.isFinite(v)&&v>=0,cbsa+' '+key);
    if(['vacancy','broadband','wfh'].includes(key))assert.ok(v<=100);
    else assert.ok(Number.isSafeInteger(v));
    coverage[key]++;
  }
  assert.ok(row.duplex<=row.small&&row.small<=row.units&&row.units>0,cbsa);
  assert.ok(row.value>row.rent*12&&row.rent>0&&row.tax>0,cbsa);
}
for(const k of keys)assert.equal(coverage[k],k==='taxMOE'?386:387,k+' coverage changed');
assert.deepEqual(Object.keys(rows).filter(c=>rows[c].tax===10001),['35620']);
assert.equal(rows['35620'].taxMOE,null);
assert.equal(rows['19820'].rent2,1254);
assert.equal(rows['19820'].duplex,44096);
assert.equal(rows['19820'].small,99732);
console.log('ACS metro crosswalk, stock counts, tax, broadband, vacancy and remote work verified.',coverage);
