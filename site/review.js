/* Reference implementation. No production finance functions or scenario tables. */
(function(w){
'use strict';
function reference(x,inv,scenario){
 const severe=scenario==='severe',cost=severe?1.5:1.15;
 const principal=x.p*(inv?.75:.965),loan=principal*(inv?1:1.0175);
 const i=(inv?x.invest:x.rate)/1200;
 // Value the remaining annuity directly, including at zero interest.
 const annuity=[0];
 for(let k=1;k<=360;k++)annuity.push(annuity[k-1]+(1+i)**(-k));
 const payment=loan/annuity[360];
 const work=['roof','structure','water','wire','hvac','lead','asbestos','other'].reduce((a,k)=>a+x[k],0);
 const opening=x.p-principal+x.p*x.buy/100+work*cost;
 const annualTax=(inv?x.itax:x.tax)*(severe?1.15:1);
 const insurance=(inv?x.ipremium:x.premium)*(severe?1.25:1);
 const debtInsurance=inv?0:(principal>726200?.0075:.0055)/12/1.0175;
 const vacancy=Math.min(1,(x.v+(severe?3:0))/100);
 let future=-opening*(1+x.stock/100)**10,yearOne=0;
 for(let month=1;month<=120;month++){
  const year=Math.floor((month-1)/12),factor=1.03**year;
  const available=month>x.delay+(severe?3:0)?(severe?.9:factor):0;
  const income=(x.r2+(inv?x.r1:0))*available*(1-vacancy)*(1-x.management/100);
  const bills=(annualTax+12*x.common+x.maint*(severe?1.25:1))*factor/12+insurance*1.04**year/12;
  const events=(month===x.replaceMonth?x.replacement:0)+(severe&&month===24?x.shock:0);
  const net=income-bills-events-payment*(1+annuity[361-month]*debtInsurance);
  if(month<=12)yearOne+=net;
  future+=(net+(inv?0:x.equiv*available))*(1+x.stock/100)**((120-month)/12);
 }
 const resale=x.p*(scenario==='plan'?1.03:severe?.99:1)**10*(1-x.sell/100);
 return {gap:(future+resale-payment*annuity[240])/2,cash:yearOne/24,upfront:opening/2,balance:payment*annuity[240]};
}
function reconcile(x,inv,name){
 const expected=reference(x,inv,name),actual=Diligence.run(x,inv,name);
 const errors=Object.keys(expected).map(k=>Math.abs(expected[k]-actual[k]));
 return {expected,actual,error:Math.max(...errors)}
}
function history(inv,years,first=2000,rule='yield'){
 if(ReplayData.version!==LegacyHistory.version)throw Error('History versions differ');
 const rows=[];
 for(let y=first;y+years<=2025;y++){
  const t=y-2000;
  const candidates=Markets.map(c=>({id:c.id,n:c.n,yield:ReplayData.deals[c.id]?.[t]?.[1],anchor:c.zori||2015}))
    .filter(c=>Number.isFinite(c.yield)).sort((a,b)=>b.yield-a.yield||a.id-b.id);
  if(!candidates.length)continue;
  const cutoff=candidates[Math.ceil(candidates.length/4)-1].yield;
  for(const c of candidates){
   const prior=t>=5?LegacyHistory.rows[c.id]?.[+inv]?.gaps[4]?.[t-5]:null;
   if(rule==='prior'&&!Number.isFinite(prior))continue;
   const gap=LegacyHistory.rows[c.id]?.[+inv]?.gaps[years-1]?.[t];
   rows.push({...c,year:y,prior,chosen:rule==='prior'?prior>0:c.yield>=cutoff,gap,backcast:(rule==='prior'?y-5:y)<Math.max(2012,c.anchor)});
  }
 }
 return rows
}
function stats(rows){
 const a=rows.map(r=>r.gap).filter(Number.isFinite).sort((a,b)=>a-b),n=a.length;
 return {n,wins:a.filter(v=>v>0).length,median:n?(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2:null}
}
const dollars=n=>Number.isFinite(n)?n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}):'—';
const rate=s=>s.n?(100*s.wins/s.n).toFixed(1)+'%':'—';
const table=(label,headers,rows)=>`<div class="table-wrap" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
function performance(el,id,inv){
 el.innerHTML=`<h3>Which markets beat the fund?</h3>
 <p>Each December, select the top quarter of the study markets by gross tenant yield, including ties, or select markets where a purchase five years earlier beat the fund by that December. A win means positive net wealth relative to renting and investing at exit, after debt and selling costs. Selection excludes future gaps. The two occupancy modes scale yield proportionally and produce different outcomes.</p>
 <div class="row"><label>Rule <select id="rv-rule"><option value="yield">Top quarter by yield</option><option value="prior">Prior five-year win</option></select></label><label>Hold <select id="rv-years"><option value="5">5 years</option><option value="10">10 years</option></select></label>
 <label>Entry years <select id="rv-period"><option value="2015">2015 onward</option><option value="2012">2012 onward</option><option value="2000">2000 onward</option></select></label></div><div id="rv-out"></div>`;
 function update(){
  const rule=el.querySelector('#rv-rule').value,years=+el.querySelector('#rv-years').value,rows=history(inv,years,+el.querySelector('#rv-period').value,rule);
  const pick=rows.filter(c=>c.chosen),rest=rows.filter(c=>!c.chosen);
  const s=stats(pick),r=stats(rest),all=stats(rows);
  const line=(name,list)=>{const a=stats(list);return [name,a.wins+' / '+a.n,rate(a),dollars(a.median)]};
  const yr=[...new Set(rows.map(c=>c.year))].reverse();
  const local=rows.filter(c=>c.id===id);
  el.querySelector('#rv-out').innerHTML=`<p><b>${inv?'Pure rental':'Owner-occupied'} · ${rate(s)} of picks won vs ${rate(r)} of other entries.</b> ${s.n&&r.n?(100*(s.wins/s.n-r.wins/r.n)).toFixed(1)+' percentage points difference.':''} ${yr.length} entry years from ${yr.at(-1)} through ${2025-years}. ${yr.length===1?'Only one cohort. Avoid generalizing.':''}</p>
   ${table('Historical results',['Group','Wins / entries','Win rate','Median gap per owner'],[line('Selected',pick),line('Other markets',rest),line('All',rows)])}
   <p>${rows.filter(c=>c.backcast).length} entries rely on later price or rent anchors. ${rows.length-all.n} missing outcomes excluded. Overlapping holds share market shocks. Revised series, current market selection and cost assumptions introduce hindsight. This tests one screening rule on simulated duplexes, not the full current score or actual investor returns.</p>
   ${table('Entry year comparison',['Purchase → sale','Selected wins','Other wins','Selected median'],yr.map(y=>{const a=stats(pick.filter(c=>c.year===y)),b=stats(rest.filter(c=>c.year===y));return [y+' → '+(y+years),a.wins+' / '+a.n,b.wins+' / '+b.n,dollars(a.median)]}))}
   ${local.length?'<h4>'+local[0].n+'</h4>'+table('Selected market history',['Entry',rule==='prior'?'Prior gap':'Tenant yield','Picked','Gap per owner'],local.map(c=>[c.year,rule==='prior'?dollars(c.prior):(c.yield/(inv?10:20)).toFixed(2)+'%',c.chosen?'Yes':'No',dollars(c.gap)])):'<p>This market has no historical duplex model.</p>'}`
 }
 el.onchange=update;update()
}
function coverage(el,id,inv){
 const d=ListingSnapshot,mode=inv?'rental':'owner',local=Rents.coverage();
 const rows=Coverage.metros.map(m=>{
  const c=Markets.find(a=>a.id===m.rank),l=local.find(a=>a.id===m.rank);
  const watched=Object.hasOwn(d.coverage,m.rank),ads=d.rows.filter(a=>a.market===m.rank);
  const screened=ads.filter(a=>ListingWatch.evaluate(a,inv).x).length;
  return {m,c,l,watched,ads,screened}
 });
 const count=k=>rows.filter(k).length;
 el.innerHTML=`<h3>Research coverage</h3><p><b>${rows.length} metros</b> · ${count(r=>r.c)} detailed market models · ${count(r=>r.l?.roll)} local roll studies · ${count(r=>r.watched)} listing watches</p>
 <div class="row"><label>Market name <input type="search" placeholder="Search all metros"></label><label>Show <select><option value="watch">Listing watch</option><option value="model">Detailed model</option><option value="roll">Local roll</option><option value="all">All markets</option></select></label></div>
 <p>Counts include retained listing history. Screened means eligible today under the selected occupancy mode. A roll summary can cover only part of a metro. A dash means unavailable.</p><div data-list></div>`;
 const field=el.querySelector('input'),filter=el.querySelector('select');
 function draw(){
  const list=rows.filter(r=>r.m.n.toLowerCase().includes(field.value.toLowerCase().trim())&&({watch:r.watched,model:r.c,roll:r.l?.roll,all:true})[filter.value]);
  el.querySelector('[data-list]').innerHTML='<p>'+list.length+' markets · '+(inv?'Pure rental':'Owner-occupied')+'</p>'+table('Coverage by market',['Market','Sale sample','Roll','Local samples','Screened / tracked','Last check','Price index'],list.map(({m,c,l,watched,ads,screened})=>[
   `<a href="#rents/${m.rank}/${mode}">${m.n}</a>`,c?.sample||'—',l?.roll||'—',l?.points??'—',watched?screened+' / '+ads.length:'—',d.coverage[m.rank]||'—',m.quality||'—'
  ]))
 }
 field.oninput=()=>{if(field.value)filter.value='all';draw()};filter.onchange=draw;draw()
}
function audit(el,id,inv){
 const cases=Markets.map(c=>[c.n,Diligence.defaults(c,{work:25000})]);
 for(const a of ListingSnapshot.rows){
  const v=ListingWatch.evaluate(a,inv);
  if(v.x)cases.push([a.address,v.x])
 }
 const results=cases.flatMap(([label,x])=>['plan','flat','severe'].map(s=>({label,s,...reconcile(x,inv,s)})));
 const max=Math.max(...results.map(r=>r.error));
 el.innerHTML=`<h3>Independent calculation check</h3>
 <p><b>${max<.005?'Reconciled':'Mismatch · pause use'} · ${results.length} cases</b> · ${inv?'Pure rental':'Owner-occupied'} · Worst absolute difference ${Number.isFinite(max)?'$'+max.toFixed(8):'invalid'}.</p>
 <p>Tests market defaults with $25,000 of work and eligible watch properties under planning, flat and severe cases. A second implementation values debt from remaining payments and compounds each monthly difference directly. Each result must agree within half a cent. This checks arithmetic only. Private edits, source accuracy and forecasts are outside this test.</p>
 <label>Example <select>${cases.map(([label],i)=>`<option value="${i}">${label}</option>`).join('')}</select></label><div data-list></div>`;
 const select=el.querySelector('select');select.selectedIndex=Math.max(0,Markets.findIndex(c=>c.id===id));
 function draw(){
  const start=3*select.selectedIndex;
  el.querySelector('[data-list]').innerHTML=table('Calculation comparison',['Scenario','Metric','Site','Independent','Absolute error ($)'],results.slice(start,start+3).flatMap(r=>Object.entries({cash:'Monthly cash each',upfront:'Upfront each',balance:'Debt remaining',gap:'10-year gap each'}).map(([k,label])=>[r.s,label,dollars(r.actual[k]),dollars(r.expected[k]),Math.abs(r.actual[k]-r.expected[k]).toFixed(8)])))
 }
 select.onchange=draw;draw()
}
function mount(tab,id,inv){
 const el=document.getElementById('review-guide'),mode=inv?'rental':'owner',market=Coverage.metros.find(m=>m.rank===id);
 const matches=ListingSnapshot.rows.filter(a=>a.market===id);
 const verified=matches.filter(a=>a.record&&ListingWatch.same(a,a.record)).length;
 const local=Markets.some(c=>c.id===id),acq=[28,35,41,51,54].includes(id)?id:54;
 const note=['replay','backtest','validation','risk','lab','score'].includes(tab)?'Historical gaps and forecasts are simulations.': ['acquire','proof','areas','diligence','rents','property','deals'].includes(tab)?'Seller claims are reported. Rents, taxes and repairs need documents.':'Rankings, returns and cash flows are estimates.';
 el.innerHTML=`<div class="row">${['Start here','Evidence','Coverage','Check the math','Past results'].map((l,i)=>`<button type="button" aria-controls="rv-body" aria-expanded="false" data-rv="${i}">${l}</button>`).join('')}</div>
 <p class="small"><b>Estimated</b> · ${note} ${matches.length?'<b>Reported</b> · '+matches.length+' watch entries · <b>Verified</b> · '+verified+' parcel matches.':'<b>Missing</b> · No watch entries.'} ${market?.n||''} · ${local?'Detailed market model':'Metro data only · no detailed market model'}</p><div id="rv-body" hidden></div>`;
 const body=el.querySelector('#rv-body'),buttons=[...el.querySelectorAll('button')];
 const views=[()=>{
  body.innerHTML=`<h3>Could a duplex beat renting and investing?</h3>
   <div class="grid3"><div><b>1 · Compare</b><p>Choose a market and switch occupancy. Living in one unit replaces housing costs. Only leased units pay rent.</p><a href="#${local?'compare':'scenarios'}/${id}/${mode}">Compare options →</a></div>
   <div><b>2 · Inspect</b><p>Find a listing. Read the hold reasons and check each number against the source. Missing records can stop the screen.</p><a href="#acquire/${acq}/${mode}/watch">Explore five markets →</a></div>
   <div><b>3 · Stress test</b><p>Replace allowances. Check cash needed upfront, monthly shortfall and severe losses before relying on a positive gap.</p><a href="#diligence/${id}/${mode}">Test a property →</a></div></div>
   <p><b>Read the gap.</b> A +$10,000 ten-year gap means ending $10,000 ahead of the fund per owner in that scenario. Cash flow can still be negative each month.</p>`
 },()=>{
  const sample=Markets.find(c=>c.id===id);
  body.innerHTML=`<h3>What supports these figures?</h3>
   <p><b>Verified</b> · ${matches.length?verified+' of '+matches.length+' tracked addresses matched a parcel record. This confirms identity only.':'No tracked parcel matches to show here.'} Check the math compares the two calculation methods.</p>
   <p><b>Reported</b> · Published figures or seller statements. Market sale sample ${sample?.sample||'unavailable'}. Check dates, boundaries and rental terms.</p>
   <p><b>Estimated</b> · Survey values, market proxies, derived scores and modeled outcomes. ${sample?'Annual market insurance input '+dollars(sample.ins*(inv?1.25:1))+'.':''}</p>
   <p><b>Missing</b> · No supporting record available here. The public screen lacks signed leases, bindable coverage and contractor bids. Treat blanks as unknown.</p>
   <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/basis.md">How to replace estimates →</a>`
 },()=>coverage(body,id,inv),()=>audit(body,id,inv),()=>performance(body,id,inv)];
 function show(i){
  const open=buttons[i].getAttribute('aria-expanded')!=='true';
  buttons.forEach((b,j)=>b.setAttribute('aria-expanded',String(open&&j===i)));
  body.hidden=!open;body.replaceChildren();body.onchange=null;
  if(open)views[i]();
 }
 buttons.forEach((b,i)=>b.onclick=()=>{show(i);try{sessionStorage.setItem('guideSeen','1')}catch{}});
 if(tab==='overview')try{if(!sessionStorage.getItem('guideSeen')){show(0);sessionStorage.setItem('guideSeen','1')}}catch{}
}
w.ResearchReview={reference,reconcile,history,stats,mount};
})(window);
