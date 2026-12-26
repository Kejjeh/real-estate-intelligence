/* Monthly comparison. All form rates use percentage points. No network I/O. */
(function(global){
'use strict';
const P=n=>n/100, up=n=>1+P(n), zero=n=>Math.max(0,n), split=(v,d)=>d?v/d:null;
function defaults(c,inv=false) {
 return {p:c.p,r:c.r,equiv:0,v:c.v,t:c.t*(inv?1.15:1),ins:c.ins*(inv?1.25:1),rate:c.rate+(inv?.75:0),
 inv:!!inv,units:2,owners:2,years:10,down:inv?25:3.5,term:30,fha:!inv,pmi:.6,points:0,buy:3,sell:6,
 reno:0,repairs:1.5,floor:3000,utilities:c.p*.003/12,mgmt:0,loss:0,turn:0,leasing:0,
 stock:8,g:3,hg:3,ig:4,inflation:3,reserve:0,convert:0,wait:0,waitRate:c.rate+(inv?.75:0),
 refi:false,refiYear:3,refiRate:5,refiFee:3,capex:0,interval:8,buyout:0,
 afterTax:false,ordinary:22,capital:15,recapture:25,state:0,land:20,exclusion:250000,discount:8}
}
function pay(b,r,m){return r?b*r/1200/(-Math.expm1(-m*Math.log1p(r/1200))):b/m}
function mip(x,b) {
 if(!b)return 0;
 if(!x.fha||x.inv)return x.down<20?x.pmi:0;
 const large=b>726200;
 return x.term>15?(.5+(large?.2:0)+(x.down<5?.05:0)):
 x.down>=22?.15:x.down>=10?(large?.4:.15):(large?.65:.4)
}
const value=(flows,r)=>flows.reduceRight((pv,v)=>v+pv/up(r),0);
function irr(flows) {
 // Look for multiple roots when cash flow changes sign more than once.
 let roots=[],a=-99,b,v=value(flows,a);
 for(b of [-90,-75,-50,-25,-10,-5,0,2,5,8,10,12,15,20,25,35,50,75,100,200,500,1000,5000,10000]){
  const w=value(flows,b);
  if(w===0)roots.push(b);
  if(v*w<0){let lo=a,hi=b;
   for(let j=0;j<48;j++){let mid=(lo+hi)/2;if(v*value(flows,mid)>0)lo=mid;else hi=mid}
   roots.push((lo+hi)/2)
  }
  a=b;v=w
 }
 return roots.length===1?roots[0]:null
}
function run(x,quick=false){
 const n=x.units,wait=Math.min(Math.max(0,x.wait||0),x.years-1),hold=x.years-wait;
 const price=x.p*up(x.entryGrowth??x.hg)**wait,base=price*(1-P(x.down)),fha=x.fha&&!x.inv;
 const upFront=fha?.0175:0,loan=base*(1+upFront),mi=mip(x,base);
 const full=price*P(x.down+x.buy)+base*P(x.points)+x.reno+x.reserve;
 const cash=full/x.owners,initial=cash/up(x.stock)**wait;
 const inc=x.afterTax?P(x.ordinary+x.state):0,capTax=x.afterTax?P(x.capital+x.state):0,recTax=x.afterTax?P(x.recapture+x.state):0;
 let rate=wait?x.waitRate:x.rate,bal=loan,principal=pay(bal,rate,x.term*12),owners=x.owners,property=price;
 let flows=[-cash],years=[],stock=cash,extra=0,stBasis=cash,exBasis=0,sale=0,netStock=0,netExtra=0;
 let first,noi,coc,tenantYield,potentialYield,effectiveYield,savedEach,cashFlow,economicReturn,dscr,piti,firstRent,firstExpense,gap,cumulative=0,low=0,worst=0,dep=0,closingTax=0;
 let refinance=null,payout=0,refinanced=false;
 const factor=up(x.stock)**(1/12);
 const occupied=x.inv?0:Math.min(n,Math.max(1,Math.trunc(x.occupied||1)));
 const unitYears=x.inv?0:(x.convert||hold);
 const basis=price+x.reno,building=basis*(1-P(x.land));
 let extraDep=0;
 for(let y=1;y<=hold;y++){
  const age=y-1+wait, rented=x.inv||y>unitYears,leased=n-(rented?0:occupied),share=leased/n;
  const unitRent=x.r*up(x.g)**age,equiv=(x.equiv||x.r)*up(x.g)**age;
  const gross=unitRent*(n-occupied)+(rented?equiv*occupied:0);
  const saved=rented?0:equiv*occupied;
  const income=gross*(1-P(x.v))*(1-P(x.loss))*12;
  const tax=property*P(x.t)*(rented&&!x.inv?1.15:1),insurance=x.ins*up(x.ig)**age*(rented&&!x.inv?1.25:1);
  const repairs=Math.max(property*P(x.repairs),x.floor*up(x.inflation)**age);
  const common=x.utilities*12*up(x.inflation)**age;
  const management=income*P(x.mgmt)+gross*P(x.turn)*x.leasing;
  const operating=tax+insurance+repairs+common,net=income-operating-management;
  const capex=x.interval&&y%x.interval===0?x.capex*up(x.inflation)**age:0;
  let annual=0,interest=0,amort=0,debt=0,fees=0,mortgageIns=0,rentTax=0,transfer=0;
  const serviceDep=building*((n-occupied)/n)/27.5;
  const rentalDep=Math.min(serviceDep,zero(serviceDep*(28.5-y)));
  const added=rented&&!x.inv?occupied*Math.min(building/n,property*(1-P(x.land))/n):0;
  if(added&&y===unitYears+1)extraDep=added/27.5;
  const depreciation=rentalDep+(added?Math.min(extraDep,zero(extraDep*(28.5-y+unitYears))):0);
  dep+=depreciation;
  const end=property*up(x.hg);
  for(let m=1;m<=12;m++){
   const month=(y-1)*12+m,atEnd=m===12;
   let ref=0;
   const pm=refinanced?0:fha?(x.down>=10&&month>132?0:bal/(1+upFront)*mi/1200):(bal>price*.78?base*mi/1200:0);
   if(month===1)piti=principal+pm+(tax+insurance)/12;
   const paidInt=bal*rate/1200,paidPrincipal=Math.min(bal,zero(principal-paidInt));
   bal=zero(bal-paidPrincipal); if(bal<1e-7)bal=0;
   interest+=paidInt;amort+=paidPrincipal;debt+=paidInt+paidPrincipal;mortgageIns+=pm;
   if(atEnd){
    rentTax=inc*zero(income-management-share*(operating+interest)-depreciation);
    if(x.refi&&y===x.refiYear&&y<hold&&bal>0&&rate-x.refiRate>=1-1e-8&&bal<=end*(rented?.75:.8)){
     rate=x.refiRate;ref=fees=bal*P(x.refiFee);refinanced=true;principal=pay(bal,rate,12*x.term);
     refinance={year:y,rate,fees}
    }
    if(y===x.buyout&&y<hold&&owners>1)transfer=payout=zero(end-bal+x.reserve)/owners/(owners-1);
   }
   const diff=((net/12+saved)-paidInt-paidPrincipal-pm-ref-(atEnd?capex+rentTax:0))/owners-transfer;
   annual+=diff;worst=Math.min(worst,diff);cumulative+=diff;low=Math.min(cumulative,low);
   stock=stock*factor+zero(-diff);stBasis+=zero(-diff);
   extra=extra*factor+zero(diff);exBasis+=zero(diff);
  }
  if(transfer>0||y===x.buyout&&owners>1&&y<hold)owners--;
  property=end;
  const realized=property*(1-P(x.sell)),app=realized-basis;
  const rentsInitially=(n-occupied)/n;
  const occupiedLastFive=Math.max(0,Math.min(y,unitYears)-Math.max(0,y-5));
  const exempt=occupiedLastFive>=2?Math.min(zero(app)*(1-rentsInitially),x.exclusion*owners):0;
  closingTax=capTax*zero(app-exempt)+recTax*Math.min(dep,zero(app+dep));
  sale=(realized-bal+x.reserve-closingTax)/owners;
  netStock=stock-zero(stock-stBasis)*capTax;netExtra=extra-zero(extra-exBasis)*capTax;
  gap=sale+netExtra-netStock;
  if(y===1){
   first=annual/12;noi=net;
   savedEach=saved/x.owners;cashFlow=first-savedEach;
   coc=split(1200*cashFlow,cash);economicReturn=split(100*annual,cash);
   tenantYield=1200*gross/price;potentialYield=1200*(gross+saved)/price;effectiveYield=100*income/price;
   dscr=split(net,debt+mortgageIns);firstRent=income/12/x.owners;firstExpense=firstRent+saved/x.owners-first;
  }
  flows.push(annual);
  if(!quick)years.push({year:y+wait,hold:y,property,bal,principal:amort,interest,debt,mip:mortgageIns,
    fees,transfer,income,saved:saved*12,noi:net,tax,insurance,repairs,management,common,capex,rentTax,closingTax,
    depreciation,owners,flow:annual,stock:netStock,extra:netExtra,sale,gap,equity:(property-bal)/owners});
 }
 flows[hold]+=sale;
 const put=flows.reduce((s,v)=>s+zero(-v),0),got=flows.reduce((s,v)=>s+zero(v),0);
 const multiple=split(got,put);
 return {gap,realGap:gap/up(x.inflation)**x.years,cash,initial,first,firstRent,firstExpense,stock:netStock,sale,extra:netExtra,
  irr:quick?null:irr(flows),npv:value(flows,x.discount),multiple,totalReturn:multiple==null?null:100*(multiple-1),
  noi,cap:100*noi/price,coc,tenantYield,potentialYield,effectiveYield,savedEach,cashFlow,economicReturn,dscr,loan,base,piti,mi,upfront:upFront*base,price,ltv:100*loan/price,
  bal,property,years,refinance,payout,worst,required:-low,refi:!!refinance,closingTax,hold,flows};
}
function solve(x,opts={}){
 const target=opts.target??x.target??0,minFlow=opts.minFlow??x.minFlow,minReturn=opts.minReturn??x.minReturn;
 function meets(z,all=false){
  const d=run(z,true);
  return d.gap>=(all?target:0)&&(!all||((minFlow==null||d.first>=minFlow)&&(minReturn==null||value(d.flows,minReturn)>=0)))
 }
 // Sample first to detect discontinuities caused by refi eligibility and MIP tiers.
 function edge(k,l,h,fall,tune=false){
  const ok=v=>meets({...x,entryGrowth:x.entryGrowth??x.hg,[k]:v},tune);
  let a=fall?h:l,step=(fall?-1:1)*(h-l)/48;
  if(ok(a))return fall||k==='hg'?null:l;
  for(let i=1;i<=48;i++){
   let z=i===48?(fall?l:h):a+step;
   if(ok(z)){
    for(let j=0;j<38;j++){const mid=(a+z)/2;if(ok(mid))z=mid;else a=mid}
    return z;
   }
   a=z
  }
  return null;
 }
 const rent=edge('r',0,Math.max(20000,x.r*10),false);
 // A buyout or refinance planned for the sale date is cancelled if the whole property is sold.
 const full=run(x),cancelled=[x.buyout,full.refinance?.year];
 const year=full.years.find(d=>(cancelled.includes(d.hold)?run({...x,years:d.year},true).gap:d.gap)>=0)?.year??null;
 const max=Math.max(x.p*4,x.r*x.units*350,500000);
 const price=edge('p',100,max,true);
 return {offer:target||minFlow!=null||minReturn!=null?edge('p',100,max,true,true):price,
  price,rate:edge(x.wait?'waitRate':'rate',0,40,true),rent,
  yield:rent===null?null:1200*(x.inv?rent*x.units:rent*(x.units-(x.occupied||1))+(x.equiv||rent)*(x.occupied||1))/x.p,
  tenantYield:rent===null?null:1200*rent*(x.units-(x.inv?0:x.occupied||1))/x.p,
  hg:edge('hg',-25,40,false),year}
}

const usd=n=>n==null||!Number.isFinite(n)?'—':n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const pct=n=>n==null||!Number.isFinite(n)?'—':n.toFixed(2)+'%';
const signed=n=>'<span class="'+(n>=0?'pos':'neg')+'">'+(n>=.5?'+':'')+usd(n)+'</span>';
const stats=(a,n=4)=>'<div class="grid'+n+'">'+a.map(([label,v])=>'<div class="kpi"><small>'+label+'</small><strong>'+v+'</strong></div>').join('')+'</div>';
const ledger=(titles,arr)=>'<div class="table-wrap"><table><thead><tr>'+titles.map(k=>'<th scope="col">'+k+'</th>').join('')+'</tr></thead><tbody>'+arr.map(r=>'<tr>'+r.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const section=(label,body)=>'<details class="panel"><summary>'+label+'</summary><div style="margin-top:14px">'+body+'</div></details>';
const entry=[
 ['p','Price ($)',1000,50000000],['r','Rent / unit ($/mo)',0,250000],['equiv','Owner rent¹ ($/mo)',0,250000],['units','Units',1,4,1],['owners','Equal owners',1,10,1],['years','Horizon (yr)',1,40,1],['down','Down (%)',0,100],['rate','Note rate (%)',0,40],['term','Loan term (yr)',1,40,1],['stock','Fund return (%)',-50,50],['hg','Price growth (%)',-25,40],['g','Rent growth (%)',-25,40]
];
const setup=[
 ['t','Property tax (%)',0,20],['ins','Insurance ($/yr)',0,200000],['ig','Premium growth (%)',-25,40],['v','Vacancy (%)',0,100],['loss','Unpaid rent (%)',0,100],['mgmt','Management (%)',0,100],['turn','Units turning (%)',0,100],['leasing','Turn cost (mo)',0,12],['utilities','Common bills ($/mo)',0,50000],['repairs','Repairs (%)',0,20],['floor','Repair floor ($/yr)',0,500000],['reno','Initial works ($)',0,5000000],['capex','Major works ($)',0,5000000],['interval','Repeat every (yr)',1,40,1]
];
const terms=[
 ['points','Points (%)',0,10],['buy','Closing (%)',0,25],['sell','Exit cost (%)',0,25],['pmi','Conventional PMI (%)',0,5],['refiYear','Refi after (yr)',1,40,1],['refiRate','Refi note (%)',0,40],['refiFee','Refi cost (%)',0,15],['reserve','Cash reserve ($)',0,5000000],['convert','Move out after (yr)',0,40,1],['buyout','Buy out one after (yr)',0,40,1],['inflation','Inflation (%)',-10,30],['discount','NPV discount (%)',0,50]
];
const delays=[['wait','Wait before buying (yr)',0,39,1],['waitRate','Delayed note (%)',0,40]];
const taxes=[['ordinary','Rental income (%)',0,60],['capital','Gains (%)',0,50],['state','State overlay (%)',0,25],['recapture','Depreciation gain (%)',0,25],['land','Land share (%)',0,100],['exclusion','Exclusion / owner ($)',0,500000]];
const modelChecks=(x,d)=>{
 const a=[];
 if(x.down===100)a.push('Cash purchase. Financing costs are zero.');
 if(x.fha&&!x.inv&&x.down<100){
  const lim=[0,541287,693050,837700,1041125],ceil=[0,1249125,1599375,1933200,2402625];
  a.push('FHA estimate · '+usd(d.upfront)+' premium financed plus '+pct(d.mi)+' annually. '+(d.base>ceil[x.units]?'Above the standard high-cost ceiling. Treat this loan as hypothetical.':d.base>lim[x.units]?'Verify the county limit before relying on this loan.':'Within the 2026 national floor. Eligibility and reserves still need review.'));
  if(x.down<3.5)a.push('Below the standard 3.5% down payment. Financing shown only for comparison.');
  if(x.units>=3){
   const eligible=.75*((x.units-1)*x.r+(x.equiv||x.r))*up(x.g)**x.wait;
   a.push('FHA self-sufficiency screen · '+usd(eligible)+' at 75% of total potential rent '+(eligible>=d.piti?'covers':'falls short of')+' '+usd(d.piti)+' monthly PITI with insurance. The appraiser may deduct more.');
  }
 }
 if(x.inv&&x.down<25)a.push('Down payment below the investor benchmark. Check lender requirements and PMI.');
 if(x.refi)a.push(d.refinance?'Refinanced after year '+d.refinance.year+' at '+pct(d.refinance.rate)+' with '+usd(d.refinance.fees)+' in fees.':'Refinance skipped. Check the one-point trigger, equity, outstanding balance and timing.');
 if(x.buyout)a.push(x.owners>1&&x.buyout<d.hold?'Each remaining partner pays '+usd(d.payout)+' at the buyout. The departing owner receives a fair share of positive equity and reserves. Verify transfer, assumption and tax effects.':'Buyout excluded. Select at least two owners and a year before sale.');
 if(x.inv&&x.convert)a.push('Move-out timing only applies to an owner-occupied purchase.');
 return a.length?'<div class="notice">'+a.join(' ')+'</div>':''
};
// The ledger keeps the fee so later years reconcile. Give the sale result for that one year separately.
const saleNote=(x,d)=>{
 if(!d.refinance)return '';
 const row=d.years[d.refinance.year-1];
 return 'Year '+row.year+' includes the '+usd(row.fees)+' building refinance fee. A sale that year skips the refinance. The gap would be '+usd(run({...x,years:row.year},true).gap)+' per owner.'
};
function chart(d){
 const rows=d.years,lo=Math.min(...rows.map(y=>y.sale+y.extra),0),hi=Math.max(...rows.map(y=>Math.max(y.sale+y.extra,y.stock)),1);
 const tx=i=>95+i*580/Math.max(1,rows.length-1),ty=n=>15+(hi-n)*170/(hi-lo);
 let s='<svg viewBox="0 0 700 223" width="100%" role="img" aria-label="Net proceeds plus side fund compared with the renter fund over holding years. Values in the annual table.">';
 for(let i=0;i<=4;i++){
  const v=lo+(hi-lo)*i/4;
  s+='<line x1="95" x2="675" y1="'+ty(v)+'" y2="'+ty(v)+'" stroke="var(--line)"/><text x="85" y="'+(ty(v)+5)+'" text-anchor="end" fill="var(--muted)" font-size="13">'+usd(v)+'</text>';
 }
 for(const [fn,col,dash] of [[y=>y.sale+y.extra,'var(--accent)',''],[y=>y.stock,'var(--gold)','7 4']]){
  s+='<polyline points="'+rows.map((r,i)=>tx(i)+','+ty(fn(r))).join(' ')+'" fill="none" stroke="'+col+'" stroke-width="3" stroke-dasharray="'+dash+'"/>';
  rows.forEach((r,i)=>{s+='<circle cx="'+tx(i)+'" cy="'+ty(fn(r))+'" r="4" fill="'+col+'"><title>Year '+r.year+' · '+usd(fn(r))+'</title></circle>'});
 }
 rows.forEach((r,i)=>{if(i%Math.ceil(rows.length/8)===0||i===rows.length-1&&rows.length>1&&(i-1)%Math.ceil(rows.length/8)!==0)s+='<text x="'+tx(i)+'" y="210" text-anchor="middle" fill="var(--muted)" font-size="13">Y'+r.year+'</text>'});
 return s+'</svg>'
}
function results(x,buyTab){
 const d=run(x),z=solve(x),exit=d.years.at(-1);
 let out=stats([['Gap per owner',signed(d.gap)],['Entry cash each',usd(d.cash)],['Monthly edge each',signed(d.first)],['Parity price',usd(z.offer)]])+
 '<p class="muted small">A positive gap favors buying at sale. Monthly edge averages year one of ownership, including equivalent rent avoided. Parity price is the purchase limit at the selected fund return with the same dollar costs.</p>'+modelChecks(x,d);
 out+='<div class="panel stack"><div class="between"><h2>Year one · cash and housing</h2><button data-go="compare">Compare metro strategies →</button></div>'+
 stats([['Tenant gross yield',pct(d.tenantYield)],['Effective tenant yield',pct(d.effectiveYield)],['Full potential yield',pct(d.potentialYield)],['Cash-on-cash return',pct(d.coc)],['Property cash / mo each',signed(d.cashFlow)],['Rent saved / mo each',usd(d.savedEach)],['Monthly benefit each',signed(d.first)],['Return incl. rent saved',pct(d.economicReturn)]])+
 '<p class="small muted">Tenant yield counts scheduled rent from leased units. Effective yield deducts vacancy and collection losses. Full potential includes the occupied unit. Cash-on-cash excludes rent saved. The comparison uses standard metro terms.</p></div>';
 if(buyTab){
  const immediate=run({...x,wait:0});
  const later=run({...x,wait:Math.min(x.wait||Math.min(2,x.years-1),x.years-1)});
  out+='<div class="panel stack"><h2>Same exit date, different purchase dates</h2>'+
  ledger(['Choice','Entry price','Cash today¹','Years held','Note','Gap each'],[
   ['Rent throughout','—','—','0','—',usd(0)],['Buy now',usd(immediate.price),usd(immediate.initial),immediate.hold,pct(x.rate),signed(immediate.gap)],
   ...(x.years>1?[['Wait '+(x.years-later.hold)+' yr',usd(later.price),usd(later.initial),later.hold,pct(x.waitRate),signed(later.gap)]]:[])
  ])+'<p class="muted small">¹ Entry capital per owner discounted at the assumed fund return. Both sides rent and invest identically until purchase. Comparing each gap to zero cancels that common starting wealth. The waiting alternative uses two years or the longest available shorter delay if the selected wait is zero. A delay can also change the entry rate.</p></div>';
  out+=section('Compare alternative investment returns',ledger(['Fund return','Renter fund','Owner side fund','Ending gap each'],
    [...new Set([0,4,8,12,x.stock])].sort((a,b)=>a-b).map(stock=>{
     const a=run({...x,stock},true);
     return [pct(stock)+(stock===x.stock?' · chosen':''),usd(a.stock),usd(a.extra),signed(a.gap)]
    }))+'<p class="small muted">Constant annual return scenarios for the selected entry timing. Adjust Fund return to test a different benchmark. Zero represents non-interest-bearing cash. These assumptions are not historical yields.</p>');
 }
 out+='<div class="grid2"><div class="panel stack"><h2>Wealth at exit per owner</h2>'+chart(d)+'<div class="row small"><b style="color:var(--accent)">Solid · sale + owner fund</b><b style="color:var(--gold)">Dashed · renter fund</b></div><p class="muted small">Each point assumes a sale that year. Values apply to a continuing owner. '+saleNote(x,d)+'</p></div>'+
 '<div class="panel stack"><h2>What needs to be true?</h2>'+
 ledger(['Break-even','Threshold'],[['Loan rate',pct(z.rate)],['Monthly rent per unit',usd(z.rent)],['Tenant yield',pct(z.tenantYield)],['Full potential yield',pct(z.yield)],['Annual appreciation',pct(z.hg)],['First nonnegative exit',z.year?'Year '+z.year:'Outside horizon'],['Maximum price today',usd(z.offer)]])+
  '<p class="muted small">Vary one assumption at a time. Appreciation applies only after entry here. A dash means no boundary found in the search range. Yield thresholds use today’s inputs. The first positive year can reverse.</p></div></div>'+
 '<div class="panel stack"><h2>Financing and cash requirements</h2>'+stats([['Total initial loan',usd(d.loan)],['Financed LTV',pct(d.ltv)],['Initial PITI / mo',usd(d.piti)],['Peak monthly deficit each',usd(-d.worst)],['Cash outlay / mo each¹',usd(d.firstExpense-d.firstRent)],['Reserve need each²',usd(d.required)],['Owner side fund each',usd(d.extra)],['Net sale each',usd(d.sale)]])+
 '<p class="small muted">¹ Year-one building expense after collections. A negative amount is a surplus. ² Largest cumulative shortfall versus renting, excluding entry, sale and fund growth. This is an estimate, separate from lender reserves.</p></div>'+
 '<div class="panel stack"><h2>Return measures</h2>'+stats([['Year-one NOI',usd(d.noi)],['Cap rate',pct(d.cap)],['Debt coverage',d.dscr==null?'—':d.dscr.toFixed(2)+'×'],['Rent collected / mo each',usd(d.firstRent)],['IRR (year-end)',pct(d.irr)],['NPV (year-end) each',usd(d.npv)],['Monthly cash flows at fund hurdle, PV each',signed(d.gap/(1+x.stock/100)**x.years)],['Equity multiple',d.multiple==null?'—':d.multiple.toFixed(2)+'×'],['Total return',pct(d.totalReturn)],['Real gap each',signed(d.realGap)],['Renter fund each',usd(d.stock)],['Balance at exit',usd(d.bal)],['Exit equity each',usd(exit.equity)]])+
 '<p class="small muted">NOI, cap and coverage count only collected rent against all building expenses. NPV and annual IRR include owner rent saved. The wealth gap uses monthly fund compounding. NPV and IRR use year-end flows, with sale in the last year. An ambiguous or missing IRR is blank.</p></div>';
 out+=section('Annual wealth per continuing owner',ledger(['Year','Savings','Equity','Sale','Side fund','Renter fund','Gap'],d.years.map(y=>[y.year,usd(y.flow),usd(y.equity),usd(y.sale),usd(y.extra),usd(y.stock),signed(y.gap)])))+
 section('Building cash flows and amortization',ledger(['Year','Market value','Rent in','Rent saved','Tax','Insurance','Repairs','Shared','Management','Debt','Interest','Principal','MIP / PMI','Refi fees','Capex','Rent tax','Sale tax','Balance'],d.years.map(y=>[y.year,...['property','income','saved','tax','insurance','repairs','common','management','debt','interest','principal','mip','fees','capex','rentTax','closingTax','bal'].map(k=>usd(y[k]))])));
 return out
}

const source='<div class="small muted">Sources · <a href="https://answers.hud.gov/FHA/s/article/What-is-the-FHA-Mortgage-Insurance-Premium-structure-for-forward-mortgage-loans" target="_blank" rel="noopener">HUD premiums</a> · <a href="https://www.hud.gov/news/hud-no-25-145" target="_blank" rel="noopener">2026 limits</a> · <a href="https://www.hud.gov/sites/dfiles/OCHCO/documents/40001-hsgh-Update-17.pdf#page=195" target="_blank" rel="noopener">FHA eligibility</a> · <a href="https://www.irs.gov/publications/p527" target="_blank" rel="noopener">IRS rental income</a> · <a href="https://www.irs.gov/publications/p523" target="_blank" rel="noopener">Home sales</a> · <a href="https://www.irs.gov/taxtopics/tc409" target="_blank" rel="noopener">Capital gains</a></div>';
const drafts=new Map(), key='realty.finance.v1.';
function render(root,ctx) {
 const buyTab=ctx.tab==='buy',inv=!!ctx.inv,c=ctx.city,id=c.id+'-'+inv;
 const orig=defaults(c,inv),x=drafts.get(id)||{...orig};
 const fields=arr=>'<div class="fields">'+arr.map(([name,label,min,max,step])=>'<label>'+label+'<input name="'+name+'" type="number" min="'+min+'" max="'+max+'" step="'+(step||'any')+'" required value="'+Number(x[name].toFixed(5))+'"></label>').join('')+'</div>';
 const check=(field,label)=>'<label style="display:flex;align-items:center;gap:7px"><input type="checkbox" name="'+field+'" style="width:auto" '+(x[field]?'checked':'')+'>'+label+'</label>';
 const form='<form class="stack"><div class="panel stack"><div class="between"><h2>'+(inv?'Rent every unit':'Live in one unit')+'</h2><span class="tag">Equal ownership · '+(inv?'Conventional':'Owner financing')+'</span></div>'+
  fields(entry)+'<div class="small muted">¹ Leave at zero to use the market rent for the shared home. Investor housing costs cancel. Unit counts do not rescale the metro building price or quotes. Replace those inputs with actual comparables. Both tabs share the current deal.</div>'+
  (buyTab?fields(delays):'')+
  '<div class="row">'+(!inv?check('fha','FHA mortgage'):'')+check('refi','Try refinance')+check('afterTax','Tax illustration')+'</div></div>'+
  section('Operating costs, turnover and major repairs',fields(setup)+'<p class="small muted">Annual repairs use the larger of the percentage of property value and the dollar floor. Common bills, the floor and major work rise with inflation. The selected investor defaults already include 15% more tax and 25% more insurance. Enter final amounts for this strategy.</p>')+
  section('Debt, partner exit and conversion',fields(terms)+'<p class="small muted">Conversion and buyout years count from purchase. Zero disables each. A conversion adds rent on the last unit and increases tax and insurance by 15% and 25%. A refinance resets the original term at the specified year if the note drops at least one point and LTV is at most 80% for residents or 75% for investors. Available reserves earn zero and return at sale.</p>')+
  (!buyTab?section('Delay the purchase',fields(delays)+'<p class="muted small">Use zero for immediate purchase. A positive wait changes the rate to the delayed note. Both strategies invest identically until purchase.</p>'):'')+
  section('Tax sensitivity · simplified federal assumptions',fields(taxes)+'<p class="small muted">Check Tax illustration above to turn on the after-tax scenario. Annual positive rental income is taxed after allocated operating costs, interest and straight-line building depreciation over 27.5 years. Each eligible owner may exclude gains on the occupied share after two of the last five years. Depreciation gain is taxed separately. Positive fund gains are taxed at exit.</p><p class="small muted">The state overlay adds one rate to federal estimates. Enter the applicable rate after checking local rules. This does not reproduce state conformity, mid-month timing, passive loss carryforwards, dividends, mixed holding periods, nonqualified use, buyout basis changes or individual eligibility. No tax filing estimate is implied.</p>')+
  '<div class="row"><button type="button" data-op="reset">Reset</button><button type="button" data-op="save">Save in browser</button><button type="button" data-op="load">Restore saved</button><button type="button" data-op="clear">Forget saved</button><button type="button" data-op="csv">Annual CSV</button><button type="button" data-op="xlsx">Annual Excel</button><button type="button" data-op="report">Investment report ↗</button></div><div class="small muted" role="status"></div></form>';
 root.innerHTML='<div class="stack">'+form+'<div class="stack" data-finres></div>'+source+'</div>';
 const f=root.querySelector('form'),res=root.querySelector('[data-finres]'),msg=f.querySelector('[role=status]');
 function update(){
  const ok=f.checkValidity()&&f.elements.namedItem('wait').valueAsNumber<f.elements.namedItem('years').valueAsNumber;
  f.querySelectorAll('[data-op=csv],[data-op=xlsx],[data-op=save],[data-op=report]').forEach(b=>b.disabled=!ok);
  if(!ok){res.innerHTML='<div class="notice">Complete all numeric fields within their stated ranges and set wait shorter than the horizon.</div>';return}
  for(const el of f.elements)if(el.name)x[el.name]=el.type==='checkbox'?el.checked:el.valueAsNumber;
  drafts.set(id,x);
  res.innerHTML=(x.afterTax?'<div class="notice">Simplified tax sensitivity. Check exclusions and state treatment before using.</div>':'')+
    (x.wait?'<div class="notice">Delayed entry after '+x.wait+' '+(x.wait===1?'year':'years')+', financed at '+pct(x.waitRate)+'.</div>':'')+results(x,buyTab)
 }
 function reload(y){
  for(const el of f.elements)if(el.name){
   if(el.type==='checkbox')el.checked=y[el.name]===true;
   else el.value=Number.isFinite(y[el.name])?Number(y[el.name].toFixed(5)):orig[el.name]
  }
  update()
 }
 f.onsubmit=e=>e.preventDefault();
 f.oninput=()=>{msg.textContent='';update()};
 f.onclick=e=>{
  const op=e.target.dataset.op;if(!op)return;
  msg.textContent='';
  if(op==='report'){global.Briefing?.choose('finance');ctx.go('report',c.id,inv);return}
  if(op==='reset'){reload(orig);return}
  if(op==='csv'||op==='xlsx'){
   const rows=run(x).years,cols=Object.keys(rows[0]);
   global.Exports.save('cash-flow-'+c.id,[cols,...rows.map(y=>cols.map(k=>+y[k].toFixed(4)))],op==='xlsx');return
  }
  try {
   if(op==='save'){localStorage.setItem(key+id,JSON.stringify(x));msg.textContent='Saved for this city and strategy on this browser profile.'}
   if(op==='clear'){localStorage.removeItem(key+id);msg.textContent='Saved copy removed.'}
   if(op==='load'){
    const y=JSON.parse(localStorage.getItem(key+id)||'null');if(y)reload(y);
    msg.textContent=y?'Restored.':'No saved copy for this city and strategy.'
   }
  }catch{msg.textContent='Local storage unavailable. This session still works.'}
 };
 update();
}
global.Finance={selected:(id,inv)=>drafts.get(id+"-"+!!inv),defaults,run,solve,saleNote,render,pay,mip};
})(typeof window==='undefined'?globalThis:window);

