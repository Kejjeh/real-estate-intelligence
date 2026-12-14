'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const n of ['coverage','context','markets','benchmarks','lending','properties','calls','score','holdout'])require('../site/data/'+n);
for(const n of ['finance','atlasstudy','research','ballot'])require('../site/'+n);
const checks=[0,0];
for(const m of Coverage.metros){
 const [h,pool]=Lending.rows[m.id];
 for(const r of [h,pool]){
  assert.ok(r[0]>=0&&Number.isInteger(r[0]));
  assert.ok(r[0]<10?r.slice(1).every(x=>x===null):r[1]>0&&r[1]<=r[2]&&r[2]<=r[3]);
 }
 const [a,b]=[false,true].map(i=>Research.estimate(m,i));
 assert.ok(a.p>=25000&&a.r>0);
 assert.equal(a.d.tenantYield*2,b.d.tenantYield);
 for(const r of [a,b]){
  assert.ok([r.d.gap,r.bad,r.d.cashFlow,r.d.tenantYield].every(Number.isFinite));
  if(r.call==='Green'){assert.ok(r.bad>0&&r.eligible&&r.span<=12&&!r.blocked&&!r.conflict);checks[+r.x.inv]++}
  if(r.blocked)assert.ok(!r.span&&r.call==='Review')
 }
 if(m.hid)assert.ok(Holdout[m.id].length>0);
}
assert.equal(Object.keys(Benchmarks).length,387);
assert.equal(Object.keys(Calls.rows).length,53);
assert.equal(FieldCases.length,12);
assert.equal(FieldCases.filter(r=>r[7]).length,11);
for(const [k,rec] of Object.entries(Calls.results)){
 const [id,inv]=k.split('/');
 assert.ok(Calls.rows[id]&&['0','1'].includes(inv)&&Number.isFinite(rec.gap)&&rec.asOf>=Calls.due&&rec.asOf<=new Date().toISOString().slice(0,10)&&rec.source?.startsWith('https://'))
}
for(const [inv,n] of [[false,5],[true,2]]){
 const closed=FieldCases.map(c=>Research.testCase(c,inv)).filter(r=>r.sold);
 assert.equal(closed.length,7);
 assert.equal(closed.filter(r=>r.bad>0).length,n);
}
for(const c of FieldCases){
 assert.ok(new URL(c.at(-1)).hostname==='www.redfin.com');
 for(const inv of [false,true]){
  const r=Research.testCase(c,inv);
  assert.ok(Math.abs(r.d.tenantYield-1200*(r.hi+(inv?r.lo:0))/r.p)<1e-8);
  assert.ok(r.d.gap>r.bad);
 }
}
assert.equal(new Set(FieldCases.map(r=>r[1])).size,12);
for(const v of ForecastBook.book){
 assert.ok(Object.keys(v.rows).length>=380&&v.sha.length===64);
 for(const [k,r] of Object.entries(v.rows)){
  assert.ok(Holdout[k]&&Number.isFinite(r[0])&&Number.isFinite(r[1]));
  assert.ok(r.length===2||r.length===5&&Number.isFinite(r[2])&&v.t+6<=ForecastBook.last&&r[3]>v.issued)
 }
}
const total=Object.values(Holdout).flat();
assert.ok(total.length>=8106);
assert.equal(Research.stats([[2020,2,5,1]])[1],1);
assert.equal(Research.stats([])[1],null);
assert.equal(Research.dashboard(Date.parse('2040-03-01')).filter(r=>r[4]==='Review').length,7);
const a=Ballot.parse('0123456789abcdef.19820.38300');
assert.ok(a);
for(const invalid of ['x','0123456789abcdef.19820.19820','0123456789abcdef.19820.00000','0123456789abcdef.19820.38300<script>'])assert.equal(Ballot.parse(invalid),null);
const reply=Ballot.reply(a,true,'02');
assert.equal(Ballot.match(a,true,reply),'02');
for(const s of [reply+'1',reply+'x',reply.replace('38300','19820')])assert.equal(Ballot.match(a,true,s),null);
assert.equal(Ballot.match(a,false,reply),null);
console.log('National cases 774. Green by mode',checks,'Held-out years',total.length,'Forecast rows',Object.keys(ForecastBook.book[0].rows).length);
