'use strict'
const {valid,rate,change,median,annualized,project,replay}=Planner
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const fmt=(v,d=0)=>valid(v)?v.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d}):'—', usd=x=>valid(x)?(x<0?'−':'')+'$'+fmt(Math.abs(x)):'—',pct=v=>valid(v)?fmt(v,1)+'%':'—', pp=v=>valid(v)?fmt(v,2)+' pp':'—'
const opt=(values,value)=>Object.entries(values).map(([k,v])=>'<option value="'+esc(k)+'" '+(String(value)===k?'selected':'')+'>'+esc(v)+'</option>').join('')
const select=(id,label,options,value)=>'<label>'+label+'<select id="'+id+'">'+opt(options,value)+'</select></label>'
const box=(title,v,desc='')=>'<div class="card"><small>'+title+'</small><b>'+v+'</b><small>'+desc+'</small></div>'
const table=(headers,rows)=>'<div class="scroll"><table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i?'<td>'+v+'</td>':'<th scope="row">'+v+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>'
const warning=t=>'<p class="warn">'+t+'</p>',note=t=>'<p class="note">'+t+'</p>'
const btn=(name,action,value='',cl='')=>'<button type="button" class="'+cl+'" data-do="'+action+'" data-id="'+esc(value)+'">'+esc(name)+'</button>'
const cache=new Map()
function get(key){
 if(!cache.has(key))cache.set(key,fetch((key==='national'||key==='climate'?'':'atlas-data/')+key+'.json').then(r=>{if(!r.ok)throw Error(key);return r.json()}).catch(e=>{cache.delete(key);throw e}))
 return cache.get(key)
}
const labels={map:'Explore',rank:'Rankings',compare:'Compare',local:'Local research',budget:'Buying plan',history:'Backtests',data:'Sources'}
let page='map',picked=[],data,county,climate,geo,historyData,polygons,insurance,land,context,rows={},states={},all=[],counties=[],zips=[],activeState='',stateData={},detailCache={},version=0,localCounty='',searchVersion=0
let mapField='value',mapYear=2025,zoom='',profile='value',type='c',density='all',limit='',minPop='',flexible=false,target=55,offset=0
const names={value:'Home value',rent:'Gross rent',income:'Household income',ratio:'Price / income',yieldProxy:'Rent / value',vacancy:'Vacancy',tax:'Property tax',taxRate:'Tax / value',population:'Population',growth:'Population change',migration:'Domestic migration / 1k',jobs:'Payroll jobs change',pay:'Pay per employee',firms:'Establishment change',unemployment:'Unemployment',service:'Broadband',permits:'Permits / 1k units',density:'People / mi²',rural:'Rural share',hpi:'House price change',heat:'Warming',temperature:'Mean °F',fit:'Distance from ideal °F',risk:'Higher FEMA ratings',premium:'2022 premium',nonrenew:'2022 nonrenewal',premiumGrowth:'Premium change 2018–22',diverse:'Sector diversity',climb:'Price momentum',supply:'Housing stock',rentBurden:'Rent burden',owner:'Monthly owner cost'}
const moneyKeys=['value','rent','income','tax','premium','pay','owner'],pctKeys=['yieldProxy','taxRate','vacancy','growth','jobs','firms','unemployment','service','rural','hpi','nonrenew','premiumGrowth','climb','rentBurden']
function display(k,x){if(!valid(x))return '—';if(k==='rain')return fmt(x,1)+' in';if(moneyKeys.includes(k))return usd(x);if(pctKeys.includes(k))return pct(x);if(['temperature','heat','fit'].includes(k))return fmt(x,1)+'°F';return fmt(x,['ratio','permits','diverse'].includes(k)?2:0)}
const weights={
 value:['Balanced value',{ratio:3,yieldProxy:2,vacancy:2,taxRate:1,unemployment:1,service:1}],
 growth:['Emerging economies',{growth:3,migration:2,jobs:2,firms:1,diverse:1}],
 rental:['Rental economics',{yieldProxy:4,vacancy:3,taxRate:2,rentBurden:1}],
 climb:['Price momentum & demand',{climb:2,growth:2,jobs:2,vacancy:1}],
 resilience:['Climate exposure',{heat:1,risk:1}],
 stable:['Ownership costs',{taxRate:2,owner:2,income:1}],
 discount:['Relative affordability',{ratio:4,unemployment:1,service:1,vacancy:1}],
 personal:['Personal fit',{fit:3,service:2,value:3,tax:1}],
 flag:['Investigate first',{vacancy:2,unemployment:2,taxRate:1,ratio:1}],
 zip:['ZIP insurance history',{premium:1,nonrenew:1,premiumGrowth:1}]
}
let custom={...weights.value[1]}
function placeLabel(k){return rows[k]?.name||k}
function go(k,label=placeLabel(k)){return btn(label,'pick',k)}
const hazards={RFLD:'River flood',CFLD:'Coastal flood',WFIR:'Wildfire',HRCN:'Hurricane',TRND:'Tornado',HWAV:'Heat wave',DRGT:'Drought',ERQK:'Earthquake'}
function base(k,title,st){
 const r={key:k,id:k.slice(1),kind:k[0],st,name:title,pct:{},weak:[]}
 rows[k]=r;all.push(r);return r
}
function metrics(r){
 const row=data.rows[r.key]||[]
 r.moe={}
 data.fields.forEach((f,i)=>{r[f]=row[i*2]??null;r.moe[f]=row[i*2+1]??null})
 const g=climate.values[r.key],z=insurance[r.id],co=county[r.id],t=historyData[r.id]
 r.ratio=r.income>0&&valid(r.value)?r.value/r.income:null
 r.yieldProxy=valid(r.rent)?rate(r.rent*12,r.value):null
 r.vacancy=rate(r.vacant,r.units);r.unemployment=rate(r.jobless,r.labor);r.taxRate=rate(r.tax,r.value);r.service=rate(r.broadband,r.homes)
 if(g){r.rain=g[1];r.temperature=g[0];r.heat=median([g[26],g[30],g[34]]);r.fit=valid(r.temperature)?Math.abs(r.temperature-target):null}
 if(r.kind==='c'){
  const v=Object.values(geo.risk[r.id]||{}).filter(x=>['Very Low','Relatively Low','Relatively Moderate','Relatively High','Very High','Not Applicable'].includes(x))
  r.risk=v.length===8?v.filter(x=>x.endsWith('High')).length:null
  r.growth=change(co?.pop?.[5],co?.pop?.[0])
  r.migration=co?.domestic?.[4]
  r.migration=rate(r.migration,co?.pop?.[4]);if(valid(r.migration))r.migration*=10
  r.density=land[r.id]>0?co?.pop?.[5]/land[r.id]:null
  r.rural=context.rural?.[r.id]
  const a=co?.business2019,b=co?.business2023
  r.jobs=change(b?.[1],a?.[1]);r.firms=change(b?.[0],a?.[0])
  r.pay=b?.[1]>0&&valid(b[2])?b[2]*1000/b[1]:null
  const groups=Object.values(co?.industry||{}).filter(valid),total=groups.reduce((a,b)=>a+b,0)
  r.diverse=total&&b?.[0]&&total/b[0]>=.9?1-groups.reduce((s,x)=>s+(x/total)**2,0):null
  r.permits=r.units&&valid(co?.permits?.[2025])?1000*co.permits[2025]/r.units:null
  r.climb=annualized(t?.[2025],t?.[2020],5)
 }else if(r.kind==='z'&&z){
  r.premium=z[4]?.[0];r.nonrenew=valid(z[4]?.[1])?100*z[4][1]:null;r.premiumGrowth=change(z[4]?.[0],z[0]?.[0])
 }
 return r
}
const deps={ratio:['income','value'],yieldProxy:['rent','value'],taxRate:['tax','value'],service:['homes','broadband'],vacancy:['vacant','units'],unemployment:['jobless','labor'],permits:['units']}
const directions={value:-1,rent:1,income:1,ratio:-1,yieldProxy:1,taxRate:-1,vacancy:-1,service:1,unemployment:-1,growth:1,migration:1,jobs:1,firms:1,diverse:1,climb:1,heat:-1,risk:-1,owner:-1,fit:-1,tax:-1,premium:-1,nonrenew:-1,premiumGrowth:-1,rentBurden:-1}
function unreliable(r,k){return (deps[k]||[k]).some(f=>Object.hasOwn(r.moe,f)&&(!valid(r.moe[f])||r.moe[f]>.5*Math.abs(r[f])))}
function calculateRanks(group){
 for(const [k,dir] of Object.entries(directions)){
  const eligible=group.filter(r=>flexible||!unreliable(r,k))
  for(const r of group)delete r.pct[k]
  Planner.ranks(eligible,k,dir)
 }
}
function placeSearch(){
 const val=$('q').value.toLowerCase().trim(),div=$('matches')
 if(!val){div.innerHTML='';return}
 const hits=all.filter(r=>r.id.startsWith(val)||r.name.toLowerCase().includes(val))
 hits.sort((a,b)=>Number(b.id===val)-Number(a.id===val)||Number(b.name.toLowerCase().startsWith(val))-Number(a.name.toLowerCase().startsWith(val)))
 if(/^\d{11}$/.test(val)&&geo.counties[val.slice(0,5)])div.innerHTML=btn('Look up tract '+val,'tract',val)
 else div.innerHTML='<small>'+fmt(hits.length)+' results · first 20</small>'+hits.slice(0,20).map(r=>go(r.key)).join('')
}
async function getState(st){
 const fips=Object.keys(states).find(k=>states[k]===st)
 if(!fips)return
 const d=await get('state-'+fips)
 if(!stateData[st]){
  Object.assign(data.rows,d.rows)
  for(const k of Object.keys(d.tracts))rows['t'+k]={key:'t'+k,kind:'t',id:k,st,name:'Tract '+k.slice(5)+' · '+placeLabel('c'+k.slice(0,5))}
  stateData[st]=d
 }
 return d
}
async function pick(k){
 if(!k)return
 const id=++searchVersion
 try{
 if(k[0]==='t'||k[0]==='p')await getState(states[k.slice(1,3)])
 if(id!==searchVersion)return
 if(!rows[k]){$('matches').textContent='No matching geographic record.';return}
 if(!rows[k].moe)metrics(rows[k])
 picked=[k,...picked.filter(x=>x!==k)].slice(0,3)
 $('q').value='';placeSearch();render('compare')
 }catch{$('matches').textContent='Could not load state records. Try again.'}
}
function showPicks(){
 $('picks').innerHTML=picked.length?'<small>Comparing up to three</small>'+picked.map(k=>btn(placeLabel(k)+' ×','remove',k)).join('')+btn('Open comparison','page','compare','go'):''
}

