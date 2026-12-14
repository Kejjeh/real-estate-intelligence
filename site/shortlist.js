/* Public sales leads. Amounts are observations or scenarios, never attestations. */
(function(w){
'use strict';
const listings=[
{"id":28,"key":"0095M00015000000","name":"53 Carrick Ave","ask":150000,"beds":[3,1],"history":2174,"taxYear":2026,"rents":[1300,900],"status":"Upper advertised vacant","note":"Verify which floor has three bedrooms. The model puts the owners in the three-bedroom unit. The advertised rent schedule covers both apartments even though one is described as vacant. The county flags the prior sale for time on market.","url":"https://www.redfin.com/PA/Pittsburgh/53-Carrick-Ave-15210/home/73510943"},
{"id":28,"key":"0013A00006000000","name":"1511 Saint Patrick St","ask":235000,"beds":[3,3],"history":2245,"taxYear":2026,"rents":[1445,1100],"status":"Both advertised occupied","note":"Check staggered lease expirations and the floor plan. Unit 1 is the higher advertised rent, so the model leaves the smaller rent for collection. Obtain proof of permitted bedrooms and measured living area.","url":"https://www.redfin.com/PA/Pittsburgh/1511-Saint-Patrick-St-15210/home/74491059"},
{"id":28,"key":"0013P00003000000","name":"2112 Abel St","ask":130000,"beds":[3,2],"history":783,"taxYear":2026,"rents":null,"status":"Use conflict","note":"Single-family assessment conflicts with the two-unit advertisement. Withhold both strategies pending a written zoning and occupancy determination. Verify unit numbering against the leases.","hold":"block","url":"https://www.redfin.com/PA/Pittsburgh/2112-Abel-St-15210/home/74492131"},
{"id":41,"key":"3102602000","name":"2875 N 25th St","ask":158000,"beds":[2,2],"history":1184,"taxYear":2025,"rents":[null,1045],"status":"Upper advertised vacant","note":"Upper is also being marketed for rent. Obtain possession terms and water, sewer and trash bills. The $1,045 claim is for the lower unit only.","url":"https://www.redfin.com/WI/Milwaukee/2875-N-25th-St-53206/home/90359579"},
{"id":41,"key":"2840522000","name":"1326 W Burleigh St","ask":118900,"beds":[2,2],"history":1243,"taxYear":2025,"rents":[950,825],"status":"Both advertised occupied","note":"Upper advertised at $950 and lower at $825. Check the large change from the $3,939 tax history figure for 2024. Isolate one-off charges and recurring bills.","url":"https://www.redfin.com/WI/Milwaukee/1326-W-Burleigh-St-53206/home/58074189"},
{"id":41,"key":"2830655000","name":"3138 N 11th St","ask":175000,"beds":[2,2],"history":1132,"taxYear":2025,"rents":[850,850],"status":"Prior rent only","note":"Both figures describe past rents. Check current tenants, concessions and actual payments. Reconcile the 2025 conveyance before using prior price as evidence.","url":"https://www.redfin.com/WI/Milwaukee/3138-N-11th-St-53206/home/58062293"},
{"id":35,"key":"13420012","name":"8511 Jeffries Ave","ask":105000,"beds":[2,2],"history":3113,"taxYear":2025,"rents":[null,950],"status":"Upper advertised vacant","note":"Relisted after a pending entry. Verify possession and ask why the 2025 tax history exceeds the county net figure. The lower lease claim is $950. No price is inferred for the county zero-dollar entry.","url":"https://www.redfin.com/OH/Cleveland/8511-Jeffries-Ave-44105/home/66573816"},
{"id":35,"key":"13514048","name":"11118 Glenboro Dr","ask":120000,"beds":[2,2],"history":1545,"taxYear":2025,"rents":[875,795],"status":"Later transfer","note":"The county transfer follows the September 14 price change. Recheck title and current availability. Lower and upper were described as month-to-month. Neither is assumed deliverable.","hold":"later","url":"https://www.redfin.com/OH/Cleveland/11118-Glenboro-Dr-44105/home/70790387"},
{"id":35,"key":"13426002","name":"9110 Jeffries Ave","ask":74900,"beds":[2,2],"history":1286,"taxYear":2025,"rents":null,"status":"Later transfer","note":"The county transfer follows the October 27 price change. Verify the deed, any package terms and whether the seller can convey. The earlier $775,000 history entry is excluded from valuation.","hold":"later","url":"https://www.redfin.com/OH/Cleveland/9110-Jeffries-Ave-44105/home/66591298"},
{"id":51,"key":"0903900003022000","name":"77 Clarence Ave","ask":179900,"beds":[2,2],"history":492,"taxYear":2026,"rents":null,"status":"Upper advertised vacant","note":"Only the two bedrooms on each main floor are modeled. Exclude attic rooms until approved. Obtain city inspection and closure records, including any old cases still marked active.","url":"https://www.redfin.com/NY/Buffalo/77-Clarence-Ave-14215/home/92527829"},
{"id":51,"key":"0906700002022000","name":"129 Roma Ave","ask":140000,"beds":[2,2],"history":327,"taxYear":2025,"rents":[850,825],"status":"Both advertised occupied","note":"The ad lists two December 31, 2026 lease end dates. Expiration does not establish possession. Reconcile the bedroom discrepancy and check water, snow, landscaping and trash costs. Verify standalone sale terms.","url":"https://www.redfin.com/NY/Buffalo/129-Roma-Ave-14215/home/73110063"},
{"id":51,"key":"0797900007010000","name":"41 Dunlop Ave","ask":94500,"beds":[2,3],"history":601,"taxYear":2026,"rents":null,"status":"Renovation advertised","note":"The model assigns the upper apartment to the owners. Verify occupancy, permitted bedrooms, and a bid with downtime. The city has no usable prior-sale date or price here. Do not infer a zero-cost transfer.","url":"https://www.redfin.com/NY/Buffalo/41-Dunlop-Ave-14215/home/73105577"}
];
const sources={
 28:['Pittsburgh','https://data.wprdc.org/dataset/property-assessments','https://www.pittsburghpa.gov/Business-Development/Permits-Licenses-and-Inspections/References-Resources-and-Forms/Online-Occupancy-Search','https://data.wprdc.org/dataset/pittsburgh-pli-violations-report'],
 41:['Milwaukee','https://data.milwaukee.gov/dataset/mprop','https://city.milwaukee.gov/dns/programs/property-information','https://data.milwaukee.gov/dataset/property-sales-data'],
 35:['Cleveland','https://gis.cuyahogacounty.gov/server/rest/services/CCFO/Parcel_Fabric_Taxparcels/FeatureServer/0','https://www.clevelandohio.gov/city-hall/departments/public-health/programs-services/lead-safe/landlords-owners','https://www.clevelandohio.gov/city-hall/departments/building-housing/divisions/records-administration'],
 51:['Buffalo','https://data.buffalony.gov/d/4t8s-9yih','https://www.buffalony.gov/1372/Proactive-Rental-Inspections','https://data.buffalony.gov/d/ivrf-k9vm']
};
const base='https://github.com/Kejjeh/real-estate-intelligence/blob/main/';
const fmt=n=>Number.isFinite(n)?(n<0?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US'):'—';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,t)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+' ↗</a>';
function example(a,choice='low'){
 const r=DuplexRoll[a.key];
 if(!r||a.hold==='block')return null;
 if(!['low','base','claim','deed'].includes(choice)||choice==='claim'&&!a.rents||choice==='deed'&&a.hold!=='later')throw Error('Unsupported evidence');
 const local=LocalStudy.zips[r.zip];
 const survey=a.beds.map(n=>Rents.localRate(local,n,150));
 if(!survey.every(v=>v?.low>0))throw Error('Missing rent reference');
 const rent=survey.map((v,i)=>choice==='claim'?a.rents[i]??v.low:choice==='base'?v.base:v.low);
 const d=Diligence.defaults(Markets.find(c=>c.id===a.id),{price:a.ask,rent:rent[0],work:25000});
 const tax=Math.ceil(Math.max(a.history,r.netTax||0,d.tax,d.itax));
 const x={...d,p:choice==='deed'?r.amount:a.ask,r1:rent[0],r2:rent[1],equiv:survey[0].low,management:8,common:150,tax,itax:tax};
 return {x,survey,r,proxy:d.itax}
}
function nearby(a){
 const r=DuplexRoll[a.key],d=Acquired[a.id];
 return Matches.find(Matches.prepare(d.samples),{x:r.xy[0],y:r.xy[1],radius:.5,days:365,asof:Date.parse(d.asof)/86400000})
}
const modes={low:'Lower survey estimate',base:'Survey median less utilities',claim:'Listing claims where given',deed:'Later transfer amount · historical only'};
const line=(label,v)=>'<div class="dg-line"><span>'+label+'</span><strong>'+v+'</strong></div>';
const table=(title,cols,rows)=>'<div class="table-wrap" tabindex="0" role="region" aria-label="'+title+'"><table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const selected=new Map();

function render(root,ctx){
 const {city,inv}=ctx,id=city.id,mode=inv?'rental':'owner',group=listings.filter(a=>a.id===id);
 const [name,roll,permit,source]=sources[id];
 const pick=selected.get(id)||{i:0,choice:'low'};
 selected.set(id,pick);
 const cases=group.map((a,i)=>{
  const r=DuplexRoll[a.key],v=example(a);
  const plan=v&&!a.hold?Diligence.run(v.x,inv):null;
  const flat=plan?Diligence.run(v.x,inv,'flat'):null;
  return [`<button class="flat" data-duplex="${i}">${esc(a.name)}</button>`,fmt(a.ask),esc(a.status),fmt(plan?.cash),fmt(plan?.gap),fmt(flat?.gap)]
 });
 root.innerHTML=`<div class="dg rt stack">
  <section class="panel stack dg-hero">
   <div class="between"><div><div class="eyebrow">${name} · ${DuplexRoll[group[0].key].zip} · December 14, 2026</div>
   <h2>Three listings against public records</h2></div>${link(base+'docs/shortlist.md','Five-market audit')}</div>
   <p>${inv?'Rent both apartments':'Two owners share unit 1'} · First-year monthly cash and ten-year wealth differences are per owner. A positive gap favors buying over renting and investing at 8%. All three are selected examples. No leases or collections verified.</p>
   ${table('Local property checks',['Select an address','Ask','Evidence to check','Cash / mo','10-year gap','Flat price gap'],cases)}
   <small>The table fixes rent at the lower survey estimate and prices at the advertised ask. A dash means the two-unit use conflicts with the roll or a later transfer requires a new availability check. No missing value is a zero.</small>
   <div class="row"><a href="#rents/${id}/${mode}">ZIP rent evidence</a> · ${link(base+'docs/transaction-evidence.md','Replace estimates')}${id===28?' · <a href="#proof/28/'+mode+'/6">Earlier Pittsburgh examples</a>':''}</div>
  </section>
  <div class="stack" id="duplex-detail" tabindex="-1" style="scroll-margin-top:120px"></div></div>`;
 const box=root.querySelector('#duplex-detail');
 function draw(){
  const a=group[pick.i],r=DuplexRoll[a.key],m=nearby(a);
  for(const b of root.querySelectorAll('[data-duplex]'))b.setAttribute('aria-pressed',+b.dataset.duplex===pick.i);
  const status=r.caseStatus?Object.entries(r.caseStatus).map(([k,n])=>esc(k)+' × '+n).join(' · ')||'No matches by parcel':'';
  const rooms=r.beds&&a.beds[0]+a.beds[1]!==r.beds;
  box.innerHTML=`<section class="panel stack">
   <div class="between"><div><div class="eyebrow">${esc(r.printKey||r.key)} · ${a.beds.join(' + ')} bedrooms advertised</div><h2>${esc(a.name)} · ${fmt(a.ask)}</h2></div>${link(a.url,'Listing & tax history')}</div>
   <div class="notice"><b>${esc(a.status)}.</b> ${esc(a.note)}${rooms?' <b>The assessor reports '+r.beds+' bedrooms, compared with '+(a.beds[0]+a.beds[1])+' advertised.</b>':''}</div>
   <div>${line('Public use field',esc(r.kind))+line('Assessment · local basis',fmt(r.assessed))+line('Roll living area',r.sqft.toLocaleString('en-US')+' ft²')+line('Recorded transfer',esc(r.transfer||'No usable date')+' · '+(r.amount?fmt(r.amount):'price withheld'))}</div>
   <small>${r.saleClass?'County sale label · '+esc(r.saleClass)+'. ':''}${id===51?'Class 220 with a zero unit-count field. Require the certificate and approved layout. ':''}A transfer can cover multiple properties or include nonmarket terms. Verify the instrument before assigning value.</small>
   ${cityChecks(r,id,status)}
   <div class="row">${link(roll,'Parcel source')} · ${link(permit,'Local checks')} · ${link(source,id===41?'Sale register':id===35?'City records':'Case source')} · ${link(base+'site/data/duplex.js','Dated records')}</div>
   <details><summary>Nearby transfers · ${m.used.length} selected · ${m.median==null?'median withheld':fmt(m.median)+' median'}</summary>
    <p>${m.count} eligible within half a mile and 365 days through ${esc(Acquired[id].asof)}. At least five required for a median. Approximate locations, no control for condition, size or concessions. ${id===51?'Buffalo’s mapped transfers end in September 2025. The current comparison is unavailable.':''}</p>
    ${m.used.length?table('Local transfer history',['Date','Miles','Price'],m.used.map(v=>[esc(v.s.date),v.d.toFixed(2),fmt(v.s.price)])):''}</details>
  </section>`;
  if(a.hold==='block'){
   box.insertAdjacentHTML('beforeend','<p class="notice">Duplex projections and import withheld. Classification alone does not settle legal use.</p>');return
  }
  box.insertAdjacentHTML('beforeend',`<section class="panel stack">
   <h2>${a.hold?'Historical sensitivity only':'Test the assumptions'}</h2>
   <label>Evidence scenario<select id="dp-scenario">${Object.entries(modes).filter(([k])=>(k!=='claim'||a.rents)&&(k!=='deed'||a.hold==='later')).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}</select></label>
   <div class="stack" role="status" id="dp-results"></div>
   ${a.hold?'<p class="notice">The buyer, listing status and terms need reconciliation. Import is disabled for this historical example.</p>':'<button class="primary" id="dp-review">Review inputs and document replacements →</button><small>Replaces this market’s draft. Download any existing log first. Shared links omit the selection and all edits.</small>'}
   </section>`);

  const select=box.querySelector('#dp-scenario');
  function compute(){
   const {x,survey,proxy}=example(a,pick.choice);
   const {plan,flat,severe,vacant,cashRent}=RochesterStudy.metrics({x},inv);
   const cases=[['Planning',plan],['Flat resale',flat],['6 months offline',vacant],['Severe',severe]];
   box.querySelector('#dp-results').innerHTML=`<p><b>${fmt(x.p)} · ${inv?'rent both':'share unit 1'}</b> · Unit 1 ${fmt(x.r1)} · Unit 2 ${fmt(x.r2)} per month. ${inv?'':'Unit 1 generates no rent. Avoided housing uses '+fmt(x.equiv)+' before downtime.'}</p>
    <small>Listing figures in model order · ${a.rents?a.rents.map(n=>n?fmt(n):'missing').join(' / '):'not used'}. A missing rent keeps the lower survey estimate. No possession or income confirmed.</small>
    ${table('Outcomes per owner',['Per owner','Upfront','Cash / mo','Saved / mo','10-year gap'],cases.map(([t,v])=>[t,fmt(v.upfront),fmt(v.cash),fmt(v.saved),fmt(v.gap)]))}
    <div>${line('Cash break-even / leased unit',fmt(cashRent))+line('Fund break-even / leased unit',fmt(plan.rent))+line('Severe funding per owner',fmt(severe.totalNeed))}</div>
    <p class="notice">${flat.maxWork==null?'Even no upfront work leaves this scenario behind the fund with flat resale prices.':'With flat resale prices the initial whole-building work allowance can reach '+fmt(flat.maxWork)+' before the 15% overrun and still match the fund.'} Break-even figures solve for equal monthly rent per leased unit. Funding is cash needed over time, separate from the wealth gap.</p>
    <details><summary>Reconcile ${fmt(x.tax)} in taxes and inspect model assumptions</summary>
    ${line(a.taxYear+' tax history from listing',fmt(a.history))+line('Metro rental tax estimate at ask',fmt(proxy))+(r.netTax?line('County net tax field','$'+r.netTax.toFixed(2)):'')}
    <p>Test the largest available amount for both strategies, rounded up. Reconcile all jurisdictions, credits, assessments and post-sale charges with collectors. A partial tax history can understate liability. No new assessment inferred from a transfer.</p>
    ${table('Monthly rent inputs',['Beds','2020–24 gross','Survey margin','Less utilities','Lower'],survey.map((s,j)=>[a.beds[j],fmt(s.gross),fmt(s.moe),fmt(s.base),fmt(s.low)]))}
    <p>Subtract $150 of tenant utilities, then the survey margin. This is a proxy, never a floor. The rent survey includes other building types. Holding replacement housing fixed isolates the effect of rent.</p>
    <p>30 years at ${inv?x.invest+'% with 25% down':x.rate+'% with 3.5% down and FHA premiums'}. Two equal owners. Vacancy ${x.v}%, 8% management, ${fmt(inv?x.ipremium:x.premium)} annual insurance, ${fmt(x.maint)} annual maintenance, $150 shared bills per month, $25,000 work plus 15% and one month offline. Planning includes 3% annual appreciation. Severe includes a $15,000 failure and falling prices. ${link(base+'docs/diligence.md','Full scenario definitions')}</p></details>`;
   const review=box.querySelector('#dp-review');
   if(review)review.onclick=()=>ctx.review({field:x,area:a.name,source:modes[pick.choice]+' · '+a.status+' · parcel '+a.key+' · verify all inputs'});
  }
  select.value=pick.choice;select.onchange=()=>{pick.choice=select.value;compute()};compute()
 }
 for(const b of root.querySelectorAll('[data-duplex]'))b.onclick=()=>{pick.i=+b.dataset.duplex;pick.choice='low';draw();box.focus({preventScroll:true});box.scrollIntoView({block:'start'})};
 draw()
}

function cityChecks(r,id,status){
 let lines=[];
 if(r.caseStatus)lines.push('Case statuses by parcel · '+(status||'No matching rows')+'.');
 if(r.reviewCases?.length)lines.push('Request a current disposition for '+r.reviewCases.map(esc).join(', ')+(r.activeYears?.length?' · active-row years '+r.activeYears.join(', '):'')+'.');
 if(id===41)lines.push('Code orders and occupancy status unknown. Request a certified DNS check and permit closeouts. The assessor’s units field cannot establish compliance.');
 if(id===35){
  lines.push('City notices · '+(r.notices.map(([k,active,state,date])=>esc(k+' · '+date+' · '+state+' · active '+active)).join(', ')||'None matched')+'.');
  lines.push('Current condemnation rows · '+r.condemnations.length+'. Lead records (status / active flag / expiry) · '+(r.lead.map(v=>esc(v.join(' / '))).join(', ')||'None matched')+'. Obtain the current lead documentation, registration and occupancy authority.');
 }
 if(id===51){
  lines.push('Registry status, expiry and milestone · '+(r.registry.map(v=>esc(v.join(' / '))).join(', ')||'None matched')+'.');
  lines.push('Rental inspection address matches · '+(r.inspections.map(v=>esc(v.filter(Boolean).join(' / '))).join(', ')||'None matched')+'. Verify certificate validity and transfer obligations independently.');
 }
 return '<div class="notice"><b>Municipal follow-up</b>'+lines.map(v=>'<p>'+v+'</p>').join('')+'<small>December 14 public snapshot. An unmatched row does not establish compliance. Old statuses can survive a resolution. Request documents for the proposed use.</small></div>'
}
w.Shortlist={listings,example,nearby,render};
})(typeof window==='undefined'?globalThis:window);
