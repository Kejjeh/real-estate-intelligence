/* Price sensitivity with explicit building costs. No remote reads or saved personal information. */
(function(w){
'use strict';
const work={roof:'Roof & drainage',structure:'Structure & foundation',water:'Plumbing & sewer',wire:'Electrical',hvac:'Heating & cooling',lead:'Lead-safe work',asbestos:'Asbestos review & work',other:'Permits & other work'};
const roofKeys=Object.keys(work);
const scenarios={
 best:{label:'Favorable',cost:.90,wait:-1,cut:0,empty:0,ins:1,tax:1,maint:1,app:3,rise:3,shock:0},
 plan:{label:'Planning',cost:1.15,wait:0,cut:0,empty:0,ins:1,tax:1,maint:1,app:3,rise:3,shock:0},
 flat:{label:'Flat prices',cost:1.15,wait:0,cut:0,empty:0,ins:1,tax:1,maint:1,app:0,rise:3,shock:0},
 severe:{label:'Severe',cost:1.50,wait:3,cut:.1,empty:3,ins:1.25,tax:1.15,maint:1.25,app:-1,rise:0,shock:1}
};
const refs={
 28:['Allegheny school rates','https://apps.alleghenycounty.us/website/millsd.asp?Year=2026'],
 41:['Milwaukee tax rates','https://city.milwaukee.gov/assessor/data/taxrates1984topresent'],
 54:['Rochester tax rates','https://www.cityofrochester.gov/departments/finance-department/tax-rates'],
 35:['Cuyahoga estimator','https://www.cuyahogacounty.gov/fiscal-officer/departments/budget-commission/estimate-your-property-tax/'],
 51:['Buffalo budget','https://www.buffalony.gov/DocumentCenter/View/16455/Budget-Book-26-27-FINAL-Amended']
};
const positive=(n,d)=>Number.isFinite(n)&&n>0?n:d;
const money=n=>Number.isFinite(n)?(Math.round(n)<0?'−':'')+'$'+Math.abs(Math.round(n)).toLocaleString('en-US'):'—';
const esc=v=>String(v??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
const title=inv=>inv?'Rent all':'Share unit 1';
const today=()=>{const a=new Date();return new Date(a.getTime()-a.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function defaults(c,seed={}){
 const a=Number.isFinite(c.p)?Finance.defaults(c,false):Parcels.defaults(c.cbsa,false);
 const b=Number.isFinite(c.p)?Finance.defaults(c,true):Parcels.defaults(c.cbsa,true);
 const p=Math.round(positive(seed?.price,a.p)),r=Math.round(positive(seed?.rent,a.r));
 return {p,units:2,r1:r,r2:r,r3:r,r4:r,equiv:r,v:a.v,rate:a.rate,invest:b.rate,stock:8,
  itax:Math.round(p*b.t/100),tax:Math.round(p*a.t/100),premium:Math.round(a.ins),ipremium:Math.round(b.ins),
  common:Math.round(p*.003/12),maint:Math.round(Math.max(p*.015,3000)),delay:1,shock:15000,
  buy:3,sell:6,limit:0,appraiser:0,allowance:25,
  ...Object.fromEntries(roofKeys.map(k=>[k,0])),other:Math.min(2000000,positive(seed?.work,0))};
}
const scope=x=>roofKeys.reduce((s,k)=>s+x[k],0);
// Full-building cash flows. Fund starts with equal cash and gets the costlier path's monthly shortfall.
function run(x,inv,name='plan',price=x.p,bids=scope(x)){
 const v=scenarios[name],down=inv?.25:.035,rate=(inv?x.invest:x.rate)/1200,base=price*(1-down);
 const debt=base*(inv?1:1.0175),mi=inv?0:base>726200?.0075:.0055;
 const payment=rate?debt*rate/-Math.expm1(-360*Math.log1p(rate)):debt/360;
 const propertyTax=(inv?x.itax:x.tax)*v.tax,premium=(inv?x.ipremium:x.premium)*v.ins;
 const piti=payment+base*mi/12+(propertyTax+premium)/12;
 const hurdle=x.appraiser*(1-Math.max(x.allowance,25)/100);
 const rehab=bids*v.cost,months=Math.max(0,x.delay+v.wait);
 const upfront=price*(down+x.buy/100)+rehab,ret=(1+x.stock/100)**(1/12);
 const gross=Array.from({length:x.units},(_,i)=>x['r'+(i+1)]).slice(inv?0:1).reduce((a,b)=>a+b,0);
 const rent=gross*(1-v.cut)*(1-Math.min(100,x.v+v.empty)/100);
 const avoided=inv?0:x.equiv*(1-v.cut);
 let balance=debt,fund=upfront,ownerFund=0,cash=0,saved=0,draw=0,peak=0,carry=0;
 for(let m=0;m<120;m++){
  const year=Math.floor(m/12),start=m>=months,up=1.03**year,growth=(1+v.rise/100)**year;
  const tax=propertyTax*up,ins=premium*1.04**year,maintenance=x.maint*v.maint*up;
  const costs=(tax+ins+maintenance)/12+x.common*up;
  const mortgageIns=inv?0:balance/1.0175*mi/12;
  const expenses=costs+payment+mortgageIns+(m===23?v.shock*x.shock:0);
  const flow=(start?rent*growth:0)-expenses,benefit=start?avoided*growth:0;
  balance=balance*(1+rate)-payment;
  if(!start)carry+=expenses;
  if(!year){cash+=flow;saved+=benefit}
  draw+=flow;peak=Math.max(peak,-draw);
  const edge=flow+benefit;
  fund=fund*ret+Math.max(0,-edge);ownerFund=ownerFund*ret+Math.max(0,edge)
 }
 const sale=price*(1+v.app/100)**10*(1-x.sell/100)-balance,gap=(sale+ownerFund-fund)/2;
 return {gap,cash:cash/24,saved:saved/24,edge:(cash+saved)/24,upfront:upfront/2,peak:peak/2,
  months,carry:carry/2,base,piti,hurdle,sale:sale/2,ownerFund:ownerFund/2,fund:fund/2,balance,rehab,
  taxable:propertyTax,premium,tenantYield:1200*gross/price};
}
function analyze(x,inv,name='plan'){
 const v=scenarios[name],a=run(x,inv,name),ok=p=>run(x,inv,name,p).gap>=0;
 // Positive debt service and 4%+ stock vs 3% maximum HPA make the gap decrease over this range.
 let lo=1000,hi=1e8,ceiling=null;
 if(ok(lo)&&!ok(hi)){
  while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(ok(mid))lo=mid;else hi=mid}
  ceiling=lo;
 }
 const slack=2*a.gap/(1+x.stock/100)**10;
 const cap=scope(x)+slack/v.cost;
 // Solve on leased rent only. The value of the equivalent home stays unchanged.
 const unitGap=r=>run({...x,r1:r,r2:r,r3:r,r4:r},inv,name).gap;
 const intercept=unitGap(0),slope=unitGap(1)-intercept;
 const rent=intercept>=0?0:slope>1e-8?Math.ceil(-intercept/slope):null;
 return {...a,ceiling,rent,maxWork:cap>=0?Math.floor(cap):null};
}
function gates(x,inv,checks={},asof=today()){
 const issues=[];
 const elapsed=(Date.parse(asof)-Date.parse(checks.date))/86400000;
 if(!Number.isFinite(elapsed)||elapsed<0||elapsed>90)issues.push('evidence date within 90 days');
 for(const [k,t] of Object.entries({rent:'unit rents and use',bids:'inspection and repair bids',fin:'loan and occupancy terms',contract:'co-ownership agreement and exit plan'}))if(!checks[k])issues.push(t);
 if(!checks[inv?'investor':'resident'])issues.push('tax and insurance documents for this use');
 if(!(inv?x.itax&&x.ipremium:x.tax&&x.premium))issues.push('positive tax and premium figures');
 if(!inv){
  if(!x.limit)issues.push('county FHA limit');
  else if(x.p*.965>x.limit)issues.push('base loan exceeds entered limit');
  if(x.units>2){
   if(!x.appraiser)issues.push('appraiser rent for all units');
   else{const a=run(x,false);if(a.piti>a.hurdle)issues.push('three- or four-unit rent test falls short')}
  }
 }
 return issues
}
const drafts=new Map();
function render(root,ctx){
 const {city:c,inv}=ctx,market=c.cbsa,key=String(market);
 if(ctx.seed||!drafts.has(key))drafts.set(key,{x:defaults(c,ctx.seed),checks:{},seed:ctx.seed});
 let draft=drafts.get(key);
 const field=(k,label,min=0,max=1e7,step='any')=>`<label>${label}<input type="number" data-dg="${k}" required min="${min}" max="${max}" step="${step}" value="${draft.x[k]}"></label>`;
 const check=(k,label)=>`<label><input type="checkbox" data-check="${k}" ${draft.checks[k]?'checked':''}> ${label}</label>`;
 const line=(a,b)=>`<div class="dg-line"><span>${a}</span><strong>${b}</strong></div>`;
 const ref=w.BuildingCostGuide?null:refs[c.id];
 const q=k=>root.querySelector('#dg-'+k);
 function mount(){
  root.innerHTML=`<div class="dg stack">
    <section class="panel dg-hero">
     <div class="between"><div><div class="eyebrow">${esc(c.n)} · Ten years · Two equal owners</div><h2>What could change the decision?</h2></div><div class="row"><button id="dg-skip">See both strategies</button><button id="dg-clear">Reset to market</button></div></div>
     <p>Start with a building, then test the cash needed and the downside against renting and investing. Figures are illustrative. No calculation establishes market value, approval or affordability.</p>
     <p class="small">${draft.seed?'Imported screen · '+esc(draft.seed.area)+' · '+esc(draft.seed.source)+'. Check each rent and the asking price independently.':'Starting point · '+(Number.isFinite(c.p)?'53-market study':'Local prices model')+'. Metro proxies can differ sharply from a building.'} Edits stay in this tab until reload. A new imported screen replaces this market’s draft.</p>
    </section>
    <div class="dg-layout">
    <section class="panel stack">
     <div class="between"><h3>Building inputs</h3><small>Whole property · USD</small></div>
     <div class="dg-fields">${field('p','Asking price',1000,1e8)+field('units','Legal units',2,4,1)}</div>
     <div class="dg-fields">${[1,2,3,4].map(i=>field('r'+i,'Unit '+i+' rent / mo',0,500000)).join('')}</div>
     <div class="dg-fields">${field('equiv','Equivalent home / mo',0,500000)+field('v','Vacancy (%)',0,100)}</div>
     <small>Live-in owners share unit 1 and avoid the cost of an equivalent home. Only rent from leased units counts as cash. Use contract rent and include owner-paid utilities under shared bills.</small>
     <details open><summary>Work & downtime · <span id="dg-bid"></span></summary>
      <p class="small">Enter contractor bids including permits, labor and materials. Zero means no allowance. Never infer condition from age. Assess <a href="https://www.epa.gov/lead/renovation-repair-and-painting-rrp-program-consumers">lead hazards</a> in pre-1978 homes and consult an <a href="https://www.epa.gov/asbestos/protect-your-family-exposures-asbestos">asbestos professional</a> for suspect materials.</p>
      <div class="dg-fields">${roofKeys.map(k=>field(k,work[k])).join('')+field('delay','All units offline (mo)',0,24,1)+field('shock','Extra failure in year 2')}</div>
     </details>
     <details open><summary>Operating costs</summary>
      <p class="small">Replace estimates with post-transfer annual bills and quotes for each use. Include all local levies, landlord coverage and flood or wind premiums where applicable. Check deductibles and exclusions. ${ref?`<a href="${ref[1]}">${ref[0]}</a> · check the exact jurisdiction.`:''}</p>
      <div class="dg-fields">${field('tax','Live-in tax / yr')+field('premium','Live-in insurance / yr')+field('itax','Rental tax / yr')+field('ipremium','Rental insurance / yr')+field('maint','Recurring upkeep / yr')+field('common','Shared bills / mo')}</div>
      <small>Costs stay fixed in dollars as you edit price and scope. Re-enter property estimates for each ask. Upkeep is modeled as spending, including recurring replacements. Exclude items already in the work budget.</small>
     </details>
     ${w.BuildingCostGuide?.html(c.id)||''}
     <details><summary>Financing & benchmark</summary>
      <p class="small">Use current written <a href="https://www.consumerfinance.gov/ask-cfpb/what-is-a-loan-estimate-en-1995/">loan estimates</a>. Include points and lender fees in buying costs. Confirm co-borrower occupancy, condition, reserve requirements and unit count with the lender.</p>
      <div class="dg-fields">${field('rate','FHA note rate (%)',0,30)+field('invest','Investor rate (%)',0,30)+field('buy','Buying costs (%)',0,20)+field('sell','Selling costs (%)',0,20)+field('stock','Fund return (%)',4,20)+field('limit','FHA base loan cap',0,1e8)+field('appraiser','Appraised all-unit rent / mo',0,2e6)+field('allowance','Appraiser loss allowance (%)',0,100)}</div>
      <p class="small">Find the <a href="https://entp.hud.gov/idapp/html/hicostlook.cfm">HUD limit</a> for the county, unit count and loan year. For 3–4 units, enter the appraiser’s monthly rent total including the occupied unit and the vacancy and maintenance allowance. Zero cap or appraised rent marks missing evidence.</p>
     </details>
     <details><summary>Evidence reviewed</summary>
     <div class="dg-checks"><p>Confirm only documented items. Edits clear confirmations. Use the oldest supporting document date. The 90-day review window is a screening choice.</p>
     <label>Evidence date<input type="date" id="dg-date" max="${today()}" value="${draft.checks.date||''}"></label>
     ${check('rent','Verified legal use, leases and comparable rents')+check('bids','Inspection, hazards and written bids reviewed')+check('fin','Both lenders reviewed financing and occupancy')+check('contract','Owners reviewed responsibilities, reserves and exit terms')+check('resident','Live-in tax estimate and insurance quote')+check('investor','Rental tax estimate and insurance quote')}
     </div></details>
    </section>
    <div class="stack">
     <div id="dg-results" tabindex="-1" class="stack"></div>
     <details class="panel"><summary>Model assumptions and omissions</summary>
     <p>Ten years, two equal owners, nominal pre-income-tax dollars, self-management, 30-year fixed debt, no refinance. FHA assumes 3.5% down and finances a 1.75% premium. Monthly mortgage insurance approximates 0.55% annually on remaining base principal, or 0.75% above a $726,200 starting base loan. Rental assumes 25% down without mortgage insurance.</p>
     <p>Tax, maintenance and shared costs rise 3% yearly. Insurance rises 4%. Rent, housing savings and resale prices grow 3% except where specified. Fund returns include distributions. Both sides start with identical cash, then invest monthly savings. Sale proceeds repay debt. No added resale credit for repairs.</p>
     <p>All units are unavailable during work. No tenant income or saved housing cost accrues then. Displacement premiums, loan qualification, tax effects on investment returns, legal disputes, special assessments, extra escrow deposits and owner labor are omitted. Check reserve needs separately. Real losses can exceed these cases. Severe rent thresholds use the required pre-shock average per leased unit with equivalent housing held fixed. A dash indicates no solution. The work limit holds downtime fixed.</p>
     <p><a href="https://www.hud.gov/sites/default/files/Housing/documents/40001-hsgh-Update-18.pdf">HUD Handbook 4000.1</a> · <a href="https://www.hud.gov/sites/dfiles/OCHCO/documents/2023-05hsgml.pdf">Premium schedule</a> · <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/diligence.md">Calculation guide</a></p></details>
    </div></div></div>`;
  for(const el of root.querySelectorAll('[data-dg]'))el.oninput=()=>{
   for(const ck of root.querySelectorAll('[data-check]'))ck.checked=false;
   q('date').value='';draft.checks={};refresh()
  };
  for(const el of root.querySelectorAll('[data-check],#dg-date'))el.onchange=()=>refresh();
  q('skip').onclick=()=>{q('results').focus();q('results').scrollIntoView({block:'start'})};
  q('clear').onclick=()=>{draft={x:defaults(c),checks:{}};drafts.set(key,draft);mount()};
  refresh()
 }


 function refresh(){
  const x={...draft.x},n=Number(root.querySelector('[data-dg="units"]').value);
  let valid=true;
  for(const el of root.querySelectorAll('[data-dg]')){
   const key=el.dataset.dg;
   el.disabled=/^r\d$/.test(key)&&Number(key[1])>n;
   el.parentElement.hidden=el.disabled;
   if(!el.disabled){
    if(!el.validity.valid)valid=false;
    else x[key]=el.valueAsNumber
   }
  }
  q('bid').textContent=valid?money(scope(x)):'Incomplete';
  if(!valid){q('results').innerHTML='<p class="notice" role="status">Results withheld. Complete every visible number and correct any highlighted fields.</p>';return}
  draft.x=x;
  for(const ck of root.querySelectorAll('[data-check]'))draft.checks[ck.dataset.check]=ck.checked;
  draft.checks.date=q('date').value;
  const overview=[!!inv,!inv].map(k=>{
   const results=Object.keys(scenarios).map(t=>analyze(x,k,t));
   const [,p,,s]=results,flags=gates(x,k,draft.checks);
   return {k,p,s,flags,results}
  });
  const limits=overview.map(({k,p,s,flags,results})=>{
   const margin=s.ceiling==null?null:s.ceiling-x.p;
   const delta=margin==null?'No crossing in range':margin<0?'Ask exceeds severe parity by '+money(-margin):'Ask is '+money(margin)+' below severe parity';
   return `<section class="panel stack">
    <div class="between"><h3>${title(k)}</h3><span class="tag">${k?'25% down':'3.5% down · FHA'}</span></div>
    <div class="dg-pair"><div><small>Planning gap / owner</small><strong class="${p.gap<0?'neg':''}">${money(p.gap)}</strong></div><div><small>Severe gap / owner</small><strong class="${s.gap<0?'neg':''}">${money(s.gap)}</strong></div></div>
    <div class="notice"><b>${flags.length?'Review incomplete':'Checks recorded by you'}</b><br>${flags.length?'Review '+flags.join(' · ')+'.':'Still subject to independent inspection and lender approval.'} ${s.gap<0?'The severe case trails the fund.':''}</div>
    ${!k&&x.units>2?`<p>Indicative FHA rent test · first-month payment with insurance and tax ${money(p.piti)} vs adjusted rent ${x.appraiser?money(p.hurdle):'unavailable'}. Lender review is required.</p>`:''}
    <div class="table-wrap" role="region" aria-label="${title(k)} scenario comparison" tabindex="0"><table>
    <thead><tr><th>Case</th><th>Work</th><th>Gap each</th><th>Price at parity</th></tr></thead>
    <tbody>${results.map((r,i)=>`<tr><td>${Object.values(scenarios)[i].label}</td><td>${money(r.rehab)}</td><td class="${r.gap<0?'neg':''}">${money(r.gap)}</td><td>${money(r.ceiling)}</td></tr>`).join('')}</tbody></table></div>
    <div><b>${delta}.</b> <span class="small">${s.maxWork==null?'Even zero initial work falls short in the severe case.':'Severe repair bid limit at this ask · '+money(s.maxWork)+' before overrun.'}</span></div>
    <div>${line('Severe rent threshold per unit',money(s.rent))+line('Planning cash at purchase each',money(p.upfront))+line('Year 1 monthly cash each',money(p.cash))+line('Year 1 monthly housing savings each',money(p.saved))+line('Year 1 monthly edge each',money(p.edge))+line('Severe extra cash per owner¹',money(s.peak))}</div>
    <details><summary>Reconcile the planning case</summary>
     <div>${line('Tax / year',money(p.taxable))+line('Insurance / year',money(p.premium))+line('Time offline',p.months+' months')+line('Carrying costs while offline each',money(p.carry))+line('Payoff at sale · whole loan',money(p.balance))+line('Net sale proceeds each',money(p.sale))+line('Plus invested owner savings each',money(p.ownerFund))+line('Less renter portfolio each',money(p.fund))+line('Ending difference each',money(p.gap))}</div>
    </details></section>`
  }).join('');
  q('results').innerHTML=`<section class="panel stack"><div class="eyebrow">Illustrations · assumption sensitivity</div>
   <p>Gap is the per-owner difference after sale versus the fund. Price at parity solves for zero gap holding quotes fixed. Figures are mechanical thresholds, before financing and property checks. A dash means no crossing between $1,000 and $100 million.</p>
   ${scope(x)===0?'<div class="notice"><b>No initial work entered.</b> A percentage overrun on zero adds nothing. Test a written scope before drawing conclusions.</div>':''}
   <details><summary>How the four cases differ</summary>
    <p>Judgment scenarios without assigned odds. Favorable uses 90% of bids with one fewer offline month, minimum zero. Planning adds 15% to bids. Flat prices keeps planning terms and sets appreciation to zero.</p>
    <p>Severe adds 50% to bids, three extra offline months and the entered shock at month 24. It cuts rents and housing savings by 10%, assumes zero rent growth, adds three vacancy points, increases upkeep and insurance 25% and tax 15%, and assumes annual property losses of 1%.</p></details></section>
   ${limits}
   <small>¹ Peak cumulative property cash shortfall over 120 months, above purchase cash and initial work. Excludes avoided rent. It assumes interim positive cash is available and does not measure your personal budget or lender reserves.</small>`;
 }
 mount()
}
w.Diligence={render,defaults,run,analyze,gates,scenarios};
})(typeof window==='undefined'?globalThis:window);

