// Reproducible risk summaries per city. No private data required.
const fs=require('node:fs'),path=require('node:path');
global.window=global;
require('../site/data/markets.js');
const risk=require('../site/sim.js');
const screen={};
for(const city of Markets){
 screen[city.id]=city.cases.map((c,i)=>{
   const paths=risk.simulate(risk.defaults(city,Boolean(i)),10000);
   const [p5,p10,p25,p50,p75,p90,p95]=paths.bands.at(-1).map(Math.round);
   const {tail,win,reserve}=paths;
   const strict=c.sig==='Green'&&c.wins>=12&&Math.min(c.alt,c.lower,c.rehab)>0&&c.first>=0&&p10>0;
   return {p5,p10,p25,p50,p75,p90,p95,tail:Math.round(tail),simWin:Math.round(1000*win)/10,reserve:Math.round(reserve),strict}
 })
}
const dest=path.resolve(__dirname,'../site/data/paths.js');
const text='window.Paths='+JSON.stringify(screen)+';\n';
if(process.argv.includes('--check')){
 if(fs.readFileSync(dest,'utf8')!==text)throw Error('Reproduce and review simulation outputs')
}else fs.writeFileSync(dest,text);
console.log('106 seeded cases, 1,060,000 paths. Joint passes',Markets.filter(c=>screen[c.id].every(x=>x.strict)).map(c=>c.n));
