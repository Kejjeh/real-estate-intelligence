/* Standalone browser / worker / Node simulation kernel. See docs/risk.md. */
(function(scope){
 'use strict';
 // Public aggregate shocks in half points, centered again after rounding.
 // HPI, rent, vacancy, note delta, insurance, CPI, stocks. 2006–25.
 const shocks=[
  [.5,1,2,0,.5,0,3.5],[-4,.5,2.5,0,-2.5,1.5,-7],[-8.5,0,2,-1,-4,-2.5,-49.5],
  [-9,-2.5,3,0,1.5,0,14],[-5,-3,2.5,-.5,-1.5,-1,2.5],[-6.5,-1,2,-1,3,.5,-10.5],
  [-3,-1,1,-.5,1,-1,3.5],[0,-.5,.5,1,1.5,-1,20],[2,.5,-.5,-.5,-1.5,-2,1],
  [2,0,-1,0,-1,-2,-11],[2,0,-1.5,.5,-3,-.5,-.5],[2.5,.5,-.5,-.5,-3,-.5,9.5],
  [2,.5,-1.5,.5,-1.5,-.5,-17],[1.5,0,-1,-1,-3,-.5,19],[3,-1.5,-2,-1,-1.5,-1,6],
  [13,9.5,-2,.5,3,4.5,16],[6.5,2,-2,3.5,6.5,4,-30.5],[1,-2,-1,0,6,1,14],
  [2,-1,-1,0,-3,.5,12.5],[-1,-2,-1,-.5,3.5,0,5.5]
 ];
 for(let k=0;k<7;k++){
  let center=shocks.reduce((a,b)=>a+b[k],0)/shocks.length;
  shocks.forEach(row=>row[k]-=center);
 }
 const presets={
  base:['Base','Use the listed central assumptions and random shocks.'],
  bull:['Housing bull','Add 2 points of price growth and 1 of rent growth. Reduce vacancy by 1 point.'],
  bear:['Housing bear','Remove 2 points of price growth and 1 of rent growth. Add 2 points of vacancy.'],
  recession:['Severe recession','Start with the 2008–10 joint shock sequence. Add 4 points of vacancy for three years.'],
  housing:['Housing crash','Set home returns to −15%, −10%, −3% in years 1–3, before returning to normal.'],
  flat:['Stagnant values','Freeze the resale value at the purchase price.'],
  rates:['Elevated rates','Raise the initial and long-run benchmark by 2 points.'],
  ease:['Falling rates','Cut the market quote by another 1 point in each of years 1–3. Refinance only if eligible.'],
  rally:['Strong stocks','Add 5 points to annual stock returns.'],
  slump:['Weak stocks','Remove 5 points from annual stock returns.'],
  crash:['Stock crash','Override year one with a 40% fund loss.'],
  cover:['Insurance crisis','Double the insurance premium from year two onward.'],
  exit:['Partner withdrawal','Sell by year three, pay another 2% of value and invest net proceeds to the horizon.'],
  repair:['Large repair','Pay an extra 10% of the purchase price at the start of year two.'],
  empty:['Extended vacancy','One rented unit is empty for the entire first year.'],
  noRefi:['Refinance denied','Keep the initial loan through sale regardless of rate changes.']
 };
 function defaults(city,inv){
  return {p:city.p,r:city.r,t:city.t,ins:city.ins,v:city.v,rate:city.rate,inv:!!inv,
   hg:3,g:3,ig:4,stock:8,inflation:2.5,years:10,seed:20261213,block:3,
   scenario:'base',local:1,refi:true,repairs:5,miss:5,taxJump:3,breakup:1,denied:25};
 }
 function random(seed){
  return function(){
   seed=(seed+0x6D2B79F5)|0;
   let t=Math.imul(seed^seed>>>15,1|seed);
   t=t+Math.imul(t^t>>>7,61|t)^t;
   return ((t^t>>>14)>>>0)/4294967296;
  };
 }
 const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
 const amort=(b,r)=>r?b*(r/1200)/(1-(1+r/1200)**-360):b/360;
 const Q=[.05,.10,.25,.50,.75,.90,.95];
 function quantile(s,q){
  let k=(s.length-1)*q,i=Math.floor(k);
  return s[i]+(s[Math.ceil(k)]-s[i])*(k-i);
 }
 function path(x,rng=null,fan=null){
  const sc=x.scenario, investor=x.inv, L=investor?.75:.965, spread=investor?.75:0;
  const base=x.p*L, uf=investor?1:1.0175, mip=investor?0:(base>726200?.0075:.0055);
  const initial=x.p*(1-L+.03),benchmark=x.rate+(sc==='rates'?2:0);
  let value=x.p,rent=x.r,tax=x.t*(investor?1.15:1)/100,cover=x.ins*(investor?1.25:1);
  let balance=base*uf,market=benchmark,note=market+spread,pay=amort(balance,note),insured=!!mip;
  let owner=0,renter=initial,cpi=1,floor=3000,peak=value,draw=0,flow=0,reserve=0,refs=0,failed=false;
  let exited=false,sale=0,gap=0,equity=0,loss=false,saleYear=0,negEver=false,idx=0;
  for(let k=0;k<x.years;k++){
   let h=0,r=0,v=0,dr=0,ig=0,inf=0,sp=0,repair=false,miss=false,jump=false,forced=false,denied=false;
   if(rng){
    if(k%x.block===0)idx=Math.floor(rng()*20);
    if(sc==='recession'&&k<3)idx=2+k;
    [h,r,v,dr,ig,inf,sp]=shocks[idx];
    idx=(idx+1)%20;
    // Centered triangular local shocks, scaled to robust cross-market dispersion.
    const delta=()=>x.local*Math.sqrt(6)*(rng()-rng());
    h+=2.7*delta();r+=1.4*delta();v+=2.9*delta();
    const stress=h< -5||sp< -20;
    repair=rng()<x.repairs/100;
    miss=rng()<Math.min(1,x.miss*(stress?2:1)/100);
    jump=rng()<x.taxJump/100;
    forced=rng()<x.breakup/100;
    denied=rng()<x.denied/100;
   }else if(sc==='recession'&&k<3){
    [h,r,v,dr,ig,inf,sp]=shocks[2+k];
   }
   let fund=x.stock+sp+(sc==='rally'?5:sc==='slump'?-5:0);
   if(sc==='crash'&&!k)fund=-40;
   const factor=(1+Math.max(-95,fund)/100)**(1/12);
   if(exited){
    owner*=factor**12;renter*=factor**12;
   }else{
    const trend=sc==='bull'?1:sc==='bear'?-1:0;
    let growth=x.hg+h+2*trend;
    if(sc==='housing'&&k<3)growth=[-15,-10,-3][k];
    if(sc==='flat')growth=0;
    if(sc==='cover'&&k===1)cover*=2;
    if(jump)tax*=1.2;
    const occ=1-cap(x.v+v+(trend===1?-1:trend===-1?2:0)+(sc==='recession'&&k<3?4:0),0,100)/100;
    const leases=(investor?2:1)-(sc==='empty'&&k===0?1:0);
    const monthly=rent*occ*leases+(investor?0:rent)-
     (value*(tax+.003)+Math.max(value*.015,floor)+cover)/12-pay;
    const bill=(repair?Math.max(7500*cpi,.05*value):0)+(k===1&&sc==='repair'?.10*x.p:0);
    for(let m=0;m<12;m++){
     let cash=monthly-(insured?balance/uf*mip/12:0)-(m===0?bill:0)-
      (miss&&leases&&m<3?rent*occ:0);
     balance=Math.max(0,balance*(1+note/1200)-pay);
     flow+=cash;reserve=Math.max(reserve,-flow);
     owner=owner*factor+Math.max(0,cash);
     renter=renter*factor+Math.max(0,-cash);
    }
    value*=1+Math.max(-95,growth)/100;
    peak=Math.max(peak,value);draw=Math.max(draw,1-value/peak);
    equity=value-balance;negEver=negEver||equity<0;
    const early=(forced||sc==='exit'&&k===2)&&k+1<x.years;
    sale=value*(early?.92:.94)-balance;
    if(early||k===x.years-1){
     saleYear=k+1;loss=sale+flow-initial<0;
     // When closing needs a cash contribution the matched renter invests it.
     owner+=Math.max(0,sale);renter+=Math.max(0,-sale);
     reserve=Math.max(reserve,-flow-sale);exited=true;
    }else{
     market=cap(market+dr+.2*(benchmark-market)-(sc==='ease'&&k<3?1:0),1,20);
     if(x.refi&&sc!=='noRefi'&&note-market-spread>=1-1e-9){
      if(denied||balance>value*(investor?.75:.80))failed=true;
      else{
       const fee=balance*.03;
       renter+=fee;flow-=fee;reserve=Math.max(reserve,-flow);
       note=market+spread;pay=amort(balance,note);refs++;insured=false;
      }
     }
     rent*=1+Math.max(-95,x.g+r+trend)/100;
     cover*=1+Math.max(-95,x.ig+ig)/100;
     floor*=1+Math.max(-95,3+inf)/100;
    }
   }
   cpi*=1+Math.max(-95,x.inflation+inf)/100;
   gap=(owner-renter+(exited?0:sale))/2;
   if(fan)fan[k].push(gap);
  }
  return {gap,real:gap/cpi,owner:owner/2,renter:renter/2,flow:flow/2,reserve:reserve/2,
   draw,refs,failed,loss,equity:equity/2,negEver,saleYear,early:saleYear<x.years,sale:sale/2,initial:initial/2};
 }
 function sensitivity(x){
  let ref=path(x).gap;
  const variants=[['Unit rent ±10%',{r:.9*x.r},{r:1.1*x.r}],['Price growth ±1 pt',{hg:x.hg-1},{hg:x.hg+1}],
   ['Fund ±2 pts',{stock:x.stock-2},{stock:x.stock+2}],['Note ±1 pt',{rate:Math.max(0,x.rate-1)},{rate:x.rate+1}],
   ['Insurance ±25%',{ins:x.ins*.75},{ins:x.ins*1.25}],['Vacancy ±3 pts',{v:Math.max(0,x.v-3)},{v:Math.min(100,x.v+3)}],
   ['Rent growth ±1 pt',{g:x.g-1},{g:x.g+1}]];
  return variants.map(([label,a,b])=>({label,a:path({...x,...a}).gap-ref,b:path({...x,...b}).gap-ref}))
    .sort((a,b)=>Math.abs(b.b-b.a)-Math.abs(a.b-a.a));
 }
 const sorted=a=>a.sort((a,b)=>a-b);
 function simulate(x,n=10000){
  if(!Number.isInteger(n)||n<1||!Number.isInteger(x.years)||x.years<1||x.years>30||
     !Number.isInteger(x.block)||x.block<1||!Object.hasOwn(presets,x.scenario)||
     !Object.values(x).every(v=>typeof v!=='number'||Number.isFinite(v))||
     !(x.p>0&&x.r>=0&&x.t>=0&&x.ins>=0&&x.rate>=0&&x.v>=0&&x.v<=100))throw new Error('Check the scenario inputs.');
  let rng=random(x.seed),annual=Array.from({length:x.years},()=>[]);
  const results=Array.from({length:n},()=>path(x,rng,annual));
  const mean=f=>results.reduce((a,b)=>a+Number(f(b)),0)/n;
  const pct=(k,q)=>quantile(sorted(results.map(r=>r[k])),q);
  const bands=annual.map(a=>{sorted(a);return Q.map(q=>quantile(a,q))});
  const final=annual.at(-1),tailN=Math.ceil(.05*n),tail=final.slice(0,tailN).reduce((a,b)=>a+b,0)/tailN;
  const lo=final[0],hi=final[n-1],step=Math.max(1,(hi-lo)/30),bins=Array(30).fill(0);
  final.forEach(z=>bins[Math.min(29,Math.floor((z-lo)/step))]++);
  let avg=mean(r=>r.gap),down=Math.sqrt(mean(r=>Math.min(0,r.gap)**2));
  return {n,bands,lo,hi,step,bins,tail,avg,downsideRatio:down>0?avg/down:null,real:pct('real',.5),
   win:mean(r=>r.gap>0),loss:mean(r=>r.loss),negative:mean(r=>r.equity<0),negEver:mean(r=>r.negEver),
   deficit:mean(r=>r.flow<0),early:mean(r=>r.early),reserve:pct('reserve',.95),draw:pct('draw',.95),
   refi:mean(r=>r.refs>0),failed:mean(r=>r.failed),owner:mean(r=>r.owner),renter:mean(r=>r.renter),
   ownerMed:pct('owner',.5),renterMed:pct('renter',.5),fixed:path(x),sensitivity:sensitivity(x)};
 }
 const api={path,simulate,defaults,presets,Q};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else if(typeof WorkerGlobalScope!=='undefined'&&scope instanceof WorkerGlobalScope){
  scope.onmessage=e=>{try{scope.postMessage(simulate(e.data))}catch(error){scope.postMessage({error:error.message})}};
 }else scope.RiskSim=api;
})(globalThis);

