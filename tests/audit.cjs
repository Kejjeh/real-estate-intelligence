/* Node built-ins only. Optional first argument is the original, local Home-buying.html file. */
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {parse,median,replay,loanPayment,premium}=require('../site/backtest.js');
const artifact=fs.readFileSync(require.resolve('../site/data/history.js'),'utf8');
assert(artifact.startsWith('window.LegacyHistory=') && artifact.trimEnd().endsWith(';'));
const history=JSON.parse(artifact.trimEnd().slice('window.LegacyHistory='.length,-1));
const original=process.argv[2]?parse(fs.readFileSync(process.argv[2],'utf8')):null;
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
if(original)assert.equal(digest(original),history.digest);
assert.equal(Object.keys(history.rows).length,53);
assert.throws(()=>parse('<script>throw 1</script>'),/Expected/);
assert.throws(()=>parse('const D={"cities":[]};const M=D.cities'),/coverage/);
assert.equal(loanPayment(360000,0),1000);
assert.equal(loanPayment(300000,6).toFixed(2),'1798.65');
for(const [date,up,annual] of [[200012,2.25,.5],[200112,1.5,.5],[200812,1.75,.55],[201012,1,.90],[201112,1,1.15],[201212,1.75,1.25],[201312,1.75,1.35],[201512,1.75,.85],[202312,1.75,.55]])
  assert.deepEqual(premium(date,200000,96.5,Infinity),[up,annual]);
assert.deepEqual(premium(202612,726201,96.5,Infinity),[1.75,.75]);
assert.deepEqual(premium(201301,100000,98,200812),[.01,.55]);
assert.throws(()=>replay({}, {},16,10,false),/exit/);
const entries=[],summary=[],allWins=[0,0],totals=[0,0],freq=a=>a.filter(v=>v>0).length;
for(const [id,pair] of Object.entries(history.rows)){
  assert.equal(pair.length,2);
  for (let i=0;i<2;i++){
    const data=pair[i];
    assert.equal(data.gaps.length,25);
    data.gaps.forEach((s,h)=>{assert.equal(s.length,25-h); assert(s.every(Number.isFinite));totals[i]+=s.length});
    for(const key of ['alt','noRefi','lower','rehab','dd'])assert.equal(data[key].length,16);
    allWins[i]+=freq(data.gaps[9]);
    summary.push([+id,Boolean(i),freq(data.gaps[9]),Math.round(median(data.gaps[9])),freq(data.alt),Math.round(median(data.alt))]);
    for(let j=0;j<16;j++){
      assert(data.rehab[j]<data.gaps[9][j] && data.lower[j]<data.gaps[9][j]);
      assert(data.dd[j]>=0 && data.dd[j]<100);
      const [sale,other,fund]=data.outcomes[j];
      assert(Math.abs(sale+other-fund-data.gaps[9][j])<=1.51);
      for (const alt of [false,true]){
        const v=(alt?data.alt:data.gaps[9])[j];
        entries.push([+id,Boolean(i),j,alt,Math.round(v*100)]);
        if(original){
          const c=original.cities.find(c=>c.rank===+id);
          const d=replay(original,c,j,10,Boolean(i),{alt,ledger:true});
          assert(Math.abs(d.gap-v)<.00501);
          assert(Math.abs(d.sale+d.other-d.fund-d.gap)<.00001);
          assert.equal(d.ledger[9].year,2010+j);
          assert(d.ledger.every(l=>l.debt>0 && l.paid>l.annualInterest && l.insurance>0 && l.tax>0));
        }
      }
    }
  }
}
assert.deepEqual(allWins,[583,511]);assert.deepEqual(totals,[17225,17225]);
assert.equal(Math.round(median(history.rows[28][0].gaps[9])),77715);
// Digest of the audited stand-alone benchmark's rounded gaps, sorted by serialized tuple.
assert.equal(digest(entries.map(x=>JSON.stringify(x)).sort()),'9750aadf592aaec8f4c3e378de04e47056b004da3c030760cdfbae4ff36845f6');
assert.equal(digest(summary.map(x=>JSON.stringify(x)).sort()),'7a137f54b1b26ca8f9fdf447aa932c04b8e535e9e381d2ee39efa454007dcf91');
console.log('History OK. 34,450 cases, 3,392 baseline/alternate outcomes checked to the cent.'+(original?' Private ledgers reconciled.':''));
