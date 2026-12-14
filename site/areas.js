(function(){
'use strict';
const d=window.DetroitAreas,esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=x=>x.toLowerCase().replace(/[^a-z0-9]/g,''),num=x=>x==null?'—':Math.round(x).toLocaleString('en-US'),usd=x=>x==null?'—':'$'+num(x);
const kpi=(title,val,note)=>`<div class="kpi"><small>${title}</small><strong>${val}</strong><span class="small muted">${note}</span></div>`;
const layers={
 n:['Two-unit parcels',[50,100,250,500],num,a=>a.n],
 price:['Latest sale median',[50000,80000,120000,175000],usd,a=>a.quart[1]],
 year:['Median year built',[1915,1925,1935,1945],n=>n??'—',a=>a.year],
 area:['Median floor area (ft²)',[1600,2000,2400,2800],num,a=>a.area],
 count:['Eligible sale records',[15,30,60,120],num,a=>a.sn]
}, colors=['#bae9d8','#78cfbe','#409e9c','#246e7f','#133e58'];
const state={chosen:null,layer:'n',q:'',priced:false};
function render(root,ctx){
 const $=s=>root.querySelector(s),city=ctx.cities.find(c=>c.id===14),all=d.areas,byKey=new Map(all.map(a=>[norm(a.name),a]));
 if(!state.chosen)state.chosen=norm(all.slice().sort((a,b)=>b.sn-a.sn)[0].name);
 root.innerHTML=`<style>
 .dt-top{display:grid;gap:16px;grid-template-columns:minmax(0,1.34fr) minmax(310px,1fr)}
 .dt-map{background:var(--bg);border-radius:12px;position:relative;overflow:hidden}
 .dt-map svg{width:100%;display:block}.dt-map path[data-place]{cursor:pointer}.dt-map path[data-place]:hover{stroke:#de803d;stroke-width:3}
 .dt-caption{position:absolute;right:9px;bottom:10px;font-size:12px;padding:4px 7px;background:var(--panel);border-radius:5px;pointer-events:none;max-width:82%}
 .dt-key{display:flex;gap:12px;flex-wrap:wrap;font-size:12px}.dt-key i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px}
 .dt-profile .grid2{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.dt-profile .kpi{padding:10px}.dt-profile .kpi strong{font-size:22px}
 .dt-compare{max-height:365px}.dt-compare .dt-on td{background:var(--sel)}.dt-compare button{text-align:left;white-space:normal;min-width:116px}
 .dt-dist{display:flex;justify-content:space-between;margin:9px 0;gap:8px}.dt-dist div:nth-child(2){text-align:center}.dt-dist div:last-child{text-align:right}
 .dt-dist b{display:block;font-size:16px}.dt-top section{align-content:start}
 @media(max-width:1150px){.dt-top{grid-template-columns:minmax(0,1fr)}}@media(max-width:540px){.dt-caption{font-size:11px;bottom:4px;right:4px}.dt-top{gap:10px}}
 </style><div class="stack">
 <section class="panel stack"><div class="between"><div><div class="eyebrow">Detroit city limits · Assessor records</div><h2 style="margin:5px 0 0">Inside the two-unit market</h2></div><span class="tag">${esc(d.asof)} snapshot</span></div>
 ${ctx.city.id!==14?`<div class="notice">The neighborhood pilot covers Detroit only. The toolbar still points to ${esc(ctx.city.n)}. All figures below use Detroit.</div>`:''}
 <p class="muted">Two-family and duplex classifications narrow the search to a specific type of property. Sale figures use the last transfer recorded on each parcel, dated 2023–25. Some transfers can involve distress, related parties or multiple parcels.</p>
 <div class="grid4">${kpi('Two-unit parcels',num(d.city.n),'Two assessor codes')}${kpi('Neighborhoods shown',num(all.length),'25+ parcels per area')}${kpi('Median year built',d.city.year,num(d.city.yn)+' usable years')}${kpi('Latest sale median',usd(d.city.quart[1]),num(d.city.sn)+' eligible transfers')}</div>
 </section>
 <div class="dt-top">
 <section class="panel stack"><div class="between"><h2>Detroit neighborhoods</h2><label>Color by<select id="dt-layer">${Object.entries(layers).map(([k,l])=>`<option value="${k}">${l[0]}</option>`).join('')}</select></label></div>
 <div class="dt-map"><svg id="dt-shapes" viewBox="0 0 795 580" role="img" aria-label="Detroit neighborhoods. Use the neighborhood selector to inspect any area."></svg><div class="dt-caption" aria-hidden="true"></div></div>
 <div class="dt-key"></div><div class="muted small">Choose a shape or use the neighborhood menu. Gray means no published value for this layer. The highlighted areas cover ${Math.round(100*all.reduce((s,a)=>s+a.n,0)/d.city.n)}% of the city’s two-unit parcels across all layers.</div></section>
 <section class="panel stack dt-profile"><label>Neighborhood<select id="dt-select">${all.map(a=>`<option value="${norm(a.name)}">${esc(a.name)}</option>`).join('')}</select></label>
 <div class="stack" id="dt-view" aria-live="polite"></div></section>
 </div>
 <section class="panel stack"><div class="between"><h2>What rent would the deal need?</h2><span class="tag">${ctx.inv?'Pure rental · 25% down':'Owner-occupied · 3.5% down'}</span></div>
 <p class="muted small" id="dt-basis"></p><div class="fields"><label>Building price ($)<input type="number" min="10000" max="5000000" step="1" id="dt-price" required></label><label>Upfront work ($)<input type="number" min="0" max="2000000" step="1" id="dt-work" required></label><label>Annual premium ($)<input type="number" min="0" max="100000" step="any" id="dt-premium" required></label><label>Property tax (%)<input type="number" min="0" max="20" step="any" id="dt-tax" required></label></div>
 <div id="dt-out" aria-live="polite"></div>
 <div class="between"><span class="muted small">Two owners · Ten years · 8% fund return · Pretax · Fixed rate</span><button data-dt-reset>Restore assumptions</button></div>
 <div class="notice">Actual leases and condition are unknown. Verify the tax reset, insurance, legal unit count and inspection history before estimating returns. Changing neighborhoods resets the test.</div></section>
 <section class="panel stack"><div class="between"><h2>Compare neighborhoods</h2><button data-dt-export>Export CSV ↓</button></div>
 <div class="row"><label>Find neighborhood<input type="search" id="dt-find" placeholder="Search by name"></label><label><input type="checkbox" id="dt-priced">Show sale medians only</label><span class="small muted" id="dt-count"></span></div>
 <div id="dt-list" class="table-wrap dt-compare" tabindex="0" aria-label="Neighborhood evidence table"></div>
 <div class="small muted">Sorted by the selected map layer, highest first. Assessment is the current roll’s median assessed value, distinct from an appraisal or sale price.</div></section>
 <section class="panel stack"><h2>Property types across the city</h2>
 <div class="table-wrap" role="region" tabindex="0" aria-label="Detroit property types"><table><thead><tr><th>Assessor use</th><th>Parcels</th><th>Median year</th><th>Median ft²</th><th>Eligible sales</th><th>Sale median</th></tr></thead><tbody>${Object.entries(d.types).map(([name,r])=>`<tr><td>${esc(name)}</td><td>${num(r.n)}</td><td>${r.year??'—'}</td><td>${num(r.area)}</td><td>${num(r.sn)}</td><td>${usd(r.quart[1])}</td></tr>`).join('')}</tbody></table></div>
 <details><summary>Selection, missing records and limitations</summary>
 <p>Each observation is one current parcel classified as TWO FAMILY or DUPLEX in the main analysis. HALF DUPLEX and INCOME BUNGALOW are excluded. Three- and four-family records appear only in the city comparison. The one-building count is ${num(d.city.one)} of ${num(d.city.n)}. Assessor codes cannot verify habitable units.</p>
 <p>There were ${num(d.city.latest)} parcel records with a last transfer dated 2023–25. We kept ${num(d.city.sn)} values between $10,000 and $2 million, including endpoints. The price interval removes many nominal transfers but can also exclude low-priced homes. A later sale replaces an earlier sale on the same parcel. Medians use nominal dollars rounded to $100 and require 15 observations. Physical medians each require 10 usable values.</p>
 <p>Current city boundaries differ from the metro study area. Prices here reflect a different date, geography, dataset and property type. Verify rents locally. The latest selected two-unit parcel modification in this snapshot was ${esc(d.modified)}.</p></details>
 <div class="row small"><span>City of Detroit open data</span><a target="_blank" rel="noopener" href="https://services2.arcgis.com/qvkbeam7Wirps6zC/arcgis/rest/services/parcel_file_current/FeatureServer/0">Assessor roll ↗</a><a target="_blank" rel="noopener" href="https://services2.arcgis.com/qvkbeam7Wirps6zC/arcgis/rest/services/Current_City_of_Detroit_Neighborhoods/FeatureServer/0">Boundary source ↗</a><a target="_blank" rel="noopener" href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/areas.md">Research notes ↗</a></div></section>
 </div>`;
 let listed=[];
 const select=$('#dt-select'),metric=$('#dt-layer'),map=$('#dt-shapes'),search=$('#dt-find'),priced=$('#dt-priced');
 function caption(a){
   const m=layers[state.layer];$('.dt-caption').textContent=a.name+' · '+m[2](m[3](a))
 }
 function draw(){
   const [,cuts,format,get]=layers[state.layer];
   const paths=Object.entries(d.shapes).map(([key,path])=>{
     const a=byKey.get(key),v=a?get(a):null,fill=v==null?'var(--line)':colors[cuts.filter(c=>v>=c).length];
     return `<path ${a?'data-place="'+key+'"':''} d="${path}" fill="${fill}" fill-rule="evenodd">${a?`<title>${esc(a.name)} · ${format(v)}</title>`:''}</path>`
   });
   map.innerHTML=`<g stroke="var(--panel)" stroke-width="1.4">${paths.join('')}</g><path d="${d.shapes[state.chosen]}" fill="none" pointer-events="none" stroke="#e77b2c" stroke-width="4"/>`;
   $('.dt-key').innerHTML=colors.map((c,i)=>`<span><i style="background:${c}"></i>${i?format(cuts[i-1])+'+':'&lt;'+format(cuts[0])}</span>`).join('');
   caption(byKey.get(state.chosen));
 }
 function list(){
   const get=layers[state.layer][3];
   listed=all.filter(a=>(!state.priced||a.quart[1]!=null)&&a.name.toLowerCase().includes(state.q.trim().toLowerCase())).sort((a,b)=>(get(b)??-1)-(get(a)??-1));
   $('#dt-count').textContent=listed.length+' of '+all.length;
   $('#dt-list').innerHTML=`<table><thead><tr><th>Area</th><th>Parcels</th><th>Median year</th><th>Median ft²</th><th>Assessment</th><th>Eligible sales</th><th>Sale median</th></tr></thead><tbody>${listed.map(a=>`<tr class="${state.chosen===norm(a.name)?'dt-on':''}"><td><button class="flat" data-place="${norm(a.name)}">${esc(a.name)}</button></td><td>${num(a.n)}</td><td>${a.year??'—'}</td><td>${num(a.area)}</td><td>${usd(a.assessed)}</td><td>${num(a.sn)}</td><td>${usd(a.quart[1])}</td></tr>`).join('')}</tbody></table>`;
   $('[data-dt-export]').disabled=!listed.length;
 }
 const inputs=['price','work','premium','tax'].map(x=>$('#dt-'+x)),defaults=Finance.defaults(city,ctx.inv);
 function compute(){
   const dest=$('#dt-out');
   if(inputs.some(el=>!el.checkValidity())){dest.innerHTML='<div class="notice">Enter values within the stated ranges.</div>';return}
   const [p,reno,ins,t]=inputs.map(el=>el.valueAsNumber);
   const x={...defaults,p,reno,ins,t,utilities:p*.003/12},s=Finance.solve(x),cash=Finance.run(x,true).cash;
   dest.innerHTML=`<div class="grid3">${kpi('Required monthly rent',usd(s.rent),'Each unit · year one')}${kpi('Tenant yield at parity',s.tenantYield==null?'—':s.tenantYield.toFixed(2)+'%','Leased units only')}${kpi('Cash at closing',usd(cash),'Per owner · includes work')}</div>
   <p class="small muted" style="margin-top:11px">The required rent makes buying tie renting and investing at a ${x.rate.toFixed(2)}% note under the model. ${ctx.inv?'Outside housing costs cancel.':'The shared unit avoids the same rent.'} Confirm financing separately. <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/finance.md" target="_blank" rel="noopener">Model terms ↗</a></p>`;
 }
 function load(){
   const a=byKey.get(state.chosen),price=a.quart[1];
   select.value=state.chosen;
   $('#dt-view').innerHTML=`<div><div class="eyebrow">Selected area</div><h2 style="margin:5px 0">${esc(a.name)}</h2></div>
   <div class="grid2">${kpi('Two-unit parcels',num(a.n),num(a.one)+' coded with one building')}${kpi('Median year built',a.year??'—',num(a.yn)+' valid records')}${kpi('Median floor area',a.area?num(a.area)+' ft²':'—',num(a.an)+' valid records')}${kpi('Median assessment',usd(a.assessed),num(a.en)+' valid records')}</div>
   <div><h3>Transfers · 2023–25</h3><p class="muted small">${num(a.sn)} of ${num(a.latest)} latest transfers in the window cleared the price filter.</p>${price?`<div class="dt-dist">${a.quart.map((v,i)=>`<div><small>${['Lower 25%','Median','Upper 25%'][i]}</small><b>${usd(v)}</b></div>`).join('')}</div>
   <div class="notice">The middle half of eligible prices spans ${usd(a.quart[2]-a.quart[0])}. A single price can mask very different conditions.</div>`:'<div class="notice">We withhold the price distribution below 15 eligible sales. Use a listing price in the test below.</div>'}</div>`;
   $('#dt-basis').textContent=`${a.name} · Starting price uses ${price?'the area’s filtered historical sale median':'the Detroit metro estimate because this area has too few eligible sales'}. Initial work defaults to $25,000. Starting premium, tax rate and ${defaults.v}% vacancy use Detroit metro assumptions. Substitute actual figures.`;
   [price||defaults.p,25000,defaults.ins,Number(defaults.t.toFixed(6))].forEach((v,i)=>inputs[i].value=v);
   compute();draw();list()
 }
 inputs.forEach(el=>el.oninput=compute);
 search.value=state.q;priced.checked=state.priced;metric.value=state.layer;
 search.oninput=()=>{state.q=search.value;list()};
 priced.onchange=()=>{state.priced=priced.checked;list()};
 metric.onchange=()=>{state.layer=metric.value;draw();list()};
 select.onchange=()=>{state.chosen=select.value;load()};
 const choose=e=>{const match=e.target.closest('[data-place]');if(match){state.chosen=match.dataset.place;load();if(match.tagName==='BUTTON')select.scrollIntoView({block:'center'})}};
 map.onclick=$('#dt-list').onclick=choose;
 map.onpointermove=e=>caption(byKey.get(e.target.dataset.place)||byKey.get(state.chosen));
 map.onpointerleave=()=>caption(byKey.get(state.chosen));
 $('[data-dt-reset]').onclick=load;
 $('[data-dt-export]').onclick=()=>Exports.save('detroit-two-unit-roll-'+d.asof,[['Area','Parcels','One building','Median build year','Year coverage','Median floor area ft2','Area coverage','Median assessed USD','Assessment coverage','Last sale 2023-25','Eligible transfers','P25 USD','Median USD','P75 USD'],...listed.map(a=>[a.name,a.n,a.one,a.year,a.yn,a.area,a.an,a.assessed,a.en,a.latest,a.sn,...a.quart].map(x=>x??''))],false);
 load()
}
window.Areas={render};
})();
