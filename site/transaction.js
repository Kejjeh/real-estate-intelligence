/* Private session log. Only opaque reference codes and numbers, no files uploaded. */
(function(w){
'use strict';
const groups={
 p:'Executed price agreement and amendments',units:'Legal occupancy and approved layout',
 r1:'Lease, amendments and collections for unit 1',r2:'Lease, amendments and collections for unit 2',
 r3:'Lease, amendments and collections for unit 3',r4:'Lease, amendments and collections for unit 4',
 equiv:'Alternative housing quote or comparable lease',v:'Unit-month vacancy and arrears history',
 tax:'Post-sale live-in tax reconciliation',itax:'Post-sale rental tax reconciliation',
 premium:'Live-in binder and riders',ipremium:'Rental binder and riders',
 common:'Owner utility bills and service contracts',management:'Signed management terms or self-management plan',
 maint:'Upkeep ledger and reserve budget',delay:'Possession and construction schedule',
 rate:'Live-in loan estimate',invest:'Rental loan estimate',limit:'Current county loan limit',
 appraiser:'Appraiser rent schedule',allowance:'Lender vacancy requirement',
 buy:'Closing cost worksheet',sell:'Resale cost estimate',work:'Inspection and priced scope for all trades',
 replacement:'Replacement quote',replaceMonth:'Replacement schedule',shock:'Contingency scenario',stock:'Investment assumption'
};
const work=['roof','structure','water','wire','hvac','lead','asbestos','other'];
const values=(x,k)=>Object.fromEntries((k==='work'?work:[k]).map(f=>[f,x[f]]));
const amount=(x,k)=>Object.values(values(x,k)).reduce((s,v)=>s+v,0);
const day=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const packets={
 work:{title:'Independent inspection and itemized bids',fields:{...Object.fromEntries(work.map(k=>[k,k==='other'?'Permits and remaining items':k])),total:'Independent sum of accepted bids'},checks:['Both units, common areas, roof, structure, drainage, mechanicals and hazards inspected. Inaccessible areas resolved.','Urgent issues resolved or priced. Bids include permits, exclude contingency and match timing.']},
 lease:{title:'Executed lease and payment record',fields:{rent:'Contract monthly rent',months:'Months reviewed',concession:'Concessions over those months',paid:'Rent collected for those months',utilities:'Monthly owner utilities included in rent'},checks:['Signed lease and amendments match this unit and are in force through the date entered.','Deposits excluded, ledger agrees with receipts, possession confirmed and utilities counted only once.']},
 insurance:{title:'Annual coverage',fields:{policy:'Annual base premium',extras:'Annual riders, fees and other policies',deductible:'Largest applicable deductible in dollars',limit:'Dwelling coverage'},checks:['Binder or issued policy matches occupancy, unit count and renovation period. A quote alone stays pending.','Replacement terms, exclusions, flood, wind, rental loss and deductible reserves checked.']},
 buy:{title:'Buyer costs from final closing documents',fields:{lender:'Lender charges and points',title:'Title, settlement and legal',recording:'Recording fees',transfer:'Buyer transfer and mortgage taxes',other:'Other acquisition fees including inspections',credits:'Credits against these fees',net:'Independently reconciled net fees',prepaid:'Prepaids and escrow funding',deposit:'Deposit already credited',paid:'Included charges paid before closing',plus:'Other settlement debits',minus:'Other settlement credits',cash:'Final cash due at closing'},checks:['Final closing disclosure or settlement statement matches contract, invoices and payment records.','Exclude financed mortgage insurance and future work. Escrow and prepaids stay separate from acquisition costs.']}
};
function type(k){return /^r[1-4]$/.test(k)?'lease':/^(i?premium)$/.test(k)?'insurance':k==='work'||k==='buy'?k:null}
function compute(k,v,price,inv){
 const t=type(k),schema=packets[t];
 if(!schema)return null;
 const same=(a,b)=>Math.round(a*100)===Math.round(b*100);
 if(!v||Object.keys(schema.fields).some(f=>!Number.isFinite(v[f])||v[f]<0||v[f]>1e8||Math.abs(v[f]*100-Math.round(v[f]*100))>1e-5))throw Error('Complete every amount to cents. Use zero only when confirmed.');
 if(t==='work'){
  const sum=work.reduce((a,f)=>a+v[f],0);
  if(!same(sum,v.total))throw Error('Trade totals differ from accepted bids.');
  return {fields:Object.fromEntries(work.map(f=>[f,v[f]])),label:'Bids before contingency $'+money(sum)}
 }
 if(t==='lease'){
  if(!Number.isInteger(v.months)||v.months<1||v.months>120||v.rent<=0)throw Error('Use positive rent and 1 to 120 whole months.');
  const due=v.months*v.rent-v.concession;
  if(!same(v.paid,due))throw Error('Collections differ from adjusted rent. Resolve arrears or credits first.');
  const net=Math.round((due/v.months-v.utilities)*100)/100;
  if(net<=0)throw Error('Check the net rent.');
  return {fields:{[k]:net},label:'Effective monthly rent $'+money(net)}
 }
 if(t==='insurance'){
  if(!v.policy||!v.limit||v.policy+v.extras>1e7)throw Error('Check policy cost and dwelling coverage.');
  const total=Math.round(100*(v.policy+v.extras))/100;
  return {fields:{[k]:total},label:'Annual cost $'+money(total)+' · deductible held separately $'+money(v.deductible)}
 }
 const net=v.lender+v.title+v.recording+v.transfer+v.other-v.credits;
 if(!(price>0)||net<0||net>price*.20||!same(net,v.net))throw Error('Check net fees against the separate total and 0–20% model range.');
 const cash=price*(inv?.25:.035)+net+v.prepaid-v.deposit-v.paid+v.plus-v.minus;
 if(!same(cash,v.cash))throw Error('Expected cash due $'+money(cash)+'. Resolve the difference, including financing assumptions.');
 return {fields:{buy:100*v.net/price},label:'Net acquisition cost $'+money(net)+' · '+(100*v.net/price).toFixed(4)+'% · cash due $'+money(cash)+' before future work'}
}
function packetIssue(e){
 const t=type(e.k);
 if(!t)return '';
 if(t==='lease'&&!e.until)return 'Enter the signed lease end or documented review deadline';
 if(!e.packet?.checks?.every(Boolean)||e.packet.checks.length!==packets[t].checks.length)return 'Complete the document checks. Keep unresolved items pending.';
 try{
  const expected=compute(e.k,e.packet.amounts,e.packet.price,e.inv);
  if(Object.keys(expected.fields).some(k=>Math.abs(expected.fields[k]-e.fields[k])>1e-8))return 'Amounts differ from the model. Apply the values and compare again.'
 }catch(err){return err.message}
 return ''
}
const schedules={
 28:['Allegheny County','Standard deed and mortgage $200 each in 2026. Check extra parcels and names.','https://www.alleghenycounty.us/files/assets/county/v/4/government/property-assessments-and-real-estate/documents/fee-schedule_2024_updated.pdf'],
 35:['Cuyahoga County','Standard document $39 for the first two pages and $8 each additional page.','https://www.cuyahogacounty.gov/fiscal-officer/departments/transfer-and-recording'],
 41:['Milwaukee County','$30 per recorded document.','https://county.milwaukee.gov/EN/Register-of-Deeds/Document-Recording'],
 51:['Erie County','Deed cover $45 plus $5 per page. Additional forms may apply.','https://www4.erie.gov/clerk/land-record-fees'],
 54:['Monroe County','Request a current itemization from the clerk.','https://www.monroecounty.gov/clerk-records']
};
function schedule(id){
 const a=schedules[id];
 return a?`<a href="${a[2]}" target="_blank" rel="noopener noreferrer">${a[0]} recording</a> · ${a[1]} Check jurisdiction, buyer allocation and current rates. Taxes and other fees are separate.`:'Check the recording office for the parcel county.'
}

function issue(e,today){
 if(!day(e.asof)||e.asof>today||!day(e.review)||e.review<e.asof||e.review>today)return 'Check document and review dates';
 if((Date.parse(today)-Date.parse(e.review))/86400000>90)return 'Review older than 90 days';
 if(e.until&&(!day(e.until)||e.until<today))return 'Expired or invalid end date';
 if(['rate','invest','premium','ipremium'].includes(e.k)&&!e.until)return 'Enter quote or policy expiry';
 if(!/^[A-Za-z0-9_-]{2,24}$/.test(e.ref))return 'Use a 2–24 character private reference code';
 if(['p','tax','itax','premium','ipremium','limit','appraiser'].includes(e.k)&&!(e.fields[e.k]>0))return 'A positive value is required for this record';
 if(!e.pair)return 'Both owners must compare the source and input';
 return packetIssue(e)
}
function keys(x,inv){
 const list=['p','units',...Array.from({length:x.units},(_,i)=>'r'+(i+1)).slice(inv?0:1),'v','common','management','maint','work','delay','buy'];
 if(x.replacement)list.push('replacement','replaceMonth');
 return list.concat(inv?['itax','ipremium','invest']:['equiv','tax','premium','rate','limit',...(x.units>2?['appraiser','allowance']:[])])
}
function state(d,k,inv,today){
 const e=d.log?.slice().reverse().find(v=>v.k===k&&v.inv===inv);
 if(!e)return 'Unconfirmed';
 if(e.status!=='Reviewed')return e.status;
 if(e.invalid||JSON.stringify(values(d.x,k))!==JSON.stringify(e.fields))return 'Changed · recheck';
 return issue(e,today)||'Recorded'
}
function invalidate(d,key){
 for(const e of d.log||[])if(key==='units'||key==='p'||key==='delay'&&['premium','ipremium','work'].includes(e.k)||work.includes(key)&&['premium','ipremium','delay'].includes(e.k)||['rate','invest'].includes(key)&&e.k==='buy'||key in e.fields||key==='replacement'&&e.k==='replaceMonth')e.invalid=true
}
function missing(d,inv,now){return keys(d.x,inv).filter(k=>state(d,k,inv,now)!=='Recorded')}
const money=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const dollar=n=>(n<0?'−':'')+'$'+money(Math.round(Math.abs(n)));
const unit=k=>['rate','invest','allowance','buy','sell','v','management','stock'].includes(k)?'%':['units','delay','replaceMonth'].includes(k)?'':'$';
function attach(el,d,inv,today,refresh){
 d.log??=[];d.base??={...d.x};
 const q=s=>el.querySelector('[data-tx="'+s+'"]');
 el.innerHTML=`<summary>Transaction evidence · <span data-tx="count"></span></summary>
 <div class="stack">
 <p>Select an input. For leases, inspection bids, insurance and buying costs, reconcile the documents here. Edit other figures in the building inputs. Shared inputs affect both strategies. Recheck costs when switching uses. Work covers every trade and the remaining allowance. Remove overlapping allowances. Each use has its own review.</p>
 <p class="notice">Private to this tab. Reference documents with codes like L02. Keep names, addresses, account numbers and documents out. Reload, reset or importing another property clears this draft. Download your log before leaving.</p>
 <div class="dg-fields">
 <label>Input<select data-tx="k"></select></label>
 <label>Evidence status<select data-tx="status"><option>Pending</option><option>Conflict</option><option>Reviewed</option></select></label>
 <label>Source code<input type="text" autocomplete="off" data-tx="ref" maxlength="24" placeholder="L02"></label>
 <label>Source date<input type="date" data-tx="asof"></label>
 <label>Checked on<input type="date" data-tx="review"></label>
 <label>Expires if applicable<input type="date" data-tx="until"></label>
 </div>
 <div data-tx="packet" hidden></div>
 <p data-tx="change"></p>
 <label><input type="checkbox" data-tx="pair"> Both owners matched this value to current evidence and resolved discrepancies</label>
 <div class="row"><button data-tx="add" class="primary">Record current value</button><button data-tx="save">Download private JSON</button>
 <a target="_blank" rel="noopener noreferrer" href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/transaction-evidence.md">Evidence checklist ↗</a></div>
 <p role="status" data-tx="msg"></p><div data-tx="rows"></div>
 <small>Reviewed means self-reported. No document was uploaded or authenticated. Future fund returns, appreciation, resale costs and shocks remain scenarios. The export includes both strategies, values, references and review history. Store it privately.</small></div>`;
 const clear=()=>{for(const box of el.querySelectorAll('[data-proof]'))box.checked=false;for(const f of ['ref','asof','review','until'])q(f).value='';q('pair').checked=false;q('status').value='Pending';q('msg').textContent=''};
 let valid=true;
 function packet(){
  return {price:d.x.p,amounts:Object.fromEntries([...el.querySelectorAll('[data-cost]')].map(f=>[f.dataset.cost,f.valueAsNumber])),checks:[...el.querySelectorAll('[data-proof]')].map(f=>f.checked)}
 }
 function inspect(){
  if(!type(q('k').value))return;
  const calc=q('calc'),apply=q('replace');
  apply.disabled=true;
  try{
   if(!valid)throw Error('Correct the property inputs first.');
   const result=compute(q('k').value,packet().amounts,d.x.p,inv);
   calc.textContent=result.label;apply.disabled=false;return result
  }catch(err){calc.textContent=err.message}
 }
 function setup(){
  const k=q('k').value,t=type(k),s=packets[t],box=q('packet');
  box.hidden=!s;
  box.innerHTML=s?`<h3>${s.title}</h3>
   <p>${t==='buy'?schedule(d.marketId)+' Use the current model down payment. Cash due includes timing adjustments. Only net fees enter returns.':t==='lease'?'Enter the end date above. Vacant units and uncollected rents stay pending.':t==='insurance'?'Enter expiry above. For percentage deductibles, convert to dollars. Request matching limits and exclusions.':'Use a separate document code for the inspection packet. Include all trades and enter the schedule under possession.'}</p>
   <div class="dg-fields">${Object.entries(s.fields).map(([f,label])=>`<label>${label}<input type="number" autocomplete="off" min="0" step="any" data-cost="${f}"></label>`).join('')}</div>
   <p data-tx="calc" role="status"></p><button data-tx="replace" type="button">Apply amounts and reset confirmations</button>
   <p>Applying changes the model. Enter source details and confirm separately after comparing documents.</p>
   ${s.checks.map(l=>`<label><input type="checkbox" data-proof> ${l}</label>`).join('<br>')}`:'';
  if(!s)return;
  box.oninput=ev=>{q('pair').checked=false;if(ev.target.hasAttribute('data-cost'))for(const f of box.querySelectorAll('[data-proof]'))f.checked=false;inspect()};
  q('replace').onclick=()=>{
   const result=inspect();if(!result)return;
   const root=el.closest('.dg');
   for(const [field,value] of Object.entries(result.fields)){
    const input=root.querySelector('[data-dg="'+field+'"]');
    input.value=value;invalidate(d,field)
   }
   root.querySelector('[data-dg="'+Object.keys(result.fields)[0]+'"]').oninput();
   for(const f of box.querySelectorAll('[data-proof]'))f.checked=false
  };
  inspect()
 }

 function update(ok){
  valid=ok;q('add').disabled=q('save').disabled=!ok;
  if(!ok){inspect();q('change').textContent='Correct the building inputs before recording.';q('rows').textContent='';q('count').textContent='Incomplete inputs';return}
  const ks=keys(d.x,inv),prev=q('k').value;
  q('k').innerHTML=ks.map(k=>'<option value="'+k+'">'+groups[k]+'</option>').join('');
  if(ks.includes(prev)){q('k').value=prev;inspect()}else{clear();setup()}
  const k=q('k').value;
  q('count').textContent=(ks.length-missing(d,inv,today()).length)+' of '+ks.length+' reviewed · '+(inv?'rent both':'live in one');
  const delta=Diligence.run(d.x,inv).gap-Diligence.run(d.base,inv).gap;
  q('change').textContent='Starting value '+money(amount(d.base,k))+' → current '+money(amount(d.x,k))+' ('+(unit(k)||'count')+'). All edits together change the planning gap by '+dollar(delta)+' per owner.';
  q('rows').innerHTML=ks.map(f=>'<div class="dg-line"><span>'+groups[f]+'</span><strong>'+state(d,f,inv,today())+'</strong></div>').join('');
 }
 q('k').onchange=()=>{clear();setup();update(valid)};
 q('add').onclick=()=>{
  const k=q('k').value;
  const entry={k,inv,packet:type(k)?packet():undefined,status:q('status').value,ref:q('ref').value.trim(),asof:q('asof').value,review:q('review').value,until:q('until').value,pair:q('pair').checked,fields:values(d.x,k),recordedAt:new Date().toISOString()};
  const error=entry.status==='Reviewed'?issue(entry,today()):entry.ref&&!/^[A-Za-z0-9_-]{2,24}$/.test(entry.ref)?'Use a private code only':'';
  if(error){q('msg').textContent=error;return}
  d.log.push(entry);d.checks={};for(const el of document.querySelectorAll('[data-check]'))el.checked=false;document.getElementById('dg-date').value='';clear();setup();q('msg').textContent=groups[k]+' · '+entry.status;refresh()
 };
 q('save').onclick=()=>{
  const result={version:2,at:new Date().toISOString(),market:d.market,origin:d.seed?.area||'Market assumptions',source:d.seed?.source,baseline:d.base,current:d.x,documents:d.log,checks:d.checks,
   strategies:[false,true].map(rental=>({rental,pending:missing(d,rental,today()),planning:Diligence.run(d.x,rental),severe:Diligence.run(d.x,rental,'severe')}))};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
  a.download='private-review-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
 return {update,clear}
}
w.Transaction={compute,schedule,packetIssue,attach,issue,missing,invalidate,state,values,keys};
})(typeof window==='undefined'?globalThis:window);
