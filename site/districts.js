(function(){
'use strict';
const n=x=>Number.isFinite(x)?x.toLocaleString('en-US'):'—';
const usd=x=>Number.isFinite(x)?'$'+n(x):'—';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const estimate=(x,m,f)=>`${f(x)}${x!=null&&m!=null?` <small>±${f(m)}</small>`:''}`;
const link='https://www.census.gov/programs-surveys/acs/data/summary-file.html';
function share(c){
 const [all,two,,three]=c.stock;
 return all&&two!=null&&three!=null?(two+three)/all:null;
}
function pct(c){const p=share(c);return p==null?'—':(100*p).toFixed(1)+'%'}
function band(q,cap){
 const [all,ok,l,m,h]=q;
 if(l==null)return `<p class="small muted">Withheld · ${ok} of ${all} tracts qualify. Five are required.</p>`;
 return `<div class="ct-band"><b>${usd(l)}</b><div class="ct-track" aria-hidden="true"><span style="left:${100*l/cap}%;width:${100*(h-l)/cap}%"></span><i style="left:${100*m/cap}%"></i></div><b>${usd(h)}</b></div>
 <small>Median ${usd(m)} · ${n(ok)} of ${n(all)} tracts qualify</small>`;
}
function ledger(city,data){
 return [['CBSA','County FIPS','County','Median 1BR','1BR MOE','Median 2BR','2BR MOE','Housing units','Units in duplexes','Duplex MOE','Units in 3–4','3–4 MOE','Tracts','Retained','2BR tract P25','2BR tract median','2BR tract P75','Vintage'], ...data.counties.map(c=>[city.cbsa,c.fips,c.name,...c.rent,...c.stock,...c.q,'ACS 2020–24'])];
}
function render(root,ctx){
 const city=ctx.city, data=Districts.rows[city.cbsa];
 if(!data){root.textContent='County estimates unavailable in this geography.';return}
 const arr=data.counties.slice().sort((a,b)=>b.stock[0]-a.stock[0]),q=data.q;
 const cap=Math.max(1,q[4],...arr.map(c=>c.q[4]));
 const kpi=(a,b,c)=>`<div class="kpi"><small>${a}</small><strong>${b}</strong><small>${c}</small></div>`;
 const one=arr.length===1;
 root.innerHTML=`<style>
 .ct-band{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--ink);margin:5px 0}
 .ct-track{position:relative;flex:1;min-width:45px;background:var(--soft);height:10px;border-radius:4px}
 .ct-track span,.ct-track i{position:absolute;border-radius:3px;background:var(--accent);height:100%;min-width:2px}
 .ct-track i{width:3px;background:var(--ink);height:20px;top:-5px}
 #ct-list td:first-child,#ct-list th:first-child{text-align:left}
 #ct-list tr[aria-selected=true]{background:var(--sel)}
 #ct-list .table-wrap{max-height:390px}
 </style>
 <div class="stack">
 <section class="panel stack"><div class="between"><div><div class="eyebrow">2020–24 American Community Survey · ${n(arr.length)} ${one?'county or equivalent':'counties or equivalents'}</div>
 <h2>Inside the ${esc(city.n)} metro</h2></div><button id="ct-export">County data · Excel ↓</button></div>
 <div class="grid2"><div><h3>How much do two-bedroom rents vary?</h3>
 <p class="muted">Each tract contributes one median monthly gross rent, including tenant-paid utilities. The green band shows the middle half of qualifying tract medians. The dark marker shows the midpoint of the distribution.</p></div>
 <div><div class="eyebrow">Across the metro</div>${band(q,cap)}<p class="small muted">Survey figures cover occupied rentals across building types. Verify current asking rents and utility terms separately.</p></div></div>
 <label>Explore a county or equivalent<select id="ct-pick">${arr.map(c=>`<option value="${c.fips}">${esc(c.name)}</option>`).join('')}</select></label>
 </section><div id="ct-focus" class="stack" aria-live="polite"></div>
 ${one?'':`<section class="panel stack"><div class="between"><h2>Compare counties</h2><label>Order by<select id="ct-sort"><option value="total">Housing units</option><option value="share">2–4 unit share</option><option value="rent">Two-bedroom rent</option><option value="name">County name</option></select></label></div><div id="ct-list"></div></section>`}
 <details class="panel"><summary>Coverage, uncertainty and sources</summary>
 <p>County medians describe renters directly. The band instead gives equal weight to each usable tract. A tract needs a positive two-bedroom estimate and a reported 90% margin of error no higher than 30% of that estimate. Fewer than five qualifying tracts suppress the band. These display rules are research judgments.</p>
 <p>Figures after ± are Census 90% margins of error. A dash denotes missing data. Housing stock includes occupied and vacant units. County boundaries, rents and counts come from a different sample and period than the purchase model. Changing occupancy does not change these observations.</p>
 <a href="${link}" target="_blank" rel="noopener">Census ACS tables B25031 and B25024 ↗</a> · <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/districts.md" target="_blank" rel="noopener">County crosswalk and checks ↗</a></details>
 </div>`;
 const get=x=>root.querySelector('#ct-'+x);
 function focus(){
   const c=arr.find(x=>x.fips===get('pick').value),[one,m1,two,m2]=c.rent,[all,duplex,md,tri,mt]=c.stock;
   get('focus').innerHTML=`<div class="grid4">${kpi('1 bedroom · monthly',usd(one),m1==null?'Margin unavailable':'±'+usd(m1))}${kpi('2 bedrooms · monthly',usd(two),m2==null?'Margin unavailable':'±'+usd(m2))}${kpi('Units in duplexes',n(duplex),md==null?'Margin unavailable':'±'+n(md))}${kpi('2–4 unit share',pct(c),'Of '+n(all)+' housing units')}</div>
   <section class="panel grid2"><div><h3>${esc(c.name)}</h3><p><a href="#areas/${city.id}/${ctx.inv?'rental':'owner'}/${c.fips}">View parcels in this county →</a></p><p>There are ${estimate(duplex,md,n)} housing units in two-unit buildings and ${estimate(tri,mt,n)} in three- or four-unit buildings. These counts describe homes, not buildings for sale.</p></div><div><div class="eyebrow">Local tract rent spread · 2 bedrooms</div>${band(c.q,cap)}</div></section>`;
   for(const tr of root.querySelectorAll('[data-county]'))tr.closest('tr').setAttribute('aria-selected',String(tr.dataset.county===c.fips));
 }
 function table(){
   const order=get('sort').value;
   const key=c=>order==='share'?share(c):order==='rent'?c.rent[2]:c.stock[0];
   const sorted=arr.slice().sort((a,b)=>order==='name'?a.name.localeCompare(b.name):(key(b)??-1)-(key(a)??-1));
   get('list').innerHTML=`<div class="table-wrap"><table><thead><tr><th>County</th><th>2BR gross rent</th><th>Units in duplexes</th><th>2–4 unit share</th><th>Tracts used</th></tr></thead><tbody>${sorted.map(c=>`<tr><td><button class="flat" data-county="${c.fips}">${esc(c.name)}</button></td><td>${estimate(c.rent[2],c.rent[3],usd)}</td><td>${estimate(c.stock[1],c.stock[2],n)}</td><td>${pct(c)}</td><td>${n(c.q[1])} / ${n(c.q[0])}</td></tr>`).join('')}</tbody></table></div>`;
   focus();
 }
 get('pick').onchange=focus;
 if(!one){
  get('sort').onchange=table;
  get('list').onclick=e=>{const btn=e.target.closest('[data-county]');if(btn){get('pick').value=btn.dataset.county;focus();get('pick').scrollIntoView({block:'center'})}};
  table();
 }else focus();
 get('export').onclick=()=>Exports.save('counties-'+city.cbsa,ledger(city,data),true);
}
window.DistrictView={render,share,ledger};
})();
