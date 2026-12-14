'use strict';
global.window=global;
for(const k of ['data/markets','data/localStudy','data/acquired','data/duplex','rents','finance','diligence','matches','fieldwork','shortlist'])require('../site/'+k);
const f=Shortlist;
for(const a of f.listings){
 const v=f.example(a);
 if(!v){console.log(a.name,'withheld');continue}
 const m=f.nearby(a);
 const row=(inv,choice='low')=>{
  const {x}=f.example(a,choice),{plan,flat,severe}=RochesterStudy.metrics({x},inv);
  return [plan.cash,plan.gap,flat.gap,severe.gap,plan.rent].map(Math.round)
 };
 console.log(JSON.stringify([a.name,v.x.tax,v.x.r1,v.x.r2,m.used.length,m.median,row(false),row(true),a.rents&&row(true,'claim'),a.hold&&row(true,'deed')]))
}