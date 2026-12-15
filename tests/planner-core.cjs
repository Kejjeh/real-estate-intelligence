const assert=require('node:assert/strict'),P=require('../site/planner-core.js')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)
near(P.payment(120000,0,120),1000)
near(P.payment(100000,6,360),599.550525)
const s={price:120000,down:20,close:0,apr:0,term:10,hold:10,tax:0,ins:0,upkeep:0,utilities:0,hoa:0,app:0,save:0,balance:24000,ret:0,rent:0,rental:0,loss:0,repair:0,emergency:0,reserve:0,mi:0,raise:0,income:100000,debt:0,rentGrowth:0,insGrowth:0,taxGrowth:0,infl:0,sale:0,limit:40}
const solo=P.project(s,0,1),half=P.project(s,0,2)
near(solo.pi,800);near(solo.gap,0);near(half.monthly,400);near(solo.cash,2*half.cash)
near(P.project({...s,rent:1000},0,1).gap,120000)
near(P.project({...s,hold:12},0,1).annual[11].cost,0)
near(P.project({...s,down:100},0,1).pi,0)
assert.ok(P.project({...s,ins:1000},0,1,2).gap<P.project({...s,ins:1000},0,1).gap)
assert.ok(!solo.ready)
const rows=[1,2,2,4,null].map(v=>({v,pct:{}}));P.ranks(rows,'v',1)
assert.deepEqual(rows.map(r=>r.pct.v),[0,50,50,100,undefined])
assert.equal(P.score(rows[4],{v:1}),null)
const h=Object.fromEntries([1,2,3,4].map(i=>[i,{2000:1,2005:i,2006:10,2011:11}]))
delete h[4][2011]
assert.equal(P.replay(h,2006,5,5,1).observed,0)
console.log('CHECK cash flow, affordability, ranking ties and attrition passed')
const business={1:{1998:100,2003:180,2005:1},2:{1998:100,2003:120,2005:9999},3:{1998:100,2003:110},4:{1998:100,2003:101}}
h[1][2011]=20
const btest=P.replay(h,2006,5,5,1,null,business)
assert.equal(btest.n,4);near(btest.a,100*(2**.2-1))
console.log('CHECK economic screen lag and holdout passed')
