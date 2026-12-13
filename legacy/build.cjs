/* Offline release build. The supplied benchmark stays outside version control. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {parse,build,median}=require('../site/backtest.js');
const input=process.argv[2];
if(!input)throw Error('Pass the path to the original Home-buying.html snapshot.');
const source=fs.readFileSync(input,'utf8');
const data=parse(source), history=build(data);
const h=crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
if(h!==historyHash())throw Error('Unknown source revision. Review data and update the version, digest and tests before regenerating.');
function historyHash(){return 'bdba6950bf15b68db46cb24c9e9487e3bb39071728fdd04968b369430e9245f4';}
history.digest=h;
const output=path.resolve(__dirname,'../site/data/history.js');
const content='window.LegacyHistory='+JSON.stringify(history)+';\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(output,'utf8')!==content) throw Error('History file differs from the recomputed benchmark.');
} else fs.writeFileSync(output,content);
console.log('Validated legacy data digest',h);
for (const inv of [0,1]) {
 const all=Object.values(history.rows).map(x=>x[inv]);
 const series=all.map(a=>a.gaps[9]).flat(),wins=s=>s.filter(x=>x>0).length;
 const report={};
 for (const key of ['base','alt','noRefi','lower','rehab']) {
  const s=key==='base'?series:all.flatMap(a=>a[key]);
  report[key]={wins:wins(s),median:Math.round(median(s)),changed:s.filter((x,i)=>(x>0)!==(series[i]>0)).length};
 }
 console.log(inv?'Rental':'Owner',report);
}