const stateOptions=()=>({'':'All states',...Object.fromEntries(Object.values(states).sort().map(v=>[v,v]))})
const mapOptions={value:'Median home value · ACS',ratio:'Price to income · ACS',yieldProxy:'Rent/value proxy · ACS',tax:'Median real estate taxes · ACS',service:'Broadband · ACS',rural:'Rural share · 2020',density:'Population density · 2025',growth:'Population change · 2020–25',jobs:'Jobs change · 2019–23',yearPop:'Population by year',yearPermit:'Permitted units by year',hpi:'Five-year price change, annualized',temperature:'Mean temperature · 1991–2020',heat:'Projected warming · 2050',risk:'Higher hazard ratings · FEMA'}
function meanRange(a,origin,lo,hi){
 const slice=a.slice(lo-origin,hi-origin+1)
 return lo>=origin&&hi>=lo&&slice.length===hi-lo+1&&slice.every(Number.isFinite)?slice.reduce((s,x)=>s+x,0)/slice.length/100:null
}
function changeFor(m,cell,s,b0,b1,f0,f1){
 const sequence=m.baseline[cell].concat(m.scenarios[s][cell])
 const past=meanRange(sequence,1981,b0,b1),future=meanRange(sequence,1981,f0,f1)
 return past===null||future===null?null:future-past
}
let climateSpan='1991–2020',futureSpan='2041–2060 vs 1985–2014 · SSP2-4.5'
function labelPeriods(){
 mapOptions.temperature='Mean temperature · '+climateSpan
 mapOptions.heat='Projected warming · '+futureSpan
 mapOptions.rain='Precipitation · '+climateSpan
 $('weatherStamp').textContent='Weather '+climateSpan+' · Warming '+futureSpan
}
function mountYears(){
 const d=document.createElement('details')
 d.id='spans'
 d.innerHTML='<summary id="weatherStamp"></summary>'+note('Adjust map, rankings and comparison together. Presets count back from the end year. An update loads the nationwide annual series. Short periods are sensitive to natural variation.')+
 '<div class="controls">'+[3,5,10,20,30,35].map(n=>btn(n+' years','period',n)).join('')+'</div><div class="fields">'+
 [['lo','Weather start',1996,1991,2025],['hi','Weather end',2025,1991,2025],['baseLo','Model start',1985,1981,2025],['baseHi','Model end',2014,1981,2025],['futureLo','Future start',2041,2026,2099],['futureHi','Future end',2060,2026,2099]].map(([id,title,v,min,max])=>'<label>'+title+'<input type="number" required id="'+id+'" min="'+min+'" max="'+max+'" value="'+v+'"></label>').join('')+select('scenario','Pathway',{0:'SSP2-4.5',1:'SSP5-8.5'},0)+'</div><div class="controls">'+btn('Apply nationwide','weather','','go')+'<span role="status" id="loading"></span></div>'+note('Original benchmark uses fixed PRISM normals. Updates use equal-weight annual grid values. Model baselines after 2014 include scenario years. The detailed climate atlas has independent controls.') 
 $('screen').before(d);labelPeriods()
}
async function changeYears(){
 const controls=[...$('spans').querySelectorAll('input')]
 if(controls.some(x=>!x.reportValidity()))return
 const [lo,hi,b0,b1,f0,f1]=controls.map(el=>el.valueAsNumber),s=+$('scenario').value,loader=$('loading')
 if(lo>hi||b0>b1||f0>f1){loader.textContent='Choose valid start and end years.';return}
 const lock=[...$('spans').querySelectorAll('button,select,input')]
 lock.forEach(a=>a.disabled=true)
 try{
  const items=[...counties,...zips],paths=[...new Set(items.map(r=>'years-'+r.key.slice(0,3)))],sh={},g=await get('models')
  for(let i=0;i<paths.length;i+=8){
   loader.textContent='Loading '+i+' / '+paths.length+' data files…'
   await Promise.all(paths.slice(i,i+8).map(async k=>Object.assign(sh,await get(k))))
  }
  const deltas=g.models.map(m=>m.baseline.map((_,j)=>changeFor(m,j,s,b0,b1,f0,f1)))
  const updates=items.map(r=>{
   const [t,rain,ix]=sh[r.key],v=meanRange(t,1991,lo,hi)
   return [r,{temperature:v,rain:meanRange(rain,1991,lo,hi),fit:valid(v)?Math.abs(v-target):null,heat:median(ix.map((j,i)=>deltas[i][j]))}]
  })
  for(const [r,v] of updates)Object.assign(r,v)
  climateSpan=lo+'–'+hi;futureSpan=f0+'–'+f1+' vs '+b0+'–'+b1+' · '+(s?'SSP5-8.5':'SSP2-4.5')
  for(const group of [counties,zips])calculateRanks(group)
  labelPeriods()
  loader.textContent='Updated '+fmt(items.length)+' points. Missing years stay blank.'
  if(page==='map'&&!['heat','temperature','rain'].includes(mapField))mapField='temperature'
  render()
 }catch{loader.textContent='Could not load all data. Retry.'}
 finally{lock.forEach(a=>a.disabled=false)}
}

