'use strict'
const el=(p,t,s)=>{const a=document.createElement(t);a.textContent=s??'';p.append(a);return a}
const btn=(p,s,f)=>{const a=el(p,'button',s);a.onclick=f;return a}
function table(p,heads,rows){
 const t=el(p,'table')
 for(const [i,row] of [heads,...rows].entries()){
  const tr=el(t,'tr')
  row.forEach((v,j)=>el(tr,i&&j?'td':'th',v))
 }
}
function aggregate(d,start,end){
 const years=end-start+1,buckets=Array.from({length:13},()=>[0,0,0,0,0])
 const first=Date.UTC(start,0,1),n=(Date.UTC(end+1,0,1)-first)/86400000
 if(d.time.length!==n)throw Error('Incomplete dates')
 d.time.forEach((date,i)=>{
  const [m,h,l,r]=fields.map(k=>d[k][i])
  if(date!==new Date(first+i*86400000).toISOString().slice(0,10)||![m,h,l,r].every(Number.isFinite)||r<0||l>h)throw Error('Incomplete series')
  for(const b of [buckets[0],buckets[+date.slice(5,7)]]){
   b[0]+=m;b[1]+=r;b[2]+=h>=90;b[3]+=l<=32;b[4]++
  }
 })
 return buckets.map(([m,r,h,l,n])=>[m/n,r/years,h/years,l/years])
}
const fields=['temperature_2m_mean','temperature_2m_max','temperature_2m_min','precipitation_sum']
async function series(p,lat,lon,model,start,end){
 const base=model==='era5'?'archive-api.open-meteo.com/v1/archive':'climate-api.open-meteo.com/v1/climate'
 const url='https://'+base+'?'+new URLSearchParams({latitude:lat,longitude:lon,models:model,start_date:start+'-01-01',end_date:end+'-12-31',daily:fields.join(','),temperature_unit:'fahrenheit',precipitation_unit:'inch'})
 el(p,'a',model+' '+start+'–'+end+'  ').href=url
 const r=await fetch(url,{signal:AbortSignal.timeout(45000)})
 if(!r.ok)throw Error('HTTP '+r.status)
 const a=await r.json()
 if(a.daily_units.temperature_2m_mean!=='°F'||a.daily_units.precipitation_sum!=='inch')throw Error('Unexpected units')
 return aggregate(a.daily,start,end)
}
const months='Year Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const heads=['Mean °F','Precip in','≥90°F days','≤32°F nights']
async function loadClimate(p,lat,lon,lo,hi){
 const hist=el(p,'div','Loading historical weather…'),links=el(p,'details')
 el(links,'summary','Daily data and request links')
 try{
  const rows=await series(links,lat,lon,'era5',lo,hi)
  hist.replaceChildren()
  el(hist,'h3',lo+'–'+hi+' · ERA5 annual averages')
  table(hist,['Period',...heads],rows.map((r,i)=>[months[i],...r.map(x=>x.toFixed(1))]))
 }catch(e){hist.textContent='History unavailable · '+e.message}
 btn(p,'Refresh daily analysis',()=>{p.replaceChildren();loadClimate(p,lat,lon,lo,hi)})
}
const $=id=>document.getElementById(id)
const hazards={RFLD:'River flooding',CFLD:'Coastal flooding',WFIR:'Wildfire',HRCN:'Hurricane',TRND:'Tornado',HWAV:'Heat wave',DRGT:'Drought',ERQK:'Earthquake'}
const grid=fetch('climate.json',{cache:'no-store'}).then(r=>r.json()).catch(()=>null)
async function showGrid(p,key){
 const g=await grid,v=g?.values[key]
 if(!v){p.textContent='Climate grid unavailable';return}
 p.replaceChildren()
 el(p,'h3','1991–2020 · monthly normals')
 table(p,['Period','Mean °F','Precipitation in'],months.map((m,i)=>[m,v[2*i]??'—',v[2*i+1]??'—']))
 el(p,'small','PRISM Group, Oregon State University · https://prism.oregonstate.edu · accessed '+g.date+' · 4 km. A dash indicates missing grid data.')
}
function meanRange(a,origin,lo,hi){
 const slice=a.slice(lo-origin,hi-origin+1)
 return lo>=origin&&hi>=lo&&slice.length===hi-lo+1&&slice.every(Number.isFinite)?slice.reduce((s,x)=>s+x,0)/slice.length/100:null
}
function changeFor(m,cell,s,b0,b1,f0,f1){
 const sequence=m.baseline[cell].concat(m.scenarios[s][cell])
 const past=meanRange(sequence,1981,b0,b1),future=meanRange(sequence,1981,f0,f1)
 return past===null||future===null?null:future-past
}
const windows=['from','to','b0','b1','f0','f1']
let current=windows.map(k=>+$(k).value)
const shards=new Map()
function fetchData(key){
 if(!shards.has(key))shards.set(key,fetch('atlas-data/'+key+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{shards.delete(key);throw e}))
 return shards.get(key)
}
function redraw(){
 for(const panel of document.querySelectorAll('[data-series]')) renderPeriod(panel,panel.dataset.series)
}
function apply(){
 const vals=windows.map(k=>+$(k).value)
 if(!windows.every(k=>$(k).checkValidity())||[0,2,4].some(i=>vals[i]>vals[i+1])||vals[3]>=vals[4]){
  $('notice').textContent='Check the year bounds. The future period must start after the model baseline. Prior results retained.'
  return
 }
 current=vals
 $('notice').textContent='Showing '+(vals[1]-vals[0]+1)+' years of weather. '+(vals[1]-vals[0]<9?'Short periods can reflect unusual seasons. ':'')+(vals[3]>2014?'After 2014 the baseline uses each scenario’s own simulated years.':'')
 redraw()
}
for(const y of [3,5,10,20,30,35])btn($('spans'),y+' years',()=>{$('from').value=+$('to').value-y+1;apply()})
btn($('spans'),'Latest 30',()=>{$('from').value=1996;$('to').value=2025;apply()})
btn($('spans'),'Use period as model baseline',()=>{$('b0').value=$('from').value;$('b1').value=$('to').value;apply()})
$('apply').onclick=apply
windows.forEach(k=>$(k).onchange=apply)
apply()
async function renderPeriod(p,key){
 p.dataset.series=key
 const stamp=String(current)
 p.textContent='Loading annual records…'
 try{
 const [g,sh]=await Promise.all([fetchData('models'),fetchData('years-'+key.slice(0,3))])
 if(stamp!==String(current))return
 const [temps,rain,cells]=sh[key], [lo,hi,b0,b1,f0,f1]=current
 const fmt=x=>x===null?'Missing':x.toFixed(2)
 p.replaceChildren()
 el(p,'h3',lo+'–'+hi+' · PRISM annual averages')
 table(p,['Years','Mean °F','Precipitation in'],[[hi-lo+1,fmt(meanRange(temps,1991,lo,hi)),fmt(meanRange(rain,1991,lo,hi))]])
 const d=el(p,'details');el(d,'summary','Year-by-year evidence')
 table(d,['Year','Mean °F','Precipitation in'],Array.from({length:hi-lo+1},(_,i)=>[lo+i,...[temps,rain].map(a=>fmt(meanRange(a,1991,lo+i,lo+i)))]))
 el(p,'small','PRISM Group, Oregon State University · https://prism.oregonstate.edu · accessed '+g.access+'. Each year counts equally. Any missing year suppresses that average.')
 el(p,'h3',f0+'–'+f1+' warming vs '+b0+'–'+b1+' · °F')
 table(p,['CMIP6','SSP2-4.5','SSP5-8.5'],g.models.map((m,i)=>[m.name,...[0,1].map(s=>fmt(changeFor(m,cells[i],s,b0,b1,f0,f1)))]))
 el(p,'small','Intermediate and very high emissions. Regional model changes, one run each. Short windows amplify variability. All years here are simulated.')
 const controls=el(p,'div')
 el(controls,'small','Optional monthly and daily cross-check · sends area coordinates to Open-Meteo. May be rate limited.')
 btn(controls,'Monthly averages & extremes '+lo+'–'+hi,()=>{controls.replaceChildren();loadClimate(controls,+p.dataset.lat,+p.dataset.lon,lo,hi)})
 }catch(e){p.textContent='Annual series unavailable. ';btn(p,'Retry',()=>renderPeriod(p,key))}
}
function init({overlaps={},counties,areas,postal,risk,date,sources}){
 const keys=Object.keys,rows=[],q=$('query'),cards=$('cards'),list=$('list')
 for(const [id,[name]] of Object.entries(counties))rows.push(['County · '+name+' · '+id,id,true])
 for(const id of new Set([...keys(areas),...keys(postal)]))rows.push([(areas[id]?'ZCTA ':'Postal only ')+id+' '+(postal[id]||'Census only'),id,false])
 $('coverage').textContent=[keys(counties).length+' counties and equivalents',keys(areas).length+' ZCTAs',keys(postal).length+' postal assignments'+(sources.some(x=>x[0].includes('githubusercontent'))?' (secondary inventory)':''),keys(risk).length+' county hazard matches',date].join('  ·  ')
 grid.then(g=>{
  if(!g)return
  const all=Object.values(g.values)
  el($('coverage'),'small',all.filter(v=>!v.includes(null)).length+' complete climate profiles of '+all.length+' points · '+g.models.length+' models · 2 scenarios')
 })
 const audit=el($('coverage'),'details')
 el(audit,'summary','Coverage gaps')
 const absent=keys(counties).filter(k=>!risk[k]).map(k=>counties[k][0])
 el(audit,'p',keys(postal).filter(k=>!areas[k]).length+' postal codes without ZCTAs · '+keys(areas).filter(k=>!postal[k]).length+' ZCTAs without a postal match · '+keys(overlaps).length+' areas with county links')
 el(audit,'p','Missing FEMA county matches · '+(absent.join(' / ')||'None'))
 function add([name,id,c]){
  if([...cards.children].some(a=>a.dataset.key===name))return
  if(cards.childElementCount===2)cards.firstChild.remove()
  const a=el(cards,'article');a.dataset.key=name
  btn(a,'Remove',()=>a.remove());el(a,'h2',name)
  if(c&&risk[id])table(a,['FEMA county risk','Rating'],Object.entries(hazards).map(([k,v])=>[v,risk[id][k]||'Unavailable']))
  else el(a,'p',c?'County risk unavailable.':'Search the relevant county separately for hazard ratings.')
  if(!c&&overlaps[id]){
   el(a,'small','Counties with land overlap · 2020 Census boundaries')
   for(const key of overlaps[id])btn(a,counties[key][0],()=>add(rows.find(r=>r[2]&&r[1]===key)))
  }
  const point=(c?counties:areas)[id]
  if(!point)return el(a,'strong','No corresponding Census area. Climate withheld.')
  const [,lat,lon]=point
  el(a,'small','Census point · '+lat+', '+lon+' · local conditions vary')
  const p=el(a,'div');p.dataset.lat=lat;p.dataset.lon=lon
  renderPeriod(p,(c?'c':'z')+id)
  const ref=el(a,'details');el(ref,'summary','Fixed reference · 1991–2020 PRISM normals')
  showGrid(el(ref,'div'),(c?'c':'z')+id)
 }
 q.disabled=false
 q.oninput=()=>{
  const s=q.value.trim().toLowerCase()
  list.replaceChildren()
  const hits=rows.filter(([name])=>name.toLowerCase().includes(s))
  el(list,'small',hits.length+' matches · showing up to 30 · adding a third replaces the oldest')
  hits.slice(0,30).forEach(row=>btn(list,row[0],()=>add(row)))
 }
 q.oninput()
 for(const k of location.hash.slice(1).split(',')){
  const match=rows.find(r=>(r[2]?'c':'z')+r[1]===k)
  if(match)add(match)
 }
}
fetch('national.json',{cache:'no-store'}).then(r=>r.json()).then(init).catch(()=>$('coverage').textContent='National data unavailable. Please reload later.')
