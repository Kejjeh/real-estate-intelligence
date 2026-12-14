/* Metro context and two separate, session-only relocation judgments. */
(function(w){
'use strict';
const climate='https://www.ncei.noaa.gov/access/us-climate-normals/index.html';
const station=id=>'https://www.ncei.noaa.gov/access/services/data/v1?dataset=normals-monthly-1991-2020&endDate=9996-12-31&format=pdf&startDate=0001-01-01&stations=USW000'+id+'#page=3';
const empire='https://www.amtrak.com/routes/empire-service-train';
const local={
 '38300':[44.1,station('94823'),'PIT · 28X Airport Flyer','https://www.rideprt.org/services/airport-service','Pennsylvanian to New York','https://www.amtrak.com/routes/pennsylvanian-train.html','Check the walk or transfer to the 28X in Oakland, Shadyside or downtown. Price a return after the last useful bus.'],
 '33340':[48.7,station('14839'),'MKE · GreenLine','https://www.ridemcts.com/routes-schedules/greenline','Hiawatha to Chicago','https://www.amtrak.com/Hiawatha-train','For New York by rail, check the connection in Chicago to the Lake Shore Limited. Include the transfer and overnight travel.'],
 '40380':[102.0,station('14768'),'ROC · RTS 23 West Ave','https://www.myrts.com/Monroe/Maps-Schedules','Empire Service to New York',empire,'Check whether your Route 23 departure stops at the terminal. Time a winter walk to a grocery store and a clear bus stop.'],
 '17410':[63.8,station('14820'),'CLE · RTA Red Line','https://www.riderta.com/airportservice','Lake Shore Limited to New York','https://www.amtrak.com/routes/lake-shore-limited-train.html','Check first and last trains at your nearest station. Compare an early-morning ride to the Amtrak station with a trip to the airport.'],
 '15380':[95.4,'https://www.weather.gov/buf/newnormals','BUF · NFTA 24 Genesee','https://metro.nfta.com/getting-around/special-services/airport-service','Empire Service to New York',empire,'Compare travel to Exchange Street and Depew. Check the exact Buffalo station on the ticket, plus the bus home after arrival.']
};
const factors=[
 ['Getting around','Walk the route to a bus or train. Check evening and weekend frequency, transfers and the last ride home.'],
 ['Everyday errands','Time a grocery run, gym visit and trip to a pharmacy with bags, including the route back.'],
 ['Social life','Try a regular weeknight and a late weekend trip to restaurants, events or friends. Include the ride home.'],
 ['Remote work','Check fixed service, available upload speeds and a backup connection at the address. Confirm installation with the provider.','FCC map','https://broadbandmap.fcc.gov/home'],
 ['Airport access','Test the door-to-gate trip for a real departure. Include fares, parking and a backup for disruptions.'],
 ['Trips to NYC','Price a return on dates you would use. Include connections, station transfers, time away and late arrivals.','Train schedules','https://www.amtrak.com/timetables.html'],
 ['Climate','Check snowfall, summer heat and winter upkeep. Ask for recent heating and cooling bills.','NOAA normals',climate],
 ['Hazard exposure','Check the parcel on flood maps, local drainage and other hazards. Ask about past damage, coverage exclusions and deductibles.','FEMA maps','https://msc.fema.gov/portal/home'],
 ['Car costs','Include insurance quotes, parking, maintenance, fuel, depreciation and registration. Compare a transit pass plus occasional rides.'],
 ['Taxes and payroll','Verify employer approval, withholding, state and local income taxes with payroll and a tax professional.','State and local agencies','https://www.usa.gov/state-taxes'],
 ['Healthcare access','Check hospitals and clinics. Confirm plan participation and new patient appointments with the provider and insurer.','Facility search','https://www.medicare.gov/care-compare/']
];
const metrics=[
 ['broadband','Broadband subscriptions','Households · includes mobile service'],
 ['transit','Transit to work','Workers 16+ · excludes taxi'],
 ['walked','Walk to work','Workers 16+'],
 ['noCar','No vehicle available','Households · any reason'],
 ['wfh','Work from home','Workers 16+'],
 ['rent','2BR gross rent','Monthly · 2024 dollars'],
 ['nyc','Distance to NYC metro','Metro centers · straight line']
];
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const link=(url,name)=>`<a href="${esc(url)}" target="_blank" rel="noreferrer noopener">${esc(name)} ↗</a>`;
const validPct=x=>Number.isFinite(x)&&x>=0&&x<=100;
const miles=(a,b)=>{
 if(![a?.lat,a?.lon,b?.lat,b?.lon].every(Number.isFinite))return null;
 const r=Math.PI/180, h=x=>Math.sin(x*r/2)**2;
 return 7917.52*Math.asin(Math.sqrt(Math.min(1,h(a.lat-b.lat)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*h(a.lon-b.lon))));
};
function profile(m,ny,context,mobility){
 const a=context?.rows?.[m.id]||{},b=mobility?.rows?.[m.id]||{};
 const p={m,nyc:miles(m,ny),rent:Number.isFinite(a.rent2)&&a.rent2>0?a.rent2:null,rentMoe:a.rent2MOE,wfh:validPct(a.wfh)?a.wfh:null};
 for(const k of ['transit','broadband','walked','noCar']){
  const n=validPct(b[k])?b[k]:k==='broadband'&&validPct(a.broadband)?a.broadband:null;
  p[k]=n;p[k+'Moe']=validPct(b[k])&&Number.isFinite(b[k+'Moe'])&&b[k+'Moe']>=0?b[k+'Moe']:null
 }
 return p
}
function measure(weights,ratings){
 if(!Array.isArray(weights)||!Array.isArray(ratings)||ratings.length!==weights.length)throw Error('Expected one rating per factor');
 let total=0,credit=0,unrated=0,count=0;const veto=[];
 weights.forEach((weight,i)=>{
  const rating=ratings[i];
  if(!Number.isInteger(weight)||weight<0||weight>5||rating!=null&&(!Number.isInteger(rating)||rating<0||rating>5))throw Error('Out of range');
  if(!weight)return;
  total+=weight;
  if(rating==null){unrated+=weight;count++;return}
  if(rating===0)veto.push(i);
  credit+=weight*rating
 });
 const low=total?credit*20/total:null,high=total?(credit+5*unrated)*20/total:null;
 return {low,high,total,veto,count,score:total&&!unrated&&!veto.length?low:null}
}
function stability(weights,a,b){
 const left=measure(weights,a),right=measure(weights,b);
 if(left.score==null||right.score==null)return null;
 const sign=(x,y)=>Math.sign(Math.round(x)-Math.round(y)),base=sign(left.score,right.score);
 if(!base)return null;
 const changes=[];
 for(let i=0;i<weights.length;i++){
  if(!weights[i])continue;
  const copy=weights.slice();copy[i]=0;
  const x=measure(copy,a),y=measure(copy,b);
  if(!x.total||sign(x.score,y.score)!==base)changes.push(i)
 }
 return changes
}
function compare(inputs,key,desc){
 return inputs.slice().sort((a,b)=>{
  let x=a[key],y=b[key];
  if(!Number.isFinite(x)||!Number.isFinite(y))return Number.isFinite(x)?-1:Number.isFinite(y)?1:a.m.n.localeCompare(b.m.n);
  return (desc?y-x:x-y)||a.m.n.localeCompare(b.m.n)
 })
}
const costs=['Local transport · car, parking, transit and rides','Trips to NYC · include station or airport transfers','Internet and backup connectivity','State and local income taxes · payroll estimate','Health coverage and expected visits'];
function totalCost(v){
 if(!Array.isArray(v)||v.length!==costs.length)return null;
 const ns=Array.from(v);
 return ns.every(n=>Number.isFinite(n)&&n>=0&&n<=1e6)?ns.reduce((a,b)=>a+b,0):null
}
const fresh=()=>({weights:factors.map(()=>3),ratings:new Map(),costs:new Map()});
let people=[fresh(),fresh()],chosen=null,person=0,sort='transit',descending=true,query='';
function value(p,k,moe=true){
 const x=p[k],error=p[k+'Moe'];
 if(!Number.isFinite(x))return '—';
 if(k==='nyc')return Math.round(x).toLocaleString('en-US')+' mi';
 const money=k==='rent',num=n=>money?'$'+n.toLocaleString('en-US'):n.toFixed(1);
 return num(x)+(money?'':'%')+(moe&&Number.isFinite(error)&&error>=0?' <span class="mv-error">± '+num(error)+(money?'':' pp')+'</span>':'')
}
function scoreText(scores){
 if(!scores.total)return 'Set weights';
 if(scores.veto.length)return 'Dealbreaker';
 if(scores.score!=null)return Math.round(scores.score)+' / 100';
 return scores.total&&scores.low===0&&scores.high===100?'Awaiting ratings':Math.floor(scores.low)+'–'+Math.ceil(scores.high)+' possible'
}
function localCard(p,mode){
 const m=p.m,d=local[m.id];
 return `<article class="panel mv-guide">
 <div class="eyebrow">${esc(m.n)}</div>
 ${d?`<div class="mv-snow"><strong>${d[0].toFixed(1)} in</strong><span>Annual snowfall<br>${link(d[1],'1991–2020 normal')}</span></div>
 <div>${link(d[3],d[2])}</div><div>${link(d[5],d[4])}</div><p>${esc(d[6])}</p>`:
 `<h3>Check the neighborhood</h3><p>Local routes and snow data have not been reviewed here. Check ${link(climate,'station normals')} and ${link('https://www.amtrak.com/timetables.html','rail schedules')}. Time actual airport and grocery trips from the building.</p>`}
 <div class="row"><a href="#areas/${m.rank}/${mode}">Parcel map</a><a href="#districts/${m.rank}/${mode}">County context</a></div></article>`
}


function render(root,ctx){
 const ny=Coverage.metros.find(m=>String(m.id)==='35620');
 const rows=Coverage.metros.map(m=>profile(m,ny,MetroContext,w.Mobility));
 const get=id=>rows.find(p=>p.m.id===String(id)),left=get(ctx.city.cbsa),mode=ctx.inv?'rental':'owner';
 const defaults=['38300','33340','40380','17410','15380'];
 if(!get(chosen)||left.m.id===chosen)chosen=left.m.id==='38300'?'33340':'38300';
 const q=k=>root.querySelector('#mv-'+k);
 root.innerHTML=`<div class="stack mv">
 <section class="panel mv-top">
 <div class="eyebrow">Relocation · 387 metropolitan areas</div>
 <h2>Would both of you live here?</h2>
 <p>Compare metro conditions, then judge a particular block together. Each person has a separate vote. The investment rankings stay independent.</p>
 <div class="grid2"><div class="mv-base"><small>Change in the page toolbar</small><strong>${esc(left.m.n)}</strong></div>
 <label>Compare with<select id="mv-other">${rows.filter(p=>left!==p).sort((a,b)=>a.m.n.localeCompare(b.m.n)).map(({m})=>`<option value="${m.id}" ${m.id===chosen?'selected':''}>${esc(m.n)}</option>`).join('')}</select></label></div>
 <div class="row mv-picks">${Array.from(new Set(defaults)).map(id=>get(id)).filter(p=>p&&left!==p).map(({m})=>`<button data-mv-pick="${m.id}" type="button">${esc(m.n.split(',')[0])}</button>`).join('')}</div>
 </section>
 <section class="panel"><div class="between"><h2>Metro evidence</h2><div class="tag">ACS 2020–24</div></div>
 <div id="mv-values"></div><p class="small muted">± shows a 90% margin where available. Percentage margins are approximate percentage points (pp). Missing margins do not imply certainty. Small differences may reflect sampling error.</p>
 <div class="notice">Commute patterns describe workers across the metro. They cannot tell you whether a specific home has sidewalks, reliable transit or fast internet. Check each address.</div></section>
 <section class="stack"><div class="grid2" id="mv-guides"></div><small>Snow uses a single climate station per focus city. Check schedules, service alerts, fares and connections for your travel dates. Routes reviewed December 2026.</small></section>
 <section class="stack panel"><div class="between"><h2>Two personal scorecards</h2><button type="button" id="mv-clear">Clear both scorecards</button></div>
 <div class="grid2" id="mv-results" role="status"></div>
 <div id="mv-summary" class="notice"></div>
 <div class="row"><div class="segment" role="group" aria-label="Choose reviewer"><button id="mv-owner1" type="button">Owner 1</button><button id="mv-owner2" type="button">Owner 2</button></div><span class="small muted" id="mv-progress"></span></div>
 <details id="mv-expenses"><summary>Compare monthly relocation costs for this owner</summary>
 <p>Add only this owner’s estimated share in dollars per month. Spread annual and occasional costs over 12 months. Enter zero only when verified. These five costs stay separate from housing, scores and investment returns.</p>
 <div id="mv-costs"></div><div id="mv-budget" class="notice" role="status"></div></details>
 <div class="small">Set each importance weight from 1 to 5 or choose Ignore. Rate one candidate block per metro. Leave unknowns blank. A dealbreaker stops that owner's score for the metro.</div>
 <div id="mv-factors"></div>
 <small>Weights apply across metros. Ratings and costs stay with their metro in this open page. Both people can see and change them. Refreshing clears the inputs and the share link omits them. Clear prior ratings before switching blocks.</small></section>
 <section class="stack panel"><div class="between"><h2>Browse the metros</h2><span id="mv-count" class="tag"></span></div>
 <div class="row mv-browse"><label>City or state<input id="mv-search" type="search" placeholder="Find a metro" maxlength="70"></label>
 <label>Sort by<select id="mv-order">${metrics.map(([k,title])=>`<option value="${k}">${title}</option>`).join('')}</select></label>
 <button type="button" id="mv-direction"></button></div>
 <div id="mv-all" class="table-wrap list" role="region" aria-label="Metro comparison list" tabindex="0"></div>
 <small>Choose a metro to compare it with the toolbar selection. Figures are survey estimates except for straight-line distances. Sort order uses point estimates with missing entries last.</small></section>
 <details class="panel"><summary>How the evidence and scores work</summary>
 <p>Each owner starts with equal weights. A complete score is the weighted rating average multiplied by 20. An unrated factor can contribute anywhere from zero to its full weight, so partial results show ranges. No automatic city winner or profit probability is calculated. Filters, priorities and independent local checks are your judgments.</p>
 <p>The ACS five-year estimates cover entire metros. Rent includes applicable utilities. Distance uses the great-circle distance between project metro centers and the New York metro center. It cannot predict the length or cost of a trip.</p>
 <div class="row">${link('https://www.census.gov/programs-surveys/acs/data/summary-file.2024.html','Census summary files')} ${link('https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/move.md','Methods and sources')}</div></details></div>`;
 const pair=()=>[left,get(chosen)];
 const ratings=(owner,p)=>{
  const bucket=people[owner].ratings;
  if(!bucket.has(p.m.id))bucket.set(p.m.id,factors.map(()=>null));
  return bucket.get(p.m.id)
 };
 const tally=(i,p)=>measure(people[i].weights,ratings(i,p));
 function figures(p){
  const store=people[person].costs;
  if(!store.has(p.m.id))store.set(p.m.id,costs.map(()=>null));
  return store.get(p.m.id)
 }
 function budget(){
  const [a,b]=pair().map(p=>totalCost(figures(p)));
  const usd=n=>n==null?'Incomplete':'$'+n.toLocaleString('en-US',{maximumFractionDigits:2});
  q('budget').textContent=pair().map((p,i)=>p.m.n+' · '+usd(i===0?a:b)).join('  /  ')+(a==null||b==null?' · Complete all five amounts to compare.':' · Monthly difference '+usd(Math.abs(a-b))+(Math.abs(a-b)<0.005?'':' less in '+pair()[a<b?0:1].m.n))
 }
 q('costs').oninput=e=>{
  const t=e.target;
  if(t.dataset.cost==null)return;
  figures(pair()[+t.dataset.side])[+t.dataset.cost]=t.validity.valid&&t.value!==''?t.valueAsNumber:null;
  budget()
 };
 function updateScores(){
  const current=pair();
  q('results').innerHTML=current.map(p=>`<div class="mv-stats"><b>${esc(p.m.n)}</b>${people.map((person,i)=>{
   const s=tally(i,p);
   return `<div class="line"><div class="between"><small>Owner ${i+1}</small><b>${scoreText(s)}</b></div>${s.veto.length?`<small>${s.veto.map(j=>factors[j][0]).join(' · ')}</small>`:s.count?`<small>${s.count} unrated</small>`:''}</div>`
  }).join('')}</div>`).join('');
  const all=people.map((_,i)=>current.map(p=>tally(i,p)));
  if(all.flat().some(s=>s.veto.length))q('summary').textContent='At least one owner flagged a dealbreaker. Resolve it directly before weighing the remaining tradeoffs.';
  else if(!all.flat().every(s=>s.score!=null))q('summary').textContent='Comparison pending. Both owners need ratings for every weighted factor in both metros. Unknown ratings stay visible.';
  else q('summary').textContent=all.map(([a,b],i)=>{
   const diff=Math.round(a.score)-Math.round(b.score);
   const changed=stability(people[i].weights,ratings(i,current[0]),ratings(i,current[1]));
   const note=changed?.length?' Removing any one of these priorities erases or reverses the lead: '+changed.map(j=>factors[j][0]).join(', ')+'.':changed?' The lead survives removing any single priority.':'';
   return 'Owner '+(i+1)+(diff?' favors '+current[diff>0?0:1].m.n+' by '+Math.abs(diff)+(Math.abs(diff)===1?' point.':' points.'):' has a tie.')+note
  }).join(' ');
  const counts=all[person].map(s=>s.count).reduce((a,b)=>a+b,0);
  q('progress').textContent=all[person][0].total?'Owner '+(person+1)+' · '+counts+' ratings remaining':'Pick at least one weighted factor'
 }
 function options(selected,labels){
  return labels.map((name,i)=>`<option value="${i}" ${selected===i?'selected':''}>${name}</option>`).join('')
 }
 function form(){
  q('costs').innerHTML=costs.map((name,j)=>`<div class="mv-cost"><span>${name}</span>${pair().map((p,i)=>`<label>${esc(p.m.n)}<input data-cost="${j}" data-side="${i}" value="${figures(p)[j]??''}" type="number" step=".01" min="0" max="1000000" placeholder="Unknown" aria-label="${name} in ${esc(p.m.n)}" autocomplete="off"></label>`).join('')}</div>`).join('');
  budget();
  q('owner1').setAttribute('aria-pressed',String(person===0));q('owner2').setAttribute('aria-pressed',String(person===1));
  q('factors').innerHTML=factors.map(([title,help,linkName,url],j)=>`<div class="mv-factor">
  <div class="mv-question"><b>${title}</b><div class="small muted">${help} ${url?link(url,linkName):''}</div></div>
  <label>Importance<select data-mv-factor="${j}" aria-label="${title} importance">${options(people[person].weights[j],['Ignore','1','2','3','4','5'])}</select></label>
  ${pair().map((p,i)=>`<label>${esc(p.m.n)}<select data-mv-rate="${j}" data-side="${i}" aria-label="${title} in ${esc(p.m.n)}" ${!people[person].weights[j]?'disabled':''}><option value="">Unknown</option>${options(ratings(person,p)[j],['Dealbreaker','1 · Poor','2 · Weak','3 · Fair','4 · Good','5 · Ideal'])}</select></label>`).join('')}</div>`).join('');
  updateScores()
 }
 q('factors').onchange=e=>{
  const t=e.target;
  if(t.dataset.mvFactor!=null){
   people[person].weights[+t.dataset.mvFactor]=+t.value;
   for(const f of t.closest('.mv-factor').querySelectorAll('[data-mv-rate]'))f.disabled=t.value==='0'
  }else if(t.dataset.mvRate!=null){
   ratings(person,pair()[+t.dataset.side])[+t.dataset.mvRate]=t.value===''?null:+t.value
  }
  updateScores()
 };
 q('owner1').onclick=()=>{person=0;form()};
 q('owner2').onclick=()=>{person=1;form()};
 q('clear').onclick=()=>{if(w.confirm('Clear both owners’ weights, costs and all metro ratings on this page?')){people=[fresh(),fresh()];person=0;form()}};
 function redraw(){
  const both=pair();
  q('other').value=chosen;
  for(const b of root.querySelectorAll('[data-mv-pick]')){const active=b.dataset.mvPick===chosen;b.setAttribute('aria-pressed',String(active));b.classList.toggle('primary',active)}
  q('values').innerHTML=`<div class="mv-line mv-head"><span>Indicator</span>${both.map(p=>`<b>${esc(p.m.n)}</b>`).join('')}</div>`+metrics.map(([k,title,note])=>`<div class="mv-line"><div><strong>${title}</strong><small>${note}</small></div>${both.map(p=>`<div class="mv-number">${value(p,k)}</div>`).join('')}</div>`).join('');
  q('guides').innerHTML=both.map(p=>localCard(p,mode)).join('');
  form()
 }
 function browse(){
  let pool=compare(rows.filter(p=>p.m.n.toLowerCase().includes(query.trim().toLowerCase())),sort,descending);
  q('count').textContent=pool.length+' of '+rows.length;
  q('direction').textContent=descending?'Highest first ↓':'Lowest first ↑';
  q('all').innerHTML=`<table><thead><tr><th>Metro</th>${metrics.map(([,title])=>`<th>${title}</th>`).join('')}</tr></thead>
  <tbody>${pool.map(p=>`<tr><td>${p===left?`<b>${esc(p.m.n)}</b>`:`<button type="button" class="flat" data-mv-select="${p.m.id}">${esc(p.m.n)}</button>`}</td>${metrics.map(([k])=>`<td>${value(p,k,false)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  q('all').scrollTop=0
 }
 q('search').value=query;q('order').value=sort;
 q('order').onchange=e=>{sort=e.target.value;descending=!['nyc','rent'].includes(sort);browse()};
 q('search').oninput=e=>{query=e.target.value;browse()};
 q('direction').onclick=()=>{descending=!descending;browse()};
 q('other').onchange=e=>{chosen=e.target.value;redraw()};
 for(const b of root.querySelectorAll('[data-mv-pick]'))b.onclick=()=>{chosen=b.dataset.mvPick;redraw()};
 q('all').onclick=e=>{const el=e.target.closest('[data-mv-select]');if(!el)return;chosen=el.dataset.mvSelect;redraw();q('other').focus({preventScroll:true});root.scrollIntoView({block:'start'})};
 redraw();browse()
}
w.Move={render,stability,profile,measure,compare,miles,totalCost};
})(typeof window==='undefined'?globalThis:window);

