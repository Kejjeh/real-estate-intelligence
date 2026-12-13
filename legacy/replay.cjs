/* Derive presentation terms for the Time Machine. Supply the original benchmark locally.
 * Prices, rents, mortgage quotes and annual stock returns stay outside the public tree. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {parse,replay,premium}=require('../site/backtest.js');
global.window=global;
require('../site/data/history.js');
const file=process.argv[2];
if(!file)throw Error('Pass a path to the separately held December 2026 snapshot.');
const d=parse(fs.readFileSync(file,'utf8'));
if(crypto.createHash('sha256').update(JSON.stringify(d)).digest('hex')!==LegacyHistory.digest)throw Error('Review source vintage.');
const data={version:LegacyHistory.version,base:[10000],deals:{}};
let bench=10000,count=0;
for(let j=1;j<=25;j++)data.base.push(Math.round((bench*=1+d.sp[j]/100)*100)/100);
for(const c of d.cities){
 const rows=LegacyHistory.rows[c.rank];
 data.deals[c.rank]=Array.from({length:26},(_,t)=>{
  const h=t?Math.round((c.h[t]/c.h[t-1]-1)*10000):null;
  if(t===25)return [h];
  const entry=[h,Math.round(c.r[t]*.90*24000/c.p[t])];
  for(let b=0;b<2;b++){
   const r=replay(d,c,t,1,!!b);
   const loan=c.p[t]*(b?.75:.965);
   // Round initial borrowing cost per month. The annual game scores use the full precision ledger.
   const note=(d.rates[t]+.75*b)/1200;
   const [up,mi]=b?[0,0]:premium((t+2000)*100+12,loan,96.5,Infinity);
   const monthly=(note?loan*note/(1-(1+note)**-360):loan/360)*(1+up/100)+loan*mi/1200;
   let events=0,prev=0;
   for(let k=1;k<=Math.min(10,25-t);k++){
    const res=replay(d,c,t,k,!!b);
    if(Math.abs(res.gap-rows[b].gaps[k-1][t])>.00501)throw Error('Replay mismatch');
    if(res.refis<prev)throw Error('Invalid refinance history');
    events+=(res.refis-prev)*(10**(k-1));prev=res.refis;count++;
   }
   entry.push([Math.round(r.entry/100)*100,Math.round(monthly/10)*5,events]);
  }
  return entry;
 });
}
const dest=path.resolve(__dirname,'../site/data/replay.js');
const body='window.ReplayData='+JSON.stringify(data)+';\n';
if(process.argv.includes('--check')){
 if(fs.readFileSync(dest,'utf8').replace(/\r\n/g,'\n')!==body)throw Error('Time Machine data differs');
}else fs.writeFileSync(dest,body);
console.log('Time Machine. Verified '+count+' purchase and sale paths across '+d.cities.length+' markets.');

