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
 const p=positive(seed?.price,Math.round(a.p)),r=positive(seed?.rent,Math.round(a.r));
 return {p,units:2,r1:r,r2:r,r3:r,r4:r,equiv:r,v:a.v,rate:a.rate,invest:b.rate,stock:8,
  itax:Math.round(p*b.t/100),tax:Math.round(p*a.t/100),premium:Math.round(a.ins),ipremium:Math.round(b.ins),
  common:Math.round(p*.003/12),maint:Math.round(Math.max(p*.015,3000)),delay:1,shock:15000,
  management:0,replacement:0,replaceMonth:60,buy:3,sell:6,limit:0,appraiser:0,allowance:25,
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
 let worst=0,worstMonth=0,peakMonth=0,early=0,earlyGap=0,exitNeed=0,fees=0;
 let balance=debt,fund=upfront,ownerFund=0,cash=0,saved=0,draw=0,peak=0,carry=0;
 for(let m=0;m<120;m++){
  const year=Math.floor(m/12),start=m>=months,up=1.03**year,growth=(1+v.rise/100)**year;
  const tax=propertyTax*up,ins=premium*1.04**year,maintenance=x.maint*v.maint*up;
  const costs=(tax+ins+maintenance)/12+x.common*up;
  const mortgageIns=inv?0:balance/1.0175*mi/12;
  const collected=start?rent*growth:0,fee=collected*(x.management??0)/100;
  const replacement=m+1===x.replaceMonth?x.replacement:0;
  const expenses=costs+payment+mortgageIns+(m===23?v.shock*x.shock:0)+replacement+fee;
  const flow=collected-expenses,benefit=start?avoided*growth:0;
  if(-flow>worst){worst=-flow;worstMonth=m+1}
  if(!year)fees+=fee;
  balance=balance*(1+rate)-payment;
  if(!start)carry+=expenses;
  if(!year){cash+=flow;saved+=benefit}
  draw+=flow;
  if(-draw>peak){peak=-draw;peakMonth=m+1}
  const edge=flow+benefit;
  fund=fund*ret+Math.max(0,-edge);ownerFund=ownerFund*ret+Math.max(0,edge);
  if(m===23){
   early=price*(1+v.app/100)**2*(1-x.sell/100)-balance;
   earlyGap=early+ownerFund-fund;
   exitNeed=Math.max(peak,-draw-early)
  }
 }
 const sale=price*(1+v.app/100)**10*(1-x.sell/100)-balance,gap=(sale+ownerFund-fund)/2;
 return {gap,cash:cash/24,saved:saved/24,edge:(cash+saved)/24,upfront:upfront/2,peak:peak/2,
  peakMonth,worst:worst/2,worstMonth,fees:fees/2,early:early/2,earlyGap:earlyGap/2,exitNeed:exitNeed/2,
  totalNeed:(upfront+Math.max(peak,-draw-sale))/2,months,carry:carry/2,base,piti,hurdle,sale:sale/2,ownerFund:ownerFund/2,fund:fund/2,balance,rehab,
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
 if(!x.maint)issues.push('recurring maintenance allowance');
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
function bills(parts){
 if(parts.length!==7||!parts.every(v=>Number.isFinite(v)&&v>=0&&v<=1e7))return null;
 const [local,county,school,other,credits,policy,riders]=parts;
 const tax=Math.round((local+county+school+other-credits)*100)/100;
 const premium=Math.round((policy+riders)*100)/100;
 return tax>0&&tax<=1e7&&policy>0&&premium<=1e7?{tax,premium}:null
}
const drafts=new Map();
function render(root,ctx){
 const {city:c,inv}=ctx,market=c.cbsa,key=String(market);
 if(!drafts.has(key))drafts.set(key,{list:[],active:0});
 const cases=drafts.get(key);
 function addCase(item){
  cases.active=cases.list.length;item.code||='Case-'+(cases.active+1);cases.list.push(item);
 }
 if(ctx.seed||!cases.list.length)addCase({x:[28,35,41,51,54].includes(c.id)&&ctx.seed?.field?{...ctx.seed.field}:defaults(c,ctx.seed),checks:{},seed:ctx.seed});
 let draft=cases.list[cases.active],tx;
 const field=(k,label,min=0,max=1e7,step='any')=>`<label>${label}<input type="number" data-dg="${k}" required min="${min}" max="${max}" step="${step}" value="${draft.x[k]}"></label>`;
 const check=(k,label)=>`<label><input type="checkbox" data-check="${k}" ${draft.checks[k]?'checked':''}> ${label}</label>`;
 const line=(a,b)=>`<div class="dg-line"><span>${a}</span><strong>${b}</strong></div>`;
 const ref=w.BuildingCostGuide?null:refs[c.id];
 const q=k=>root.querySelector('#dg-'+k);
 function mount(){
  root.innerHTML=`<div class="dg stack">
    <section class="panel dg-hero">
     <div class="between"><div><div class="eyebrow">${esc(c.n)} · Ten years · Two equal owners</div><h2>What could change the decision?</h2></div><div class="row"><button id="dg-skip">See both strategies</button><button id="dg-clear">New market case</button></div></div>
     <p>Start with a building, then test cash needs and a forced sale against renting and investing. Figures are illustrative. No calculation establishes market value, approval or affordability.</p>
     <p class="small">${draft.seed?'Imported screen · '+esc(draft.seed.area)+' · '+esc(draft.seed.source)+'. Check each rent and the asking price independently.':'Starting point · '+(Number.isFinite(c.p)?'53-market study':'Local prices model')+'. Metro proxies can differ sharply from a building.'} Edits stay in this tab until reload. Each imported screen opens a separate case in this market.</p>
    </section>
    <section class="panel stack">
    <div class="dg-fields">
    <label>Cases in this market<select id="dg-cases">${cases.list.map((item,i)=>`<option value="${i}" ${cases.active===i?'selected':''}>${i+1} · ${esc(item.code)} · ${esc(item.seed?.area||'Market inputs')}</option>`).join('')}</select></label>
    <label>Private case code<input id="dg-code" maxlength="24" autocomplete="off" value="${esc(draft.code)}"></label>
    <label>Resume private JSON<input type="file" accept=".json,application/json" id="dg-restore"></label></div>
    <div class="row"><button type="button" id="dg-download">Download this case</button><small>Use a code without names. Downloads contain recorded figures and history. Keep them private. Restore adds a copy and clears confirmations.</small></div>
    <p role="status" id="dg-info"></p>
    </section>
    <section class="panel stack" id="dg-queue"></section>
    <details class="panel" id="dg-transaction"></details>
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
      <div class="dg-fields">${field('tax','Live-in tax / yr')+field('premium','Live-in insurance / yr')+field('itax','Rental tax / yr')+field('ipremium','Rental insurance / yr')+field('maint','Recurring upkeep / yr')+field('common','Shared bills / mo')+field('management','Management (% of collected rent)',0,50)+field('replacement','Scheduled replacement ($)')+field('replaceMonth','Month due (1–120)',1,120,1)}</div>
      <small>Costs stay fixed in dollars as you edit price and scope. Re-enter property estimates for each ask. Upkeep is spending. Enter a separate future bill in nominal dollars for the month due. Keep it out of recurring upkeep, initial work and the severe shock. Management applies only to rent collected. Zero assumes self-management.</small>
     </details>
     <details id="dg-bills"><summary>Reconcile annual tax bills and insurance</summary>
      <p class="small">Use annual, post-transfer dollar estimates for one occupancy at a time. Include a combined bill only once. Enter zero for amounts included elsewhere or confirmed inapplicable. Leave unknowns blank. Keep deductibles and one-time charges separate.</p>
      <label>Apply to<select id="dg-for"><option value="owner">Live in one</option><option value="rental" ${inv?'selected':''}>Rent all</option></select></label>
      <div class="dg-fields">${['City or town','County','School','Other annual levies','Credits to subtract','Primary policy','Extra policies and riders'].map((label,i)=>`<label>${label}<input data-bill="${i}" type="number" min="0" max="10000000" step="0.01" autocomplete="off" placeholder="Unknown"></label>`).join('')}</div>
      <p id="dg-totals" role="status"></p><button id="dg-apply" type="button" disabled>Apply these annual totals</button>
      <p class="small">Applying replaces this strategy’s two amounts and clears prior confirmations. The worksheet clears when switching uses. The evidence checklist is separate.</p>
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
     <p>Ten years, two equal owners, nominal pre-income-tax dollars, 30-year fixed debt, no refinance. FHA assumes 3.5% down and finances a 1.75% premium. Monthly mortgage insurance approximates 0.55% annually on remaining base principal, or 0.75% above a $726,200 starting base loan. Rental assumes 25% down without mortgage insurance.</p>
     <p>Tax, maintenance and shared costs rise 3% yearly. Insurance rises 4%. Rent, housing savings and resale prices grow 3% except where specified. Fund returns include distributions. Both sides start with identical cash, then invest monthly savings. Sale proceeds repay debt. No added resale credit for repairs.</p>
     <p>All units are unavailable during work. No tenant income or saved housing cost accrues then. Displacement premiums, loan qualification, tax effects on investment returns, legal disputes, special assessments, extra escrow deposits and owner labor are omitted. Check reserve needs separately. Real losses can exceed these cases. Severe rent thresholds use the required pre-shock average per leased unit with equivalent housing held fixed. A dash indicates no solution. The work limit holds downtime fixed.</p>
     <p><a href="https://www.hud.gov/sites/default/files/Housing/documents/40001-hsgh-Update-18.pdf">HUD Handbook 4000.1</a> · <a href="https://www.hud.gov/sites/dfiles/OCHCO/documents/2023-05hsgml.pdf">Premium schedule</a> · <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/diligence.md">Calculation guide</a></p></details>
    </div></div></div>`;
  draft.marketCode=key;draft.market=c.n;draft.marketId=c.id;
  tx=Transaction.attach(q('transaction'),draft,inv,today,refresh);
  for(const el of root.querySelectorAll('[data-dg]'))el.oninput=()=>{
   Transaction.invalidate(draft,el.dataset.dg);tx.clear();
   for(const ck of root.querySelectorAll('[data-check]'))ck.checked=false;
   q('date').value='';draft.checks={};refresh()
  };
  for(const el of root.querySelectorAll('[data-check],#dg-date'))el.onchange=()=>refresh();
  const parts=[...root.querySelectorAll('[data-bill]')];
  function recalc(){
   const out=bills(parts.map(el=>el.validity.valid?el.valueAsNumber:NaN));
   q('apply').disabled=!out;
   q('totals').textContent=out?'Annual tax '+money(out.tax)+' · insurance '+money(out.premium)+' (display rounded)':'Fill in all seven amounts. Net tax and the primary premium must be positive.';
   return out
  }
  for(const el of parts)el.oninput=recalc;
  q('for').onchange=()=>{for(const el of parts)el.value='';recalc()};
  q('apply').onclick=()=>{
   const out=recalc();if(!out)return;
   const prefix=q('for').value==='rental'?'i':'';
   for(const k of ['tax','premium']){
    Transaction.invalidate(draft,prefix+k);
    root.querySelector('[data-dg="'+prefix+k+'"]').value=out[k]
   }
   root.querySelector('[data-dg="'+prefix+'tax"]').oninput();
   q('totals').textContent+=' · Applied to '+(prefix?'rental':'live-in')+' inputs.'
  };
  recalc();
  q('skip').onclick=()=>{q('results').focus();q('results').scrollIntoView({block:'start'})};
  q('clear').onclick=()=>{draft={x:defaults(c),checks:{}};addCase(draft);mount()};
  q('cases').onchange=()=>{cases.active=+q('cases').value;draft=cases.list[cases.active];mount()};
  q('code').oninput=()=>{
   const value=q('code').value;
   if(!/^[a-z0-9_-]{1,24}$/i.test(value)){q('info').textContent='Use letters, digits, underscores or hyphens. Previous code retained.';return}
   draft.code=value;q('info').textContent='';
   q('cases').selectedOptions[0].textContent=(cases.active+1)+' · '+value+' · '+(draft.seed?.area||'Market inputs')
  };
  q('download').onclick=()=>root.querySelector('[data-tx="save"]').click();
  q('restore').onchange=async ev=>{
   const file=ev.target.files[0];if(!file)return;
   try{
    if(file.size>4000000)throw Error('File too large. Choose an export under 4 MB.');
    const data=JSON.parse(await file.text());
    if(!ev.target.isConnected)return;
    const copy=Transaction.restore(data,key,defaults(c),c.n);
    for(const input of root.querySelectorAll('[data-dg]')){
     const check=input.cloneNode();check.disabled=false;
     for(const source of [copy.x,copy.base]){
      check.value=source[input.dataset.dg];
      if(!check.validity.valid)throw Error('A restored amount is outside the allowed range.')
     }
    }
    draft=copy;addCase(copy);mount();q('info').textContent='Restored separately. Recheck each original document before relying on these figures.'
   }catch(err){if(ev.target.isConnected){q('info').textContent=err instanceof SyntaxError?'Invalid JSON file.':err.message;ev.target.value=''}}
  };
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
  q('download').disabled=!valid;
  if(!valid){tx.update(false);q('results').innerHTML='<p class="notice" role="status">Results withheld. Complete every visible number and correct any highlighted fields.</p>';return}
  draft.x=x;tx.update(true);
  for(const ck of root.querySelectorAll('[data-check]'))draft.checks[ck.dataset.check]=ck.checked;
  draft.checks.date=q('date').value;
  const overview=[!!inv,!inv].map(k=>{
   const results=Object.keys(scenarios).map(t=>analyze(x,k,t));
   const [,p,,s]=results,flags=gates(x,k,draft.checks);
   const pending=Transaction.missing(draft,k,today());
   if(pending.length)flags.push(pending.length+' input reviews outstanding in Transaction evidence');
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
    <details open class="dg-cash"><summary>Severe cash needs per owner</summary>
     <div>${line('Purchase and initial work',money(s.upfront))+line('Largest monthly deficit'+(s.worstMonth?' · month '+s.worstMonth:''),money(s.worst))+line('Peak operating shortfall¹'+(s.peakMonth?' · month '+s.peakMonth:''),money(s.peak))+line('Net sale at year 10',money(s.sale))+line('Total funding through sale¹',money(s.totalNeed))}</div>
     <p class="small">Total funding includes purchase, work and the largest cumulative cash deficit, including any shortfall at sale. The monthly deficit is already reflected in that path. Keep personal emergency savings separate. <a href="https://www.consumerfinance.gov/owning-a-home/prepare/figure-out-how-much-you-want-to-spend/">Budget guide ↗</a></p>
     <div class="eyebrow">If forced to sell after 24 months</div>
     <div>${line('Net proceeds after payoff',money(s.early))+line('Total funding through early sale¹',money(s.upfront+s.exitNeed))+line('Year 2 difference vs fund',money(s.earlyGap))}</div>
     <p class="small">${s.early<0?'Negative proceeds mean a cash shortfall at closing. ':''}This alternate exit includes the month 24 shock. Do not add the two exit paths or add a wealth gap to cash needs. Each assumes both partners contribute equally.</p>
    </details>
    <div class="table-wrap" role="region" aria-label="${title(k)} scenario comparison" tabindex="0"><table>
    <thead><tr><th>Case</th><th>Work</th><th>Gap each</th><th>Price at parity</th></tr></thead>
    <tbody>${results.map((r,i)=>`<tr><td>${Object.values(scenarios)[i].label}</td><td>${money(r.rehab)}</td><td class="${r.gap<0?'neg':''}">${money(r.gap)}</td><td>${money(r.ceiling)}</td></tr>`).join('')}</tbody></table></div>
    <div><b>${delta}.</b> <span class="small">${s.maxWork==null?'Even zero initial work falls short in the severe case.':'Severe repair bid limit at this ask · '+money(s.maxWork)+' before overrun.'}</span></div>
    <div>${line('Severe rent threshold per unit',money(s.rent))+line('Planning cash at purchase each',money(p.upfront))+line('Year 1 monthly cash each',money(p.cash))+line('Year 1 monthly housing savings each',money(p.saved))+line('Year 1 monthly edge each',money(p.edge))}</div>
    <details><summary>Reconcile the planning case</summary>
     <div>${line('Tax / year',money(p.taxable))+line('Insurance / year',money(p.premium))+line('First-year management each',money(p.fees))+line('Time offline',p.months+' months')+line('Carrying costs while offline each',money(p.carry))+line('Payoff at sale · whole loan',money(p.balance))+line('Net sale proceeds each',money(p.sale))+line('Plus invested owner savings each',money(p.ownerFund))+line('Less renter portfolio each',money(p.fund))+line('Ending difference each',money(p.gap))}</div>
    </details></section>`
  }).join('');
  q('results').innerHTML=`<section class="panel stack"><div class="eyebrow">Illustrations · assumption sensitivity</div>
   <p>Gap is the per-owner difference after sale versus the fund. Price at parity solves for zero gap holding quotes fixed. Figures are mechanical thresholds, before financing and property checks. A dash means no crossing between $1,000 and $100 million.</p>
   ${scope(x)===0?'<div class="notice"><b>No initial work entered.</b> A percentage overrun on zero adds nothing. Test a written scope before drawing conclusions.</div>':''}
   <details><summary>How the four cases differ</summary>
    <p>Judgment scenarios without assigned odds. Favorable uses 90% of bids with one fewer offline month, minimum zero. Planning adds 15% to bids. Flat prices keeps planning terms and sets appreciation to zero.</p>
    <p>Severe adds 50% to bids, three extra offline months and the entered shock at month 24. It cuts rents and housing savings by 10%, assumes zero rent growth, adds three vacancy points, increases upkeep and insurance 25% and tax 15%, and assumes annual property losses of 1%.</p></details></section>
   ${limits}
   <small>¹ Model assumes interim property surpluses stay available. Housing savings cannot pay the mortgage. Personal living costs, extra reserves and a partner missing payments are outside this cash test. These are scenarios, not maximum possible losses.</small>`;
 }
 mount()
}
w.Diligence={bills,render,defaults,run,analyze,gates,scenarios};
})(typeof window==='undefined'?globalThis:window);