function mapValue(r){
 const t=historyData[r.id],g=climate.values[r.key]
 if(mapField==='yearPop')return county[r.id]?.pop?.[mapYear-2020]
 if(mapField==='yearPermit')return county[r.id]?.permits?.[mapYear]
 if(mapField==='hpi')return annualized(t?.[mapYear],t?.[mapYear-5],5)
 
 return r[mapField]
}
const prettyMap=v=>display(mapField==='hot'?'heat':mapField,v)
function mapPage(){
 const us=counties.filter(r=>!zoom||r.st===zoom),values=counties.map(mapValue).filter(valid).sort((a,b)=>a-b)
 const cuts=[.2,.4,.6,.8].map(x=>values[Math.floor(values.length*x)])
 const colors=['#e0edd8','#a2cfb9','#5ba9a1','#287b7c','#113f50','#c8c9c6']
 const paths=us.map(r=>{const v=mapValue(r),level=valid(v)?cuts.filter(c=>v>c).length:5
 return '<path data-c="'+r.id+'" class="'+(picked.includes(r.key)?'selected':'')+'" fill-rule="evenodd" fill="'+colors[level]+'" d="'+polygons[r.id]+'"><title>'+esc(r.name)+' · '+prettyMap(v)+'</title></path>'}).join('')
 const years={yearPop:2020,yearPermit:2021,hpi:1990}[mapField]
 if(years&&mapYear<years){mapYear=years;return mapPage()}
 return '<h2>Explore the country</h2><div class="controls">'+select('layer','County map',mapOptions,mapField)+select('zoom','Zoom to state',stateOptions(),zoom)+(years?select('mapYear','Year ending',Object.fromEntries(Array.from({length:2026-years},(_,i)=>[2025-i,2025-i])),mapYear):'')+'</div><div class="grid"><article id="mapbox"><div id="tip">Hover for a value or select a county to compare.</div><svg id="map" viewBox="60 20 875 540" role="img" aria-label="County values also listed in the adjacent table"><g id="land">'+paths+'</g></svg><div class="legend">Low '+colors.map((c,i)=>'<i style="background:'+c+'"></i>'+(i===5?'Missing':i===4?'High':prettyMap(cuts[i]))).join(' ')+'</div>'+note('National quintile cutoffs · higher values are darker. Gray means unavailable. Use the county list for small areas. '+(mapField==='risk'?'Count of relatively high or very high ratings across eight hazards.':mapField==='hot'||mapField==='heat'?'Three-model median change in °F for the model years shown above.':'ACS figures use pooled 2020–24 estimates.'))+'</article><article><h3>'+esc(mapOptions[mapField])+'</h3>'+note(fmt(us.filter(r=>valid(mapValue(r))).length)+' of '+fmt(us.length)+' counties with evidence')+table(['County','Value'],us.sort((a,b)=>(mapValue(b)??-Infinity)-(mapValue(a)??-Infinity)).map(r=>[go(r.key),prettyMap(mapValue(r))]))+'</article></div>'
}
function rankPage(){
 const group=type==='c'?counties:zips
 const fields=Object.keys(custom).filter(k=>custom[k]>0)
 const eligible=group.filter(r=>(!activeState||r.st===activeState)&&(!limit||r.value>0&&r.value<=+limit)&&(!minPop||r.population>=+minPop)&&(density==='all'||valid(r.rural)&&(density==='rural'?r.rural>=50:r.rural<50)))
 let results=[]
 for(const r of eligible){
  const raw=Planner.score(r,custom)
  if(valid(raw))results.push({r,score:profile==='flag'?100-raw:raw})
 }
 results.sort((a,b)=>b.score-a.score||a.r.name.localeCompare(b.r.name))
 if(offset>=results.length)offset=0
 const allowed=Object.keys(directions).filter(k=>type==='c'?!['premium','premiumGrowth','nonrenew'].includes(k):!['growth','migration','jobs','firms','diverse','climb','risk'].includes(k))
 const sets=Object.fromEntries(Object.entries(weights).filter(([id])=>type==='c'?id!=='zip':!['growth','climb','resilience'].includes(id)).map(([k,v])=>[k,v[0]]))
 const options=select('level','Geography',{c:'Counties',z:'ZIP areas'},type)+select('mode','Research question',sets,profile)+select('filter','State',stateOptions(),activeState)+(type==='c'?select('density','Setting',{all:'All counties',rural:'≥50% rural',urban:'<50% rural'},density):'')
 const controls='<div class="fields"><label>Value ceiling ($)<input id="limit" min="0" type="number" value="'+limit+'" placeholder="Any"></label><label>Minimum population<input id="minimum" min="0" type="number" value="'+minPop+'" placeholder="Any"></label><label>Preferred annual °F<input id="ideal" type="number" min="-50" max="130" value="'+target+'"></label></div>'
 const wl=allowed.map(k=>'<label>'+names[k]+' '+(directions[k]===1?'↑':'↓')+'<input type="number" min="0" max="100" step="any" data-w="'+k+'" value="'+(custom[k]||0)+'"></label>').join('')
 const pageButtons=()=>'<div class="controls">'+(offset?btn('Previous','prev'):'')+note(results.length?fmt(offset+1)+'–'+fmt(Math.min(results.length,offset+30))+' of '+fmt(results.length):'No qualifying results')+(offset+30<results.length?btn('Next 30','next'):'')+'</div>'
 return '<h2>Build a shortlist</h2><div class="controls">'+options+'</div><article>'+controls+'<details><summary>Adjust weights · arrows show the preferred direction</summary><div class="fields">'+wl+'</div></details><div class="controls"><label><input type="checkbox" id="uncertain" '+(flexible?'checked':'')+'> Include imprecise estimates</label>'+btn('Apply filters & weights','apply','','go')+'</div></article>'+
 note('Each factor is a national percentile among its geography peers. Weights produce a 0–100 weighted mean. Missing factors disqualify a place. By default, an input with an unknown margin of error or a margin over half the estimate is excluded. The rent/value proxy compares different housing pools. It does not measure actual yield.')+
 (profile==='flag'?warning('Here the scale is reversed. Higher scores flag more concerns.'):profile==='zip'?warning('This screen uses 2018–2022 records only. Confirm current coverage and comparable insured values.'):profile==='resilience'?warning('This compares projected warming and a count of higher FEMA ratings. Flood depth, parcel conditions and future premiums remain unmeasured.'):note('These scores organize research. They are not expected returns or purchase recommendations.'))+
 '<article id="scorelist"><b>'+fmt(results.length)+' ranked · '+fmt(eligible.length-results.length)+' withheld after filters</b>'+note(fields.map(k=>names[k]+' × '+custom[k]).join(' · ')||'Select at least one factor.')+pageButtons()+table(['Place','Score',...fields.map(k=>names[k])],results.slice(offset,offset+30).map(({r,score},i)=>[go(r.key, (i+offset+1)+'. '+r.name),fmt(score,1),...fields.map(k=>display(k,r[k])+'<small>'+fmt(r.pct[k])+' / 100</small>')]))+pageButtons()+'</article>'
}
function bindMap(){
 const map=$('map'),group=$('land')
 if(zoom){const b=group.getBBox();map.setAttribute('viewBox',[b.x-4,b.y-4,b.width+8,b.height+8].join(' '))}
 map.onpointerover=e=>{const r=rows['c'+e.target.dataset.c];if(r)$('tip').textContent=r.name+' · '+prettyMap(mapValue(r))}
 map.onclick=e=>{if(e.target.dataset.c)pick('c'+e.target.dataset.c)}
 $('layer').onchange=e=>{mapField=e.target.value;mapYear=2025;render()}
 $('zoom').onchange=e=>{zoom=e.target.value;render()}
 if($('mapYear'))$('mapYear').onchange=e=>{mapYear=+e.target.value;render()}
}
function bindRank(){
 $('level').onchange=e=>{type=e.target.value;profile='value';density='all';custom={...weights.value[1]};offset=0;render()}
 $('mode').onchange=e=>{profile=e.target.value;custom={...weights[profile][1]};offset=0;render()}
 $('filter').onchange=e=>{activeState=e.target.value;offset=0;render()}
 if($('density'))$('density').onchange=e=>{density=e.target.value;offset=0;render()}
}
function applyRank(){
 const inputs=[...document.querySelectorAll('[data-w]'),$('minimum'),$('limit'),$('ideal')]
 if(inputs.some(e=>!e.reportValidity())||!$('ideal').value)return
 limit=$('limit').value;minPop=$('minimum').value;target=+$('ideal').value;flexible=$('uncertain').checked
 custom=Object.fromEntries(inputs.filter(e=>e.dataset.w).map(e=>[e.dataset.w,+e.value]))
 for(const group of [counties,zips]){for(const r of group)r.fit=valid(r.temperature)?Math.abs(r.temperature-target):null;calculateRanks(group)}
 offset=0;render()
}
function comparePage(){
 if(!picked.length)return '<h2>Compare up to three places</h2><p>Search above to start. Try a county, a ZIP or a place outside a metro.</p>'+go('z10462')+go('c36029')+go('c42003')
 const list=picked.map(k=>rows[k]),areas=picked.filter(k=>'cz'.includes(k[0])).slice(0,2)
 const common=['value','rent','income','tax','owner','rentBurden','ratio','yieldProxy','taxRate','vacancy','unemployment','service','population','units','otherVacant','built','enrolled','age','temperature','rain','heat']
 const onlyCounty=['rural','density','growth','migration','jobs','pay','firms','diverse','permits','climb','risk']
 const more={units:'Housing units',otherVacant:'Other vacant units',built:'Median year built',enrolled:'School enrollment, age 3+',age:'Median age',heat:'Warming °F · '+futureSpan,rain:'Precipitation · '+climateSpan,growth:'Population change · 2020–25',migration:'Domestic migration / 1k · 2025',jobs:'Jobs change · 2019–23',firms:'Establishment change · 2019–23',pay:'Payroll per employee · 2023',permits:'Permits / 1k units · 2025',climb:'FHFA annualized · 2020–25',temperature:'PRISM °F · '+climateSpan,rent:'Monthly gross rent',tax:'Yearly real estate taxes',owner:'Monthly cost with mortgage',rural:'Rural population · 2020',diverse:'Establishment diversity · 2023'}
 const groups=common.concat(list.some(r=>r.kind==='c')?onlyCounty:[],list.some(r=>r.kind==='z')?['premium','nonrenew','premiumGrowth']:[])
 const values=groups.map(k=>[more[k]||names[k],...list.map(r=>{
  const v=r[k],moe=r.moe[k]
  if(!valid(v))return '—'
  return (k==='built'?String(v):k==='age'?fmt(v,1):display(k,v))+(valid(moe)?'<small>± '+(k==='age'?fmt(moe,1):display(k,moe))+'</small>':'')+(unreliable(r,k)?'<small class="bad">Low precision</small>':'')
 })])
 return '<h2>Compare evidence</h2>'+note('Pooled 2020–24 ACS estimates show published 90% margins where available. Derived ratios use separate estimates. No uncertainty band is implied for a ratio or for future outcomes. A dash is unavailable or inapplicable.')+
 '<div class="controls">'+(areas.length?'<a href="climate.html#'+areas.join(',')+'">Adjust climate years for '+areas.length+' area'+(areas.length===1?'':'s')+' ↗</a>':'')+btn('Export comparison','export')+'</div><article id="comparison">'+table(['Measure',...list.map(r=>esc(r.name))],values)+'</article>'+note('Annualized gross rent divided by home value uses two different groups of properties. A higher proxy does not imply a profitable duplex. Other vacancies include multiple reasons and do not establish abandonment.')+
 list.map(profileCard).join('')
}
function profileCard(r){
 const z=r.kind==='z',c=r.kind==='c',id=r.id,co=c&&county[id],gov=c&&context.gov[id],i=z&&insurance[id]
 let out='<article><span class="pill">'+({z:'ZIP / ZCTA',c:'County FIPS',t:'Census tract',p:'Census place'}[r.kind])+' · '+id+'</span><h3>'+esc(r.name)+'</h3><div class="controls">'+btn('Local research','local',r.key)+(r.value>0?btn('Model this median price','model',r.key,'go'):'')+('cz'.includes(r.kind)?'<a href="climate.html#'+r.key+'">Climate & weather ↗</a>':'')+'</div>'
 if(z){
  if(!geo.areas[id])out+=warning('Postal-only code. No Census area or area-level housing estimates assigned.')
  out+=note('Counties with 2020 land overlap')+(geo.overlaps[id]||[]).map(x=>go('c'+x)).join('')
  out+='<h4>Treasury · historical insurance</h4>'
  if(i)out+=table(['Year','Premium / policy','Nonrenewal','Claim frequency','Severity','Loss ratio'],i.map((v,j)=>[2018+j,usd(v?.[0]),...[1,2].map(a=>valid(v?.[a])?pct(100*v[a]):'—'),usd(v?.[3]),valid(v?.[4])?pct(100*v[4]):'—']))+note('FIO sample only. Does not cover every insurer, property type or residual market. Figures as published. No adjustment for coverage changes. Request a fresh quote.')
  else out+=note('No matching Treasury series. No nearby rate substituted.')
 }
 if(c&&co){
  out+='<div class="pair"><div><h4>Growth and construction</h4>'+table(['Year','People','Domestic net','International net','Permitted units','HPI'],co.pop.map((v,j)=>[2020+j,fmt(v),fmt(co.domestic[j-1]),fmt(co.international[j-1]),fmt(co.permits?.[2020+j]),fmt(historyData[id]?.[2020+j],1)]))+'</div><div><h4>Private establishments</h4>'+table(['Year','Sites','Employees','Annual payroll'],[2019,2023].map(y=>{const a=co['business'+y];return [y,fmt(a?.[0]),fmt(a?.[1]),usd(a?.[2]*1000)]}))+note('Two snapshots measure net change, not openings and closures separately. Payroll is nominal.')+'</div></div>'
  const sector={'11':'Agriculture support','21':'Mining','22':'Utilities','23':'Construction','31':'Manufacturing','42':'Wholesale','44':'Retail','48':'Transportation','51':'Information','52':'Finance','53':'Real estate','54':'Professional services','55':'Management','56':'Administrative services','61':'Education','62':'Healthcare & social assistance','71':'Arts & recreation','72':'Accommodation & food','81':'Other services','99':'Unclassified'}
  out+='<details><summary>Industry mix · employer sites by NAICS sector</summary>'+table(['Sector','2023 establishments'],Object.entries(co.industry||{}).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[sector[k]||k,fmt(v)]))+'</details>'
  const oldSchool=context.school21?.[id],oldTax=context.tax21?.[id]
  out+='<details><summary>School enrollment, taxes and business turnover</summary>'+table(['ACS period','Enrolled, age 3+','Property tax'],[['2017–21',fmt(oldSchool?.[0])+' ± '+fmt(oldSchool?.[1]),usd(oldTax?.[0])+' ± '+usd(oldTax?.[1])],['2020–24',fmt(r.enrolled)+' ± '+fmt(r.moe.enrolled),usd(r.tax)+' ± '+usd(r.moe.tax)]])+note('Overlapping survey windows, different dollar years and sampling error. These do not establish a trend. Enrollment includes college students.')+table(['Census BDS','Openings','Closures'],[2019,2020,2021,2022,2023].map(y=>[y,fmt(context.turnover?.[id]?.[y]?.[0]),fmt(context.turnover?.[id]?.[y]?.[1])]))+note('Employer establishment entries and exits. A site opening may belong to an existing firm.')+'</details>'
  out+='<h4>2023 county government finances</h4>'
  if(gov){
   const tags={'49U':'Long-term debt outstanding · 49U','64V':'Short-term debt · 64V','T01':'Property tax revenue · T01','F44':'Highway construction · F44','F80':'Sewer construction · F80','F91':'Water utility construction · F91'}
   out+=note(esc(gov[0])+' · Census sample, county government only. Figures marked I are imputed. Blank items may be unreported. These lines cannot establish solvency.')+table(['Line','Amount','Source flag'],Object.entries(tags).map(([k,v])=>[v,usd(gov[1][k]?.[0]*1000),esc(gov[1][k]?.[1]||'—')]))
  }else out+=note('No county-government record joined. Check the relevant municipal or consolidated government accounts.')
  out+='<h4>FEMA risk indicators</h4>'+table(['Hazard','County rating'],Object.entries(hazards).map(([k,v])=>[v,esc(geo.risk[id]?.[k]||'—')]))
 }
 return out+'</article>'
}
let parcelNotes={}
function localPage(){
 const r=rows[localCounty]||rows[picked[0]]||rows.c36005
 const parent=r.kind==='t'?r.id.slice(0,5):r.kind==='c'?r.id:''
 const countiesHere=parent?[parent]:r.kind==='z'?geo.overlaps[r.id]||[]:[]
 const pt=r.kind==='c'?geo.counties[r.id].slice(1):r.kind==='z'?geo.areas[r.id]?.slice(1):r.kind==='p'?data.places[r.id].slice(2):stateData[r.st]?.tracts[r.id]
 let out='<h2>Local research</h2><h3>'+esc(r.name)+'</h3>'+go(r.key,'Add to comparison')
 if(countiesHere.length)out+='<div class="controls">'+countiesHere.map(x=>btn('Explore '+placeLabel('c'+x),'local','c'+x)).join('')+'</div>'
 if(parent){
  const ts=Object.keys(stateData[r.st].tracts).filter(k=>k.startsWith(parent)).map(k=>rows['t'+k].moe?rows['t'+k]:metrics(rows['t'+k]))
  const zs=Object.keys(geo.overlaps).filter(k=>geo.overlaps[k].includes(parent))
  out+='<article><h3>'+fmt(ts.length)+' tracts in '+esc(placeLabel('c'+parent))+'</h3>'+note('2024 tract identifiers · use the last six digits with the county FIPS. Tracts do not correspond exactly to ZIP boundaries.')+table(['Tract','Population','Value','Rent','Broadband','Vacancy'],ts.map(t=>[go(t.key,t.id),fmt(t.population),usd(t.value),usd(t.rent),pct(t.service),pct(t.vacancy)]))+'<details><summary>'+zs.length+' intersecting ZIP areas</summary>'+zs.map(k=>go('z'+k)).join(' ')+'</details></article>'
 }
 if(pt){
  const [lat,lon]=pt
  const distance=([a,b])=>3958.76*2*Math.asin(Math.sqrt(Math.sin((a-lat)*Math.PI/360)**2+Math.cos(lat*Math.PI/180)*Math.cos(a*Math.PI/180)*Math.sin((b-lon)*Math.PI/360)**2))
  const near=Object.entries(data.places).map(([id,v])=>[id,distance(v.slice(2))]).sort((a,b)=>a[1]-b[1]).slice(0,12)
  const hos=Object.entries(context.hosp).filter(([k])=>geo.areas[k]).map(([k,v])=>[k,distance(geo.areas[k].slice(1)),v]).sort((a,b)=>a[1]-b[1]).slice(0,6)
  out+='<div class="pair"><article><h3>Nearby cities, towns and CDPs</h3>'+table(['Census place','Miles'],near.map(([k,d])=>[go('p'+k),fmt(d,1)]))+'</article><article><h3>Hospital service areas</h3>'+note('Straight-line distance to the hospital ZIP’s Census point. Zero miles means coincident points. Verify address, actual travel time, service availability and hospital finances. CMS net income is one cost-report period, not a solvency assessment.')+table(['CMS facility','ZIP','Approx. mi','Emergency','FY end','Net income'],hos.flatMap(([k,d,v])=>v.map(([n,t,er,ccn])=>[esc(n),go('z'+k,k),fmt(d,1),esc(er),esc(context.cost?.[ccn]?.[0]||'—'),usd(context.cost?.[ccn]?.[1])])))+'</article></div>'
  out+='<article><h3>Inspect the surroundings</h3>'+note('Representative point · '+lat+', '+lon+'. Use an actual parcel address before checking site-specific conditions.')+'<div class="controls"><a href="https://www.openstreetmap.org/#map=13/'+lat+'/'+lon+'">Street map</a><a href="https://waterdata.usgs.gov/monitoring-location/#location='+lat+','+lon+'&zoom=10">USGS water monitoring</a><a href="https://websoilsurvey.nrcs.usda.gov/app/">USDA Web Soil Survey</a><a href="https://www.climatehubs.usda.gov/">USDA Climate Hubs</a><a href="https://broadbandmap.fcc.gov/home">FCC broadband</a><a href="https://msc.fema.gov/portal/home">Flood maps</a><a href="https://emma.msrb.org/">Municipal disclosures</a></div></article>'
 }
 out+='<article><h3>Parcel and service evidence</h3>'+note('Private working notes for this location. Record dates and evidence references. No documents are sent. Export before closing the tab.')+'<div class="fields">'+['Parcel ID or address','Assessor value and year','Zoning and permitted units','Roads, power and internet','Soil and drainage','Well, water rights and septic','Hospital finances and services','Pensions and local debt','School enrollment trends','Insurance quote and exclusions','Climate adaptation plans','Source links and dates'].map((label,i)=>'<label>'+label+'<input data-note="'+i+'" value="'+esc(parcelNotes[r.key]?.[i])+'"></label>').join('')+'</div>'+btn('Download local notes','notes',r.key)+'</article>'
 return out
}
const sections=[
 ['Your finances · per person',{income:['Gross annual income $',90000,1,10000000],raise:['Annual income growth %',2,-10,20],balance:['Investable savings $',45000,0,1e8],save:['Monthly savings after rent $',1200,0,1e6],ret:['Annual net return %',5,-20,25],debt:['Monthly debt payments $',300,0,1e6],rent:['Current rent incl. utilities $',1500,0,1e6],limit:['Personal payment cap %',35,1,100],emergency:['Emergency cash kept $',10000,0,1e7]}],
 ['Property and loan · whole property',{price:['Price today $',250000,1000,1e8],app:['Annual price growth %',2,-10,20],down:['Down payment %',20,0,100],close:['Purchase costs %',3,0,25],repair:['Immediate repairs $',10000,0,1e7],apr:['Fixed interest %',6.5,0,25],term:['Loan term years',30,1,40],mi:['Annual mortgage insurance %',.6,0,8],reserve:['Property reserve months',6,0,48],hold:['Hold years',15,1,40],sale:['Sale costs %',6,0,30]}],
 ['Annual costs and rent · whole property',{tax:['Property tax / yr $',4000,0,1e6],taxGrowth:['Tax growth %',3,-10,25],ins:['Insurance / yr $',2200,0,1e6],insGrowth:['Premium growth %',5,-10,25],upkeep:['Maintenance / yr % of price',1.5,0,15],utilities:['Utilities / month $',300,0,1e5],hoa:['Association / month $',0,0,1e5],infl:['Other cost growth %',3,-10,25],rental:['Other units rent / month $',0,0,1e6],loss:['Rental leakage %',15,0,100],rentGrowth:['Rent growth %',2.5,-10,25]}]]
