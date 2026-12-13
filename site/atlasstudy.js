/* A separate, like-for-like rental benchmark for all Census metros. */
(function(){
'use strict';
const initial=Object.freeze({price:250000,utilities:150,insurance:2500,rate:7.23});
let terms={...initial},query='',key='pop',asc=false;
const cache=new Map();
const money=v=>Number.isFinite(v)?v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}):'—';
const pc=v=>Number.isFinite(v)?v.toFixed(2)+'%':'—';
const num=v=>Number.isFinite(v)?v.toLocaleString('en-US'):'—';
const signed=v=>Number.isFinite(v)?'<b class="'+(v>=0?'pos':'neg')+'">'+(v>=.5?'+':'')+money(v)+'</b>':'—';
const field=(k,v,desc)=>'<div class="kpi"><small>'+k+'</small><strong>'+v+'</strong><div class="small muted">'+desc+'</div></div>';
const item=(k,v)=>'<div class="between line"><span>'+k+'</span><b>'+v+'</b></div>';
const moe=(v,fmt=money)=>v==null?'Margin unavailable':'±'+fmt(v);
const limit=5000000;
function inputs(a,inv,t,p=t.price){
 if(!a||![a.rent2,a.tax,a.value,a.vacancy].every(Number.isFinite)||a.value<=0||a.tax<0||a.rent2<=t.utilities||a.vacancy<0||a.vacancy>100)return null;
 return Finance.defaults({p,r:a.rent2-t.utilities,ins:t.insurance,t:100*(a.tax===10001?10000:a.tax)/a.value,v:a.vacancy,rate:t.rate},inv)
}
// Change building price and related expenses together. The default model is
// decreasing on each loan tier. A higher FHA insurance tier steps down the gap.
function ceiling(x){
 let lo=1000,hi=limit;
 const at=p=>Finance.run({...x,p,utilities:.003*p/12},true).gap;
 if(at(lo)<0)return {ceiling:null,status:'Below $1,000'};
 if(at(hi)>0)return {ceiling:null,status:'Above $5 million'};
 while(hi-lo>.01){const mid=(lo+hi)/2;if(at(mid)>=0)lo=mid;else hi=mid}
 return {ceiling:lo,status:'Within range'}
}
function scenario(a,inv,t=initial){
 const x=inputs(a,inv,t);
 if(!x)return {ceiling:null,status:a?.rent2<=t.utilities?'Rent below deduction':'Missing input'};
 const d=Finance.run(x,true),saved=inv?0:x.r/2,flow=d.first-saved;
 return {...ceiling(x),rentNet:x.r,taxPct:x.t,annualPremium:x.ins,rate:x.rate,
   tenant:1200*x.r*(inv?2:1)/x.p,effective:2400*d.firstRent/x.p,price:x.p,
   saved,flow,edge:d.first,entry:d.cash,gap:d.gap,coc:1200*flow/d.cash,noi:d.noi}
}
function all(inv){
 const id=JSON.stringify([inv,terms]);
 if(!cache.has(id)){
  if(cache.size>=2)cache.clear();
  const rows=Coverage.metros.map(m=>{
   const a=MetroContext.rows[m.id]||{};
   return {...m,...a,taxFloor:a.tax===10001?'Yes':'No',taxDisplay:a.tax===10001?'$10,000+':a.tax,...scenario(a,inv,terms),share:a.units&&a.duplex!=null?100*a.duplex/a.units:null}
  });
  cache.set(id,rows)
 }
 return cache.get(id)
}
const columns=[
 ['n','Metro'],['ceiling','Parity price',money],['tenant','Tenant yield',pc],['flow','Cash / mo',money],
 ['edge','Edge / mo',money],['gap','10-year gap',money],['rent2','2BR gross',money],['rent2MOE','2BR ±',money],['vacancy','Vacancy',pc],
 ['duplex','2-unit stock',num],['share','2-unit share',pc],['small','2–4 stock',num],['broadband','Broadband',pc],
 ['wfh','WFH',pc],['taxPct','Tax proxy',pc],['pop','Population',num],['id','CBSA']
];
function profile(row,inv){
 const a=row,core=Markets.find(c=>c.cbsa===a.id);
 const link=core?'<a class="btn" href="#cities/'+core.id+'/'+(inv?'rental':'owner')+'">See the main study ↗</a>':'<span class="tag">Context study only</span>';
 const high=a.rent2MOE!=null&&a.rent2>0&&a.rent2MOE/a.rent2>.1;
 const status=a.ceiling==null?a.status:'Ten-year parity price';
 return `<section class="panel stack">
  <div class="between"><div><div class="eyebrow">CBSA ${a.id} · ${inv?'Both units leased':'One unit leased'}</div><h2>${a.n}</h2></div><div class="row"><a class="btn" href="#districts/${a.rank}/${inv?'rental':'owner'}">Explore local areas ↗</a>${link}</div></div>
  ${a.tax===10001?'<p class="notice">The Census reports annual real estate tax of $10,000 or more. The model uses $10,000, the bottom of that open-ended range. A higher tax would reduce both the gap and the break-even price.</p>':''}
  <div class="grid4">
   ${field('Break-even price',money(a.ceiling),status)}
   ${field('Tenant gross yield',pc(a.tenant),pc(a.effective)+' after vacancy')}
   ${field('Cash flow / owner',signed(a.flow),'Monthly · year one')}
   ${field('10-year gap / owner',signed(a.gap),'After sale vs. rent + invest')}
  </div>
  ${a.gap==null?'<div class="notice">No financial estimate. '+status+'. Review the inputs below.</div>':`
   <div class="grid2">
    <div><h3>Test price · ${money(terms.price)}</h3>
     ${item('Unit rent less utilities',money(a.rentNet)+'/mo')}
     ${item('Note · 30 years',pc(a.rate))}
     ${item('Tax rate proxy',pc(a.taxPct))}
     ${item('Building premium assumption',money(a.annualPremium)+'/yr')}
     ${item('Net operating income',money(a.noi)+'/yr')}
    </div>
    <div><h3>Each partner · year one</h3>
     ${item('Cash to close',money(a.entry))}
     ${item('Monthly property cash flow',signed(a.flow))}
     ${item('Monthly rent avoided',money(a.saved))}
     ${item('Monthly advantage',signed(a.edge))}
     ${item('Cash-on-cash excluding rent saved',pc(a.coc))}
    </div>
   </div>
   <div class="small muted">Only the parity calculation varies the price. It estimates the highest purchase price at which buying ties or beats the matched renter fund after ten years. It assumes financing is available. All other results use your test price. ${inv?'Outside housing costs cancel.':'Cash flow is before savings from sharing one unit. A negative value is the owners’ out-of-pocket housing cost.'}</div>`}
 </section>
 <section class="panel stack">
  <div class="between"><h2>Housing and remote work</h2><span class="tag">ACS 2020–24</span></div>
  <div class="grid4">
   ${field('2BR median gross rent',money(a.rent2),moe(a.rent2MOE)+' per month')}
   ${field('Units in duplexes',num(a.duplex),moe(a.duplexMOE,num)+' · '+pc(a.share)+' of units')}
   ${field('Broadband subscription',pc(a.broadband),'Share of households')}
   ${field('Worked from home',pc(a.wfh),'Share of workers')}
  </div>
  <div class="grid2">
   <div>${item('All housing units',num(a.units))}${item('Units in 2–4 unit buildings',num(a.small))}${item('Rental vacancy',pc(a.vacancy))}</div>
   <div>${item('1BR median gross rent',money(a.rent1))}${item('Owner value · all types',money(a.value)+' '+moe(a.valueMOE))}${item('Annual owner tax',a.tax===10001?'$10,000+':money(a.tax)+' '+moe(a.taxMOE))}</div>
  </div>
  <p class="small muted">${high?'The 2BR rent margin exceeds 10% of the estimate. ':''}± indicates a 90% survey margin of error on that input. The financial scenarios carry additional uncertainty. Counts refer to housing units, including vacant ones, rather than buildings for sale. Broadband subscriptions cannot confirm address-level availability.</p>
 </section>`
}
function render(root,ctx){
 const inv=!!ctx.inv;
 const input=(id,label,min,max,step=1)=>`<label>${label}<input type="number" name="${id}" value="${terms[id]}" required min="${min}" max="${max}" step="${step}"></label>`;
 root.innerHTML=`<div class="stack">
  <section class="panel stack">
   <div class="between"><h2>What price would work here?</h2><span class="tag">${Coverage.metros.length} metros · common assumptions</span></div>
   <p>Test the same hypothetical duplex in every metro. Each unit has two bedrooms. This screen uses 2020–24 Census rents and estimated costs. <b>The test price is your assumption.</b> It is independent of the 53-market study, which uses newer rent data and pooled sales.</p>
   <form id="as-form" class="stack">
    <div class="grid4">
     ${input('price','Building test price ($)',1000,limit)}
     ${input('utilities','Unit utility deduction ($/mo)',0,3000)}
     ${input('insurance','Owner premium ($/yr)',0,50000)}
     ${input('rate','Owner mortgage rate (%)',0,20,.01)}
    </div>
    <div class="row"><button class="primary" type="submit">Update all metros</button><button type="button" id="as-reset">Reset</button><span id="as-info" class="small muted" role="status"></span></div>
   </form>
   <details><summary>How these assumptions work</summary>
    <p>Subtract the utility allowance from reported gross rent to estimate monthly contract rent. We hold rent in survey dollars without a current-market adjustment. Vacancy applies to tenant income only. Property tax uses the ratio of median annual tax to median owner value across all owner housing. The premium is an illustrative amount.</p>
    <p>Owner-occupied assumes 3.5% down with FHA-style mortgage insurance. Pure rental assumes 25% down, a 0.75-point higher rate, 15% higher tax and 25% higher premium. Both use two equal partners, 3% purchase costs, 6% selling costs, 3% rent and price growth, 4% insurance growth, 8% fund return, self-management, no refinance and no income tax. Verify eligibility, local leases and insurance separately.</p>
    <div class="row"><a href="https://www.census.gov/programs-surveys/acs/data/summary-file.2024.html" target="_blank" rel="noopener">ACS tables ↗</a><a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/atlasstudy.md" target="_blank" rel="noopener">Screen assumptions ↗</a></div>
   </details>
  </section>
  <div id="as-profile" class="stack"></div>
  <section class="panel stack">
   <div class="between"><h2>Compare metros</h2><div class="row"><button id="as-csv">CSV ↓</button><button id="as-xlsx">Excel ↓</button></div></div>
   <div class="row"><label>Find a metro or CBSA code<input id="as-filter" type="search" placeholder="City, state or code"></label><span class="small muted" role="status" id="as-count"></span></div>
   <div id="as-rows" class="table-wrap list" style="max-height:440px" tabindex="0" aria-label="Metro housing scenarios"></div>
   <p class="small muted">Cash and edge are monthly averages per owner in year one. Edge adds owner rent saved to cash flow. Yield uses scheduled annual tenant rent divided by the test price. A dash marks missing inputs or a price outside the search range. The New York metro uses the $10,000 lower limit of an open-ended tax range. Select a metro for details.</p>
  </section>
 </div>`;
 const el=id=>root.querySelector('#as-'+id);
 const form=el('form');
 let list,arr;
 function display(){
  const q=query.trim().toLowerCase();
  list=arr.filter(m=>(m.n+' '+m.full+' '+m.id).toLowerCase().includes(q));
  list.sort((a,b)=>{
   const u=a[key],v=b[key];
   if(u==null||v==null)return (u==null)-(v==null);
   return (asc?1:-1)*(typeof u==='number'?u-v:u.localeCompare(v))||a.rank-b.rank
  });
  el('count').textContent=list.length+' of '+arr.length+' · '+list.filter(m=>m.ceiling!=null).length+' with a price threshold';
  const th=columns.map(([k,l])=>`<th scope="col" ${k===key?'aria-sort="'+(asc?'ascending':'descending')+'"':''}><button class="flat" data-as-key="${k}">${l}${k===key?asc?' ↑':' ↓':''}</button></th>`).join('');
  const tr=list.map(m=>`<tr class="${m.id===ctx.city.cbsa?'focus':''}">`+columns.map(([k,l,fn])=>'<td>'+(k==='n'?'<button class="flat" data-as-pick="'+m.rank+'">'+m.n+'</button>':fn?fn(m[k])+(k==='taxPct'&&m.tax===10001?' floor':''):m[k])+'</td>').join('')+'</tr>').join('');
  el('rows').innerHTML='<table><thead><tr>'+th+'</tr></thead><tbody>'+tr+'</tbody></table>'+(list.length?'':'<p>No matches. Try a different name or area code.</p>')
 }
 function update(){
  arr=all(inv);
  el('profile').innerHTML=profile(arr.find(m=>m.id===ctx.city.cbsa),inv);
  el('info').textContent=money(terms.price)+' test · '+(inv?'Pure rental':'Owner-occupied')+' · settings stay in this tab';
  display()
 }
 form.oninput=()=>{el('info').textContent='Unapplied changes. Update to recalculate the table and exports.'};
 form.onsubmit=e=>{e.preventDefault();if(form.reportValidity()){terms=Object.fromEntries(Object.keys(initial).map(k=>[k,form.elements[k].valueAsNumber]));update()}};
 el('reset').onclick=()=>{terms={...initial};for(const k of Object.keys(terms))form.elements[k].value=terms[k];query=el('filter').value='';key='pop';asc=false;update()};
 el('filter').value=query;
 el('filter').oninput=e=>{query=e.target.value;display()};
 el('rows').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.asPick){ctx.select(+b.dataset.asPick);return}
  const k=b.dataset.asKey;asc=key===k?!asc:['n','id'].includes(k);key=k;display();
  el('rows').querySelector('[data-as-key="'+k+'"]').focus({preventScroll:true})
 };
 for(const ext of ['csv','xlsx'])el(ext).onclick=()=>{
  const fields=[...columns,['status','Parity search'],['entry','Cash at close each'],['saved','Monthly savings each'],['effective','Effective yield %'],['noi','NOI'],['coc','Cash on cash %'],['rentNet','Rent proxy'],['annualPremium','Premium'],['rate','Note %'],['units','Housing units'],['rent1','1BR gross'],['value','Owner value'],['valueMOE','Owner value MOE'],['taxDisplay','Annual owner tax'],['taxFloor','Open-ended tax floor used'],['taxMOE','Tax MOE'],['duplexMOE','Duplex unit MOE']];
  const header=[...fields.map(c=>c[1]),'Strategy','Test price','Utility deduction','Base premium','Base note %','Source period'];
  Exports.save('metro-scenarios-'+(inv?'rental':'owner'),[header,...list.map(m=>[...fields.map(([k])=>m[k]??''),inv?'Pure rental':'Owner-occupied',terms.price,terms.utilities,terms.insurance,terms.rate,'ACS 2020-24'])],ext==='xlsx')
 };
 update()
}
function censusCities(t=terms){
 return Coverage.metros.flatMap(m=>{
  const a=MetroContext.rows[m.id],x=inputs(a,false,t);
  if(!x)return [];
  return [{...x,id:m.rank,cbsa:m.id,n:m.n,sample:'No sale price · ACS 2020–24 scenario',census:true,moe:a.rent2MOE,utilityDeduction:t.utilities,cases:[{limit:x.p*.965>1599375}]}]
 })
}
function compare(root,ctx){
 const cities=censusCities(),city=cities.find(m=>m.cbsa===ctx.city.cbsa);
 const t=terms;
 root.innerHTML=`<section class="panel stack localScope"><div class="between"><h2>Census test · ${money(t.price)} per building</h2><button class="btn" data-go="all">Edit test assumptions →</button></div>
 <div>Every metro uses the same hypothetical purchase price. Rent is the 2020–24 Census two-bedroom median in 2024 dollars less ${money(t.utilities)} per unit for utilities. Base insurance is ${money(t.insurance)} per year and the live-in rate is ${pc(t.rate)}. Local vacancy and tax proxies vary. New York taxes use a lower bound.</div>
 <div class="small muted">Use this to compare the same budget across metros. Actual duplex prices and availability can differ. Links reopen default assumptions in a fresh browser. ${387-cities.length? (387-cities.length)+' areas excluded because estimated rent does not exceed the utility deduction.':''}</div></section><div id="as-comparison"></div>`;
 const target=root.querySelector('#as-comparison');
 if(!city){target.innerHTML='<p class="notice">This deduction leaves no positive rent for the selected metro. Lower the utility allowance or select a different metro.</p>';return}
 Compare.render(target,{...ctx,city,cities});
}
window.AtlasStudy=Object.freeze({render,inputs,scenario,initial,censusCities,compare});
})();

