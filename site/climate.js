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
async function loadClimate(p,lat,lon){
 const hist=el(p,'div','Loading historical weather…'),future=el(p,'div'),links=el(p,'details')
 el(links,'summary','Daily data and request links')
 try{
  const rows=await series(links,lat,lon,'era5',1991,2020)
  hist.replaceChildren()
  el(hist,'h3','1991–2020 · ERA5 annual averages')
  table(hist,['Period',...heads],rows.map((r,i)=>[months[i],...r.map(x=>x.toFixed(1))]))
 }catch(e){hist.textContent='History unavailable · '+e.message}
 el(future,'h3','2031–2050 · annual change from 1991–2020')
 el(future,'small','High emissions · positive values mean increases. Each model uses its own baseline.')
 const progress=el(future,'p'),rows=[]
 for(const [label,id] of [['MRI','MRI_AGCM3_2_S'],['EC-Earth','EC_Earth3P_HR'],['MPI','MPI_ESM1_2_XR']]){
  progress.textContent='Loading '+label+'…'
  try{
   const a=(await series(links,lat,lon,id,1991,2020))[0],b=(await series(links,lat,lon,id,2031,2050))[0]
   rows.push([label,...b.map((x,i)=>(x-a[i]).toFixed(1))])
  }catch(e){el(future,'small',label+' unavailable · '+e.message)}
 }
 progress.textContent=rows.length+' of 3 model pairs complete'
 if(rows.length)table(future,['Model',...heads],rows)
 btn(p,'Refresh climate',()=>{p.replaceChildren();loadClimate(p,lat,lon)})
}
const $=id=>document.getElementById(id)
const hazards={RFLD:'River flooding',CFLD:'Coastal flooding',WFIR:'Wildfire',HRCN:'Hurricane',TRND:'Tornado',HWAV:'Heat wave',DRGT:'Drought',ERQK:'Earthquake'}
function init({overlaps={},counties,areas,postal,risk,date,sources}){
 const keys=Object.keys,rows=[],q=$('query'),cards=$('cards'),list=$('list')
 for(const [id,[name]] of Object.entries(counties))rows.push(['County · '+name+' · '+id,id,true])
 for(const id of new Set([...keys(areas),...keys(postal)]))rows.push([(areas[id]?'ZCTA ':'Postal only ')+id+' '+(postal[id]||'Census only'),id,false])
 $('coverage').textContent=[keys(counties).length+' counties and equivalents',keys(areas).length+' ZCTAs',keys(postal).length+' postal codes'+(sources.some(x=>x[0].includes('githubusercontent'))?' (secondary inventory)':''),keys(risk).length+' county hazard matches',date].join('  ·  ')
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
  const box=el(a,'div')
  btn(box,'Load history & projections',()=>{box.replaceChildren();loadClimate(box,lat,lon)})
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
}
fetch('national.json').then(r=>r.json()).then(init).catch(()=>$('coverage').textContent='National data unavailable. Please reload later.')
