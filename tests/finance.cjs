const assert=require("node:assert/strict");
require("../site/finance.js");
const F=globalThis.Finance;
const near=(actual,expected,tol=.01)=>{
 assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<tol,actual+' does not reconcile with '+expected);
};
const c={p:200000,r:1200,v:5,t:1,ins:2000,rate:6};
const x=F.defaults(c),b=F.defaults(c,true);
const r=F.run(x);
const financed=200000*.965*1.0175;
near(r.loan,financed);
near(r.cash,6500);
near(r.ltv,98.18875);
near(r.noi,12*1200*.95-2000-2000-3000-600);
const loanPayment=financed*.005/(1-1.005**-360);
near(F.pay(financed,6,360),loanPayment);
near(r.bal,financed*1.005**120-loanPayment*((1.005**120-1)/.005));
near(r.property,200000*1.03**10);
near(r.sale,(r.property*.94-r.bal)/2);
near(r.gap,r.sale+r.extra-r.stock);
near(r.realGap,r.gap/1.03**10);
near(r.years[0].saved,14400);
near(r.years[0].debt,12*loanPayment);
near(r.years.reduce((s,y)=>s+y.principal,0),r.loan-r.bal);
near(r.flows.reduce((s,v,i)=>s+v/(1+r.irr/100)**i,0),0);
near(r.flows.reduce((s,v,i)=>s+v/1.08**i,0),r.npv);
near(F.pay(1200,0,12),100);
near(F.mip({...x,down:5},726200),.5);
near(F.mip({...x,down:5},726201),.7);
near(F.mip({...x,term:15,down:22},726201),.15);
near(F.mip({...x,term:15,down:10},726201),.4);
near(F.mip({...x,term:15,down:5},726201),.65);
near(F.mip({...x,term:15,down:5},726200),.4);
near(F.run({...x,down:10,years:12}).years[11].mip,0);
near(F.run({...x,down:10,years:12}).years[10].mip>0?1:0,1);
near(F.run({...x,term:15,years:40}).years[15].debt,0);
near(F.run({...x,term:15,years:40}).bal,0);
near(F.run({...x,down:100}).piti,4000/12);
near(F.run({...x,owners:1}).gap,2*r.gap);
near(F.run({...x,owners:4}).gap,r.gap/2);
near(F.run(b).cash,28000);
near(F.run(b).years[0].saved,0);
near(F.run(b).years[0].income,27360);
near(F.run(b).mi,0);
near(F.run({...x,convert:1}).years[1].saved,0);
near(F.run({...x,convert:1}).years[1].income,27360*1.03);
near(F.run({...x,units:4}).years[0].income,3*13680);
near(F.run({...x,units:1}).years[0].income,0);
near(F.run({...x,units:1,equiv:2100}).years[0].saved,25200);
near(F.run({...x,v:100}).years[0].income,0);
near(F.run({...x,refi:true,refiYear:1,refiRate:4}).gap,r.gap); // LTV binds.
near(F.run({...b,refi:true,refiYear:1,refiRate:6}).gap,F.run(b).gap); // Trigger binds.
const ref=F.run({...b,refi:true,refiYear:1,refiRate:5});
near(ref.refinance.fees,ref.years[0].bal*.03);
near(ref.years[1].debt,12*F.pay(ref.years[0].bal,5,360));
const wait=F.run({...x,wait:2});
near(wait.price,200000*1.03**2);near(wait.initial,wait.cash/(1.08**2));
assert.equal(wait.years[0].year,3);assert.equal(wait.years.length,8);
const transfer=F.run({...b,buyout:2});
near(transfer.payout,(transfer.years[1].property-transfer.years[1].bal)/2);
near(transfer.years[1].owners,1);
const flat={...x,down:100,inv:true,buy:0,sell:0,p:120000,owners:1,years:3,hg:0,stock:0,t:0,r:1000,g:0,floor:0,ins:0,v:0,repairs:0,utilities:0};
const check=F.run(flat);
near(check.cash,120000);
near(check.sale,120000);
near(check.first,2000);
near(check.gap,72000);
near(check.irr,20);
near(check.coc,20);
near(check.multiple,1.6);
near(check.totalReturn,60);
near(F.run({...flat,afterTax:true,land:20}).years[0].depreciation,96000/27.5);
near(F.run({...flat,afterTax:true,land:20}).years[0].rentTax,(24000-96000/27.5)*.22);
near(F.run({...flat,afterTax:true,land:20}).closingTax,96000*3/27.5*.25);
near(F.run({...flat,afterTax:true,years:40,land:20}).closingTax,96000*.25);
near(F.run({...flat,afterTax:true,units:1,inv:false,hg:10}).closingTax,0);
near(F.run({...flat,afterTax:true,units:1,inv:false,hg:10,years:1}).closingTax,1800);
near(F.run({...flat,reserve:12500}).gap,check.gap);
near(F.run({...flat,capex:3000,interval:2,inflation:0}).gap,69000);
for(const q of [x,b,{...x,afterTax:true},{...b,wait:2}]){
 const z=F.solve(q);
 for(const [k,v] of [[q.wait?'waitRate':'rate',z.rate],['p',z.price],['r',z.rent],['hg',z.hg]]){
   if(v!=null)near(F.run({...q,entryGrowth:q.hg,[k]:v}).gap,0,.1);
 }
 const limit=F.solve(q,{target:30000,minReturn:12,minFlow:100});
 const deal=F.run({...q,p:limit.offer,discount:12});
 assert(deal.gap>=30000&&deal.npv>=0&&deal.first>=100);
}
assert.equal(F.solve({...b,v:100}).rent,null);
// A sale cancels a refinance planned for the same date, so the first exit cannot carry its fee.
const firstExit=q=>Array.from({length:q.years},(_,i)=>i+1).find(years=>F.run({...q,years},true).gap>=0)??null;
let moved=0;
for(const base of [x,b])for(const price of [90000,110000,130000,150000,170000,200000])for(const refiYear of [2,3,4,5,6,7])for(const wait of [0,2]){
 const q={...base,p:price,refi:true,refiYear,refiRate:4,wait},d=F.run(q);
 if(!d.refinance)continue;
 const row=d.years[refiYear-1],sold=F.run({...q,years:row.year},true);
 assert.equal(sold.refinance,null);
 near(sold.gap-row.gap,row.fees/row.owners);
 const year=F.solve(q).year,naive=d.years.find(v=>v.gap>=0)?.year??null;
 const truth=wait?firstExit({...q,wait:0,p:d.price,r:q.r*1.03**wait,ins:q.ins*1.04**wait,floor:q.floor*1.03**wait,utilities:q.utilities*1.03**wait,rate:q.waitRate,years:q.years-wait}):firstExit(q);
 assert.equal(year,truth==null?null:truth+wait);
 if(year!==naive)moved++;
 assert.match(F.saleNote(q,d),new RegExp('^Year '+row.year+' '));
}
assert(moved>0,'No case exercised the refinance year');
assert.equal(F.saleNote(x,F.run(x)),'');
console.log("Finance checks passed. Balances, costs, strategy changes, taxes, cash matching and parity solvers reconciled.");
