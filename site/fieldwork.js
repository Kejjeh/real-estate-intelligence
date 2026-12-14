/* Public, dated examples. No addresses entered by visitors leave the page. */
(function(w){
'use strict';
const date='2026-12-14',guide='https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/rochester.md';
const ads=[
 "https://www.zillow.com/apartments/rochester-ny/16-18-carthage-dr/9ksLVx/",
 "https://www.zillow.com/apartments/rochester-ny/32-34-trust-street/Cs7G4R/",
 "https://www.zillow.com/homedetails/513-Conkey-Ave-APT-3-Rochester-NY-14621/465321265_zpid/",
 "https://www.zillow.com/homedetails/109-Avenue-B-2-Rochester-NY-14621/2093624467_zpid/",
 "https://www.zillow.com/homedetails/826-Norton-St-1-Rochester-NY-14621/466680069_zpid/"
];
const listings=[
 "https://www.redfin.com/NY/Rochester/544-546-Remington-St-14621/unit-544/home/206600992",
 "https://www.redfin.com/NY/Rochester/88-Fairbanks-St-14621/home/79425128",
 "https://www.redfin.com/NY/Rochester/597-Avenue-D-14621/home/79420191",
 "https://www.redfin.com/NY/Rochester/16-Carthage-Dr-14621/home/79425179",
 "https://www.redfin.com/NY/Rochester/82-Avenue-C-14621/home/72526765"
];
const taxSource=[
 "https://www.realty.com/home-listings/1105150174/544-546-Remington-Street-Unit-544-Rochester-NY-14621",
 "https://exitrealty.com/listing/0sHSQ8ZhFgzxbhWXvh860/88-fairbanks-street-rochester-ny-14621",
 "https://www.zillow.com/homedetails/597-Avenue-D-Rochester-NY-14621/30857462_zpid/",
 "https://exitrealty.com/listing/cScScaYms7hkc6fyuVGdp/16-carthage-drive-rochester-ny-14621",
 "https://bespokehomes.com/listing/nysa/R1724822/Rochester/82-Avenue-C/"
];
const stock=[
 ['091.63-2-21',174000,[2,3],3247,'Both vacant','The two advertised rents of $1,500 and $1,800 are not collections. Request the inspection record and evidence of completion for the advertised improvements.',[1500,1800]],
 ['091.73-4-44',119900,[2,2],2837,'Conflicting reports','The listing describes both sides as occupied. Another version offers number 90 vacant. Verify the lease, actual collections and possession of each side.'],
 ['091.79-3-62',95000,[3,3],2472,'Occupancy unknown','The seller advertises a certificate. The city shows an exemption. Confirm its basis and applicability after purchase in writing. Hot water is listed as an owner expense.'],
 ['105.28-1-45',159900,[3,3],1419,'Lower advertised vacant','The upper unit is described as occupied. A separate ad asks $1,300 downstairs, so the property scenario assigns $1,100 upstairs by inference. Verify the upper lease and check availability downstairs.',[1300,1100]],
 ['106.21-1-5',100000,[2,3],3506,'Both vacant','Advertised as-is with missing shingles. Inspect roof and water intrusion. Obtain a priced cure schedule before assuming the apartments can be occupied.']
];
const esc=v=>String(v??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
const money=v=>Number.isFinite(v)?(v<0?'−':'')+'$'+Math.abs(Math.round(v)).toLocaleString('en-US'):'—';
const link=(url,t)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${t} ↗</a>`;
const location=k=>RochesterRecords.find(r=>r.key===k);
const rates=(r,t)=>{
 const county=r.assessed*6.935701/1000;
 const net=r.city+county;
 return {county,net,tax:Math.ceil(Math.max(t,net))}
};
const labels={low:'ACS lower reference',ask:'Lower advertised examples',high:'Higher advertised examples',seller:'Property rent fields'};
function example(i,choice='low'){
 const [key,p,beds,listed,status,note,claims]=stock[i],r=location(key);
 const levies=rates(r,listed);
 const low=beds.map(b=>Rents.localRate(LocalStudy.zips['14621'],b,150).low);
 if(!low.every(n=>n>0))throw Error('Required survey inputs missing');
 const pair={low,ask:beds.map(b=>b===2?930:1100),high:[1400,1400],seller:claims}[choice];
 if(!pair)throw Error('No rent evidence for this illustration');
 const city=Markets.find(c=>c.id===54);
 const x={...Diligence.defaults(city,{price:p,rent:low[0],work:25000}),r1:pair[0],r2:pair[1],equiv:low[0],common:150,
  tax:levies.tax,itax:levies.tax,management:8};
 return {i,r,status,note,p,beds,listed,levies,claims,x,choice}
}
function metrics(a,inv){
 const x=a.x,plan=Diligence.analyze(x,inv),severe=Diligence.analyze(x,inv,'severe');
 const flat=Diligence.analyze(x,inv,'flat');
 const vacant=Diligence.run({...x,delay:6},inv);
 const empty=Diligence.run({...x,r1:0,r2:0},inv);
 const one=Diligence.run({...x,r1:1,r2:1},inv);
 const cashRent=Math.ceil(-empty.cash/(one.cash-empty.cash));
 return {plan,severe,flat,vacant,cashRent}
}
function comps(r){
 const d=Acquired[54],asof=Date.parse(d.asof)/86400000;
 return Matches.find(Matches.prepare(d.samples),{y:r.center[1],x:r.center[0],radius:.5,days:365,asof})
}
let index=2,choice='low';
function render(root,ctx){
 const inv=ctx.inv,mode=inv?'rental':'owner';
 const list=stock.map((_,i)=>example(i));
 const table=(title,cols,rows)=>`<div class="table-wrap" tabindex="0" role="region" aria-label="${title}"><table><thead><tr>${cols.map(k=>'<th>'+k+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
 const line=(k,v)=>`<div class="dg-line"><span>${k}</span><strong>${v}</strong></div>`;
 const stat=(k,v,sub)=>`<div class="kpi"><small>${k}</small><strong>${v}</strong><small>${sub}</small></div>`;
 const flags=list.filter(a=>a.r.violations>0);
 root.innerHTML=`<div class="dg rt stack">
 <section class="panel stack dg-hero"><div class="between"><div><div class="eyebrow">Rochester · ZIP 14621 · December 14, 2026</div><h2>Five duplexes behind the ZIP average</h2></div>${link(guide,'Evidence & methods')}</div>
 <p>Five of nine public multifamily results described duplexes. We matched all five to city class 220 parcels with two units. The other four results were excluded from this duplex screen. This is a snapshot of asking prices. Confirm availability and current records.</p>
 <div class="grid3">${stat('With open violations',flags.length+' of 5','Cases dated Dec 12')+stat('Violations flagged for health or safety',flags.reduce((n,a)=>n+a.r.health,0),'Within '+flags.reduce((n,a)=>n+a.r.violations,0)+' open items')+stat('Lease files verified','0 of 5','No purchase cleared')}</div>
 <p class="notice">Start by checking the occupancy certificate, open cases and whether a unit can actually be delivered. A missing case is not a clean inspection. No rental payment is treated as verified.</p>
 <div class="row"><a href="#rents/54/${mode}">See the ZIP test</a> · <a href="#proof/14/${mode}">Detroit and Pittsburgh examples</a> · ${link('https://www.redfin.com/zipcode/14621/multi-family-homes-for-sale','Search source')}</div></section>
 <section class="panel stack"><h2>${inv?'Rent both units':'Live in unit 1'} · Compare the same assumptions</h2>
 <p>Choose an address for the source records. This table always uses the lower survey reference. Dollar outcomes are per owner, except the whole-building ask.</p>
 ${table('Five Rochester duplexes',['Duplex','Ask','City certificate','Open items','Year 1 cash / mo','10-year gap','Severe gap'],list.map(a=>{
  const m=metrics(a,inv);
  return [`<button class="flat" data-roc="${a.i}">${esc(a.r.address)}</button>`,money(a.p),esc(a.r.milestone==='Exemption Approved'?'Exemption':a.r.certificate),a.r.violations||'None returned',money(m.plan.cash),money(m.plan.gap),money(m.severe.gap)]
 }))}
 <small>Three-bedroom lower reference $1,022. Two-bedroom $899. These subtract the survey margin and $150 of tenant utilities from 2020–24 gross rent. Financing, condition and insurance are unverified. A positive gap can coexist with negative property cash.</small></section>
 <div class="stack" id="roc-detail" tabindex="-1" style="scroll-margin-top:130px"></div>
 <details class="panel"><summary>Sources, exclusions and checks before any offer</summary>
 <p>Each price is an ask. Closed sales and current listings differ in condition, size, lease terms and selection. Initial work and time offline are hypothetical. No lender, inspector, owner or government official has confirmed the suitability of these properties.</p>
 <p>Request signed leases and amendments, payment history, deposits, notices and possession terms. Obtain both tax bills, utility records, insurance quotes, written lender terms, inspections, dated bids, repair clearance and a co-owner agreement. Keep private documents outside this public site.</p>
 <p>${link('https://www.cityofrochester.gov/departments/neighborhood-and-business-development/buildingblocks','City records')} · ${link('https://www.cityofrochester.gov/departments/neighborhood-and-business-development/when-certificate-occupancy-required','Certificate rules')} · ${link('https://www.cityofrochester.gov/departments/finance-department/tax-rates','Tax schedule')}</p></details></div>`;
 const box=root.querySelector('#roc-detail');
 function show(){
  const a=example(index,choice),{r,i,x}=a,m=comps(r);
  for(const b of root.querySelectorAll('[data-roc]'))b.setAttribute('aria-pressed',+b.dataset.roc===i);
  box.innerHTML=`<section class="panel stack">
  <div class="between"><div><div class="eyebrow">Parcel ${esc(r.key)} · ${a.beds.join(' + ')} bedrooms</div><h2>${esc(r.address)} · ${money(a.p)}</h2></div>${link(listings[i],'Listing')}</div>
  <div class="notice"><b>${esc(r.certificate)} · ${esc(r.milestone)}</b> · ${r.expires?'Expiration field '+esc(r.expires):'No expiry supplied'}. ${r.violations?`<p><b>${r.violations} open violations · ${r.health} health and safety flags</b><br>Case ${esc(r.openCases.join(', '))} · ${esc(r.categories.join(', '))}. Request written clearance, reinspection status and a contractor scope.</p>`:'No open case returned for this parcel. Check current status and applicability to a new owner.'}</div>
  <p><b>${esc(a.status)}.</b> ${esc(a.note)} ${i===3?link(ads[0],'Downstairs rental ad'):''}</p>
  <small>City certificate data from ${esc(r.certDate)}. Pending status takes precedence over a future expiration date. An exemption may depend on the occupant. Verify the intended use, any change of ownership and new occupancy with the city.</small>
  <details><summary>Transfer and permit evidence · ${m.used.length} nearby records used</summary>
   <p>Last city transfer field · ${esc(r.transfer)} · ${money(r.amount)}. ${r.amount<10000?'Nominal price excluded from comparable sales.':'Sale conditions unconfirmed.'} Permit rows returned · ${r.permitRows}. Latest issue date · ${esc(r.lastIssued||'unavailable')}. Issuance does not establish completion.</p>
   <p>Within half a mile over 365 days through ${esc(Acquired[54].asof)} · ${m.count} eligible · ${m.median==null?'fewer than five, median withheld':'selected median '+money(m.median)}. Approximate parcel centers, no size or condition controls. No appraisal inferred.</p>
   ${table('Nearby transfers',['Date','Distance','Price'],m.used.map(v=>[v.s.date,v.d.toFixed(2)+' mi',money(v.s.price)]))}
  </details>
  <details><summary>Reconcile taxes · ${money(x.tax)} annual scenario</summary>
   ${line('City assessment',money(r.assessed))+line('City TrueTax field',money(r.base))+line('City CurrentTax field',money(r.city))+line('County and water capital estimate',money(a.levies.county))+line('City current plus estimate',money(a.levies.net))+line('Listing tax field',money(a.listed))}
   <p>Use the higher of the last two totals, rounded up. Never add the listing figure to a city bill. County allowance uses $6.935701 per $1,000 of assessed value from the city schedule. Billing differences, exemptions, extra charges, usage and the next tax year remain unresolved. The same amount is tested for both strategies.</p>
   ${link(taxSource[i],'Listing tax source')} · ${link('https://maps.cityofrochester.gov/arcgis/rest/services/NBD/Building_Blocks_Code_Enforcement/FeatureServer/8','City bill layer')}</details>
  </section>
  <section class="panel stack"><h2>What income would it need?</h2>
  <label>Rent scenario<select id="roc-choice">${Object.entries(labels).filter(([k])=>k!=='seller'||a.claims).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
  <div id="roc-out" class="stack" role="status"></div>
  <details><summary>Four same-ZIP asking rents and model assumptions</summary>
   <p>Same ZIP examples only. Asking prices can differ from executed leases. Unit quality, fees, concessions, included utilities and building types differ. No adjustment beyond bedroom count.</p>
   <p>2BR · ${link(ads[3],'109 Avenue B · $930')} · ${link(ads[4],'826 Norton · $1,400')}<br>3BR · ${link(ads[1],'32 Trust · $1,100')} · ${link(ads[2],'513 Conkey · $1,400')}</p>
   <p>Planning uses two equal owners, a 30-year loan, ${inv?'25% down at '+x.invest+'%':'3.5% down at '+x.rate+'% with FHA premiums'}, ${x.v}% vacancy, ${money(inv?x.ipremium:x.premium)} annual insurance, ${money(x.maint)} yearly maintenance, $150 monthly shared bills, 8% management, $25,000 work plus 15%, one month offline, 3% price growth and an 8% fund. Work is an allowance, never a bid.</p>
   <p>Severe assumes four offline months, 50% work overrun, a $15,000 failure in month 24, 10% less rent and housing benefit, flat rents, three more vacancy points, tax up 15%, insurance and maintenance up 25%, and 1% annual property price declines. These cases have no assigned odds.</p>
  </details>
  <button id="roc-review" class="primary">Edit this scenario in Due diligence →</button>
  <small>Replaces the Rochester draft. No evidence is confirmed. Switching the property resets the rent selection. Share links omit the property and edits. Reloading returns to 597 Avenue D and the survey reference.</small></section>`;
  const select=box.querySelector('#roc-choice');
  function compute(){
   const b=example(i,choice),{plan:p,severe:s,flat,vacant,cashRent}=metrics(b,inv);
   box.querySelector('#roc-out').innerHTML=`<p>${inv?'Monthly rents '+money(b.x.r1)+' and '+money(b.x.r2):'Owners share unit 1. Alternative housing stays at '+money(b.x.equiv)+' a month. Tenant rent is '+money(b.x.r2)}. These figures assume occupancy after work. No proof of collections or possession.</p>
   <div class="grid3">${stat('Cash break-even',money(cashRent),'Monthly per leased unit · year 1')+stat('Fund break-even',money(p.rent),'Monthly per leased unit · 10 years')+stat('Severe funding',money(s.totalNeed),'Per owner through sale')}</div>
   ${table('Cash and wealth by case',['Per owner','Upfront','Year 1 cash / mo','Saved / mo','10-year gap'],[['Planning',p],['Flat prices',flat],['6 months offline',vacant],['Severe',s]].map(([name,v])=>[name,money(v.upfront),money(v.cash),money(v.saved),money(v.gap)]))}
   <p class="notice"><b>Flat resale price test.</b> ${flat.maxWork==null?'Even with no initial work, buying trails the fund.':'At this ask, the largest initial bid that matches the fund is '+money(flat.maxWork)+' before the 15% overrun, holding time offline fixed.'} This is a mathematical threshold, not a repair estimate.</p>
   <small>Cash break-even covers modeled first-year property outlays excluding purchase and initial work. Fund break-even matches renting and investing after resale. Both solve for equal rent per leased unit. Saved housing is noncash. Funding includes upfront cash and the peak cumulative deficit including exit. Do not add it to the wealth gap.</small>`;
   box.querySelector('#roc-review').onclick=()=>ctx.review({field:b.x,area:r.address,source:labels[choice]+' · '+r.certificate+' / '+r.milestone+' · '+(r.violations?r.violations+' open violations':'no open cases returned')+' · occupancy and rent unverified'});
  }
  select.value=choice;select.onchange=()=>{choice=select.value;compute()};compute()
 }
 for(const b of root.querySelectorAll('[data-roc]'))b.onclick=()=>{index=+b.dataset.roc;choice='low';show();box.focus({preventScroll:true});box.scrollIntoView({block:'start'})};
 show()
}
w.RochesterStudy={example,metrics,comps,render,stock};
})(typeof window==='undefined'?globalThis:window);
