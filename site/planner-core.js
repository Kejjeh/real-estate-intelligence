'use strict'
const Planner=(()=>{
 const sum=a=>a.reduce((x,y)=>x+y,0),mean=a=>a.length?sum(a)/a.length:null
 const valid=Number.isFinite
 const rate=(a,b)=>valid(a)&&valid(b)&&b>0?100*a/b:null
 const change=(a,b)=>rate(a,b)===null?null:rate(a,b)-100
 const median=a=>{const v=a.filter(valid).sort((x,y)=>x-y);return v.length?(v[Math.floor(v.length/2)]+v[Math.floor((v.length-1)/2)])/2:null}
 function payment(loan,apr,months){
  const r=apr/1200
  return r?loan*r/(1-(1+r)**-months):loan/months
 }
 function grow(value,annual,years){return value*(1+annual/100)**years}
 function project(s,wait,owners,stress=0){
  const price=grow(s.price,s.app,wait),loan=price*(1-s.down/100),pi=payment(loan,s.apr,s.term*12)
  const cash=(price*(s.down+s.close)/100+grow(s.repair,s.infl,wait))/owners
  let savings=s.balance
  for(let i=0;i<wait;i++)savings=grow(savings,s.ret,1)+s.save*12
  const costs=year=>{
   const tax=grow(s.tax,s.taxGrowth+stress,year)/12,ins=grow(s.ins,s.insGrowth+stress*3,year)/12
   const upkeep=grow(s.price*s.upkeep/1200,s.infl+stress,year)
   const utility=grow(s.utilities,s.infl+stress,year),hoa=grow(s.hoa,s.infl,year)
   const rent=grow(s.rental,s.rentGrowth,year)*(1-s.loss/100)
   return {tax,ins,upkeep,utility,hoa,rent}
  }
  let debt=loan,gap=-cash,first,reserve,piti,monthly,maintenance=0,interest=0,insurance=0,taxes=0,annual=[]
  const monthlyReturn=(1+s.ret/100)**(1/12)-1
  for(let y=0;y<s.hold;y++){
   const c=costs(wait+y),alternative=grow(s.rent,s.rentGrowth,wait+y)
   let annualCash=0
   for(let m=0;m<12;m++){
    const finance=debt*s.apr/1200
    const due=y<s.term?Math.min(pi,debt+finance):0
    const mi=debt>price*.8+1e-6?loan*s.mi/1200:0
    const fixed=due+c.ins+c.tax+mi+c.hoa
    const full=fixed+c.upkeep+c.utility
    const net=(full-c.rent)/owners
    if(!y&&!m){
     first=c;piti=fixed;monthly=net
     reserve=s.emergency+full*s.reserve/owners
    }
    annualCash+=net
    gap=gap*(1+monthlyReturn)+alternative-net
    maintenance+=c.upkeep/owners;insurance+=c.ins/owners;taxes+=c.tax/owners;interest+=finance/owners
    debt=Math.max(0,debt+finance-due)
   }
   const equity=(grow(price,s.app,y+1)*(1-s.sale/100)-debt)/owners
   annual.push({year:wait+y+1,cost:annualCash/12,gap:gap+equity,equity,insurance:c.ins*12/owners})
  }
  const income=grow(s.income,s.raise,wait)/12
  const load=rate(piti/owners+s.debt,income),solo=rate(piti+s.debt,income)
  const target=cash+reserve
  return {wait,owners,price,pi,piti,first,monthly,cash,reserve,target,savings,short:savings-target,load,solo,insurance,taxes,interest,maintenance,annual,gap:annual.at(-1).gap,ready:target<=savings&&load!==null&&load<=s.limit&&monthly<=grow(s.rent,s.rentGrowth,wait)+s.save}
 }
 function ranks(rows,key,dir){
  const order=rows.filter(x=>valid(x[key])).sort((a,b)=>dir*(a[key]-b[key]))
  for(let i=0,j;i<order.length;i=j){
   j=i+1;while(j<order.length&&order[j][key]===order[i][key])j++
   const pct=order.length===1?50:100*(i+j-1)/2/(order.length-1)
   for(let k=i;k<j;k++)order[k].pct[key]=pct
  }
 }
 function score(r,weights){
  const parts=Object.entries(weights).filter(([,w])=>w>0)
  if(!parts.length||parts.some(([k])=>!valid(r.pct[k])))return null
  return sum(parts.map(([k,w])=>r.pct[k]*w))/sum(parts.map(([,w])=>w))
 }
 function annualized(a,b,years){return a>0&&b>0?100*((a/b)**(1/years)-1):null}
 function replay(hpi,start,horizon,lookback,dir,allowed,series=null){
  const pool=[]
  for(const [id,t] of Object.entries(hpi)){
   if(allowed&&!allowed.has(id))continue
   // Lag the last usable observation a full year. Choose before examining exits.
   const signal=series?annualized(series[id]?.[start-3],series[id]?.[start-3-lookback],lookback):annualized(t[start-1],t[start-1-lookback],lookback)
   if(valid(signal))pool.push({id,signal})
  }
  pool.sort((a,b)=>dir*(b.signal-a.signal)||a.id.localeCompare(b.id))
  const size=Math.floor(pool.length/4)
  const actual=({id})=>annualized(hpi[id][start+horizon],hpi[id][start],horizon)
  const selected=pool.slice(0,size).map(actual).filter(valid),rest=pool.slice(size).map(actual).filter(valid)
  const a=median(selected),b=median(rest)
  return {start,size,n:pool.length,observed:selected.length,others:rest.length,a,b,spread:valid(a)&&valid(b)?a-b:null,loss:rate(selected.filter(v=>v<0).length,selected.length)}
 }
 return {valid,mean,median,change,rate,payment,grow,project,ranks,score,replay,annualized}
})()
if(typeof module!=='undefined')module.exports=Planner
