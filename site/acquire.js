/* All property-specific notes and predictions remain in the browser. */
(function(w){
'use strict';
const KEY='rei:acquisitions:1', modes=['Live in one','Rent all'], city=id=>Markets.find(c=>c.id===id);
const fmt=n=>n==null?'—':n.toLocaleString('en-US'),usd=n=>Number.isFinite(n)?(n<0?'−':'')+'$'+fmt(Math.round(Math.abs(n))):'—';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const median=ns=>{let a=ns.slice().sort((x,y)=>x-y),i=a.length>>1;return a.length?(a[i]+a[(a.length-1)>>1])/2:null};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const check=(v,m)=>{if(!v)throw Error(m)};
function validDate(s){return /^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
function score(x){
 const b=Finance.run(x,true),bad=Deals.stress(x),s=Finance.run(bad,true);
 function limit(z){
  let l=100,h=100000000;
  const ok=p=>Finance.run({...z,p,entryGrowth:z.hg},true).gap>=0;
  if(!ok(l)||ok(h))return null;
  while(h-l>1){let mid=Math.floor((l+h)/2);if(ok(mid))l=mid;else h=mid}
  return l
 }
 const base=limit(x),floor=limit(bad);
 return {base,floor,edge:floor==null?null:floor-x.p,stress:s.gap,monthly:b.first,cash:b.cashFlow,saved:b.savedEach,yield:b.tenantYield}
}
const key=d=>[d.cityId,+d.inv,d.label.trim().toLowerCase()].join('|');
function capture(list,deals,now=today(),verified=false,reviewed=false){
 const next=list.slice();
 for(const d of deals){
  check(city(d.cityId)&&d.label.trim()&&d.x.units>=2&&d.x.units<=4&&d.x.years===10&&d.x.owners===2,'Choose 2–4 units with two owners and a ten-year hold.');
  check((!d.date||d.date==='Undated'||validDate(d.date)&&d.date<=now),'Use a valid observation date through today.');
  const at=next.findIndex(a=>key(a)===key(d)),old=next[at],prev=old?.events.at(-1);
  check(!old?.outcome,'This property already has a final outcome. Use a distinct ID for a relisting.');
  const date=d.date&&d.date!=='Undated'?d.date:now;
  check(!prev||date>=prev.date,'Observation predates the last update.');
  const x={...d.x};
  if(prev&&JSON.stringify(prev.x)===JSON.stringify(x)&&prev.verified===verified&&!!prev.reviewed===reviewed&&prev.date===date)continue;
  const event={saved:now,date,x,verified,reviewed,result:score(x)};
  const item={label:d.label,cityId:d.cityId,inv:d.inv,events:[...(old?.events||[]),event]};
  if(old)next[at]=item;else next.push(item)
 }
 return next
}
function settle(item,status,date,price,rent,growth,now=today()){
 check(!item.outcome&&['Sold','Withdrawn','Expired'].includes(status),'Select an open record.');
 check(validDate(date)&&date>=item.events.at(-1).saved&&date<=now,'Outcome must fall between the last recorded prediction and today.');
 if(status==='Sold')check(Number.isFinite(price)&&price>0&&price<=1e8,'Supply the confirmed closing price.');
 check(rent==null||Number.isFinite(rent)&&rent>0&&rent<=5e5,'Check the observed rent.');
 check(growth==null||Number.isFinite(growth)&&growth>=-100&&growth<=1000,'Check observed annual area growth.');
 return {...item,outcome:{status,date,price:status==='Sold'?price:null,rent,growth}}
}
function evaluate(item){
 const a=item.events[0],o=item.outcome;
 if(!o)return {};
 return {delta:o.price!=null&&a.result.floor!=null?a.result.floor-o.price:null,
 days:Math.round((Date.parse(o.date)-Date.parse(a.saved))/864e5),
 rent:o.rent==null?null:o.rent-a.x.r,growth:o.growth==null?null:o.growth-a.x.hg}
}
function distance(lat,lon,r){
 const t=Math.PI/180,f=a=>Math.sin(a*t/2)**2;
 return 7918*Math.asin(Math.min(1,Math.sqrt(f(lat-r[5])+Math.cos(lat*t)*Math.cos(r[5]*t)*f(lon-r[6]))))
}
function near(samples,lat,lon,radius,size){
 return samples.map(r=>[distance(lat,lon,r),r]).filter(([m,r])=>m<=radius&&(!size||r[4]&&Math.abs(r[4]/size-1)<=.25))
 .sort(([a],[b])=>a-b)
}
const metric=(a,b,c)=>`<div class="kpi"><small>${a}</small><strong>${b}</strong><small>${c}</small></div>`;
const table=(name,headers,rows)=>`<div class="table-wrap" tabindex="0" role="region" aria-label="${name}"><table><thead><tr>${headers.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(c=>'<tr>'+c.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
const guide='https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/acquisitions.md';
const jump=(id,inv)=>'#acquire/'+id+'/'+(inv?'rental':'owner');


function local(root,c,inv){
 const d=Acquired[c.id],g=Districts.rows[c.cbsa].counties,acs=d?.tracts||g.flatMap(a=>ParcelStarts.rows[a.fips].map(t=>[a.fips+t[0],...t.slice(3)]));
 const mode=inv?'rental':'owner',basis=Finance.defaults(c,inv),limit=score(basis).floor;
 const html=`<div class="between"><div><div class="eyebrow">Evidence by area</div><h2>${esc(d?.scope||c.n)}</h2></div><a href="#areas/${c.id}/${mode}">Explore mapped parcels →</a></div>`;
 if(!d?.areas){
  root.innerHTML=html+`<p>${d?.tracts?'Shelby County · Memphis assessor classifications remain unavailable. <a href="https://innovatememphis.com/propertyhub/">Memphis Property Hub</a>':'Selected starting areas in this metro.'} ACS 2020–24 estimates count housing units in small buildings, with 90% margins. Sorted by duplex stock. Tracts can overlap large areas.</p>`+table('Census estimates',['Tract','In duplexes','In 3–4s','2BR gross rent','Stress ceiling¹'],acs.slice().sort((a,b)=>b[2]-a[2]).map(([id,n,t,tm,f,fm,r,rm])=>[esc(id),fmt(t)+' ± '+fmt(tm),fmt(f)+' ± '+fmt(fm),usd(r)+' ± '+usd(rm),r>150&&rm!=null&&rm<=.3*r?usd(score({...basis,r:r-150,equiv:inv?0:r-150}).floor):'—']))+`<small>¹ Rough duplex screen using two-bedroom gross rent less $150 for utilities. Suppressed if the rent margin exceeds 30%. <a href="https://www.census.gov/programs-surveys/acs/data/summary-file.html">Census B25024 & B25031</a></small>`;return
 }
 let count=i=>d.areas.reduce((s,a)=>s+a[i],0);
 const results=d.areas.filter(r=>r[1]>0).map(r=>({r,edge:r[8]&&limit!=null?limit-r[8]:null}));
 root.innerHTML=html+`<div class="grid4">${metric('Two-unit records',fmt(count(1)),'Assessor classification')+metric('Three / four units',fmt(count(2))+' / '+(fmt(count(3)||null)),'Recorded classes only')+metric('Two-unit transfers',fmt(count(7)),'2023 through snapshot')+metric('Stress ceiling',usd(limit),'At metro rent of '+usd(c.r))}</div>
 <div class="notice">The room column applies one metro rent across every area and assumes no initial work. It can overstate an advantage in lower-rent locations. <a href="#rents/${c.id}/${mode}">Check local rent, uncertainty and repair costs first</a>.</div>
 <p class="small">${esc(d.quality)} Retrieved ${d.asof}. ${d.sources.map((u,i)=>`<a rel="noopener" target="_blank" href="${esc(u)}">Source ${i+1}</a>`).join(' · ')}</p>
 <div class="between"><label>Find an area<input id="ac-find" type="search" placeholder="Name or code"></label><label>Rank areas by<select id="ac-sort"><option value="volume">Transfer count</option><option value="stock">Duplex stock</option><option value="gap">Room at metro rent</option></select></label></div>
 <div id="ac-table"></div><small>Room = current model ceiling minus historical median. The same rent and costs apply across this metro. Use these results to choose where to research. Sale mix changes over time. Each price median needs five observations. Dashes mean insufficient evidence. Assessment definitions differ by agency.</small>`;
 const q=id=>root.querySelector('#ac-'+id);
 const paint=()=>{
  let order=q('sort').value,term=q('find').value.toLowerCase();
  const filtered=results.filter(a=>a.r[0].toLowerCase().includes(term)).sort((a,b)=>(order==='gap'?(b.edge??-Infinity)-(a.edge??-Infinity):order==='volume'?b.r[7]-a.r[7]:0)||b.r[1]-a.r[1]);
  q('table').innerHTML=table('Ranked local areas',['Area','2 units','3 / 4','Transfers','Median','Room','Built','ft²','Roll value','2023','2025'],filtered.map(({r,edge})=>[esc(r[0]),fmt(r[1]),fmt(r[2]||null)+' / '+fmt(r[3]||null),fmt(r[7]),usd(r[8]),`<b class="${edge==null?'':edge>=0?'pos':'neg'}">${usd(edge)}</b>`,r[4]||'—',fmt(r[5]),usd(r[6]),usd(r[9]),usd(r[10])]))
 };q('find').oninput=q('sort').onchange=paint;paint()
}
function mapped(root,id){
 const d=Acquired[id];if(!d?.samples?.length&&!d?.points)return null;
 root.innerHTML='<div class="ac-key small"></div>';
 return (lat,lon,z,cx,cy,width,height,canvas)=>{
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  const dot=(y,x,color,r)=>{
   if(Math.abs(y-lat)>.07||Math.abs(x-lon)>.12)return;
   const [a,b]=Parcels.world(y,x,z);
   ctx.beginPath();ctx.arc(a-cx+width/2,b-cy+height/2,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=1.3;ctx.strokeStyle='white';ctx.stroke()
  };
  let closest=null,best=Infinity;
  for(const p of d.points||[]){
   const y=p[0]/10000,x=p[1]/10000;
   dot(y,x,'#006965',4);
   if(Math.abs(y-lat)<.002&&Math.abs(x-lon)<.003){
    let f=distance(lat,lon,[0,0,0,0,0,y,x]);if(f<best){best=f;closest=p}
   }
  }
  for(const r of d.samples)dot(r[5],r[6],'#743aa3',5);
  root.querySelector('.ac-key').innerHTML=`<b class="ac-purple">●</b> Two-unit transfer since 2023 ${d.points?'<b class="ac-green">●</b> Assessor 2–4 units':''} · approximate locations · ${esc(d.scope)}<br>${closest&&best<.035?`Nearest coded point · ${Math.round(best*5280)} ft · ${closest[2]} units · built ${closest[3]||'unknown'} · ${fmt(closest[4]||null)} ft² · assessed ${usd(closest[5]||null)}. Verify the lot.`:''}`
 }
}


function render(root,ctx){
 const {inv,city:c}=ctx,feed=Acquired.feed,q=k=>root.querySelector('#ac-'+k),path=inv?'rental':'owner';
 let items=[],raw=null,unavailable=false,section='areas';
 try{raw=localStorage.getItem(KEY);items=JSON.parse(raw||'[]');check(Array.isArray(items)&&items.every(t=>city(t.cityId)&&t.events?.length),'Check local data.')}catch{items=[];unavailable=true}
 const ids=[28,35,51,54,41,14,22,23,33,45];
 const options=ids.map(i=>`<a href="${jump(i,inv)}" class="btn ${c.id===i?'primary':''}">${esc(city(i).n.split(',')[0])}</a>`).join('');
 const data=Acquired[c.id],roll=w.Rents?.rollFor(c.cbsa);
 root.innerHTML=`<div class="ac stack">
 <section class="panel ac-top"><div class="eyebrow">Acquisition desk · ${modes[+inv]}</div><div class="between"><h2>${esc(c.n)}</h2><a href="${guide}">Data and rules ↗</a></div>
 <p>${data?.areas?esc(data.scope)+' · '+fmt(data.areas.reduce((s,a)=>s+a[1],0))+' two-unit records.':roll?`<a href="#rents/${c.id}/${path}">See additional assessor counts</a> · ${esc(roll.scope)}.`:'Census estimates only. No local assessment roll loaded.'} Switch strategies with the page controls. Saved deals stay in this browser.</p><div class="row">${options}</div></section>
 <details class="panel" id="ac-discover"><summary>Find current listings and set shared search alerts</summary>
 <p>Open a city search on Zillow. Confirm the map and filters on the provider’s site. These categories include other multifamily properties. Verify active status, legal units, the rent roll and sale terms independently.</p>
 <div class="row" style="flex-wrap:wrap">${[[28,'pittsburgh-pa'],[41,'milwaukee-wi'],[54,'rochester-ny'],[35,'cleveland-oh'],[51,'buffalo-ny']].map(([id,slug])=>`<a class="btn ${id===c.id?'primary':''}" href="https://www.zillow.com/${slug}/duplex/" target="_blank" rel="noreferrer noopener">${esc(city(id).n)} ↗</a>`).join('')}</div>
 <p>For both owners to receive updates, share the same filtered search URL privately. Each owner can <a href="https://zillow.zendesk.com/hc/en-us/articles/213395508-Saved-Searches-and-Saved-Homes" target="_blank" rel="noreferrer noopener">save the search and set notifications</a> on their own account. Recheck the filters after opening the link.</p>
 <small>External searches do not change the selected metro or send any private inputs. Add a verified listing in Tracked deals under the correct city. This site does not subscribe you or synchronize accounts.</small></details>
 <div class="row ac-tabs">${[['areas','Area rankings'],['watch','Duplex watch'],['feed','City leads · St. Louis'],['board','Tracked deals'],['results','Outcomes']].map(([k,v])=>`<button type="button" data-ac="${k}">${v}</button>`).join('')}</div>
 <div id="ac-msg" role="status"></div>
 <section class="panel stack" id="ac-view"></section>
 <details class="panel"><summary>How to read these results</summary><p>The estimate compares two equal owners over ten years with renting and investing. It uses the Deal Room stress test. Rent and equivalent housing fall 10%, vacancy rises three points, insurance and upfront work rise 25%, and annual appreciation drops two points. The model holds utilities fixed while solving for the highest building price that reaches parity. This test differs from the operating stress in Parcels.</p>
 <p>Metro screening assumptions are dated. Confirm legal use, rent roll, taxes after sale, insurance, repairs, financing and local purchase rules. A positive margin is a research signal. The site does not arrange offers, send alerts or connect to an MLS.</p></details></div>`;
 const view=q('view'),msg=s=>{q('msg').textContent=s};
 const save=next=>{
  check(!unavailable,'Local storage unavailable. No changes saved.');
  check(localStorage.getItem(KEY)===raw,'Another tab changed the tracker. Reload before saving.');
  const s=JSON.stringify(next); localStorage.setItem(KEY,s);raw=s;items=next
 };
 const action=fn=>async()=>{try{msg('');await fn()}catch(e){msg(e.message)}};
 const button=(key,label,main=false)=>`<button type="button" id="ac-${key}" class="${main?'primary':''}">${label}</button>`;
 const field=(k,label,v='',min=0,max=1e8,required=true)=>`<label>${label}<input id="ac-${k}" type="number" step="any" min="${min}" max="${max}" ${required?'required':''} value="${v}"></label>`;
 const show=k=>{
  section=k;ctx.selectAcq(k);msg('');
  q('discover').hidden=k==='watch';
  root.querySelector('.ac-top').hidden=k==='watch';
  view.nextElementSibling.hidden=k==='watch';
  for(const b of root.querySelectorAll('[data-ac]')){b.classList.toggle('primary',b.dataset.ac===k);b.setAttribute('aria-pressed',String(b.dataset.ac===k))}
  if(k==='areas')local(view,c,inv);
  if(k==='watch')ListingWatch.render(view,ctx);
  if(k==='feed')inventory();
  if(k==='board')board();
  if(k==='results')outcomes()
 };
 for(const b of root.querySelectorAll('[data-ac]'))b.onclick=()=>show(b.dataset.ac);
 function inventory(){
  const days=(Date.parse(today())-Date.parse(feed.asof))/86400000;
  const prev=feed.history.at(-1),old=new Map((prev?.[1]||[]).map(r=>[r[0],r])),remaining=prev?.[1].filter(p=>!feed.leads.some(r=>r[0]===p[0]))||[];
  view.innerHTML=`<div class="between"><div><div class="eyebrow">Municipal inventory · ${feed.asof}</div><h2>${feed.leads.length} St. Louis buildings</h2></div><a href="https://www.stlouis-mo.gov/government/property/city-owned-property-search.cfm" target="_blank" rel="noopener">Check with the city ↗</a></div>
  ${days>=0&&days<=2?'':'<div class="notice"><b>Refresh overdue or date unavailable.</b> Do not assume these leads are still available. Confirm with the city.</div>'}
  <p>St. Louis LRA marks these buildings as 2–4 units. The file includes option and lease statuses and omits prices. Confirm current availability, purchase terms, habitability and unit count before screening. ${c.id!==23?'Opening a lead switches the metro to St. Louis.':''}</p>
  <div class="notice">${prev?'Compared with '+prev[0]+' · '+remaining.length+' no longer shown. Removal does not establish a sale.':'First snapshot '+feed.first+'. Changes appear after the next distinct inventory.'} <a href="${feed.source}">Source CSV</a></div>
  ${table('St. Louis inventory',['Address','Neighborhood','Units','Change','Review'],feed.leads.map(([id,address,n,u],i)=>[esc(address),esc(n),u,prev?!old.has(id)?'Added':JSON.stringify(old.get(id))!==JSON.stringify(feed.leads[i])?'Changed':'Listed':'Baseline',`<button data-lead="${i}">Screen</button>`]))}
  ${remaining.length?`<details><summary>Removed from the source</summary>${remaining.map(a=>esc(a[1])).join(' · ')}</details>`:''}
  <a href="#deals/41/${path}">Also see Milwaukee city offers in Deal Room · dated sample</a>`;
  for(const b of view.querySelectorAll('[data-lead]'))b.onclick=()=>{
   const r=feed.leads[+b.dataset.lead];pending=r;
   if(c.id!==23)ctx.go('acquire',23,inv);else{show('board');pending=null;form(null,r)}
  }
 }
 const list=()=>items.map((t,i)=>({...t,i,last:t.events.at(-1),first:t.events[0]})).filter(d=>d.inv===inv);
 function board(){
  const active=list().filter(t=>!t.outcome).sort((a,b)=>Number(b.last.verified)-Number(a.last.verified)||(b.last.result.edge??-Infinity)-(a.last.result.edge??-Infinity));
  const checked=t=>Alerts.eligible(t.last,inv);
  const opportunities=active.filter(t=>checked(t)&&t.last.result.edge!=null&&t.last.result.edge>=0);
  view.innerHTML=`<div class="between"><h2>${active.length} open deals · all saved markets</h2>${button('new','Add in '+esc(c.n),true)}</div>
  <div class="notice"><b>${opportunities.length} recent, checked records at or below the stress ceiling that meet the follow-up rules.</b> ${opportunities.length?'First calls · '+opportunities.slice(0,5).map(t=>esc(t.label)).join(' · '):'Record an asking price and confirm the inputs to qualify for the call list.'}</div>
  <div id="ac-alerts"></div><div id="ac-entry"></div>
  ${active.length?table('Tracked properties',['Property','Last seen','Asking','Since first','Stress limit','Room','Status'],active.map(t=>{
    const r=t.last.result,cut=t.last.x.p-t.first.x.p;
    const prior=t.events.at(-2);
    const crossed=prior&&Alerts.eligible(prior,inv)&&prior.result.edge!=null&&prior.result.edge<0&&r.edge!=null&&r.edge>=0;
    const tag=prior&&t.last.x.p<prior.x.p?'Price cut':prior&&t.last.x.p>prior.x.p?'Price up':'';
    return [`<button class="flat" data-record="${t.i}">${esc(t.label)}</button><br><small>${esc(city(t.cityId).n)}</small>`,esc(t.last.date),usd(t.last.x.p),usd(cut)+(tag?'<br><small>'+tag+'</small>':''),usd(r.floor),usd(r.edge),!checked(t)?'Further review':r.edge==null?'No crossing':crossed?'New match':r.edge>=0?'Investigate':'Watch']
  })):'<p>Save a first observation or import an authorized inventory. Use the same metro, ID and strategy each time to build price history.</p>'}
  <div id="ac-detail"></div><div id="ac-live"></div>
  <details class="panel" id="ac-import"><summary>Import deals or back up history</summary><p>Use the <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/deals.md">Deal Room CSV format</a> with 2–4 units. Missing costs use model defaults. A blank date means today. Imports append to this strategy and start as unchecked. Saved watchlist inputs must be for two owners and ten years.</p>
  <label>Authorized CSV<input id="ac-csv" type="file" accept=".csv,text/csv"></label><div class="row">${button('importNow','Append CSV')+button('watch','Copy Property Analyzer watchlist')+button('backup','Download history')}</div></details>
  <small>Saving stores the ID or address, values and outcomes locally on this browser origin. Your downloaded JSON includes private details. <button type="button" class="flat" id="ac-erase">Clear tracker</button></small>`;
  Alerts.render(q('alerts'),items,inv);
  q('new').onclick=()=>form();
  for(const b of view.querySelectorAll('[data-record]'))b.onclick=()=>detail(+b.dataset.record);
  LiveInbox.render(q('live'),{inv,city:c,signal:ctx.signal,get:()=>items,apply:rows=>{save(capture(items,rows));board();msg('New observations saved without verification. Check current inputs.')}}); 
  const add=rows=>{
   check(rows.length,'No matching records.');
   const next=capture(items,rows);save(next);board();msg('Processed '+rows.length+' records. Identical same-day observations are skipped.')
  };
  q('importNow').onclick=action(async()=>{const f=q('csv').files[0];check(f&&f.size<=2e6,'Select a CSV up to 2 MB.');add(Deals.fromCSV(await f.text(),Markets,c,inv,Finance))});
  q('watch').onclick=action(()=>add(Deals.fromWatch(JSON.parse(localStorage.getItem('rei:underwriting:v1')||'[]'),Markets,inv,Finance).map(d=>({...d,date:today()}))));
  q('backup').onclick=()=>{let a=document.createElement('a');a.download='private-deals-'+today()+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(items,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  q('erase').onclick=action(()=>{if(confirm('Remove every saved acquisition and outcome from both strategies on this browser?')){save([]);board()}})
 }


 function form(item=null,lead=null){
  const m=city(item?.cityId||c.id),existing=item?.events.at(-1),x=existing?.x||Finance.defaults(m,inv),label=item?.label||(lead?lead[1]+' · '+lead[0]:'');
  const box=q('entry');
  box.innerHTML=`<form class="stack panel" id="ac-form"><div class="between"><h3>${item?'New observation':'Screen a building'} · ${esc(m.n)}</h3>${button('cancel','Close')}</div>
  <p>${lead?'City lead · supply an actual price, rent and work estimate. ':''}Confirm costs, financing and leases. Rent is a monthly average for leased units. The shared unit uses equivalent rent. The saved strategy is <b>${modes[+inv]}</b>.</p>
  <div class="grid2"><label>Property ID or address<input id="ac-id" maxlength="85" required ${item?'readonly':''} value="${esc(label)}"></label><label>Observed<input id="ac-date" required type="date" max="${today()}" value="${today()}"></label>
  ${field('p','Asking price ($)',existing?x.p:'',10000)+field('units','Units',lead?lead[3]:x.units,2,4)+field('r','Rent per leased unit ($)',lead?'':Math.round(x.r),1,500000)+(inv?'':field('equiv','Equivalent monthly rent ($)',lead?'':(x.equiv||x.r),1,500000))+field('reno','Upfront work ($)',lead?'':x.reno)+field('t','Tax rate (%)',x.t.toFixed(4),0,15)+field('ins','Annual insurance ($)',x.ins)+field('utilities','Monthly common bills ($)',Math.round(x.utilities))+field('v','Vacancy (%)',x.v,0,95)+field('rate','Mortgage rate (%)',x.rate,0,25)+field('down','Down payment (%)',x.down,inv?25:3.5,95)}</div>
  <div id="ac-preview"></div>
  <label><input type="checkbox" id="ac-verified"> I checked the asking price, legal units, rents, financing and operating costs.</label>
  <label><input type="checkbox" id="ac-documents"> I replaced estimated costs with a post-sale tax estimate, insurance quote, utility records and itemized repair bids.</label>
  <small>Only records checked within 30 days qualify for follow-up. Three- and four-unit FHA cases require separate review. A pure rental must also cover property expenses under stress. Reconfirm after any edit.</small>
  <div class="row"><button class="primary" type="submit">Save observation</button><small>Local history · first forecast stays fixed</small></div>
  <div role="status" id="ac-error"></div></form>`;
  q('units').step=1;
  q('cancel').onclick=()=>box.replaceChildren();
  const terms=()=>{const z={...x};for(let k of ['p','units','r','equiv','reno','t','ins','utilities','v','rate','down'])if(q(k))z[k]=q(k).valueAsNumber;return z};
  function preview(){
   const a=terms();
   if(![...q('form').querySelectorAll('input[type=number]')].every(i=>i.validity.valid)){q('preview').innerHTML='Complete the numbers for both price limits.';return}
   const mirror={...a,...Object.fromEntries(['rate','down','inv','fha','t','ins'].map(k=>[k,Finance.defaults(m,!inv)[k]])),equiv:inv?a.r:0};
   q('preview').innerHTML=table('Offer thresholds',['Strategy','Base limit','Stress limit','Room','Property cash / owner','Housing saved / owner','Monthly edge / owner'],[a,mirror].map(t=>{const r=score(t);return [modes[+t.inv],usd(r.base),usd(r.floor),usd(r.edge),usd(r.cash),usd(r.saved),usd(r.monthly)]}))+'<small>Monthly property cash excludes the value of living in a unit. The edge includes it. Second row uses alternate metro loan, tax and premium defaults. All units use the same rent in that illustration. Allow for major repairs before comparing.</small>'
  }
  preview();q('form').oninput=e=>{if(e.target.type!=='checkbox')q('verified').checked=q('documents').checked=false;preview()};
  q('form').onsubmit=e=>{
   e.preventDefault();
   try{
    const d={label:q('id').value.trim(),date:q('date').value,x:terms(),inv,cityId:m.id};
    save(capture(items,[d],today(),q('verified').checked,q('documents').checked));board();detail(items.findIndex(t=>key(t)===key(d)));msg('Observation saved in this browser.')
   }catch(e){q('error').textContent=e.message}
  };q('id').focus();box.scrollIntoView({block:'nearest'})
 }
 function detail(i){
  const t=items[i],old=t.events[0],last=t.events.at(-1),r=last.result;
  q('detail').innerHTML=`<div class="panel stack"><div class="between"><h3>${esc(t.label)} · ${esc(city(t.cityId).n)}</h3>${button('update','Update ask or costs',true)}</div>
  <div class="grid4">${metric('Original stress limit',usd(old.result.floor),esc(old.saved))+metric('Current base',usd(r.base),'Whole building')+metric('Stress gap',usd(r.stress),'10 years per owner')+metric('Tenant yield',r.yield.toFixed(2)+'%','Leased units only')}</div>
  ${table('History',['Observed','Saved','Ask','Rent','Repairs','Stress limit','Checked'],t.events.map(e=>[esc(e.date),esc(e.saved),usd(e.x.p),usd(e.x.r),usd(e.x.reno),usd(e.result.floor),e.verified?'Yes':'No']))}
  <p><b>On the first call</b> · Ask for the legal unit count and current leases. Confirm who pays utilities, the roof age, open violations and insurance exclusions. Obtain a repair estimate and post-sale tax calculation.</p>
  <details><summary>Record a final outcome</summary><form id="ac-settle" class="stack">
  <p>Record a verified result only. A sale disappears from open deals but stays in Outcomes. Closing a record is final.</p>
  <div class="grid2"><label>Result<select id="ac-status"><option>Sold</option><option>Withdrawn</option><option>Expired</option></select></label>
  <label>Confirmed date<input id="ac-closed" type="date" required min="${esc(last.saved)}" max="${today()}" value="${today()}"></label>
  ${field('sale','Closing price if sold ($)','',1,1e8,false)+field('rentActual','Verified rent per unit ($, optional)','',1,5e5,false)+field('change','Observed annual area growth (%, optional)','',-100,1000,false)}</div>
  <button type="submit">Close and score</button><div id="ac-finalError" role="status"></div></form></details></div>`;
  q('update').onclick=()=>form(t);
  q('settle').onsubmit=e=>{e.preventDefault();try{
   const n=k=>q(k).value===''?null:q(k).valueAsNumber;
   const closed=settle(t,q('status').value,q('closed').value,n('sale'),n('rentActual'),n('change'));
   save(items.map((v,j)=>j===i?closed:v));show('results')
  }catch(e){q('finalError').textContent=e.message}};
  q('detail').scrollIntoView({block:'nearest'})
 }
 function outcomes(){
  const all=list(),final=all.filter(t=>t.outcome),sales=final.filter(t=>t.outcome.status==='Sold'),scored=sales.filter(t=>evaluate(t).delta!=null);
  const vals=k=>final.map(t=>evaluate(t)[k]).filter(Number.isFinite);
  const medianErr=k=>median(vals(k).map(Math.abs)),g=medianErr('growth');
  view.innerHTML=`<h2>How did the first forecast hold up?</h2><div class="grid4">${metric('Closed within limit',scored.length?scored.filter(t=>evaluate(t).delta>=0).length+' / '+scored.length:'—','Sales with a stress limit')+metric('Median room',usd(median(scored.map(t=>evaluate(t).delta))),'First stress limit − close')+metric('Days to close',fmt(median(sales.map(t=>evaluate(t).days))),'Median since first save')+metric('Open',all.length-final.length+'','Awaiting an outcome')}</div>
  <p>${sales.length} sold · ${final.length-sales.length} withdrawn or expired · ${sales.length-scored.length} sales missing a ceiling. Only saved observations for ${modes[+inv].toLowerCase()} appear here.</p>
  <div class="notice">Median absolute rent error · ${usd(medianErr('rent'))} (${vals('rent').length} observations). Annual area growth error · ${g==null?'—':g.toFixed(2)+' points'} (${vals('growth').length} observations).</div>
  ${final.length?table('Closed history',['Property','Result','Date','Original limit','Paid','Room','Days','Rent error','Growth error'],final.map(t=>{const e=evaluate(t);return [esc(t.label)+' · '+esc(city(t.cityId).n),esc(t.outcome.status),esc(t.outcome.date),usd(t.first.result.floor),usd(t.outcome.price),usd(e.delta),fmt(e.days),usd(e.rent),e.growth==null?'—':e.growth.toFixed(2)+' pp']})):'<p>Open a saved property in Tracked deals and record its verified outcome. No closed deals have been recorded for this strategy.</p>'}
  <small>Errors compare user-supplied observations with original assumptions. Positive errors mean actuals were higher. Days run from the first save, even for older imported records. A closing within the limit does not establish profitability. The sample is self-selected.</small>`
 }
 if(pending&&c.id===23){let lead=pending;pending=null;show('board');form(null,lead)}else show(ctx.acq||'areas')
}
let pending=null;
w.Acquire={render,capture,settle,evaluate,score,near,mapped};
})(typeof window==='undefined'?globalThis:window);

