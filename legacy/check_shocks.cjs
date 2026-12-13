/* Verify the joint stress matrix without writing any historical vendor inputs.
   Source definitions and CPI links are in docs/risk.md. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const {parse,median}=require('../site/backtest.js');
const d=parse(fs.readFileSync(process.argv[2],'utf8'));
const file=fs.readFileSync(require.resolve('../site/sim.js'),'utf8');
const shocks=JSON.parse(file.match(/const shocks=(\[[\s\S]*?\]);/)[1].replace(/(^|[,\[])\s*(-?)\./g,'$1$20.'));
const cpi=[196.8,201.8,210.036,210.228,215.949,219.179,225.672,229.601,233.049,234.812,236.525,
  241.432,246.524,251.233,256.974,260.474,278.802,296.797,306.746,315.605,324.054];
const change=(s,i)=>100*(s[i]/s[i-1]-1);
const panel=Array.from({length:20},(_,i)=>{
  const j=i+6, cities=f=>median(d.cities.map(f));
  return [cities(c=>change(c.h,j)),cities(c=>change(c.r,j)),cities(c=>c.v[j]),
    d.rates[j]-d.rates[j-1],change(d.ix,j),change(cpi,i+1),d.sp[j]];
});
const means=panel[0].map((_,i)=>panel.reduce((sum,row)=>sum+row[i],0)/panel.length);
for(const [y,row] of panel.entries())for(const [k,value] of row.entries()){
  const half=Math.round((value-means[k])*2)/2;
  assert(half===shocks[y][k],'Shock differs in '+(2006+y)+' column '+k);
}
console.log('Verified 140 rounded shock inputs for 2006-25.');

