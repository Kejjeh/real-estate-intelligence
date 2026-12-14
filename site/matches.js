/* Estimate the observed distribution of matching two-unit transfers. */
(function(w){
'use strict';
const day=86400000,minimum=5,limit=9;
const fmt=n=>n.toLocaleString('en-US');
const money=n=>Number.isFinite(n)?'$'+fmt(Math.round(n)):'—';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const calendar=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s?Date.parse(s)/day:NaN;
const coordinates=(y,x)=>Number.isFinite(y)&&Number.isFinite(x)&&Math.abs(y)<=90&&Math.abs(x)<=180;
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const point=(y,x)=>Math.round(y*10000)+','+Math.round(x*10000);
function miles(y,x,a,b){
 const f=Math.PI/180;
 const h=Math.sin((y-a)*f/2)**2+Math.cos(y*f)*Math.cos(a*f)*Math.sin((x-b)*f/2)**2;
 return 7918*Math.asin(Math.min(1,Math.sqrt(h)))
}
function quantile(numbers,p){
 if(!numbers.length)return null;
 const sorted=numbers.slice().sort((a,b)=>a-b);
 const k=p*(sorted.length-1),i=Math.floor(k);
 return sorted[i]+(k-i)*(sorted[Math.ceil(k)]-sorted[i])
}
const median=a=>quantile(a,.5);
function prepare(rows){
 const sales=[];
 for(const row of rows){
  if(!Array.isArray(row))continue;
  const [area,date,price,year,size,y,x,id]=row,t=calendar(date);
  if(!Number.isFinite(t)||!(Number.isFinite(price)&&price>=10000&&price<=2000000)||!coordinates(y,x))continue;
  sales.push({area,date,t,price,y,x,id,pt:point(y,x),size:Number.isFinite(size)&&size>=300&&size<=30000?size:null,
    year:Number.isInteger(year)&&year>=1700&&year<=+date.slice(0,4)?year:null})
 }
 sales.sort((a,b)=>b.t-a.t||a.pt.localeCompare(b.pt));
 return {sales,invalid:rows.length-sales.length}
}
function find(db,o){
 const {y,x,size,year,radius,days,asof,id}=o;
 if(!coordinates(y,x)||!Number.isFinite(asof)||!(radius>0&&radius<=5)||!(days>=1&&days<=1095))throw Error('Check the location, distance and date filters.');
 const found=new Map(),seen=new Set(),seenIDs=new Set();
 const dropped={invalid:db.invalid,outside:0,period:0,subject:0,repeated:0,dimensions:0,conflict:0};
 for(const s of db.sales){
  if(Math.abs(y-s.y)*69>radius){dropped.outside++;continue}
  const d=miles(y,x,s.y,s.x);
  if(d>radius){dropped.outside++;continue}
  const age=asof-s.t;
  if(age<0||age>days){dropped.period++;continue}
  if(d<=.01||(id&&id===s.id)){dropped.subject++;continue}
  const prior=found.get(s.pt);
  if(prior&&prior.s.t===s.t&&(prior.s.price!==s.price||prior.s.size!==s.size||prior.s.year!==s.year)){
   if(!prior.blocked)dropped.conflict++;
   prior.blocked=true;dropped.conflict++;continue
  }
  if(seen.has(s.pt)||s.id&&seenIDs.has(s.id)){dropped.repeated++;continue}
  seen.add(s.pt);if(s.id)seenIDs.add(s.id);
  found.set(s.pt,{s,d,age})
 }
 const eligible=[];
 for(const a of found.values()){
  if(a.blocked)continue;
  const {s,d,age}=a;
  if((size&&(!s.size||Math.abs(s.size-size)>size*.2))||(year&&(!s.year||Math.abs(s.year-year)>20))){
   dropped.dimensions++;continue
  }
  a.score=Math.hypot(d/radius,age/days,size?(s.size-size)/(size*.2):0,year?(s.year-year)/20:0);
  eligible.push(a)
 }
 // No price enters the similarity ranking.
 eligible.sort((a,b)=>a.score-b.score||a.age-b.age||a.d-b.d||a.s.pt.localeCompare(b.s.pt));
 const used=eligible.slice(0,limit),prices=used.map(a=>a.s.price),ok=used.length>=minimum;
 const q=p=>ok?quantile(prices,p):null;
 return {used,count:eligible.length,dropped,low:q(.25),median:q(.5),high:q(.75),min:q(0),max:q(1)}
}
function influence(match){
 const prices=match.used.map(a=>a.s.price);
 if(prices.length<=minimum)return null;
 const estimates=prices.map((_,i)=>median(prices.filter((p,j)=>i!==j)));
 return {min:Math.min(...estimates),max:Math.max(...estimates)}
}
function audit(db,o,match){
 // A within-snapshot replay only. A revised roll can include later corrections.
 const tests=match.used.length?db.sales.filter(s=>s.t<=o.asof&&o.asof-s.t<=o.days&&Math.abs(s.y-o.y)*69<=o.radius):[];
 const nearby=tests.filter(s=>{const d=miles(s.y,s.x,o.y,o.x);return d<=o.radius&&d>.01&&(!o.id||o.id!==s.id)});
 const unique=new Set(),ids=new Set(),errors=[];
 const conflicts=new Map();
 for(const s of nearby){
  const key=s.pt+'|'+s.t;
  const prev=conflicts.get(key);
  conflicts.set(key,prev!=null&&(prev.price!==s.price||prev.year!==s.year||prev.size!==s.size)?false:s);
 }
 let tried=0;
 for(const s of nearby){
  if(unique.has(s.pt)||s.id&&ids.has(s.id))continue;
  unique.add(s.pt);if(s.id)ids.add(s.id);
  if(!conflicts.get(s.pt+'|'+s.t)||o.size&&(!s.size||Math.abs(s.size-o.size)>.2*o.size)||o.year&&(!s.year||Math.abs(s.year-o.year)>20))continue;
  tried++;
  const r=find(db,{...o,y:s.y,x:s.x,id:s.id,year:o.year?s.year:null,size:o.size?s.size:null,asof:s.t-.5});
  if(r.median!=null)errors.push({abs:Math.abs(r.median-s.price),signed:r.median-s.price,pct:100*Math.abs(r.median-s.price)/s.price});
  if(tried>=20)break;
 }
 const good=errors.length>=10&&2*errors.length>=tried;
 return {tried,n:errors.length,abs:good?median(errors.map(e=>e.abs)):null,pct:good?median(errors.map(e=>e.pct)):null,bias:good?median(errors.map(e=>e.signed)):null}
}
function parse(text,asof,parser){
 const {rows,subject}=parser(text);
 if(!rows.length||rows.length>2000)throw Error('Choose a file with 1–2,000 duplex sales.');
 for(const s of subject?[subject,...rows]:rows){
  if(!coordinates(s.lat,s.lon)||s.units!==2||s.sqft<300||s.sqft>30000||!Number.isInteger(s.sqft)||s.year&&s.year<1700)
   throw Error('Every row needs coordinates, two units, and 300–30,000 whole-building ft². Check construction years.');
 }
 const id=s=>s.zip+'|'+s.address.trim().toLowerCase();
 const dates=new Map();
 const records=rows.map(s=>{
  if(s.kind!=='sale'||s.price<10000||s.price>2000000||!Number.isFinite(calendar(s.date))||s.date>asof||s.year&&s.year>+s.date.slice(0,4))throw Error('Use completed duplex sales from $10,000 to $2 million dated through today. Check year built.');
  const key=id(s)+'|'+s.date;
  if(dates.has(key))throw Error('Each property ID can occur only once per sale date.');
  dates.set(key,true);
  return ['ZIP '+s.zip+' · '+s.source.slice(0,40),s.date,s.price,s.year,s.sqft,s.lat,s.lon,id(s)]
 });
 return {db:prepare(records),subject:subject?{y:subject.lat,x:subject.lon,size:subject.sqft,year:subject.year,id:id(subject)}:null}
}


const spec='kind,date,address,zip,units,sqft,beds,baths,year,price,lat,lon,source';
const guide='https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/matches.md';
function chart(m){
 const x=n=>12+576*(n-m.min)/(m.max-m.min||1);
 if(m.min===m.max)return '<small>All selected prices are identical. Check shared or bundled deeds.</small>';
 return `<figure class="mt-distribution">
 <svg viewBox="0 0 600 60" aria-hidden="true"><path d="M12 31 H588" stroke="var(--muted)" stroke-width="1.25"/>
 <rect x="${x(m.low)}" y="20" width="${Math.max(.5,x(m.high)-x(m.low))}" height="22" rx="3" fill="var(--sel)" stroke="var(--accent)"/>
 ${m.used.map(({s},i)=>`<circle cx="${x(s.price)}" cy="${25+i%3*6}" r="4.1" fill="var(--accent)" stroke="var(--panel)" stroke-width="1.2"/>`).join('')}
 <line x1="${x(m.median)}" x2="${x(m.median)}" y1="7" y2="54" stroke="var(--ink)" stroke-width="2.5"/>
 </svg><figcaption><b>${money(m.min)}</b><span>Box = middle half · line = median</span><b>${money(m.max)}</b></figcaption></figure>`
}
function table(m,o){
 if(!m.used.length)return '';
 return `<div class="table-wrap" tabindex="0" role="region" aria-label="Comparison sales in similarity order"><table>
 <thead><tr><th>Area / source</th><th>Transfer date</th><th>Miles</th><th>Building ft²</th><th>Built</th><th>Price</th><th>Price / ft²</th></tr></thead>
 <tbody>${m.used.map(({s,d})=>`<tr><td>${esc(s.area)}</td><td>${s.date}</td><td>${d.toFixed(2)}</td><td>${s.size?fmt(s.size):'—'}</td><td>${s.year||'—'}</td><td><b>${money(s.price)}</b></td><td>${s.size?money(s.price/s.size):'—'}</td></tr>`).join('')}</tbody></table></div>`
}
function render(root,ctx){
 const city=ctx.city,data=w.Acquired?.[city.id],source=prepare(data?.samples||[]),q=k=>root.querySelector('#mt-'+k);
 const has=source.sales.length>0;
 const screened=has&&(city.id===28||city.id===41&&/arm.s.length/i.test(data.quality));
 let imported=null,center=null,last='',rev=0;
 root.innerHTML=`<div class="mt stack">
 <div class="between"><div><div class="eyebrow">Local evidence · Duplexes</div><h2>Comparable sales</h2></div><a href="${guide}" target="_blank" rel="noopener">Matching rules ↗</a></div>
 <p id="mt-scope"></p>
 <div class="mt-filters">
 <label>Distance<select id="mt-radius"><option value=".25">¼ mile</option><option value=".5">½ mile</option><option value="1" selected>1 mile</option><option value="2">2 miles</option></select></label>
 <label>Lookback<select id="mt-days"><option value="180">180 days</option><option value="365" selected>365 days</option><option value="540">540 days</option><option value="730">730 days</option></select></label>
 <label>Total building ft² · ±20%<input type="number" inputmode="numeric" min="300" step="1" max="30000" id="mt-size" placeholder="Any size"></label>
 <label>Year built · ±20 years<input type="number" inputmode="numeric" min="1700" step="1" max="${today().slice(0,4)}" id="mt-year" placeholder="Any year"></label>
 </div>
 <div id="mt-summary" role="status"></div>
 <div class="stack" id="mt-body"></div>
 <details class="mt-file"><summary>Use your own closed sales</summary>
 <p>Use an authorized CSV with sourced, two-unit sales. Use a stable property ID in the address field and a five-digit ZIP. Each sale needs coordinates and a date in YYYY-MM-DD format. Add one optional subject row with a price and coordinates to anchor the comparison privately.</p>
 <code>${spec}</code>
 <p class="small">Set kind to sale or subject. Year can be blank. The subject's price never enters matching. Maximum 2,000 sales and 4 MB. Imported sales replace the public sample for this panel only. Map markers still show public records. Inputs stay in this tab until you navigate away and can appear in printouts.</p>
 <div class="row"><label>CSV file<input id="mt-file" type="file" accept="text/csv,.csv"></label><button type="button" id="mt-reset">Return to public records</button></div>
 <p id="mt-msg" role="status"></p>
 </details>
 <small>Prices are nominal. A nearby sale can differ in condition, concessions, rental status or legal use. Check the original records before relying on any comparison. The calculator uses its own inputs. <a href="https://selling-guide.fanniemae.com/sel/b4-1.3-08/comparable-sales" rel="noopener" target="_blank">Comparable selection guidance ↗</a></small>
 </div>`;
 function paint(){
  if(!center)return;
  const fixed=imported?.subject;
  const o={...(fixed||center),size:q('size').valueAsNumber||null,year:q('year').valueAsNumber||null,radius:+q('radius').value,days:+q('days').value,asof:calendar(today())};
  const db=imported?.db||source;
  const scope=q('scope'),brief=q('summary'),body=q('body');
  q('reset').disabled=!imported;
  const info=imported?'Private sales · '+(fixed?'Pinned to the imported subject. Moving the map leaves this comparison fixed.':'Centered on the map.'):has?
   `${esc(data.scope)} · retrieved ${esc(data.asof)} · ${fmt(db.sales.length)} mapped transfers · ${data.sources.map((v,i)=>/^https:\/\//.test(v)?`<a href="${esc(v)}" target="_blank" rel="noopener">Source ${i+1}</a>`:'').join(' · ')}<br>${esc(data.quality)}`:
   `No mapped duplex transfers in this data release for ${esc(city.n)}. Import authorized sales below to run this comparison.`;
  scope.innerHTML=info;
  if(!db.sales.length){
   brief.textContent='';body.textContent='';root.querySelector('.mt-filters').hidden=true;return
  }
  root.querySelector('.mt-filters').hidden=false;
  if(!q('size').validity.valid||!q('year').validity.valid){
   brief.textContent='Check your size or year. Use 300–30,000 whole-building ft² and a year from 1700 through this year.';body.textContent='';return
  }
  const m=find(db,o),d=m.dropped;
  const latest=db.sales.find(r=>r.t<=o.asof);
  const stale=!latest||o.asof-latest.t>180;
  const weak=!imported&&!screened;
  const subtitle=imported?'User-supplied sales':weak?'Transfer records · terms unverified':'Source-screened sales';
  const basis=`${fixed?'Private subject':'Map center '+o.y.toFixed(4)+', '+o.x.toFixed(4)} · ${today()} · ${subtitle}`;
  const cautions=[];
  if(stale)cautions.push('Source lag. Latest usable record '+(latest?.date||'unavailable')+'.');
  if(weak)cautions.push('Sale conditions are unconfirmed. Related-party or distressed transfers can distort these prices.');
  if(!o.size)cautions.push('Building size is unrestricted. Enter total floor area to compare similar buildings.');
  if(m.median&&m.high-m.low>.4*m.median)cautions.push('Wide dispersion. The middle half spans over 40% of the median.');
  if(m.median&&m.used.every(a=>a.age>180))cautions.push('Every selected sale is older than 180 days.');
  if(m.median==null)cautions.push('Fewer than five matches. Summary prices withheld. Inspect the records or broaden one filter at a time.');
  brief.innerHTML=`<div class="mt-summary"><div><small>${o.size?'Size-filtered':'Local'} matches</small><b>${m.used.length} of ${m.count}</b></div><div><small>Observed median</small><b>${money(m.median)}</b></div><div><small>Middle 50%</small><b>${m.median==null?'—':money(m.low)+' – '+money(m.high)}</b></div></div>`;
  const v=audit(db,o,m),sensitivity=influence(m);
  if(m.median!=null)brief.insertAdjacentHTML('beforeend',sensitivity?
   `<p><b>Remove one sale at a time</b> · Median ranges from ${money(sensitivity.min)} to ${money(sensitivity.max)}. This checks dependence on individual records. Shared biases can persist.</p>`:
   '<p>Removing one sale would leave fewer than five. Treat this median as fragile.</p>');
  const replay=v.abs==null?`Error estimate withheld. ${v.n} of ${v.tried} recent tests had five qualifying earlier transfers. At least ten scored tests and half of those attempted are required.`:
   `${v.n} of ${v.tried} recent tests scored · median absolute error <b>${money(v.abs)}</b> (${v.pct.toFixed(1)}% median absolute percentage error) · median signed error ${v.bias<0?'−':'+'}${money(Math.abs(v.bias))}.`;
  body.innerHTML=`<small>${esc(basis)}</small>
  ${m.median?chart(m):''}
  ${cautions.length?`<div class="mt-warning">${cautions.map(c=>`<p>${esc(c)}</p>`).join('')}</div>`:''}
  ${table(m,o)}
  <div class="mt-audit"><b>Historical price check</b><p>${replay}</p>
  <small>Each test compares an observed transfer with the median of earlier matches. Positive signed errors mean the median was too high. Current classifications and incomplete records limit this replay. Actual forecast error can be larger.</small></div>
  <details><summary>Why did these records qualify?</summary>
  <p>At most nine matches rank by straight-line distance and recency, plus size and year differences when entered. Missing dimensions fail active filters. Prices never choose between candidates inside the $10,000–$2 million data screen. One transfer survives per approximate point. The nearest 0.01 mile is excluded to reduce self-matches. A shared or imprecise point can merge lots or omit a neighbor.</p>
  <p class="small">Excluded or omitted · ${fmt(d.invalid)} invalid · ${fmt(d.outside)} outside radius · ${fmt(d.period)} outside date window · ${fmt(d.subject)} possible subject · ${fmt(d.repeated)} repeats · ${fmt(d.conflict)} conflicting records · ${fmt(d.dimensions)} size or year · ${fmt(m.count-m.used.length)} beyond top nine.</p>
  <p>The middle half describes the observed price spread. It gives no probability that the property will sell in that range.</p>
  </details>`
 }
 for(const k of ['size','year','days','radius'])q(k).oninput=paint;
 q('file').onchange=async()=>{
  const token=++rev,f=q('file').files[0];if(!f)return;
  try{
   if(f.size>4e6)throw Error('Choose a file up to 4 MB.');
   const next=parse(await f.text(),today(),w.Property.parseCSV);
   if(token!==rev||ctx.signal?.aborted)return;
   imported=next;
   q('size').value=next.subject?.size??'';q('year').value=next.subject?.year??'';
   paint();q('msg').textContent='Imported '+next.db.sales.length+' sales. Compare above.'
  }catch(e){if(token===rev)q('msg').textContent='Import rejected. '+e.message+' Previous sample retained.'}
  finally{if(token===rev)q('file').value=''}
 };
 q('reset').onclick=()=>{
  rev++;imported=null;q('size').value=q('year').value='';q('msg').textContent='Imported rows cleared.';paint()
 };
 return (y,x)=>{
  if(!coordinates(y,x))return;
  const k=y+','+x;
  if(k===last)return;
  last=k;center={y,x};if(!imported?.subject)paint()
 }
}
w.Matches=Object.freeze({prepare,find,audit,influence,parse,render});
})(typeof window==='undefined'?globalThis:window);

