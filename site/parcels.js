/* View-only raster tiles. Census starting areas and all financing data are local. */
(function(){
'use strict';
const service='https://tiles.arcgis.com/tiles/KzeiCaQsMoeCfoCq/arcgis/rest/services/Regrid_Nationwide_Parcel_Boundaries_v1/MapServer';
const viewer='https://www.arcgis.com/apps/mapviewer/index.html';
const layer='a2050b09baff493aa4ad7848ba2fac00';
const fmt=n=>Number.isFinite(n)?n.toLocaleString('en-US'):'Unavailable';
const usd=n=>Number.isFinite(n)?(n<-.5?'−':'')+'$'+fmt(Math.round(Math.abs(n))):'Unavailable';
const kpi=(name,v,note)=>`<div class="kpi"><small>${name}</small><strong>${v}</strong><small>${note}</small></div>`;
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const tractName=n=>String(Number(n)/100);
const source='https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2024.html';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const allowed=c=>c.rent[2]>150&&c.rent[3]!=null&&c.rent[3]<=.3*c.rent[2];
let live=false;
function zone(cbsa,requested){
 const all=Districts.rows[cbsa].counties.slice().sort((a,b)=>b.stock[1]-a.stock[1]||b.stock[0]-a.stock[0]);
 const raw=typeof requested==='string'&&/^[0-9]{5}([0-9]{6})?$/.test(requested)?requested:'';
 const county=all.find(c=>c.fips===raw.slice(0,5))||all[0];
 const starts=ParcelStarts.rows[county.fips];
 const tract=starts.find(t=>county.fips+t[0]===raw)||starts[0];
 return {cbsa,all,county,starts,tract,geoid:county.fips+tract[0]};
}
function arc(lat,lon,zoom,find=''){
 const u=new URL(viewer);
 u.searchParams.set('layers',layer);
 if(find)u.searchParams.set('find',find);
 else{
   u.searchParams.set('center',lon.toFixed(6)+','+lat.toFixed(6));
   u.searchParams.set('level',String(Math.min(17,zoom)));
 }
 return u.href;
}
function world(lat,lon,z){
 const scale=256*2**z;
 return [scale*(lon+180)/360,scale*(1-Math.asinh(Math.tan(clamp(lat,-85,85)*Math.PI/180))/Math.PI)/2];
}
function place(x,y,z){
 const scale=256*2**z;
 return [Math.atan(Math.sinh(Math.PI*(1-2*y/scale)))*180/Math.PI,x/scale*360-180];
}
function mapPanel(root,signal,id,updateMatches){
 const q=id=>root.querySelector('#pc-'+id),box=q('viewport'),tiles=q('tiles');
 let lat,lon,z=17,start,drag=null,run=0,streets=true,lines=true;
 const cache=new Map();
 const overlay=Acquire.mapped(q('evidence'),id);
 function center(y,x){
   lat=clamp(y,17,73);lon=clamp(x,-179,-60);draw()
 }
 function move(dx,dy){const [x,y]=world(lat,lon,z);center(...place(x+dx,y+dy,z))}
 function zoom(d){z=clamp(z+d,15,18);draw()}
 function paint(url,x,y,size,type){
   let img=cache.get(url);
   if(!img){
     img=new Image();img.alt='';img.draggable=false;img.referrerPolicy='origin';img.className='pc-'+type;
     img.src=url;tiles.append(img);cache.set(url,img)
   }
   img.style.cssText=`width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
   return img
 }
 function draw(){
   const token=++run;
   q('external').href=arc(lat,lon,z);
   q('coord').textContent=lat.toFixed(5)+', '+lon.toFixed(5)+' · zoom '+z;
   q('plus').disabled=z===18;q('minus').disabled=z===15;
   q('gate').hidden=live;q('map').hidden=!live;
   if(!signal.aborted)updateMatches(lat,lon);
   if(!live||signal.aborted)return;
   const [cx,cy]=world(lat,lon,z),w=box.clientWidth,h=box.clientHeight;
   if(!w||!h)return;
   if(overlay)overlay(lat,lon,z,cx,cy,w,h,q('markers'));
   const keep=new Set(),required=[];
   tiles.style.transform='';
   for(const kind of ['street','boundary']){
     if(kind==='street'?!streets:!lines)continue;
     const level=kind==='street'?z:Math.min(z,17),size=256*2**(z-level);
     const left=Math.round(cx-w/2),top=Math.round(cy-h/2);
     for(let x=Math.floor(left/size);x*size<left+w;x++)for(let y=Math.floor(top/size);y*size<top+h;y++){
       const url=kind==='street'?`https://tile.openstreetmap.org/${level}/${x}/${y}.png`:`${service}/tile/${level}/${y}/${x}`;
       keep.add(url);
       const img=paint(url,x*size-left,y*size-top,size,kind);
       required.push(img)
     }
   }
   for(const [key,img] of cache)if(!keep.has(key)){img.remove();cache.delete(key)}
   const report=()=>{
     if(run!==token||signal.aborted)return;
     const done=required.filter(i=>i.complete);
     const fail=done.filter(i=>!i.naturalWidth);
     const pending=done.length<required.length;
     q('status').textContent=pending?'Loading map…':fail.length?'Some map tiles could not load. Retry or open the ArcGIS viewer.':lines?'Boundary layer loaded · empty areas can have no mapped lots.':'Parcel outlines hidden.';
     q('retry').hidden=!fail.length;
     q('status').dataset.load=pending?'loading':fail.length?'error':'ready';
     for(const i of fail)i.style.visibility='hidden'
   };
   for(const i of required){i.onload=i.onerror=report}
   report()
 }
 q('load').onclick=()=>{live=true;draw();box.focus({preventScroll:true})};
 q('off').onclick=()=>{live=false;tiles.replaceChildren(q("markers"));cache.clear();draw()};
 q('retry').onclick=()=>{for(const [k,img] of cache)if(img.complete&&!img.naturalWidth){img.remove();cache.delete(k)}draw()};
 q('reset').onclick=()=>{z=17;center(...start)};
 q('plus').onclick=()=>zoom(1);q('minus').onclick=()=>zoom(-1);
 q('street').onchange=e=>{streets=e.target.checked;if(!streets)lines=q('boundary').checked=true;draw()};
 q('boundary').onchange=e=>{lines=e.target.checked;if(!lines)streets=q('street').checked=true;draw()};
 box.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   box.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId];
 };
 box.onpointermove=e=>{
   if(!drag||drag[2]!==e.pointerId)return;
   tiles.style.transform=`translate(${e.clientX-drag[0]}px,${e.clientY-drag[1]}px)`
 };
 box.onpointerup=e=>{
   if(!drag||drag[2]!==e.pointerId)return;
   const [x,y]=drag,dx=x-e.clientX,dy=y-e.clientY;
   drag=null;
   const r=box.getBoundingClientRect();
   if(Math.hypot(dx,dy)<5)move(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
   else move(dx,dy)
 };
 box.onlostpointercapture=box.onpointercancel=()=>{drag=null;tiles.style.transform=''};
 box.onkeydown=e=>{
   const d={ArrowRight:[90,0],ArrowLeft:[-90,0],ArrowUp:[0,-90],ArrowDown:[0,90]}[e.key];
   if(d)move(...d);else if(e.key==='+'||e.key==='=')zoom(1);else if(e.key==='-')zoom(-1);else if(e.key==='Home')q('reset').click();else return;
   e.preventDefault()
 };
 const ro=new ResizeObserver(()=>{if(live&&start)draw()});
 ro.observe(box);signal.addEventListener('abort',()=>{ro.disconnect();cache.clear()},{once:true});
 return (y,x)=>{start=[y,x];z=17;center(y,x)};
}
function proposal(x){
 const base=Finance.run(x,true),stressed=Research.stress(x);
 function ceiling(test){
   let low=1000,high=10000000;
   const gap=p=>test({...x,p,utilities:p*.003/12});
   if(gap(low)<0||gap(high)>0)return null;
   for(let i=0;i<35;i++){const mid=(low+high)/2;if(gap(mid)>=0)low=mid;else high=mid}
   return Math.floor(low)
 }
 return {base,stressed,limit:ceiling(t=>Finance.run(t,true).gap),safe:ceiling(Research.stress)}
}
function defaults(cbsa,inv){
 const bench=Benchmarks[cbsa];
 return {...AtlasStudy.inputs(MetroContext.rows[cbsa],inv,AtlasStudy.initial,bench.p),r:bench.r};
}
function render(root,ctx){
 const {city,inv,signal}=ctx,cbsa=city.cbsa;
 let current=ctx.zone||zone(cbsa);
 const q=k=>root.querySelector('#pc-'+k),benchmark=Benchmarks[cbsa],x=defaults(cbsa,inv);
 const fields=[['p','Building price ($)',1000,10000000],['r','Monthly rent per unit ($)',1,100000],['reno','Upfront work ($)',0,2000000],['t','Property tax (%)',0,25],['ins','Annual premium ($)',0,250000],['v','Vacancy (%)',0,100]];
 root.innerHTML=`<div class="stack pc">
 <section class="panel pc-lead">
 <div class="between"><div><div class="eyebrow">Parcel explorer &nbsp; / &nbsp; 387 metros</div><h2 id="pc-title">${escape(city.n)}</h2></div><a href="#districts/${city.id}/${inv?'rental':'owner'}">Compare counties →</a></div>
 <div class="grid2"><label>County or equivalent<select id="pc-county">${current.all.map(c=>`<option value="${c.fips}">${escape(c.name)}</option>`).join('')}</select></label>
 <label>Starting area · Census tract<select id="pc-tract"></select></label></div></section>
 <div class="pc-columns">
 <section class="panel pc-frame">
 <div class="between"><h3>Property boundaries</h3>${Acquired[city.id]?'<a href="#acquire/'+city.id+'/'+(inv?'rental':'owner')+'">Acquisitions</a>':''}<a id="pc-external" target="_blank" rel="noopener noreferrer">Inspect in ArcGIS ↗</a></div>
 <div id="pc-gate"><div>
 <svg viewBox="0 0 72 64" aria-hidden="true" width="80"><path d="M5 12l20-7 23 7 19-7v46l-19 7-23-7-20 7zm20-7v46m23-39v46M5 31l20-7 23 7 19-7M14 9v19m22 0v26m20-26v27" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="36" cy="27" r="6" fill="currentColor"/></svg>
 <h3 id="pc-start"></h3>
 <p>Explore lot lines over a street map. Pan to any block or open a specific address in ArcGIS.</p>
 <button class="primary" id="pc-load">Load parcel map</button>
 <p class="small">Loads the visible map area from Regrid via ArcGIS and OpenStreetMap for this session. Financial inputs stay here.</p>
 </div></div>
 <div id="pc-map" hidden>
 <div class="between pc-toolbar"><div class="row"><button id="pc-minus" aria-label="Zoom out">−</button><button id="pc-plus" aria-label="Zoom in">+</button><button id="pc-reset">Recenter</button></div>
 <label><input type="checkbox" id="pc-boundary" checked> Lots</label><label><input type="checkbox" id="pc-street" checked> Streets</label></div>
 <div class="pc-mapwrap">
 <div id="pc-viewport" tabindex="0" role="group" aria-label="Parcel map. Use arrow keys to pan, plus or minus to zoom, and Home to recenter."><div id="pc-tiles" aria-hidden="true"><canvas id="pc-markers"></canvas></div><span class="pc-pin" aria-hidden="true"></span></div>
 <div class="pc-credit">© <a href="https://regrid.com/" target="_blank" rel="noopener">Regrid / LOVELAND Technologies</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a></div>
 </div>
 <div class="between"><small id="pc-coord"></small><button class="flat" id="pc-off">Turn off map</button></div>
 <div class="row"><small id="pc-status" role="status"></small><button id="pc-retry" hidden>Retry</button></div>
 <div id="pc-evidence"></div><p class="small">Tap to center a lot or drag to pan. Open <b>Inspect in ArcGIS</b> and click the lot there for available parcel details. Panning keeps the selected tract’s statistics and assumptions fixed.</p>
 </div>
 <div class="pc-find"><label>Look up a full street address in ArcGIS<input id="pc-address" type="search" autocomplete="off" maxlength="180"></label><a class="btn" id="pc-find" target="_blank" rel="noopener noreferrer">Find address ↗</a></div>
 <small>Address searches go to ArcGIS only when opened. The map shows all property types. Verify legal boundaries, use and taxes with the local assessor.</small>
 </section>
 <section class="panel pc-info"><div class="eyebrow">Starting area · ACS 2020–24</div>
 <div id="pc-local" aria-live="polite"></div><div id="pc-options"></div>
 <p class="small muted">These survey estimates count housing units. They cannot identify individual duplexes, vacancies or listings. ± shows a 90% margin of error.</p>
 ${city.id===14?'<a href="#dt-study" id="pc-detroit">See Detroit’s assessor study ↓</a>':''}</section>
 </div>
 <section id="pc-matches" class="panel"></section>
 <section class="panel">
 <div class="between"><div><div class="eyebrow">${inv?'Pure rental · both units leased':'Owner-occupied · one unit leased'}</div>
 <h2>What price could the rent support?</h2></div><button id="pc-clear">Restore metro inputs</button></div>
 <p class="muted" id="pc-basis"></p>
 <div class="grid3">${fields.map(([k,label,min,max])=>`<label>${label}<input type="number" id="pc-${k}" min="${min}" max="${max}" step="any" required></label>`).join('')}</div>
 <div class="row pc-rents"><button id="pc-useTract">Try tract rent</button><button id="pc-useCounty">Try county rent</button><small id="pc-rentnote"></small></div>
 <div id="pc-results" aria-live="polite"></div>
 <details><summary>How the thresholds work</summary>
 <p>A ceiling is the largest whole-dollar building price where the modeled 10-year result per owner matches or beats renting and investing at 8%. Common bills start at 0.3% of the tested price. Tax and repair amounts vary with value. A dash means the crossing falls outside $1,000–$10 million.</p>
 <p>${inv?'25% down at 7.98% with no FHA insurance.':'3.5% down at 7.23% using modeled FHA premiums. The owners share one unit and avoid its rent.'} Assumes two equal owners, self-management, 3% price and rent growth, a fixed loan, 3% buying and 6% selling costs. Stress cuts rent and avoided rent by 10%, adds two vacancy points, raises insurance 25% and increases annual repairs from 1.5% to 2% with a $4,000 floor.</p>
 <p>Tax and insurance fields include any rental adjustments. The rent buttons subtract $150 monthly from gross two-bedroom survey rent for utilities. Disabled where the estimate is missing, the margin exceeds 30% or the deduction exceeds rent. Inspect before relying on these estimates.</p>
 <a href="#pricing/${city.id}/${inv?'rental':'owner'}">See the local price screen</a></details></section>
 <details class="panel"><summary>Coverage, sources and sharing</summary>
 <p>Up to four starting points per county favor tracts with substantial small multifamily housing on less land. These are navigation aids. Cross-county metros can open outside the principal city. The map covers the surrounding area as you pan. A shared link reopens the starting tract and strategy. It excludes typed addresses, your pan position and cost edits.</p>
 <p><a href="${source}">Census Gazetteer</a> · <a href="https://www.census.gov/programs-surveys/acs/data/summary-file.html">ACS B25024 and B25031</a> · <a href="${service}">Regrid via ArcGIS</a> · <a href="https://regrid.com/">LOVELAND Technologies</a> · <a href="https://www.openstreetmap.org/fixthemap">Report street map issues</a> · <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/parcels.md">Method and limitations</a></p>
 </details>
 ${city.id===14?'<section id="dt-study" tabindex="-1"></section>':''}</div>`;
 if(city.id===14){
   Areas.render(root.querySelector('#dt-study'),ctx);
   q('detroit').onclick=e=>{e.preventDefault();const el=root.querySelector('#dt-study');el.scrollIntoView();el.focus({preventScroll:true})}
 }
 const startMap=mapPanel(root,signal,city.id,Matches.render(q('matches'),ctx));
 const dollars=n=>n==null?'—':usd(n);
 const input=k=>q(k).valueAsNumber;
 function compute(){
   if(fields.some(([k])=>!q(k).validity.valid)){q('results').textContent='Check the highlighted inputs. All six values are required.';return}
   const params={...x,...Object.fromEntries(fields.map(([k])=>[k,input(k)])),utilities:input('p')*.003/12};
   const {base,stressed,limit,safe}=proposal(params);
   const impact=v=>`<span class="${v>=0?'pos':'neg'}">${usd(v)}</span>`;
   q('results').innerHTML=`<div class="grid4">
   ${kpi('Base price ceiling',dollars(limit),'Whole building')}
   ${kpi('Stress ceiling',dollars(safe),safe==null?'Outside test range':usd(Math.abs(params.p-safe))+(params.p>safe?' above ceiling':' below ceiling'))}
   ${kpi('Tenant yield',base.tenantYield.toFixed(2)+'%',usd(base.cashFlow)+' cash / mo each')}
   ${kpi('Stressed gap',impact(stressed),'Per owner · 10 years')}</div>`
 }
 function reset(){
   for(const [k] of fields)q(k).value=Number(x[k].toFixed(5));
   q('rentnote').textContent='Using the metro rent assumption.';
   compute()
 }
 for(const [k] of fields)q(k).oninput=()=>{if(k==='r')q('rentnote').textContent='Using your rent estimate.';compute()};
 q('clear').onclick=reset;
 q('basis').textContent=`Starting inputs use the ${city.n} Local prices screen (${benchmark.basis.toLowerCase()}). Enter your own property figures. Changing markets or strategy resets edits. Changing tracts keeps them.`;
 const estimate=(n,m,fn=fmt)=>n==null?'Unavailable':fn(n)+(m==null?'':' ± '+fn(m));
 function pick(requested){
   current=zone(cbsa,requested);
   const {county:c,tract:t,starts,geoid}=current;
   ctx.locate(geoid);
   q('county').value=c.fips;
   q('tract').innerHTML=starts.map(a=>`<option value="${c.fips+a[0]}">Tract ${tractName(a[0])} · ${fmt(a[4])} units in duplexes</option>`).join('');
   q('tract').value=geoid;
   q('start').textContent=c.name+' · Tract '+tractName(t[0]);
   q('local').innerHTML=`<h3>Tract ${tractName(t[0])}</h3>
   <div class="pc-metric"><strong>${fmt(t[4])}</strong><span>units in duplexes</span></div>
   <small>${t[5]==null?'Margin unavailable':'± '+fmt(t[5])+' units'} · ${fmt(t[3])} total homes</small>
   <div class="line between"><span>Units in 3–4s</span><b>${estimate(t[6],t[7])}</b></div>
   <div class="line between"><span>2BR gross rent</span><b>${estimate(t[8],t[9],usd)}</b></div>
   <div class="line between"><span>County 2BR</span><b>${estimate(c.rent[2],c.rent[3],usd)}</b></div>
   <h3>Explore nearby stock</h3>`;
   q('options').innerHTML=starts.map(a=>`<button type="button" data-point="${c.fips+a[0]}" aria-pressed="${t===a}"><span>Tract ${tractName(a[0])}</span><b>${fmt(a[4])}</b></button>`).join('');
   for(const b of q('options').querySelectorAll('button'))b.onclick=()=>{pick(b.dataset.point);q('options').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
   q('address').placeholder='Street, city, state or ZIP';
   q('address').value='';find();
   for(const [label,obj] of [['Tract',{rent:[0,0,t[8],t[9]]}],['County',c]]){
     const btn=q('use'+label);
     btn.disabled=!allowed(obj);
     btn.textContent='Try '+label.toLowerCase()+' rent'+(btn.disabled?' · unavailable':' · '+usd(obj.rent[2]-150));
     btn.onclick=()=>{q('r').value=obj.rent[2]-150;q('rentnote').textContent='Using '+(label==='Tract'?'tract '+tractName(t[0]):c.name)+' gross rent less $150.';compute()}
   }
   startMap(t[1],t[2])
 }
 function find(){
   const address=q('address').value.trim(),a=q('find');
   if(address){a.href=arc(0,0,17,address);a.removeAttribute('aria-disabled')}
   else{a.removeAttribute('href');a.setAttribute('aria-disabled','true')}
 }
 q('address').oninput=find;q('address').onkeydown=e=>{if(e.key==='Enter'&&q('find').href)q('find').click()};
 q('county').onchange=e=>pick(e.target.value);q('tract').onchange=e=>pick(e.target.value);
 pick(current.geoid);reset()
}
window.Parcels=Object.freeze({render,zone,world,place,arc,defaults,proposal});
})();
