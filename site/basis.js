/* Public signals are dated. Private scenario values live only in this view. */
(function(w){
'use strict';
const usd=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const profiles={
 '35/01104061':{
 tests:[975],rent:'Listing reports $975 upstairs and a vacant lower unit. Confirm the lease, collections and separately metered utilities. Test $975 only for the occupied unit.',
 work:'Verify the reported roof, panels, furnaces and waterproofing against closed permits, paid invoices and transferable warranties. Check sewer condition and water exclusions.',
 url:'https://www.redfin.com/OH/Cleveland/2700-Hood-Ave-44109/home/66580269'},
 '28/0047N00328000000':{
 tests:[1200],rent:'Sale listing reports $1,200 for one unspecified unit. Unit 1 was advertised for $1,250. They may overlap. Count at most one until the rent roll identifies both.',
 work:'Check foundation movement, drainage, service lines and the age of wiring and heating. Ask the carrier about water backup and replacement-cost eligibility.',
 url:'https://hotpads.com/spring-hill-city-view-pittsburgh-pa/rentals-near-me'},
 '41/3070375000':{
 tests:[845,1200],rent:'Nearby two-bedroom asks include $845 at 2555 N 45th and $1,200 at 2657 N 55th (reduced from $1,300 on Nov 27). Two ads cannot establish achieved rent. Match condition, area and utility terms.',
 work:'Confirm both units’ wiring, plumbing and roof age. Obtain separate pricing for lead-safe work, winter vacancy coverage and any open orders.',
 url:'https://www.trulia.com/building/2555-n-45th-st-duplex-2555-n-45th-st-milwaukee-wi-53210-2101042625',
 second:'https://www.zillow.com/homedetails/2657-N-55th-St-Milwaukee-WI-53210/40459825_zpid/',
 history:4803.18}
};
function estimate(a,x,now){
 const r=a.record,profile=profiles[a.market+'/'+a.parcel],roll=r.assessed,metro=Math.max(x.tax,x.itax);
 const history=Math.max(a.tax||0,r.netTax||0,profile?.history||0);
 let rollCase=0,test=0,rule='Local reassessment basis unavailable. Obtain a written buyer projection for this parcel.';
 if(profile&&now>='2026-12-14'&&now<='2027-12-31'&&roll>0){
  if(a.market===35&&r.netTax>0){
   rollCase=r.netTax;
   test=a.ask*.35*r.netTax/roll;
   rule=`Ask × 35% × (net tax ÷ assessment). Holds the current effective rate fixed, including any credits or special charges. Check the ${link('https://www.cuyahogacounty.gov/fiscal-officer/departments/budget-commission/estimate-your-property-tax/','county estimator')} for changed exemptions.`;
  }
  if(a.market===41){
   rollCase=roll*.02080;
   test=a.ask*.02080;
   rule=`${link('https://city.milwaukee.gov/ImageLibrary/Public/Assessor/Data/TAXRATECHART.pdf','2025 city rate')} of $20.80 per $1,000 applied to roll and ask. ${link('https://www.coldwellbankerhomes.com/wi/milwaukee/2854-n-51st-st-2856/pid_75049085/','Listing reports $4,803.18 for 2025')}. Reconcile the difference with the itemized bill before relying on either figure.`;
  }
  if(a.market===28){
   rollCase=roll*.02635;
   test=a.ask*.493*.02635;
   rule=`${link('https://www.alleghenycounty.us/Services/Property-Assessments-and-Real-Estate/Appeals/Board-of-Property-Assessment-Appeals-and-Review-BPAAR','2027 appeal ratio')} of 49.3% if ask is accepted as market value. Hold 2026 city, county and school rates at 9.67 + 6.43 + 10.25 mills. No exemptions assumed.`;
  }
 }
 return {profile,metro,history,rollCase,test,rule,tax:Math.ceil(Math.max(metro,history,rollCase,test))};
}
const work={roof:'Roof and drainage',structure:'Structure',water:'Plumbing and sewer',wire:'Electrical',hvac:'Heating and cooling',lead:'Lead',asbestos:'Asbestos',other:'Permits and remaining work'};
function revise(x,inv,d,now){
 const y={...x};
 function read(k,min=0,max=1e7){
  const n=d[k];
  if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw Error('Check '+(work[k]||k)+' and enter a value from '+min+' to '+max+'.');
  return n
 }
 for(const k of inv?['r1','r2']:['r2'])if(d[k]!=null){
  y[k]=Math.round(100*(read(k,1,100000)-read(k+'Offsets',0,100000)/12))/100;
  if(y[k]<=0)throw Error('Net monthly rent must be positive. Model vacancy separately.')
 }
 if(d.tax!=null)y[inv?'itax':'tax']=read('tax',1);
 if(d.policy!=null){
  if(!/^\d{4}-\d\d-\d\d$/.test(d.until)||!(d.until>=now)||!Number.isFinite(Date.parse(d.until))||new Date(d.until).toISOString().slice(0,10)!==d.until)throw Error('Enter a current quote expiration date.');
  const cost=read('policy',1)+read('extras');
  if(cost>1e7)throw Error('Check annual premium.');
  y[inv?'ipremium':'premium']=cost;
 }
 if(d.replace){
  for(const k in work)y[k]=read(k,0,2000000);
  y.delay=read('delay',0,24);
  if(!Number.isInteger(y.delay))throw Error('Use whole months offline.');
 }
 return y
}
function mount(root,a,x,inv,b,now,transfer){
 const p=b.profile,s=a.record.sqft,mode=inv?'Rent both':'Live in unit 1',premium=inv?x.ipremium:x.premium;
 const field=(k,label,hint='')=>`<label>${label}<input type="number" data-key="${k}" min="0" step="any" placeholder="${hint}"></label>`;
 const group=(k,label,html)=>`<label><input type="checkbox" data-group="${k}"> ${label}</label><div class="dg-fields" hidden>${html}</div>`;
 const shock={...x,[inv?'ipremium':'premium']:premium*1.25,other:x.other*1.5,delay:x.delay+2};
 const stress=Diligence.run(shock,inv),base=Diligence.run(x,inv);
 root.innerHTML=`<h4>What changes the numbers?</h4>
 <p><b>Estimated annual property tax · ${usd(b.tax)}</b> · Highest available scenario, rounded up. A sale does not guarantee reassessment at the asking price.</p>
 <p>Market budget ${usd(b.metro)} · Reported high ${b.history?usd(b.history):'unknown'} · Assessment ${a.record.assessed?usd(a.record.assessed):'unknown'}${b.test?' · Roll tax '+usd(b.rollCase)+' · Purchase test '+usd(b.test):''}</p>
 <p>${b.rule}</p>
 <p><b>Unit rent · ${p?'Reported':'Missing'}</b> · ${p?p.rent+' '+link(p.url,'Rent source')+(p.second?' and '+link(p.second,'price history'):'')+' · Reviewed Dec 14, 2026. Recheck availability.':'No parcel rent evidence reviewed.'} The screen assumes lease-up after repairs.</p>
 ${p?'<p><b>One-unit sensitivity</b> · If unit 2 earns the indicated net rent, year-one cash per owner changes from '+usd(base.cash)+'/mo to '+p.tests.map(n=>usd(Diligence.run({...x,r2:n},inv).cash)+'/mo at '+usd(n)).join(' or ')+'. Assumes no further offsets. Confirm unit assignment, utility costs and concessions first.</p>':''}
 <p><b>${mode} insurance · ${usd(premium)}/yr</b> · Estimated allowance · Missing quote. Request a two-unit replacement-cost quote for this use, including loss of rents, renovation vacancy and applicable flood or wind coverage. Keep deductibles in cash reserves.</p>
 <p><b>Work · ${usd(x.other)} before contingency</b>${s>0?' · '+s.toLocaleString('en-US')+' recorded ft², implying $'+(x.other/s).toFixed(2)+'/ft².':' · Area unavailable.'} Estimated allowance · Missing bids. ${p?.work||'Check major systems, hazards and open orders.'}</p>
 <p><b>Coverage and repair stress per owner</b> · With a 25% higher premium, 50% higher bids and two extra months offline, year-one cash becomes ${usd(stress.cash)}/mo and upfront cash rises by ${usd(stress.upfront-base.upfront)}. Includes the usual 15% contingency. This stress test is hypothetical.</p>
 <details><summary>Test replacement figures · ${mode}</summary>
 <p>Whole building, dollars. Check only the items you can replace. Entries clear on navigation unless transferred. No evidence is certified. ${link('https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/basis.md','Evidence checklist')}</p>
 ${(inv?[1,2]:[2]).map(i=>group('r'+i,'Unit '+i+' rent · '+usd(x['r'+i])+'/mo',field('r'+i,'Monthly lease rent')+field('r'+i+'Offsets','Annual concessions and included utilities'))).join('')}
 ${group('tax','Post-transfer tax',field('tax','Annual total after eligible credits'))}
 ${group('policy','Insurance quote',field('policy','Base policy per year')+field('extras','Additional annual policies, riders and fees')+'<label>Quote valid through<input type="date" data-key="until"></label>')}
 ${group('replace','Replace entire work allowance',Object.entries(work).map(([k,label])=>field(k,label)).join('')+field('delay','Whole months offline'))}
 <p>Enter zero only for confirmed exclusions. Exclude contingency from bids. Planning adds 15%, severe adds 50% and three months. Avoid counting utilities twice in shared bills. Owner housing savings stay fixed.</p>
 <div aria-live="polite" data-output></div><button type="button" hidden data-transfer>Use scenario in Due diligence →</button>
 <small>Replaces the city draft. Save your private log first. Recheck supporting documents and expiry in Due diligence.</small></details>`;
 const out=root.querySelector('[data-output]'),btn=root.querySelector('[data-transfer]');
 function update(){
  btn.hidden=true;btn.onclick=null;
  const d={};
  for(const box of root.querySelectorAll('[data-group]')){
   const panel=box.parentElement.nextElementSibling;
   panel.hidden=!box.checked;panel.style.display=box.checked?'grid':'none';
   if(!box.checked)continue;
   if(box.dataset.group==='replace')d.replace=true;
   for(const f of panel.querySelectorAll('input'))d[f.dataset.key]=f.type==='date'?f.value:f.valueAsNumber
  }
  if(!Object.keys(d).length){out.textContent='Select an input to compare.';return}
  try{
   const y=revise(x,inv,d,now);
   const report=(label,z)=>{
    const plan=Diligence.run(z,inv);
    return `<p><b>${label} per owner</b> · ${usd(plan.cash)}/mo year one · ${usd(plan.upfront)} upfront · Ten-year gap vs fund ${usd(plan.gap)} planning, ${usd(Diligence.run(z,inv,'severe').gap)} severe</p>`
   };
   out.innerHTML=report('Screen',x)+report('Revised',y);
   btn.hidden=false;btn.onclick=()=>transfer(y)
  }catch(err){out.textContent=err.message}
 }
 root.oninput=update;update()
}
w.PropertyBasis={estimate,revise,mount};
})(window);
