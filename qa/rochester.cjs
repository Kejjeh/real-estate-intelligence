'use strict';
global.window=global;
for(const k of ['data/markets','data/localStudy','data/acquired','data/rochester','rents','finance','diligence','matches','fieldwork'])require('../site/'+k);
const f=RochesterStudy;
for(const inv of [false,true]){
 console.log(inv?'Rent both units':'Live in unit 1');
 console.table(f.stock.flatMap((row,i)=>['low','ask','high',...(row[6]?['seller']:[])].map(b=>{
  const a=f.example(i,b),m=f.metrics(a,inv),c=f.comps(a.r);
  return {address:a.r.address,case:b,tax:a.x.tax,median:c.median,n:c.used.length,cash:Math.round(m.plan.cash),cashRent:m.cashRent,fundRent:m.plan.rent,flatBid:m.flat.maxWork,gap:Math.round(m.plan.gap),flat:Math.round(m.flat.gap),six:Math.round(m.vacant.gap),severe:Math.round(m.severe.gap),funding:Math.round(m.severe.totalNeed)}
 })))
}