const schema=Object.assign({},...sections.map(x=>x[1])),defaults=Object.fromEntries(Object.entries(schema).map(([k,a])=>[k,a[1]]))
let settings={...defaults},basis='',wait=5,partners=1
function priceCeiling(s,years,owners){
 let a=0,b=100000000
 for(let i=0;i<32;i++){
  const x=(a+b)/2
  if(project({...s,price:x,hold:1},years,owners).ready)a=x
  else b=x
 }
 return Planner.grow(Math.floor(a),s.app,years)
}
async function loadInputs(file){
 if(!file)return
 try{
  if(file.size>25000)throw Error()
  const v=JSON.parse(await file.text())
  if(v.format!==1||![1,2].includes(v.partners)||!Number.isInteger(v.wait)||v.wait<0||v.wait>20)throw Error()
  const next={}
  for(const [k,[,d,min,max]] of Object.entries(schema)){
   const x=v.settings[k]
   if(!valid(x)||x<min||x>max||(['term','hold'].includes(k)&&!Number.isInteger(x)))throw Error()
   next[k]=x
  }
  settings=next;partners=v.partners;wait=v.wait;basis='Imported inputs · verify the values before relying on results';render('budget')
 }catch{$('fileStatus').textContent='Invalid planner file. Previous inputs retained.'}
}
function budgetPage(){
 return '<h2>When could you buy?</h2>'+note('Inputs are private to this tab. Illustrative nominal dollars and equal shares. Include all debt payments and keep emergency money separate from property reserves.')+
 '<article><div class="flex"><b>'+esc(basis||'Illustrative inputs · edit before interpreting')+'</b>'+btn('Reset example','reset')+btn('Save private inputs','save')+'<label>Load saved inputs<input type="file" id="localFile" accept=".json"></label><span role="status" id="fileStatus"></span>'+'</div>'+sections.map(([title,defs],i)=>'<details '+(i===0?'open':'')+'><summary>'+title+'</summary><div class="fields">'+Object.entries(defs).map(([k,[label,v,min,max]])=>'<label>'+label+'<input type="number" step="'+(['term','hold'].includes(k)?1:'any')+'" min="'+min+'" max="'+max+'" required data-fin="'+k+'" value="'+settings[k]+'"></label>').join('')+'</div></details>').join('')+'<div class="controls">'+select('buyYear','Purchase year',Object.fromEntries(Array.from({length:21},(_,i)=>[i,2026+i])),wait)+select('partners','Owners',{1:'Solo',2:'Two equal partners'},partners)+btn('Recalculate','calc','','go')+'</div></article><div id="forecast"></div>'
}
function forecast(){
 const s=settings,solo=Array.from({length:21},(_,i)=>project(s,i,1)),both=solo.map(x=>project(s,x.wait,2)),list=partners===1?solo:both
 const p=list[wait],first=list.find(v=>v.ready),stress=[p,project(s,wait,partners,1),project(s,wait,partners,2)]
 const result=x=>'<span class="'+(x>=0?'good':'bad')+'">'+usd(x)+'</span>'
 $('forecast').innerHTML='<h3>'+String(2026+wait)+' · '+(partners===1?'Solo':'Equal shares')+' · per person</h3><div class="cards">'+box('First passing year',first?2026+first.wait:'None by 2046','Under entered assumptions')+box('Savings available',usd(p.savings),'After growth and contributions')+box('Cash needed',usd(p.target),usd(p.cash)+' upfront + '+usd(p.reserve)+' kept')+box('Surplus / shortfall',result(p.short),'After both reserves')+box('Price ceiling at purchase',usd(priceCeiling(s,wait,partners)),'Holds tax, insurance and rent amounts independent of price')+box('Monthly outlay',usd(p.monthly),'After other rental receipts')+box('Payment + debt / income',pct(p.load),'Full obligation test '+pct(p.solo))+box('Buy vs rent after '+s.hold+' years',result(p.gap),'Estimated wealth difference')+'</div>'+
 (p.ready?note('This year passes the cash, payment and monthly budget tests. It does not establish loan eligibility.'):warning('This year misses '+[p.short<0?'required cash':'',p.load>s.limit?'the payment cap':'',p.monthly>Planner.grow(s.rent,s.rentGrowth,wait)+s.save?'the monthly budget':''].filter(Boolean).join(', ')+'.'))+
 '<div class="pair"><article><h3>First month</h3>'+table(['Item','Your share'],[['Principal and interest',usd(p.pi/partners)],['Tax',usd(p.first.tax/partners)],['Insurance',usd(p.first.ins/partners)],['Mortgage insurance',usd((p.piti-p.pi-p.first.tax-p.first.ins-p.first.hoa)/partners)],['Maintenance',usd(p.first.upkeep/partners)],['Utilities and fees',usd((p.first.utility+p.first.hoa)/partners)],['Net rent offset',usd(-p.first.rent/partners)]])+'</article><article><h3>Cost stress tests</h3>'+table(['Scenario','End monthly','Total premiums','Buy vs rent'],stress.map((x,i)=>[['Base','Adverse','Severe'][i],usd(x.annual.at(-1).cost),usd(x.insurance),result(x.gap)]))+note('Each step adds 3 percentage points to premium growth and 1 point to tax and maintenance growth each year. Same property price path. These are sensitivities, not predictions.')+'</article></div>'+
 '<article><h3>Buy alone or share the purchase?</h3>'+note('Each row uses a different purchase year and the same hold length. Ending dates differ. Figures show your share. Select a year to update the analysis.')+
 table(['Purchase','Savings','Solo target','Solo monthly','Solo passes','Partner target','Partner monthly','Partner passes'],solo.map((x,i)=>[btn(String(2026+i),'wait',i),usd(x.savings),usd(x.target),usd(x.monthly),x.ready?'Yes':'No',usd(both[i].target),usd(both[i].monthly),both[i].ready?'Yes':'No']))+'</article>'+
 '<details><summary>Compare all purchase dates at the same endpoint · 2056</summary>'+note('Difference in wealth against renting until 2056. Later purchases have fewer ownership years. Your entered selling cost is applied once in 2056. Infeasible purchases are withheld.')+table(['Purchase','Years owned','Solo vs rent','Shared vs rent'],solo.map((a,i)=>[2026+i,30-i,...[1,2].map(o=>{const v=project({...s,hold:30-i},i,o);return v.ready?result(v.gap):'Outside budget'})]))+'</details>'+
 '<details><summary>Annual ownership projection & assumptions</summary>'+table(['Year end','Monthly cost','Premium','Sale equity','Buy vs rent'],p.annual.map(x=>[2026+x.year,usd(x.cost),usd(x.insurance),usd(x.equity),result(x.gap)]))+note('Savings contributions occur at year end. The payment cap counts principal, interest, property tax, insurance, association fees and personal debts against gross income. The budget test includes utilities, maintenance and rent offsets. Partner capacity and joint liability need separate checks. Mortgage insurance is modeled to 80% of purchase price. No tax benefits, capital gains taxes, refi or extraordinary losses. The renter invests upfront costs and the lower-cost side invests monthly savings. Reserves are held by both. Each share assumes equal expenses and revenue.')+'</details>'
}
let laborSeries,signalKey='price',horizon=5,look=5,dir=1,historyState='',historyStart=1990
function historyPage(){
 const allowed=historyState?new Set(counties.filter(r=>r.st===historyState).map(r=>r.id)):null
 const tests=[]
 const series=signalKey==='price'?null:Object.fromEntries(Object.entries(laborSeries).map(([k,row])=>[k,Object.fromEntries(Object.entries(row).map(([y,v])=>[y,v[signalKey==='jobs'?0:1]]))]))
 for(let start=historyStart;start+horizon<=2025;start+=horizon)tests.push(replay(historyData,start,horizon,look,dir,allowed,series))
 const trained=tests.filter(t=>t.start+horizon<=2010&&valid(t.spread)),later=tests.filter(t=>t.start>=2010&&valid(t.spread))
 const signal=median(trained.map(x=>x.spread))
 const err=signal===null?null:median(later.map(x=>Math.abs(x.spread-signal)))
 return '<h2>Which signals preceded price gains?</h2>'+note('FHFA county all-transactions index · annual, nominal, revised. Compare the selected quarter of eligible counties with the other three quarters. Price signals lag entry by one year. Employer jobs and establishment counts use a three-year lag to allow for reporting. Each screen ranks the growth rate of the chosen series.')+
 '<div class="controls">'+select('signal','Prior signal',{price:'Home prices',jobs:'Employer jobs',sites:'Employer establishments'},signalKey)+select('histState','Universe',stateOptions(),historyState)+select('histOrder','Prior growth',{1:'Highest quarter','-1':'Lowest quarter'},dir)+select('histLook','Lookback',{3:3,5:5,10:10},look)+select('histHold','Hold years',{3:3,5:5,10:10},horizon)+select('histStart','First entry',{1986:1986,1990:1990,1995:1995,2000:2000,2005:2005,2010:2010},historyStart)+'</div>'+
 '<div class="cards">'+box('Earlier median spread',pp(signal),trained.length+' windows ending by 2010')+box('Later median spread',pp(median(later.map(x=>x.spread))),later.length+' windows starting in 2010 or later')+box('Median absolute error',pp(err),'Later spread vs earlier median')+box('Positive later spreads',later.filter(x=>x.spread>0).length+' / '+later.length,'Non-overlapping holding periods')+'</div><article>'+
 table(['Hold','Eligible','Selected observed','Rest observed','Selected CAGR','Other CAGR','Spread','Selected lost value'],tests.map(t=>[t.start+'–'+(t.start+horizon),fmt(t.n),t.observed+' / '+t.size,t.others+' / '+(t.n-t.size),pct(t.a),pct(t.b),pp(t.spread),pct(t.loss)]))+'</article>'+
 warning('Tests one signal at a time. The outcome is home appreciation only. These are median annualized price changes. They exclude rent, financing, insurance and transaction costs. Revisions, thin samples and missing exits can bias results. Dates crossing 2010 are shown but excluded from calibration. Changing settings after seeing results weakens the holdout.')+
 '<p><a href="./#validation">Existing metro validation</a> · <a href="https://www.fhfa.gov/data/hpi/datasets">FHFA data and definitions</a></p>'
}
function sourcesPage(){
 const refs=[['ACS 2020–24','https://www.census.gov/programs-surveys/acs/data/summary-file.html','Five-year survey, 90% margins. Ratios use independent medians.'],['Population estimates','https://www.census.gov/data/datasets/time-series/demo/popest/2020s-counties-total.html','2020–25 county series and components of change.'],['County Business Patterns','https://www.census.gov/programs-surveys/cbp.html','2019 and 2023 private employer sites, jobs and payroll.'],['Housing permits','https://www.census.gov/construction/bps/','2021–25 permitted units. Permits do not guarantee completion.'],['Treasury insurance','https://home.treasury.gov/news/press-releases/jy2791','2018–22 FIO sample by postal ZIP. No county allocation.'],['Housing prices','https://www.fhfa.gov/data/hpi/datasets','FHFA developmental all-transactions index. Revised series.'],['Census government finance','https://www.census.gov/programs-surveys/gov-finances.html','2023 sampled county governments. Unmatched records withheld.'],['CMS hospitals','https://data.cms.gov/provider-data/dataset/xubh-q36u','Location by ZIP, without travel time or solvency assessment.'],['Rural population','https://www.census.gov/programs-surveys/geography/guidance/geo-areas/urban-rural.html','2020 Census rural population share.'],['PRISM','https://prism.oregonstate.edu/','PRISM Group, Oregon State University · normals accessed '+climate.date+'.'],['CMIP6','https://pangeo-data.github.io/pangeo-cmip6-cloud/overview.html','Temperature change from three models. Regional resolution.']]
 return '<h2>Coverage and sources</h2><div class="cards">'+box('Counties',fmt(counties.length))+box('Census ZIP areas',fmt(zips.length))+box('Census places',fmt(Object.keys(data.places).length))+box('ZIPs with Treasury data',fmt(Object.keys(insurance).length))+box('FHFA county series',fmt(Object.keys(historyData).length))+box('County governments',fmt(Object.keys(context.gov).length))+box('Hospital ZIPs',fmt(Object.keys(context.hosp).length))+'</div><article><h3>Available numeric estimates</h3>'+table(['Measure','Counties','ZCTAs'],['value','rent','income','tax','service','vacancy','heat'].map(k=>[names[k],...([counties,zips].map(group=>fmt(group.filter(r=>valid(r[k])).length)+' / '+fmt(group.length)))]))+'</article><article>'+refs.map(([title,url,body])=>'<p><a href="'+url+'">'+title+'</a> · '+esc(body)+'</p>').join('')+'<a href="atlas-data/manifest.json">Market source hashes</a> · <a href="atlas-data/context.json">Local data and sources</a> · <a href="atlas-data/models.json">Climate model cells and provenance</a></article>'
}
function bindHistory(){
 $('signal').onchange=e=>{signalKey=e.target.value;render()}
 $('histState').onchange=e=>{historyState=e.target.value;render()}
 $('histLook').onchange=e=>{look=+e.target.value;render()}
 $('histOrder').onchange=e=>{dir=+e.target.value;render()}
 $('histStart').onchange=e=>{historyStart=+e.target.value;render()}
 $('histHold').onchange=e=>{horizon=+e.target.value;render()}
}
function download(filename,text,format){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text],{type:format}));a.download=filename;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function syncMoney(){
 const inputs=[...document.querySelectorAll('[data-fin]')]
 const invalid=inputs.find(x=>!x.checkValidity())
 if(invalid){invalid.closest('details').open=true;invalid.reportValidity();$('forecast').innerHTML=warning('Correct the highlighted input to calculate.');return false}
 settings=Object.fromEntries(inputs.map(x=>[x.dataset.fin,x.valueAsNumber]))
 wait=+$('buyYear').value;partners=+$('partners').value
 forecast();return true
}
async function render(next=page){
 const token=++version
 page=next;showPicks()
 $('tabs').innerHTML=Object.entries(labels).map(([k,v])=>btn(v,'page',k,k===page?'on':'')).join('')
 const root=$('screen');$('spans').hidden=!['map','rank','compare'].includes(page)
 if(page==='history'&&!laborSeries){
  root.textContent='Loading historical job and establishment counts…'
  try{laborSeries=await get('business')}catch{root.textContent='Business histories could not load. Retry.';return}
  if(version!==token)return
 }
 if(page==='local'){
  const r=rows[localCounty]||rows[picked[0]]||rows.c36005
  localCounty=r.key
  root.textContent='Loading local records…'
  try{if('ct'.includes(r.kind))await getState(r.st)}catch{root.textContent='State records unavailable. Please retry.';return}
  if(version!==token)return
 }
 root.innerHTML=({map:mapPage,rank:rankPage,compare:comparePage,local:localPage,budget:budgetPage,history:historyPage,data:sourcesPage})[page]()
 if(page==='map')bindMap()
 if(page==='rank')bindRank()
 if(page==='history')bindHistory()
 if(page==='budget'){
  forecast()
  $('localFile').onchange=e=>loadInputs(e.target.files[0])
  root.querySelectorAll('[data-fin]').forEach(a=>{a.oninput=()=>{$('forecast').textContent='Recalculate to apply changes.';if(a.checkValidity())settings[a.dataset.fin]=a.valueAsNumber};a.onchange=syncMoney})
  $('buyYear').onchange=syncMoney;$('partners').onchange=syncMoney
 }
 if(page==='local')root.querySelectorAll('[data-note]').forEach(a=>a.oninput=()=>{(parcelNotes[localCounty]??={})[a.dataset.note]=a.value})
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');if(!b)return
 const {do:op,id}=b.dataset
 if(op==='period'){$('lo').value=+$('hi').value-Number(id)+1;return}
 if(op==='weather'){changeYears();return}
 if(op==='pick'||op==='tract'){pick(op==='tract'?'t'+id:id);$('q').scrollIntoView({block:'center'});return}
 if(op==='page'){if(id==='local')localCounty=picked[0]||localCounty;render(id);return}
 if(op==='remove'){picked=picked.filter(k=>k!==id);render();return}
 if(op==='apply'){applyRank();return}
 if(op==='prev'||op==='next'){offset+=op==='next'?30:-30;render();$('scorelist').scrollIntoView();return}
 if(op==='model'){
  const r=rows[id]
  settings.price=r.value
  if(valid(r.tax))settings.tax=r.tax
  else settings.tax=defaults.tax
  basis='Seeded from '+r.name+' · ACS home value'+(valid(r.tax)?' and tax':' only, example tax')+'. Check all other inputs, including insurance.'
  render('budget');$('tabs').scrollIntoView();return
 }
 if(op==='save'){if(syncMoney())download('buying-plan.json',JSON.stringify({format:1,settings,wait,partners},null,2),'application/json');return}
 if(op==='calc'){syncMoney();return}
 if(op==='reset'){settings={...defaults};basis='';partners=1;wait=5;render();return}
 if(op==='wait'){$('buyYear').value=id;syncMoney();$('forecast').scrollIntoView();return}
 if(op==='local'){localCounty=id;render('local');$('tabs').scrollIntoView();return}
 if(op==='notes'){
  const notes=Object.fromEntries([...document.querySelectorAll('[data-note]')].map(a=>[a.parentNode.textContent,a.value]))
  download('research-'+id+'.json',JSON.stringify({id,name:placeLabel(id),notes},null,2),'application/json')
 }
 if(op==='export'){
  const csv=[...document.querySelectorAll('#comparison tr')].map(tr=>[...tr.cells].map(x=>'"'+x.innerText.replaceAll('"','""').replaceAll('\n',' ')+'"').join(',')).join('\r\n')
  download('places.csv','\ufeff'+csv,'text/csv')
 }
})
async function init(){
 [geo,data,county,polygons,insurance,historyData,climate,land,context]=await Promise.all(['national','areas','county','map','insurance','history','climate','land','context'].map(get))
 for(const [id,[title]] of Object.entries(geo.counties)){
  const st=title.slice(-2);states[id.slice(0,2)]=st
  counties.push(metrics(base('c'+id,title,st)))
 }
 for(const id of new Set([...Object.keys(geo.areas),...Object.keys(geo.postal)])){
  const label=geo.postal[id],st=label?.includes(', ')?label.slice(-2):states[geo.overlaps[id]?.[0]?.slice(0,2)]||''
  const r=metrics(base('z'+id,id+' · '+(label||'Census only'),st))
  if(geo.areas[id])zips.push(r)
 }
 for(const [k,v] of Object.entries(data.places))base('p'+k,v[0]+', '+v[1],v[1])
 calculateRanks(counties);calculateRanks(zips)
 $('status').textContent=fmt(counties.length)+' counties · '+fmt(zips.length)+' ZIP areas · '+fmt(Object.keys(data.places).length)+' places · ACS 2020–24'
 mountYears();$('tool').hidden=false;$('q').oninput=placeSearch
 const key=location.hash.slice(1)
 if(Object.hasOwn(labels,key))render(key)
 else if(rows[key])await pick(key)
 else render()
}
init().catch(e=>{console.error(e);$('status').textContent='The national data could not be loaded. Reload to try again.'})