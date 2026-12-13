/* Reconcile the original scenario classifications using an independent financial engine.
   Local file required. All scenario inputs remain private and no source code is interpreted. */
const fs=require('node:fs'), crypto=require('node:crypto'), assert=require('node:assert/strict');
const {parse}=require('../site/backtest.js');
require('../site/finance.js');
const d=parse(fs.readFileSync(process.argv[2],'utf8')), F=globalThis.Finance;
const hash=rows=>crypto.createHash('sha256').update(JSON.stringify(rows.map(v=>JSON.stringify(v)).sort())).digest('hex');
const when=[],colors=[],thresholds=[];
for(const investor of [false,true]){
  const group=[];
  for(const c of d.cities){
    function project(y,rate){
      const x=F.defaults({p:c.p[26]*1.025**y,r:c.r[26]*.90*1.035**y,t:c.t,ins:c.ins*1.04**y,v:c.vn,rate}, investor);
      x.floor=3000*1.03**y;
      const base=F.run(x,true);
      const stress=F.run({...x,ins:x.ins*1.25,repairs:2,r:x.r*.90,v:x.v+2,floor:x.floor*4/3},true);
      const blocked=!investor&&base.base>1599375;
      const green=base.gap>=.05*x.p&&stress.gap>=0&&c.count.at(-1)>=15;
      const color=blocked?'Red':green?'Green':base.gap>=-.05*x.p?'Amber':'Red';
      return {color,x,score:stress.gap/x.p,base:base.gap,stress:stress.gap};
    }
    const current=project(0,d.rates[26]);
    const {rate,rent}=F.solve(current.x);
    thresholds.push([c.rank,investor,Math.round(100*rent),rate===null?null:Math.round(1e4*rate)]);
    if(rate!==null) assert(Math.abs(F.run({...current.x,rate},true).gap)<.01);
    else assert(F.run({...current.x,rate:0},true).gap<0);
    assert(Math.abs(F.run({...current.x,r:rent},true).gap)<.01);
    const projected=[5.75,4.50,8.00].map(target=>{
      for(let y=0;y<=10;y++){
        const rate=target+(d.rates[26]-target)*Math.max(0,1-y/4);
        if(project(y,rate).color==='Green')return 2026+y;
      }
      return null;
    });
    when.push([c.rank,investor,projected]);
    group.push({...current,id:c.rank});
  }
  const order={Green:0,Amber:1,Red:2};
  group.sort((a,b)=>order[a.color]-order[b.color] || b.score-a.score);
  group.forEach((row,i)=>colors.push([investor,row.id,row.color,i+1,Math.round(row.base),Math.round(row.stress)]));
}
assert.equal(hash(when),'f7b25b922856a9dce089c3f3e32cd8746a0eae6a79d1e1518b207f63a2315980');
assert.equal(hash(colors),'ee0669d0c93fc591a22aa9615d30f4e38635618c17274dccfb29e612d7787caa');
// The prior engine imposed a 0.75% floor on investor note rates. Four roots
// were therefore reported as missing. Verify both the original and corrected results.
const oldThresholds=thresholds.map(([id,b,r,q])=>[id,b,r,b&&q<7500?null:q]);
assert.equal(hash(oldThresholds),'bc27abd0e145b1e3463f28703e1dc2c97e1f6a91233ddad62233903ca36d02c1');
assert.equal(hash(thresholds),'2222682539a4e2ba75e1b0a7fb58a8c7b414dc2d90e17c86d06abbf6fb365052');
console.log('106 private base and stress gaps, ranks and signals reproduced. 318 scenario crossing years reproduced. Break-even roots checked.');
