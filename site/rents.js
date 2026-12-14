/* Survey reference, sales screen, and private lease evidence. */
(function(w){
'use strict';
const focus=[28,41,54,35,51],study=[...focus,14,22,23,33,45,65,91,176,103,69,30,32,98,76,87,9,44,43,31,48];
const money=n=>Number.isFinite(n)?(n<0?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US'):'—';
const num=v=>v==null?'—':v.toLocaleString('en-US');
const esc=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const title=n=>Coverage.metros.find(m=>m.rank===n).n;
function localRate(raw,beds,utility){
 const i=(beds-1)*2,gross=raw?.[i],moe=raw?.[i+1],net=gross-utility;
 const valid=gross>0&&Number.isFinite(moe)&&moe>=0&&moe<=gross*.3&&net>moe&&utility>=0;
 return {gross,moe,base:valid?net:null,low:valid?net-moe:null,high:valid?net+moe:null}
}
function threshold(c,price,inv,work){
 const x=Deals.stress({...Finance.defaults({...c,p:price},inv),reno:work});
 // Identical units, including the housing alternative. Validate the crossing in whole dollars.
 const gap=r=>Finance.run({...x,r:r*.9,equiv:inv?0:r*.9},true).gap;
 const g=gap(0),m=(gap(10000)-g)/10000;
 if(!(m>0))return null;
 const cutoff=Math.max(0,Math.ceil(-g/m));
 return gap(cutoff)>=-.0001&&(!cutoff||gap(cutoff-1)<.0001)?cutoff:null
}
function represent(zip){
 const [pct,margin]=LocalStudy.mix?.[zip]||[];
 const known=Number.isFinite(pct)&&Number.isFinite(margin);
 return {known,pct,margin,weak:!known||pct<10||margin>=pct,label:known?pct.toFixed(1)+'% \u00b1 '+margin.toFixed(1)+' pp':'Unavailable'}
}
function screen(c,area,beds=2,utility=150,work=25000){
 const zip=area[0].match(/^ZIP (\d{5})$/)?.[1],rate=localRate(LocalStudy.zips[zip],beds,utility);
 const p=area[8],enough=p>0&&area[7]>=5;
 const required=[false,true].map(inv=>enough?threshold(c,p,inv,work):null);
 const mix=represent(zip);
 return {area,zip,rate,p,required,mix,flag:mix.weak||area[7]<10,room:required.map(n=>n!=null&&rate.low!=null?rate.low-n:null)}
}
function leases(entries,now){
 const seen=new Set(),vals=[];
 for(const row of entries){
  const [id,date,value]=row.map(s=>s.trim());
  if(!id&&!date&&!value)continue;
  const days=(Date.parse(now)-Date.parse(date))/86400000;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(days)||new Date(date).toISOString().slice(0,10)!==date||!id||seen.has(id.toLowerCase())||days<0||days>180||!Number.isFinite(+value)||+value<1||+value>100000)throw Error('Give each lease a unique code, a date in the past 180 days and rent above $0.');
  seen.add(id.toLowerCase());vals.push(+value)
 }
 vals.sort((a,b)=>a-b);
 const i=vals.length>>1;return {n:vals.length,median:vals.length<3?null:(vals[i]+vals[(vals.length-1)>>1])/2,min:vals[0],max:vals.at(-1)}
}
function render(root,ctx){
 const {city:c,inv}=ctx,mode=inv?'rental':'owner',side=+inv,q=k=>root.querySelector('#rt-'+k);
 const d=Acquired[c.id],extra=LocalStudy.more[c.cbsa],areas=(d?.zips||d?.areas||[]).filter(a=>/^ZIP \d{5}$/.test(a[0])&&a[1]>0);
 const panel=(a,b,t)=>`<div class="kpi"><small>${a}</small><strong>${b}</strong><small>${t}</small></div>`;
 const grid=(label,heads,rows)=>`<div class="table-wrap rt-list" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
 const cities=study.map(id=>`<a class="btn ${id===c.id?'primary':''}" href="#rents/${id}/${mode}">${esc(title(id))}</a>`);
 const counties=Districts.rows[c.cbsa].counties;
 const tracts=LocalStudy.tracts[c.cbsa]||counties.flatMap(a=>ParcelStarts.rows[a.fips].map(t=>[a.fips+t[0],t[3],null,t[4],t[5],t[6],t[7],null,null,t[8],t[9],null,null]));
 root.innerHTML=`<div class="stack rt">
 <section class="panel stack">
 <div class="between"><div><div class="eyebrow">Rent evidence · ${inv?'Rent both':'Share one unit'}</div><h2>${esc(c.n)}</h2></div><a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/rents.md">Methods and data ↗</a></div>
 <div class="row">${cities.slice(0,5).join('')}</div>
 <details><summary>Explore the other 20 research markets</summary><div class="row">${cities.slice(5).join('')}</div></details>
 <p>Occupied apartments of the selected size · ACS 2020–24. Gross rent includes certain utilities. These historical survey estimates mix building types and lease ages. Confirm current leases, unit condition and utility responsibility.</p>
 <div class="grid3"><label>Bedrooms per unit<select id="rt-beds"><option value="1">One</option><option value="2" selected>Two</option><option value="3">Three</option></select></label>
 <label>Tenant utilities / mo ($)<input id="rt-cost" type="number" min="0" max="5000" required value="150"></label>
 <label>Initial work / building ($)<input id="rt-work" required type="number" min="0" max="2000000" value="25000"></label></div>
 <small>$150 and $25,000 are editable assumptions. The stress case adds 25% to initial work. Prices use historical transfers where shown. No current asking price is implied.</small></section>
 <section id="rt-sales" class="panel stack" ${areas.length?'':'hidden'}></section>
 <section class="panel stack"><div class="between"><h2>Local rent evidence</h2><label>ZIP area anywhere in the US<input id="rt-zip" type="text" inputmode="numeric" maxlength="5" placeholder="Five digits"></label></div>
 <div id="rt-local" class="stack"></div>
 <details><summary>Check against recent signed leases</summary><p>Use distinct, similar units with the same bedroom count close to the building. Enter monthly lease rents after concessions and excluding tenant-paid utilities. Leave out listing asks. No names or addresses.</p>
 ${[1,2,3,4,5].map(i=>`<div class="grid3"><label>Unit code ${i}<input data-l="${i}" maxlength="24" autocomplete="off"></label><label>Lease date ${i}<input data-l="${i}" type="date"></label><label>Rent ${i} ($)<input data-l="${i}" type="number" min="1"></label></div>`).join('')}
 <div id="rt-check" role="status"></div></details></section>
 <section id="rt-stock" class="panel stack"></section>
 <section class="panel stack"><div class="between"><h2>${LocalStudy.tracts[c.cbsa]?'Small multifamily tracts':'Selected parcel starting areas'}</h2>
 <label>County<select id="rt-county">${counties.slice().sort((a,b)=>b.stock[1]-a.stock[1]).map(a=>`<option value="${a.fips}">${esc(a.name)}</option>`).join('')}</select></label></div>
 <div id="rt-tracts"></div><small>Survey counts refer to housing units. Only tracts with some estimated small multifamily stock enter the 25-market study. Other metros use starting points and two-bedroom data. The survey can miss smaller buildings.</small></section>
 <details class="panel"><summary>How to interpret uncertainty</summary><p>Each ± is a 90% Census margin of error for the survey estimate. The low reference subtracts that margin and the selected utility allowance. It is not a prediction interval or guaranteed rent. We withhold net comparisons when the margin exceeds 30%, is missing, or leaves a nonpositive low estimate. A Census ZIP area only approximates a postal ZIP. No inflation or rent growth adjustment is applied to historical observations.</p>
 <p>At the historical median price, both co-owners use the Deal Room's ten-year monthly model against the 8% fund scenario. Both units have the selected rent including equivalent housing if occupied. Rent falls 10%, vacancy rises three points, insurance and upfront work rise 25% and annual appreciation falls two points. The rest of the costs and financing are metro proxies. The local screen uses the survey margin before this separate downside test.</p>
 <a href="https://data.census.gov/table/ACSDT5Y2024.B25031">Census rent</a> · <a href="https://data.census.gov/table/ACSDT5Y2024.B25024">Building size</a> · <a href="#areas/${c.id}/${mode}">Local transfers</a></details>
 </div>`;
 let picked=null,records=[];
 function clearLeases(){for(const t of root.querySelectorAll('[data-l]'))t.value='';q('check').textContent=''}
 const gross=r=>r.gross?money(r.gross)+' ± '+money(r.moe):'Unavailable';
 const utilities=()=>q('cost').valueAsNumber,bed=()=>+q('beds').value;
 const valid=()=>q('cost').validity.valid&&q('work').validity.valid;
 const act=(rate,reason)=>ctx.review({rent:Math.round(rate),price:picked?.p,area:picked?.area[0]||c.n,source:reason+(picked?.flag?' (thin or mismatched evidence)':''),work:+q('work').value});
 function leaseCheck(){
  try{
   const ls=leases([1,2,3,4,5].map(i=>[...root.querySelectorAll('[data-l="'+i+'"]')].map(t=>t.value)),new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));
   const need=picked?.required[side];
   q('check').innerHTML=ls.median==null?ls.n+' of at least 3 dated leases.':`<b>${money(ls.median)} monthly median</b> · ${ls.n} leases · ${money(ls.min)} to ${money(ls.max)}. ${need!=null?money(ls.median-need)+' relative to stress requirement.':''} Small, user-selected sample. <button id="rt-use">Model lease median</button>`;
   if(q('use'))q('use').onclick=()=>{if(valid())act(ls.median,'User-entered lease sample')}
  }catch(e){q('check').textContent=e.message}
 }
 function inspect(){
  const zip=q('zip').value.trim(),rate=localRate(LocalStudy.zips[zip],bed(),utilities());
  const r=picked?.zip===zip?picked:null,mix=represent(zip);
  q('local').innerHTML=!valid()?'Check utilities and upfront work.':!zip?'Enter a ZIP area or inspect the county tracts below.':!LocalStudy.zips[zip]?'No matching survey data.':`<b>ZIP area ${esc(zip)} · ${bed()} BR · ${r?'matched by ZIP':'standalone lookup, metro selection unchanged'}</b>
  <div class="grid3">${panel('Gross rent',gross(rate),'ACS 90% margin')+panel('Less utilities',money(rate.base),'Monthly contract proxy')+panel('Low reference',money(rate.low),'After survey margin')}</div>
  <div class="notice"><b>Renters in two-unit buildings</b> &nbsp; ${mix.label} of renter households, all bedroom counts. ${mix.weak?'The duplex share is small or uncertain. Avoid using this area rent to value a duplex.':'The rent estimate still mixes building types.'} ${r&&r.area[7]<10?'Fewer than ten qualifying sales.':''} Check recent duplex leases. <a href="https://data.census.gov/table/ACSDT5Y2024.B25032">ACS B25032</a></div>
  ${r?.p?`<p>At ${money(r.p)} and ${money(+q('work').value)} of work, the monthly rent per unit required before stress is <b>${money(r.required[0])}</b> living in one or <b>${money(r.required[1])}</b> renting both.</p>`:''}
  ${!rate.base?'<p>Insufficient rent precision for a net comparison.</p>':r?.p?'<div class="row"><button id="rt-review" class="primary">Test low rent and repair costs →</button><small>Replaces the due diligence draft for this metro.</small></div>':''}`;
  if(q('review'))q('review').onclick=()=>act(rate.low,'Low ACS rent and historical price, unverified');
  leaseCheck()
 }
 function update(){
  const before=picked?.zip;
  records=valid()?areas.map(a=>screen(c,a,bed(),utilities(),+q('work').value)).sort((a,b)=>Number(a.flag)-Number(b.flag)||(b.room[side]??-Infinity)-(a.room[side]??-Infinity)||b.area[7]-a.area[7]):[];
  picked=records.find(r=>r.zip===(q('zip').value||before))||(!q('zip').value?records[0]:null);
  if(picked)q('zip').value=picked.zip;
  const measured=records.filter(r=>r.room[side]!=null),above=measured.filter(r=>r.room[side]>=0);
  if(areas.length)q('sales').innerHTML=`<h2>Where does local rent cover the stress case?</h2>
  <p>${esc(d.scope)} · ${esc(d.quality)} ${c.id===51?'Re-grouped by site ZIP.':''} Snapshot ${esc(d.asof)}. The median needs five eligible transfers since 2023. Check recent comparable sales for each building.</p>
  ${valid()?`<div class="notice"><b>${above.length} of ${measured.length}</b> ZIP areas with sufficient data meet the modeled rent requirement. <b>${above.filter(r=>r.flag).length}</b> of those need an extra check for thin sales or building mix. None have verified lease income.</div>`:''}
  ${!valid()?'Correct the input amounts above.':grid('ZIP rent screen',['ZIP','Transfers','Median price','Duplex share','Gross rent','Low reference','Required rent','Difference'],records.map((r,i)=>[`<button class="flat" data-rt="${i}">${esc(r.zip)}</button>`,num(r.area[7]),money(r.p),esc(r.mix.label)+(r.flag?' &middot; Check':''),gross(r.rate),money(r.rate.low),money(r.required[side]),`<b class="${r.room[side]<0?'neg':''}">${money(r.room[side])}</b>`]))}
  <small>Check marks fewer than 10 sales, a duplex share below 10% of renter households, or a missing or uncertain share. These judgment calls move areas lower in the list. Margins are in percentage points (pp). Difference = low rent reference less the required rent, per unit per month. A positive difference does not guarantee positive cash flow. <a href="#acquire/${c.id}/${mode}">Assessor sources and limitations</a></small>`;
  for(const b of root.querySelectorAll('[data-rt]'))b.onclick=()=>{picked=records[+b.dataset.rt];q('zip').value=picked.zip;clearLeases();inspect();q('local').scrollIntoView({block:'center'})};
  inspect();drawTracts()
 }
 function drawTracts(){
  const rows=tracts.filter(t=>t[0].startsWith(q('county').value)).sort((a,b)=>b[3]-a[3]);
  q('tracts').innerHTML=grid('Survey areas',['Tract','In duplexes','In 3–4s','Gross rent','Low reference'],rows.map(t=>{const r=localRate(t.slice(7),bed(),utilities());return [t[0],num(t[3])+' ± '+num(t[4]),num(t[5])+' ± '+num(t[6]),gross(r),valid()?money(r.low):'—']}));
 }
 q('stock').hidden=!extra;
 if(extra)q('stock').innerHTML=`<h2>Additional assessor coverage</h2><p>${esc(extra.scope)} · ${extra.year||'Year unavailable'} · <a href="${esc(extra.source)}">Agency data</a></p>`+grid('Additional assessor areas',['Local area','Two-family','Three-family','Median roll value'],extra.areas.slice().sort((a,b)=>b[1]-a[1]).map(a=>[esc(a[0]),num(a[1]),num(a[2]),money(a[3])]))+'<small>Roll values are not transaction prices. Coverage varies with the jurisdiction and classification system.</small>';
 q('zip').oninput=()=>{picked=records.find(r=>r.zip===q('zip').value);clearLeases();inspect()};
 for(const i of root.querySelectorAll('[data-l]'))i.oninput=leaseCheck;
 q('cost').oninput=q('work').oninput=update;q('beds').onchange=()=>{clearLeases();update()};q('county').onchange=drawTracts;update()
}
w.Rents={render,represent,localRate,threshold,leases,screen,focus,study};
})(typeof window==='undefined'?globalThis:window);

