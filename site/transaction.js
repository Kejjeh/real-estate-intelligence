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
function issue(e,today){
 if(!day(e.asof)||e.asof>today||!day(e.review)||e.review<e.asof||e.review>today)return 'Check document and review dates';
 if((Date.parse(today)-Date.parse(e.review))/86400000>90)return 'Review older than 90 days';
 if(e.until&&(!day(e.until)||e.until<today))return 'Expired or invalid end date';
 if(['rate','invest','premium','ipremium'].includes(e.k)&&!e.until)return 'Enter quote or policy expiry';
 if(!/^[A-Za-z0-9_-]{2,24}$/.test(e.ref))return 'Use a 2–24 character private reference code';
 if(['p','tax','itax','premium','ipremium','limit','appraiser'].includes(e.k)&&!(e.fields[e.k]>0))return 'A positive value is required for this record';
 if(!e.pair)return 'Both owners must compare the source and input';
 return ''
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
 for(const e of d.log||[])if(key==='units'||key==='p'||key in e.fields||key==='replacement'&&e.k==='replaceMonth')e.invalid=true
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
 <p>Edit a building input below first. Then select its evidence here and compare the displayed value with the source. Work covers every trade and the remaining allowance. Remove overlapping allowances. Each use has its own review.</p>
 <p class="notice">Private to this tab. Reference documents with codes like L02. Keep names, addresses, account numbers and documents out. Reload, reset or importing another property clears this draft. Download your log before leaving.</p>
 <div class="dg-fields">
 <label>Input<select data-tx="k"></select></label>
 <label>Evidence status<select data-tx="status"><option>Pending</option><option>Conflict</option><option>Reviewed</option></select></label>
 <label>Source code<input type="text" autocomplete="off" data-tx="ref" maxlength="24" placeholder="L02"></label>
 <label>Source date<input type="date" data-tx="asof"></label>
 <label>Checked on<input type="date" data-tx="review"></label>
 <label>Expires if applicable<input type="date" data-tx="until"></label>
 </div>
 <p data-tx="change"></p>
 <label><input type="checkbox" data-tx="pair"> Both owners matched this value to current evidence and resolved discrepancies</label>
 <div class="row"><button data-tx="add" class="primary">Record current value</button><button data-tx="save">Download private JSON</button>
 <a target="_blank" rel="noopener noreferrer" href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/transaction-evidence.md">Evidence checklist ↗</a></div>
 <p role="status" data-tx="msg"></p><div data-tx="rows"></div>
 <small>Reviewed means self-reported. No document was uploaded or authenticated. Future fund returns, appreciation, resale costs and shocks remain scenarios. The export includes both strategies, values, references and review history. Store it privately.</small></div>`;
 const clear=()=>{for(const f of ['ref','asof','review','until'])q(f).value='';q('pair').checked=false;q('status').value='Pending';q('msg').textContent=''};
 let valid=true;
 function update(ok){
  valid=ok;q('add').disabled=q('save').disabled=!ok;
  if(!ok){q('change').textContent='Correct the building inputs before recording.';q('rows').textContent='';q('count').textContent='Incomplete inputs';return}
  const ks=keys(d.x,inv),prev=q('k').value;
  q('k').innerHTML=ks.map(k=>'<option value="'+k+'">'+groups[k]+'</option>').join('');
  if(ks.includes(prev))q('k').value=prev;else clear();
  const k=q('k').value;
  q('count').textContent=(ks.length-missing(d,inv,today()).length)+' of '+ks.length+' reviewed · '+(inv?'rent both':'live in one');
  const delta=Diligence.run(d.x,inv).gap-Diligence.run(d.base,inv).gap;
  q('change').textContent='Starting value '+money(amount(d.base,k))+' → current '+money(amount(d.x,k))+' ('+(unit(k)||'count')+'). All edits together change the planning gap by '+dollar(delta)+' per owner.';
  q('rows').innerHTML=ks.map(f=>'<div class="dg-line"><span>'+groups[f]+'</span><strong>'+state(d,f,inv,today())+'</strong></div>').join('');
 }
 q('k').onchange=()=>{clear();update(valid)};
 q('add').onclick=()=>{
  const k=q('k').value;
  const entry={k,inv,status:q('status').value,ref:q('ref').value.trim(),asof:q('asof').value,review:q('review').value,until:q('until').value,pair:q('pair').checked,fields:values(d.x,k),recordedAt:new Date().toISOString()};
  const error=entry.status==='Reviewed'?issue(entry,today()):entry.ref&&!/^[A-Za-z0-9_-]{2,24}$/.test(entry.ref)?'Use a private code only':'';
  if(error){q('msg').textContent=error;return}
  d.log.push(entry);d.checks={};for(const el of document.querySelectorAll('[data-check]'))el.checked=false;document.getElementById('dg-date').value='';clear();q('msg').textContent=groups[k]+' · '+entry.status;refresh()
 };
 q('save').onclick=()=>{
  const result={version:1,at:new Date().toISOString(),market:d.market,origin:d.seed?.area||'Market assumptions',source:d.seed?.source,baseline:d.base,current:d.x,documents:d.log,checks:d.checks,
   strategies:[false,true].map(rental=>({rental,pending:missing(d,rental,today()),planning:Diligence.run(d.x,rental),severe:Diligence.run(d.x,rental,'severe')}))};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
  a.download='private-review-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 };
 return {update,clear}
}
w.Transaction={attach,issue,missing,invalidate,state,values,keys};
})(typeof window==='undefined'?globalThis:window);
