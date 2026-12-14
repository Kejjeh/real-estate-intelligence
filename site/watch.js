/* Public discovery data only. Local drafts are never read here. */
(function(w){
'use strict';
const names={28:'Pittsburgh',35:'Cleveland',41:'Milwaukee',51:'Buffalo',54:'Rochester'};
const sources={28:'https://data.wprdc.org/dataset/property-assessments',35:'https://gis.cuyahogacounty.gov/server/rest/services/CCFO/Parcel_Fabric_Taxparcels/FeatureServer/0',41:'https://data.milwaukee.gov/dataset/mprop',51:'https://data.buffalony.gov/d/4t8s-9yih',54:'https://www.cityofrochester.gov/departments/neighborhood-and-business-development/buildingblocks'};
const doc='https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/listing-watch.md';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,t)=>'<a href="'+esc(url)+'" rel="noopener noreferrer" target="_blank">'+esc(t)+' ↗</a>';
const money=n=>Number.isFinite(n)?(n<0?'−':'')+'$'+Math.abs(Math.round(n)).toLocaleString('en-US'):'—';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
const age=(later,earlier)=>(Date.parse(later)-Date.parse(earlier))/86400000;
const norm=s=>s.toUpperCase().replace(/\./g,'').replace(/\b(\d+)(ST|ND|RD|TH)\b/g,'$1').replace(/\bFOURTEENTH\b/g,'14').replace(/\s+/g,' ').trim();
function same(a,r){
 if(!r||a.parcel!==r.key||a.zip!==r.zip)return false;
 const clean=s=>a.market===51?norm(s).replace(/ (ST|AVE|BLVD|RD|DR|PL)$/,''):norm(s);
 const addr=clean(a.address),official=clean(r.address);
 if(addr===official)return true;
 return a.market===54&&official.replace(/^(\d+)-\d+ /,'$1 ')===addr
}
function change(a){
 const past=a.events.slice(0,-1).reverse().find(v=>v[1]!==a.ask&&v[2]==='listed');
 if(past)return {date:past[0],price:past[1],delta:a.ask-past[1],label:'Observed'};
 if(a.prior)return {date:a.prior[0],price:a.prior[1],delta:a.ask-a.prior[1],label:'Listing history'};
 return null
}
function evaluate(a,inv,now=today()){
 const r=a.record,h=[],notes=[],delta=change(a);
 const result={a,delta,h,notes};
 if(a.status!=='listed')h.push('Listing status · '+a.status);
 if(!(age(now,a.seen)>=0&&age(now,a.seen)<=7))h.push('Recheck listing date');
 if(age(now,a.event)>90)notes.push('Last sale-listing event over 90 days ago');
 if(!same(a,r))h.push(r?'Address or parcel mismatch':'No current parcel match');
 if(!a.beds)h.push('Missing or conflicting bedroom split');
 if(a.occupancy==='conflict')h.push('Conflicting occupancy reports');
 if(a.occupancy==='occupied'&&!inv)h.push('Both units reported occupied');
 if(!inv&&a.occupancy==='unknown')notes.push('Move-in date and possession unknown');
 if(a.occupancy==='one vacant')notes.push('One unit advertised vacant. Verify delivery and layout.');
 if(!a.tax)notes.push('No listing tax figure. Check the complete annual bill.');
 if(r){
  if(r.kind!==({28:'TWO FAMILY',35:'2-FAMILY PLATTED LOT',41:'2 units',51:'220',54:'220'})[a.market]||a.market===54&&r.units!==2)h.push('Roll does not confirm two-family use');
  if(r.beds&&a.beds&&r.beds!==a.beds[0]+a.beds[1])h.push('Bedroom count disagrees with roll');
  if(r.transfer&&age(r.transfer,a.event)>0)h.push('Transfer after listing event');
  if(r.reviewCases?.length)h.push('Request case disposition · '+r.reviewCases.join(', '));
  if(a.market===54){
   if(r.health==null)h.push('Case counts need reconciliation');
   if(r.violations)h.push('City case total · '+r.violations+' open violations'+(r.health==null?' · item count differs':' · '+r.health+' health and safety flags')+' · '+(r.caseDates||[]).join(', '));
   if(r.certificate!=='Active'||r.certUnits!==2||!r.expires||r.expires<now||/exempt/i.test(r.milestone||''))h.push('Occupancy review · '+[r.certificate,r.milestone].filter(Boolean).join(' / '));
   if(!r.netTax)h.push('Missing city tax record');
  }
  if(a.market===35){
   if(r.condemnations?.length||r.notices?.some(v=>v[1]!=='No'))h.push('City notice or condemnation review');
   if(!r.lead?.some(v=>v[0]==='Certified'&&v[1]==='1'&&v[2]>=now))h.push('Current lead evidence missing');
  }
  if(a.market===51){
   if(r.unitField!=='2')h.push('Verify unit count against approved plans');
   if(inv&&(!r.registry?.some(v=>v[0]==='Active'&&v[1]>=now&&!/delinquent/i.test(v[2]))||!r.inspections?.some(v=>/^pass(ed)?$/i.test(v[1]))))h.push('Rental registration or inspection unresolved');
  }
  if(a.market===41)notes.push('Milwaukee DNS orders and occupancy remain unchecked');
  if(a.market===28)notes.push('Verify city occupancy approvals separately');
 }
 if(h.length)return result;
 const city=Markets.find(c=>c.id===a.market),local=LocalStudy.zips[a.zip];
 const rents=local&&a.beds.map(b=>Rents.localRate(local,b,150)?.low);
 if(!rents?.every(v=>Number.isFinite(v)&&v>0)){h.push('No usable local rent data');return result}
 const x=Diligence.defaults(city,{price:a.ask,rent:rents[0],work:25000});
 const basis=PropertyBasis.estimate(a,x,now),tax=basis.tax;
 Object.assign(x,{tax,itax:tax,common:150,management:8,r1:rents[0],r2:rents[1],equiv:rents[0]});
 const plan=Diligence.run(x,inv),flat=Diligence.run(x,inv,'flat'),severe=Diligence.run(x,inv,'severe');
 return Object.assign(result,{x,plan,flat,severe,basis})
}

function render(root,ctx){
 const data=ListingSnapshot,now=today(),inv=ctx.inv;
 const rows=data.rows.map(a=>evaluate(a,inv,now));
 const recent=rows.filter(v=>age(now,v.a.seen)>=0&&age(now,v.a.seen)<=7);
 const cuts=recent.filter(v=>v.delta?.delta<0&&v.a.status==='listed');
 const held=recent.filter(v=>v.h.length);
 const listed=recent.filter(v=>v.a.status==='listed');
 const fresh=recent.filter(v=>v.a.first===data.date);
 const stat=(label,n,sub)=>`<div class="kpi"><small>${label}</small><strong>${n}</strong><small>${sub}</small></div>`;
 const missed=Object.keys(names).filter(i=>data.coverage[i]!==data.date);
 const old=age(now,data.date)>1||age(now,data.date)<0;
 const issues=[old?'Scan overdue or date mismatch. Check sources manually.':'',missed.length?'Not checked in the latest scan · '+missed.map(i=>names[i]).join(', '):'',data.failed.length?'Public roll unavailable · '+data.failed.map(i=>names[i]).join(', '):''].filter(Boolean);
 root.innerHTML=`<div class="dg stack">
 <div class="between"><div><div class="eyebrow">Five markets · Last scan ${data.date}</div><h2>Duplex watch</h2></div>${link(doc,'Coverage and rules')}</div>
 <p>${inv?'Rent both units':'Share unit 1'} · This list spans all five cities regardless of the metro above. Selected public listings only. Search results may be cached. Verify availability directly. First seen means first logged here. An older listing can appear for the first time today.</p>
 ${issues.length?'<div class="notice">'+issues.map(esc).join('<br>')+'</div>':''}
 <div class="grid3">${stat('First seen',fresh.length,'In the latest scan')+stat('Lower asks',cuts.length,'Includes listing history')+stat('Held for evidence',held.length,'Of '+recent.length+' seen in 7 days')}</div>
 <div class="dg-fields"><label>Market<select id="watch-city"><option value="all">All five</option>${Object.entries(names).map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')}</select></label>
 <label>Show<select id="watch-filter"><option value="current">Seen within 7 days</option><option value="listed">Advertised for sale</option><option value="cuts">Lower asks</option><option value="fresh">First seen this scan</option><option value="modeled">Financial screens</option><option value="held">Evidence holds</option><option value="all">All observations</option></select></label></div>
 <div id="watch-list" class="stack"></div>
 <div id="watch-detail" class="stack" tabindex="-1" style="scroll-margin-top:110px"></div>
 <details><summary>Market coverage and screening assumptions</summary>
 ${Object.entries(names).map(([i,n])=>`<p><b>${n}</b> · last searched ${data.coverage[i]||'unknown'} · ${data.rows.filter(v=>v.market==i&&v.seen===data.coverage[i]).length} addresses logged then · <a href="#proof/${i}/${inv?'rental':'owner'}">Dated audit</a></p>`).join('')}
 <p>Public records queried ${data.run}. A missing result does not establish a sale, compliance or absence of problems. Status, tax, condition, unit delivery and lease terms need independent confirmation. Listings are held after seven days without a new observation. Open cases require current disposition.</p>
 <p>For two equal owners we subtract the survey margin and $150 of utilities from 2020–24 ZIP gross rents. No advertised rent is counted as documented. The highest available tax figure across reported amounts, market budgets and parcel scenarios is used. Planning assumes $25,000 of repairs plus 15%, one month offline, 8% management, $150 shared monthly bills, at least $3,000 annual maintenance and 3% annual price growth. Compare ten years against renting and investing at 8%. Results are pre-tax scenarios per person.</p></details></div>`;
 const q=k=>root.querySelector('#watch-'+k);
 function detail(v){
  const {a,h,notes,x,delta,plan,flat,severe}=v,r=a.record;
  const floor=x?RochesterStudy.metrics({x},inv):null;
  q('detail').innerHTML=`<div class="between"><h3>${esc(a.address)} · ${money(a.ask)}</h3>${link(a.url,'Listing')}</div>
   <div class="notice">${esc(names[a.market])} ${a.zip} · Reported · ${esc(a.status)} · ${esc(a.occupancy)} · ${a.beds?a.beds.join(' + ')+' bedrooms':'layout unconfirmed'}<br>Sale event ${a.event} · First seen ${a.first} · Last checked ${a.seen}
   ${delta?'<p>'+delta.label+' · '+money(delta.price)+' on '+delta.date+' → '+money(a.ask)+' ('+money(delta.delta)+')</p>':''}</div>
   <p>${r&&same(a,r)?'Verified parcel match · ':'Missing parcel confirmation · '}${link(sources[a.market],'Public record source')} · Parcel ${esc(a.parcel)} · ${r?esc(r.address)+' · '+esc(r.kind):'not matched'}${r?.transfer?'<br>Transfer field · '+esc(r.transfer)+' · '+money(r.amount):''}</p>
   <details><summary>Request documents · four outstanding checks</summary>
   <p>Public records do not confirm private due diligence. Use these drafts separately, with the correct recipient. No requests have been sent.</p>
   <p><b>Inspector</b> · Please quote an independent inspection of ${esc(a.address)}, ${esc(names[a.market])}, including both units, shared areas, roof, water intrusion, utilities and major systems. Identify inaccessible areas, urgent hazards, specialist referrals and expected downtime. Please provide a written report with photos.</p>
   <p><b>Listing agent</b> · Please confirm possession and authorized unit count for ${esc(a.address)} and provide redacted executed leases, amendments, concessions, deposits, arrears and a 12-month collections ledger by unit. Please include permit finals, inspection reports, repair invoices and unresolved orders.</p>
   <p><b>Insurance agent</b> · Please quote ${esc(a.address)} for ${inv?'full rental use':'owner occupancy with the second unit rented'}. Confirm replacement valuation, deductibles, exclusions, rental loss, water backup, flood and wind options, renovation vacancy rules, total annual cost, binding conditions and expiration.</p>
   <p><b>Lender and settlement agent</b> · Please provide itemized acquisition charges, buyer tax allocation, recording, title, points, credits, deposits, prepaids, escrow and cash due for ${esc(a.address)} at ${money(a.ask)}. Please identify estimates and provide a final reconciliation when available.</p>
   <p>${Transaction.schedule(a.market)}</p></details>
   ${h.length?'<div class="notice"><b>Financial screen withheld</b><ul>'+h.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></div>':''}
   ${notes.length?'<small>'+notes.map(esc).join(' · ')+'</small>':''}
   ${x?`<div class="grid3">${stat('Year 1 cash / mo',money(plan.cash),'Excludes avoided rent')+stat('Flat resale gap',money(flat.gap),'10 years vs fund')+stat('Severe gap',money(severe.gap),'10 years vs fund')}</div>
   <p>Estimated · Lower rent assumptions · ${money(x.r1)} and ${money(x.r2)}. Annual tax scenario · ${money(x.tax)}. Year-one avoided housing cost · ${money(plan.saved)} per month. Planning gap · ${money(plan.gap)} per owner. Unverified inputs remain.</p>
   <p class="notice">Minimum equal rent per leased unit · ${money(floor.cashRent)} for year-one cash break-even and ${money(floor.plan.rent)} for ten-year fund parity. Owner housing savings stay fixed. Verify leases, condition and financing.</p>
   <div id="watch-basis"></div><button class="primary" id="watch-review">Inspect inputs in Due diligence →</button><small>Replaces the ${names[a.market]} draft. Save your private log first. No evidence is confirmed.</small>`:''}
   <details><summary>Recorded status and asking price changes</summary>${a.events.slice().reverse().map(e=>'<p>'+esc(e[0])+' · '+esc(e[2])+' · '+money(e[1])+' · source event '+esc(e[3])+'</p>').join('')}<small>Up to eight changes. Historical prices are kept for closed listings. No automatic inference from missing observations.</small></details>`;
  if(x)PropertyBasis.mount(q('basis'),a,x,inv,v.basis,now,y=>ctx.review({field:y,area:a.address,source:'Private scenario · '+a.parcel+' · recheck dates and all inputs'},a.market));
  if(x)q('review').onclick=()=>ctx.review({field:x,area:a.address,source:'Listing watch · '+a.seen+' · '+a.parcel+' · verify occupancy and all inputs'},a.market)
 }
 function show(){
  const group={current:recent,all:rows,held,listed,cuts,fresh,modeled:recent.filter(v=>v.x)}[q('filter').value];
  const visible=group.filter(v=>q('city').value==='all'||v.a.market===+q('city').value);
  q('detail').replaceChildren();
  q('list').innerHTML=visible.length?`<small>${visible.length} properties · Select an address for checks and source links. Cash and ten-year gaps are per owner.</small><div class="table-wrap" tabindex="0" role="region" aria-label="Listing results"><table><thead><tr><th>Address</th><th>Last ask</th><th>Change</th><th>Status</th><th>Cash / mo</th><th>10-year gap</th></tr></thead><tbody>${visible.map(({a,h,plan,delta},i)=>`<tr><td><button class="flat" data-watch="${i}">${esc(a.address)}</button><br><small>${names[a.market]} · ${a.seen}</small></td><td>${money(a.ask)}</td><td>${delta?money(delta.delta)+'<br><small>'+delta.label+'</small>':'—'}</td><td>${a.status!=='listed'?esc(a.status):h.length?'Held · '+h.length:'Estimate'}</td><td>${money(plan?.cash)}</td><td>${money(plan?.gap)}</td></tr>`).join('')}</tbody></table></div>`:'<p>No matching observations. Try all observations or check coverage below.</p>';
  const buttons=q('list').querySelectorAll('[data-watch]');
  function choose(i){buttons.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.watch===i));detail(visible[i])}
  for(const b of buttons)b.onclick=()=>{choose(+b.dataset.watch);q('detail').focus({preventScroll:true});q('detail').scrollIntoView({block:'start'})};
  if(visible.length)choose(0)
 }
 q('city').onchange=q('filter').onchange=show;show()
}
w.ListingWatch={render,evaluate,change,same};
})(typeof window==='undefined'?globalThis:window);
