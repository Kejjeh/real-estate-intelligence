/* Private property desk. Local, user-supplied examples only. */
(() => {
'use strict';
const KEY='rei:underwriting:v1', ms=86400000;
const esc=v=>String(v??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const usd=n=>Number.isFinite(n)?n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}):'—';
const percent=n=>Number.isFinite(n)?n.toFixed(2)+'%':'—';
const card=(label,t)=>'<div class="kpi"><small>'+esc(label)+'</small><strong>'+esc(t)+'</strong></div>';
const amount=n=>'<b class="'+(n>=0?'pos':'neg')+'">'+usd(n)+'</b>';
const table=(cols,rows)=>'<div class="table-wrap"><table><thead><tr>'+cols.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const button=(action,text,cls='btn')=>'<button type="button" class="'+cls+'" data-action="'+action+'">'+esc(text)+'</button>';
// Local calendar day. UTC would offer tomorrow during a US evening.
const today=(t=new Date())=>new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,10);
const normalize=x=>String(x||'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
const coords=r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon);
function miles(a,b){
 const q=Math.PI/180;
 const h=Math.sin((a.lat-b.lat)*q/2)**2 + Math.cos(a.lat*q)*Math.cos(b.lat*q)*Math.sin((a.lon-b.lon)*q/2)**2;
 return 7918*Math.asin(Math.min(1,Math.sqrt(h)));
}
const portals={
 'Detroit':['City of Detroit','https://detroitmi.gov/how-do-i/find-information/property-assessment'],
 'Memphis':['Shelby County','https://www.assessor.shelbycountytn.gov/determine-appraisal'],
 'Pittsburgh':['Allegheny County','https://www.alleghenycounty.us/Services/Property-Assessments-and-Real-Estate/Property-Record-Search'],
 'Philadelphia':['Philadelphia Office of Property Assessment','https://www.phila.gov/departments/office-of-property-assessment/property-assessments/'],
 'Rochester':['Monroe County','https://www.monroecounty.gov/property'],
 'Cleveland':['Cuyahoga County','https://cuyahogacounty.gov/fiscal-officer/real-property'],
 'Indianapolis':['Indianapolis','https://www.indy.gov/activity/search-real-estate-records-online'],
 'Cincinnati':['Hamilton County','https://www.hamiltoncountyauditor.org/default.asp'],
 'Albany':['Albany County','https://www.albanycountyny.gov/assessment-rolls']
};
const header='kind,date,address,zip,units,sqft,beds,baths,year,condition,price,rent,lat,lon,source,url,rent1,rent2,rent3,rent4,tax,insurance,utilities,reno,rate,down';
function parseCSV(data){
 if(data.length>4000000)throw Error('Limit each file to 4 MB.');
 const lines=[];let fields=[],s='',quote=false;
 data=data.replace(/^\uFEFF/,'')+'\n';
 for(let i=0;i<data.length;i++){
   const c=data[i];
   if(c==='"'){
     if(quote&&data[i+1]==='"'){s+='"';i++}else quote=!quote;
   }else if(!quote&&(c===','||c==='\n')){
     fields.push(s.trim());s='';
     if(c==='\n'){if(fields.some(Boolean))lines.push(fields);fields=[]}
   }else if(c!=='\r')s+=c;
 }
 if(quote||lines.length<2||lines.length>10001)throw Error('Use a header and 1–10,000 rows with balanced quotes.');
 const keys=lines.shift().map(v=>v.toLowerCase());
 if(new Set(keys).size!==keys.length||!keys.includes('kind')||keys.some(k=>!header.split(',').includes(k)))throw Error('Use unique column names from the template, including kind.');
 const rows=[],subject=[];
 lines.forEach((f,i)=>{
   const fail=msg=>{throw Error('Row '+(i+2)+' • '+msg)};
   if(f.length!==keys.length)fail('Column count differs from header.');
   const r={};
   keys.forEach((key,j)=>{
     const raw=f[j];
     if(!raw)return;
     if(raw.length>500)fail('Cell over 500 characters.');
     if(['kind','date','address','zip','source','url','condition'].includes(key))r[key]=raw;
     else{
       const num=raw.replace(/^\$/,'').replace(/,/g,'');
       if(!/^-?(\d+\.?\d*|\.\d+)$/.test(num)||!Number.isFinite(+num))fail('Invalid '+key);
       r[key]=+num;
     }
   });
   const kind=r.kind=(r.kind||'').toLowerCase();
   if(!['subject','sale','rent'].includes(kind))fail('kind must be subject, sale or rent.');
   if(!r.address||!/^\d{5}$/.test(r.zip)||!Number.isInteger(r.units)||r.units<1||r.units>4||!(r.sqft>0)||!(r.beds>=0)||!(r.baths>0))fail('Supply address or ID, ZIP, 1–4 units, square feet, beds and baths.');
   if(r.condition){r.condition=r.condition.toLowerCase();if(!['poor','fair','good','updated'].includes(r.condition))fail('Unknown condition.')}
   if(r.year!=null&&(!Number.isInteger(r.year)||r.year<1600||r.year>new Date().getFullYear()))fail('Invalid construction year.');
   if((r.lat!=null||r.lon!=null)&&(!coords(r)||Math.abs(r.lat)>90||Math.abs(r.lon)>180))fail('Supply both latitude and longitude in degrees.');
   if(!(kind==='rent'?r.rent>0:r.price>0))fail('Supply positive price for a sale or subject, rent for a lease.');
   if(kind==='subject'){subject.push(r);return}
   const d=new Date(r.date);
   if(!r.source||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==r.date)fail('Comparables need a source and YYYY-MM-DD date.');
   rows.push(r);
 });
 if(subject.length>1)throw Error('Only one subject is allowed per file.');
 return {rows,subject:subject[0]};
}
function knn(subject,records,kind,opts){
 const d0=Date.parse(opts.asof), seen=new Set(),matches=[];
 for(const r of records.slice().sort((a,b)=>b.date.localeCompare(a.date))){
   const age=(d0-Date.parse(r.date))/ms;
   const key=r.zip+normalize(r.address);
   if(r.kind!==kind||age<0||age>opts.days||r.units!==subject.units||seen.has(key)||key===subject.zip+normalize(subject.address))continue;
   const distance=coords(subject)&&coords(r)?miles(subject,r):null;
   if(opts.radius?(distance==null||distance>opts.radius):r.zip!==subject.zip)continue;
   if(Math.abs(r.sqft/subject.sqft-1)>opts.size/100||Math.abs(r.beds-subject.beds)>opts.beds)continue;
   seen.add(key);
   const difference=(x,y)=>x==null||y==null ? .5 : Math.min(2,Math.abs(x-y)/30);
   const score=Math.hypot(Math.log(r.sqft/subject.sqft)/.20,r.beds-subject.beds,(r.baths-subject.baths)*1.5,
      difference(subject.year,r.year),r.condition&&subject.condition?Number(r.condition!==subject.condition):.5,
      age/opts.days,opts.radius?distance/opts.radius:0);
   matches.push({r,age,distance,score,w:1/(1+score),value:kind==='sale'?r.price:r.rent});
 }
 matches.sort((a,b)=>a.score-b.score);
 const estimate=k=>{
   const used=matches.slice(0,k);
   return used.length<3?null:used.reduce((s,m)=>s+m.value*m.w,0)/used.reduce((s,m)=>s+m.w,0);
 };
 return {matches:matches.slice(0,opts.k),total:matches.length,est:estimate(opts.k),sensitivity:[3,5,10].map(k=>matches.length>=k?estimate(k):null)};
}
// Score the latest local observations against strictly earlier dates.
function validation(subject,records,kind,opts){
 const recent=knn(subject,records,kind,{...opts,k:records.length}).matches
    .sort((a,b)=>b.r.date.localeCompare(a.r.date)).slice(0,20);
 const errors=[[],[],[]];
 for(const sample of recent){
    const cutoff=new Date(Date.parse(sample.r.date)-ms).toISOString().slice(0,10);
    const prior=knn(sample.r,records,kind,{...opts,asof:cutoff});
    // Score all choices on the same subset to avoid varying the test cases.
    if(prior.sensitivity.some(v=>v==null))continue;
    prior.sensitivity.forEach((v,i)=>errors[i].push(Math.abs(v-sample.value)));
 }
 return {n:errors[0].length,mae:errors.map(e=>e.length?e.reduce((sum,v)=>sum+v,0)/e.length:null)};
}
function underwriting(F,x,target){
 const base=F.run(x),limits=F.solve(x,target);
 const shock={...x,r:x.r*.90,equiv:x.equiv*.90,v:Math.min(100,x.v+3),ins:x.ins*1.25,reno:x.reno*1.25,hg:x.hg-2};
 const stress=F.run(shock),stressLimits=F.solve(shock,target);
 return {base,limits,stress,stressLimits};
}
const drafts=new Map();
let selected=null;
function render(root,ctx){
 const F=window.Finance, city=ctx.city, inv=!!ctx.inv, key=city.n+'|'+inv;
 const init=()=>{
   const x=F.defaults(city,inv);
   const d={address:'',url:'',zip:'',lat:'',lon:'',sqft:'',beds:'',baths:'',year:'',condition:'',terms:'',
    asof:today(),k:5,days:365,radius:0,size:25,bedgap:1,require:'base',target:0,minFlow:0,minReturn:0,
    ...Object.fromEntries('p units down rate t ins utilities v floor repairs mgmt reno reserve years owners stock hg g'.split(' ').map(k=>[k,Number((+x[k]||0).toFixed(4))]))};
   for(let j=1;j<=4;j++)d['rent'+j]=Math.round(x.r);
   return {d,records:[]};
 };
 if(!drafts.has(key))drafts.set(key,init());
 const draft=drafts.get(key);
 let d=draft.d,saves=[],memory=false;
 try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))saves=a.filter(x=>x?.d&&typeof x.key==='string'&&x.result)}catch{memory=true}
 const find=id=>root.querySelector('#pr-'+id);
 const input=(name,label,type='text',atts='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(d[name])+'" '+atts+'></label>';
 const num=(name,label,min=0,max=1e8,step='any',optional=false)=>input(name,label,'number','min="'+min+'" max="'+max+'" step="'+step+'" '+(optional?'':'required'));
 const select=(key,label,options)=>'<label>'+label+'<select name="'+key+'">'+options.map(([k,name])=>'<option value="'+k+'" '+(String(d[key])===String(k)?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
 const group=(...a)=>'<div class="fields">'+a.join('')+'</div>';
 const portal=portals[city.n.split(',')[0]];
 function mount(){
   root.innerHTML='<div class="stack"><div class="panel stack"><div class="between"><div><div class="eyebrow">Local analysis · '+esc(city.n)+'</div><h2>'+(inv?'Lease every unit':'Live in the first unit')+'</h2></div><div class="row">'+button('reset','Reset deal')+button('save','Save to watchlist','primary')+'</div></div>'+
    '<div class="muted small">Starts from the metro scenario. Replace it with a real property and verified quotes. No listing is fetched. Saved deals stay in this browser, accessible to anyone using this profile.</div>'+
    '<div class="row"><label style="max-width:100%">Load property or comparables<input style="max-width:100%;min-width:0" type="file" id="pr-load" accept=".csv,text/csv"></label>'+button('template','CSV template')+'<span id="pr-count" class="tag">'+draft.records.length+' comparable rows</span></div>'+
    '<details><summary>CSV instructions and local public records</summary><p>Use one optional subject row and any number of sale or rent rows. Use pseudonymous property IDs or addresses. All rows need kind, address, zip, units, sqft, beds and baths. Enter the total unit count, then square feet, beds and baths <b>per typical unit</b>. Use 5-digit ZIPs. Enter a total price for sales or subject, and monthly rent for a leased unit. Subject rent1–rent4 override rent. Tax is the annual percentage, insurance is annual dollars and utilities are monthly dollars. Select the correct metro and financing strategy before loading.</p><p>Comparable rows require the date (YYYY-MM-DD) and a source. Use closed sales and signed leases. Set condition to poor, fair, good or updated. Other columns are optional. New imports replace comparable records. Empty optional subject fields use the selected city defaults.</p>'+
    (portal?'<p><a rel="noreferrer noopener" target="_blank" href="'+portal[1]+'">'+esc(portal[0])+' property records</a> · Verify the parcel’s jurisdiction before using a core-city source.</p>':'<p>Check parcel and transfer data with the assessor and recorder in the property’s jurisdiction.</p>')+'</details><div role="status" id="pr-notice"></div>'+
    '<form autocomplete="off" class="stack" id="pr-form">'+group(input('address','Address or local ID','text','maxlength="500"'),input('url','Listing URL · reference only','url','pattern="https://.+" maxlength="500"'),input('zip','ZIP code','text','pattern="[0-9]{5}" maxlength="5"'),num('p','Asking price ($)',10000),num('units','Units',1,4,1),num('owners','Equal owners',1,10,1))+
    '<div id="pr-rents"></div>'+
    group(num('reno','Upfront work ($)'),num('t','Annual tax (%)',0,15),num('ins','Insurance ($/yr)'),num('utilities','Owner utilities ($/mo)'),num('rate','Note rate (%)',0,25),num('down','Down payment (%)',inv?25:3.5,95))+
    '<details><summary>Building details, lease terms and matching filters</summary><div class="stack">'+group(num('sqft','Sq ft / unit',1,100000,1,true),num('beds','Beds / unit',0,100,'any',true),num('baths','Baths / unit',.25,100,'any',true),num('year','Year built',1600,new Date().getFullYear(),1,true),select('condition','Condition',[['','Unknown'],['poor','Poor'],['fair','Fair'],['good','Good'],['updated','Updated']]),input('terms','Lease / utility notes','text','maxlength="500"'))+
    group(input('asof','Evidence through','date','required max="'+today()+'"'),num('k','Nearest records (K)',3,25,1),num('days','Lookback days',1,3650,1),num('size','Area tolerance (%)',1,100),num('bedgap','Bedroom tolerance',0,10),num('radius','Miles · 0 = same ZIP',0,100),num('lat','Latitude',-90,90,'any',true),num('lon','Longitude',-180,180,'any',true))+'</div></details>'+
    '<details><summary>Financing and operations · '+(inv?'Conventional':'FHA')+'</summary>'+group(num('years','Hold years',1,40,1),num('reserve','Cash reserve ($)'),num('stock','Fund return (%)',-30,40),num('hg','Price growth (%)',-15,25),num('g','Rent growth (%)',-15,25),num('v','Vacancy (%)',0,95),num('repairs','Repairs (% of price)',0,20),num('floor','Min. repairs ($/yr)'),num('mgmt','Management (%)',0,50))+'<p class="small muted">Other financing and cost assumptions follow the Landlord defaults. Insurance and tax inputs here are final, including any investor increases. Notes record details only. Unit rents reset on the same annual schedule.</p></details>'+
    '<h3>Offer requirements per owner</h3>'+group(num('target','Minimum ending gap ($)',-1e8),num('minFlow','Monthly '+(inv?'cash flow':'savings')+' ($)',-1e6),num('minReturn','Annual NPV hurdle (%)',0,50),select('require','Must pass',[['base','Base case'],['both','Base and stress']]))+'</form></div>'+
    '<div id="pr-results" class="stack" aria-live="polite"></div><div class="panel stack" id="pr-neighbors"></div><div class="panel stack" id="pr-list"></div></div>';
   root.firstElementChild.addEventListener('click',action); rents();watch();update();
   const form=find('form');
   form.onsubmit=e=>e.preventDefault();
   form.oninput=e=>{
     const t=e.target;
     if(!t.name)return;
     d[t.name]=t.type==='number'&&t.value!==''?+t.value:t.value;
     if(t.name==='units'&&t.validity.valid)rents();
     update();
   };
   find('load').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      try{
        if(file.size>4000000)throw Error('Limit each file to 4 MB.');
        const imported=parseCSV(await file.text());
        if(!root.contains(e.target))return;
        if(imported.subject){
          const s=imported.subject,newDeal=init().d;
          for(const k of Object.keys(newDeal))if(s[k]!=null)newDeal[k]=s[k];
          for(const [src,dst] of [['price','p'],['tax','t'],['insurance','ins']])if(s[src]!=null)newDeal[dst]=s[src];
          for(let j=1;j<=4;j++)newDeal['rent'+j]=s['rent'+j]??s.rent??newDeal['rent'+j];
          d=draft.d=newDeal;
        }
        delete checks.rent;delete checks.sale;
        draft.records=imported.rows;mount();find('notice').textContent='Loaded locally. Review all subject inputs, especially any defaults.';
      }catch(err){find('notice').textContent=err.message;e.target.value=''}
   };
 }
 function rents(){find('rents').innerHTML=group(...Array.from({length:+d.units},(_,i)=>num('rent'+(i+1),!inv&&!i?'Own unit equivalent ($/mo)':'Unit '+(i+1)+' rent ($/mo)',1,500000)))}

 function valid(){
   const field=Array.from(find('form').elements).find(t=>!t.validity.valid);
   if(field)return field.parentElement.textContent.trim()+' · '+field.validationMessage;
   if(d.url){
     try{const u=new URL(d.url);if(u.username||u.password||u.protocol!=='https:')throw Error()}
     catch{return 'Use an HTTPS listing URL without credentials.'}
   }
   if(d.radius&&(!coords(d)))return 'Enter subject coordinates or select same-ZIP matching with a radius of zero.';
   return '';
 }
 let last=null;
 const checks={};
 function update(){
   const error=valid();
   if(error){last=null;selected=null;find('results').innerHTML='<div class="notice">'+esc(error)+'</div>';find('neighbors').hidden=true;return}
   const x=F.defaults(city,inv);
   for(const k of Object.keys(x))if(k in d)x[k]=d[k];
   const rents=Array.from({length:d.units},(_,i)=>d['rent'+(i+1)]),leased=inv?rents:rents.slice(1);
   x.equiv=inv?0:rents[0];x.r=leased.length?leased.reduce((s,v)=>s+v,0)/leased.length:rents[0];
   const opts={target:d.target,minFlow:d.minFlow,minReturn:d.minReturn};
   const result=underwriting(F,x,opts),{base:b,limits:l,stress:s,stressLimits:sl}=result;
   const offer=d.require==='both'?(l.offer!=null&&sl.offer!=null?Math.min(l.offer,sl.offer):null):l.offer;
   selected={x:{...x},label:String(d.address||''),cityId:city.id,inv,kind:'property',target:opts,require:d.require,offer,rents:[...rents]};
   const net=offer==null?null:offer-d.p;
   const budget=project=>{
     const now=F.run({...project,reno:0},true),end=F.run({...project,reno:10000},true);
     if(now.gap<d.target||now.gap<=end.gap)return null;
     return (now.gap-d.target)*10000/(now.gap-end.gap);
   };
   const budgetLimit=budget(x);
   const selfCheck=!inv&&d.units>2?'<p class="notice">FHA screening only · 75% of total monthly unit rents is '+usd(rents.reduce((s,v)=>s+v,0)*.75)+' vs '+usd(b.piti)+' monthly payment including mortgage insurance, taxes and property coverage. Verify appraisal deductions, reserves and local limits.</p>':'';
   find('results').innerHTML='<div class="grid4">'+card('Offer ceiling · building',offer==null?'Unresolved':usd(Math.floor(offer)))+
     card('Year '+d.years+' gap / owner',usd(b.gap))+card('Stress gap / owner',usd(s.gap))+
     card((inv?'Cash flow':'Savings')+' / month each',usd(b.first))+'</div>'+
     '<div class="panel stack"><div class="between"><h2>Offer limits</h2><span class="tag">'+(net==null?'No solution in range':(net>=0?usd(net)+' above ask':usd(-net)+' below ask'))+'</span></div>'+
     table(['Per owner unless noted','Base','Stress'],[
       ['Target offer · building',...([l,sl].map(v=>v.offer==null?'—':usd(Math.floor(v.offer))))],
       ['Purchase cash',usd(b.cash),usd(s.cash)],
       ['Reserve to cover cumulative shortfalls',usd(b.required),usd(s.required)],
       ['First-year monthly '+(inv?'cash flow':'savings'),amount(b.first),amount(s.first)],
       ['Sale equity and returned reserve',usd(b.sale),usd(s.sale)],
       ['IRR · incl. occupancy benefit',percent(b.irr),percent(s.irr)],
       ['Break-even mortgage rate',percent(l.rate),percent(sl.rate)],
       ['Break-even appreciation',percent(l.hg),percent(sl.hg)],
       ['Break-even price · building',usd(l.price),usd(sl.price)]
     ])+
     '<p class="small muted">Each ceiling holds rent and quotes fixed while tax and repair percentages follow the price. Monthly targets use the first year’s average. The hurdle requires nonnegative net present value at your chosen rate. A dash means no solution in the search range. Stress reduces rent and avoided rent 10%, adds 3 points to vacancy and cuts annual appreciation by 2 points. Premiums and upfront work rise 25%. These conditional results have no assigned probability.</p>'+
     '<p class="small">At asking price, '+(budgetLimit==null?'the ending target fails even before initial repairs.':'upfront work can cost up to <b>'+usd(Math.floor(budgetLimit))+'</b> for the whole building before the base ending gap misses its target. This limit ignores the cash flow and NPV filters.')+' Reserve need tracks the deepest cumulative shortfall relative to renting. Verify closing liquidity independently.</p>'+
     selfCheck+'<div class="row">'+button('report','Investment report ↗','primary')+button('building','Explore in 3D')+'</div></div>';
   find('neighbors').hidden=false;
   last={offer,gap:b.gap,stress:s.gap,first:b.first,cash:b.cash};
   const title='<div class="between"><h2>Comparable evidence</h2>'+(draft.records.length?button('clear','Clear records'):'')+'</div>';
   if(!draft.records.length||!d.address.trim()||!d.zip||!d.sqft||d.beds===''||!d.baths){
     find('neighbors').innerHTML=title+'<p class="muted">Upload at least three verified sales or signed leases of the same unit count. Enter a subject ID, ZIP, area, bedrooms and bathrooms to estimate value and typical rent. The offer ceiling above uses only your financial assumptions.</p>';return;
   }
   let html=title+'<div class="small muted">Matches use the same unit count, dates through '+esc(d.asof)+' and '+(d.radius?d.radius+' miles':'the same ZIP')+'. Smaller scores indicate closer matches by area, beds, baths, age, condition, recency and radius distance. Estimates weight each comparable by 1 ÷ (1 + score). At least three matches are required.</div>';
   for(const kind of ['sale','rent']){
      const sales=kind==='sale',r=knn(d,draft.records,kind,{...d,beds:d.bedgap});
      const desc=sales?'Sale value · building':'Lease rent · unit / month';
      const diff=r.est==null?'':(sales?(d.p/r.est-1)*100:((x.r/r.est)-1)*100);
      html+='<div class="between"><h3>'+desc+'</h3><span class="tag">'+r.matches.length+' shown of '+r.total+' eligible</span></div>'+
        (r.est==null?'<p>Insufficient evidence for a weighted estimate.</p>':
         '<div class="grid4">'+card('K = '+r.matches.length,usd(r.est))+r.sensitivity.map((a,i)=>card('Check K = '+[3,5,10][i],usd(a))).join('')+'</div><p>'+(sales?'Asking price':(leased.length?'Mean leased unit assumption':'Owner unit equivalent'))+' is '+percent(Math.abs(diff))+(diff>=0?' above':' below')+' the comparable estimate. No adjustment for different sale dates or renovations.</p>');
      if(r.matches.length)html+=table(['Record','Date',sales?'Price':'Rent','Score','Sq ft / unit','Beds / baths','Built','Condition','Miles','Source'],r.matches.map(m=>{
        const c=m.r;return [esc(c.address),esc(c.date),usd(m.value),m.score.toFixed(2),c.sqft,c.beds+' / '+c.baths,c.year||'—',esc(c.condition||'—'),m.distance==null?'—':m.distance.toFixed(2),esc(c.source)]
      }));
      if(r.total>=3){
        const id=JSON.stringify([d.zip,d.lat,d.lon,d.units,d.address,d.sqft,d.beds,d.days,d.asof,d.radius,d.size,d.bedgap]);
        if(!checks[kind]||checks[kind].id!==id||checks[kind].records!==draft.records){
          checks[kind]={id,records:draft.records,...validation(d,draft.records,kind,{...d,beds:d.bedgap})};
        }
        const v=checks[kind];
        html+='<p class="small muted">'+(v.n<5?'Historical error withheld. At least five test records with ten earlier matches each are needed.':
          'Mean absolute error on '+v.n+' recent local records, using only earlier dates and excluding each test address · '+
          v.mae.map((err,i)=>'K = '+[3,5,10][i]+' '+usd(err)).join(' / ')+'. Small samples may be unstable.')+'</p>';
      }
   }
   find('neighbors').innerHTML=html;
 }
 function persist(next){
   try{localStorage.setItem(KEY,JSON.stringify(next));memory=false;saves=next;watch();return true}
   catch{memory=true;watch();return false}
 }
 function watch(){
   find('list').innerHTML='<h2>Local watchlist</h2>'+
    (memory?'<p class="notice">Browser storage is blocked or full. Changes cannot be saved.</p>':'')+
    (saves.length?table(['Saved snapshot','Metro','Case','Ask','Offer','Cash each','Monthly edge','Ending gap','Stress gap','Actions'],saves.map((s,i)=>[
       esc(s.d.address||'Untitled')+' · '+esc(s.date),esc(s.metro),(s.inv?'Rental':'Live-in')+' · '+esc(s.d.years)+' yr',usd(s.d.p),usd(s.result.offer),usd(s.result.cash),amount(s.result.first),amount(s.result.gap),amount(s.result.stress),
       (s.key===key?button('load-'+i,'Reopen'):'<span class="small muted">Match metro &amp; strategy to reopen</span>')+' '+button('delete-'+i,'Remove')
    ])):'<p class="muted">Save two or more deals to compare your estimates here.</p>')+
    '<p class="small muted">All amounts except ask and offer are per owner. Only saved snapshots persist after reload. Comparable files stay in memory. Avoid sensitive details or private links on shared devices.</p>';
 }
 function action(e){
   const btn=e.target.closest('button[data-action]');if(!btn||!root.contains(btn))return;
   const [cmd,index]=btn.dataset.action.split('-');
   if((cmd==='report'||cmd==='building')&&selected){window.Briefing?.choose('property');ctx.go(cmd,city.id,inv);return}
   if(cmd==='template'){
      const a=document.createElement('a');a.download='property-columns.csv';
      a.href=URL.createObjectURL(new Blob([header+'\r\n'],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   }
   if(cmd==='reset'){draft.d=init().d;d=draft.d;mount()}
   if(cmd==='clear'){delete checks.rent;delete checks.sale;draft.records=[];mount()}
   if(cmd==='save'){
      if(!last||valid()){find('notice').textContent=valid()||'Correct inputs first.';return}
      if(!d.address.trim()){find('notice').textContent='Give this deal a local ID or address before saving.';return}
      // Avoid persisting auth parameters or tracking details attached to a listing.
      const safe={...d};
      if(safe.url){const url=new URL(safe.url);safe.url=url.origin+url.pathname}
      const record={d:safe,result:last,key,metro:city.n,date:today(),inv};
      find('notice').textContent=persist([record,...saves])?'Saved in this browser.':'Unable to save locally.';
   }
   if(cmd==='load'&&saves[index]?.key===key){d=draft.d={...saves[index].d};mount();find('form').scrollIntoView({block:'nearest'})}
   if(cmd==='delete'&&saves[index]&&window.confirm('Remove this saved deal from the local watchlist?'))persist(saves.filter((_,i)=>i!==+index));
 }
 // Delegate only on this tab's own container to avoid carrying events to other pages.
 mount();

}
window.Property={selected:()=>selected,today,render,parseCSV,knn,validation,underwriting};
})();

