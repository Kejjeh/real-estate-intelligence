'use strict';
// Independent present-value oracle for the standard, immediate, pretax acquisition.
const assert = require('node:assert/strict');
global.window = global;
for (const name of ['data/markets','finance','deals','acquire']) require('../site/'+name);

let checks=0, worst=0;
function near(actual, expected, label) {
  const error=Math.abs(actual-expected);
  assert.ok(Number.isFinite(error) && error<0.005, label+' got '+actual+', expected '+expected);
  worst=Math.max(error,worst);checks++;
}
// Enter model assumptions directly. No application defaults, solver, loan,
// stress or cash-flow functions are used to produce expected values.
function assumptions(c,investor) {
  return {p:c.p, rent:c.r, avoided:investor?0:c.r, units:2, investor,
    down:investor?.25:.035, note:(c.rate+(investor?.75:0))/100,
    tax:c.t/100*(investor?1.15:1), premium:c.ins*(investor?1.25:1),
    vacancy:c.v/100, utilities:c.p*.003, growth:.03, work:0, fund:.08};
}
function stressed(a){
  return {...a,rent:.9*a.rent,avoided:.9*a.avoided,vacancy:Math.min(1,a.vacancy+.03),
    premium:1.25*a.premium,work:1.25*a.work,growth:a.growth-.02};
}
function oracle(a) {
  const debt=a.p*(1-a.down), borrowed=debt*(a.investor?1:1.0175);
  // 30-year cases in this suite have fixed initial LTV 75% or 96.5%.
  const premiumRate=a.investor?0:debt>726200?.0075:.0055;
  // PV of remaining scheduled payments instead of rolling a debt ledger.
  const df=[0];
  for(let n=1;n<=360;n++)df.push(df[n-1]+(1+a.note/12)**(-n));
  const payment=borrowed/df[360],balance=t=>payment*df[360-t];
  const cash=(a.p*a.down+a.p*.03+a.work)/2;
  const yr=[], exitDiscount=(1+a.fund)**-10;
  let present=-cash,annual=-cash,roundingEffect=0,monthlyPremiumStart=0;
  let relativeLow=0,cumulative=0,invested=cash/exitDiscount,side=0;
  for(let year=0;year<10;year++){
    const index=1.03**year, value=a.p*(1+a.growth)**year;
    const headline=a.rent*(a.units-(a.investor?0:1))*12*index;
    const income=headline*(1-a.vacancy);
    const tax=value*a.tax,insurance=a.premium*1.04**year;
    const maintenance=Math.max(3000*index,.015*value);
    const noi=income-tax-insurance-maintenance-a.utilities*index;
    const saved=a.avoided*index, start=year*12;
    let flow=0,insurancePaid=0;
    const charges=Array.from({length:12},(_,m)=>balance(start+m)*premiumRate/(12*1.0175));
    const flatCharge=Math.round(charges.reduce((s,q)=>s+q,0)*100/12)/100;
    if(!year)monthlyPremiumStart=charges[0];
    for(let j=1;j<=12;j++){
      const charge=charges[j-1];
      const net=((noi/12-payment-charge)+saved)/2, t=start+j;
      flow+=net; insurancePaid+=charge;
      const disc=(1+a.fund)**(-t/12);
      present+=net*disc;
      if(net<0)invested-=net*disc/exitDiscount;
      else side+=net*disc/exitDiscount;
      cumulative+=net;relativeLow=Math.min(relativeLow,cumulative);
      // Sensitivity only. Level annual-average premiums rounded to cents,
      // deliberately holding the unrounded debt schedule fixed.
      roundingEffect+=(charge-flatCharge)*disc/(2*exitDiscount);
    }
    annual+=flow*1.08**(-year-1);
    const bal=balance(start+12),principal=balance(start)-bal;
    const sale=(value*(1+a.growth)*.94-bal)/2;
    yr.push({income,noi,flow,bal,sale,principal,tax,insurance,repairs:maintenance,
      mip:insurancePaid,interest:12*payment-principal,saved:saved*12,
      gap:sale+present*(1+a.fund)**(year+1)});
  }
  const sale=yr.at(-1).sale, gap=sale+present/exitDiscount;
  const npv=annual+sale*1.08**-10;
  const first=yr[0].flow/12;
  return {yr,cash,loan:borrowed,bal:balance(120),payment,gap,npv,sale,first,
    cashFlow:first-a.avoided/2,stock:invested,extra:side,required:-relativeLow,
    monthlyPV:gap*exitDiscount,roundingEffect,
    piti:payment+monthlyPremiumStart+(a.p*a.tax+a.premium)/12};
}
function reconcile(x,a,tag) {
  const y=oracle(a), d=Finance.run(x);
  for(const k of ['cash','loan','bal','gap','npv','sale','first','cashFlow','stock','extra','required','piti'])
    near(d[k],y[k],tag+' '+k);
  assert.equal(d.years.length,10);
  for(let i=0;i<10;i++) for(const [k,v] of Object.entries(y.yr[i]))
    near(d.years[i][k],v,tag+' year '+(i+1)+' '+k);
  near(d.years[0].debt/12,y.payment,tag+' monthly P&I');
  near(Finance.run(x,true).gap,y.gap,tag+' quick');
  return y;
}
const fixture={p:183000,r:1250,v:7.38,t:1.31,ins:1425,rate:7.23};
// Frozen independent 36-digit decimal PV anchors (P&I, month-120 debt,
// end-year NPV, monthly PV, ending advantage for one owner).
const anchors=[
  [1223.334693068,155016.410507,40374.552055,41411.357131,89404.014081],
  [1223.334693068,155016.410507,17692.890244,18254.287603,39409.637815],
  [1005.178942244,120352.491924,33667.809175,34883.429086,75310.707045],
  [1005.178942244,120352.491924,9628.333999,10319.451455,22278.921705]
];
for(const [i,row] of anchors.entries()){
  const a=assumptions(fixture,i>=2);
  const q=oracle(i%2?stressed(a):a);
  ['payment','bal','npv','monthlyPV','gap'].forEach((k,j)=>near(q[k],row[j],'fixture '+i+' '+k));
}
let count=0,roots=0,timing=0,mipEffect=0,cashDeficits=0;
for (const c of Markets) for (const inv of [false,true]){
  const x=Finance.defaults(c,inv),a=assumptions(c,inv),tag=c.n+(inv?' lease':' occupy');
  const y=reconcile(x,a,tag);
  const z=reconcile(Deals.stress(x),stressed(a),tag+' stressed');
  const b=Acquire.score(x),d=Deals.run(Finance,{x});
  near(d.gap,y.gap,tag+' Deal Room');
  near(d.stress,z.gap,tag+' Deal Room stress');
  near(b.stress,z.gap,tag+' Acquisitions stress');
  for(const [ceiling,terms] of [[b.base,a],[b.floor,stressed(a)]]){
    if(ceiling==null){
      const atLow=oracle({...terms,p:100}).gap;
      const atHigh=oracle({...terms,p:1e8}).gap;
      assert.ok(atLow<0||atHigh>=0,tag+' missing crossing');
    } else {
      assert.ok(oracle({...terms,p:ceiling}).gap>=-0.00001,tag+' price too high');
      assert.ok(oracle({...terms,p:ceiling+1}).gap<0,tag+' price too low');
      roots++;
    }
  }
  for (const sample of [y,z]){
    timing=Math.max(timing,Math.abs(sample.monthlyPV-sample.npv));
    mipEffect=Math.max(mipEffect,Math.abs(sample.roundingEffect));
  }
  if(!inv&&z.gap>=0&&y.cashFlow<0)cashDeficits++;
  count+=2;
}
assert.equal(count,212);
for(const inv of [false,true]) for(const units of [2,3,4]){
  const c={...fixture,p:units===4?850000:175000,rate:units===3?0:fixture.rate};
  const x={...Finance.defaults(c,inv),units,r:1350,equiv:inv?0:1800,reno:25000};
  const a={...assumptions(c,inv),units,rent:1350,avoided:inv?0:1800,work:25000};
  reconcile(x,a,'custom '+units);
  reconcile(Deals.stress(x),stressed(a),'custom stress '+units);
}
console.log('Independent PV: '+count+' metro cases, 12 custom cases, '+roots+' whole-dollar crossings, '+checks+' numeric checks. Max difference $'+worst.toFixed(8)+'.');
console.log('Max annual vs monthly PV timing $'+timing.toFixed(2)+'. Level MIP sensitivity max $'+mipEffect.toFixed(2)+'. Owner stress wins with negative cash flow '+cashDeficits+'.');

