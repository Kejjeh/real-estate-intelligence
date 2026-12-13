/* Deal Room • no automatic lookups or remote writes. */
(function(scope){'use strict';

 const schema='rei-review-1',storage='rei:rules:v1:',maxRows=500;
 const ranges={p:[10000,1e8],units:[1,4,1],r:[1,5e5],equiv:[0,5e5],t:[0,15],ins:[0,1e8],utilities:[0,1e8],reno:[0,1e8],v:[0,95],rate:[0,25],down:[3.5,95],years:[1,40,1],owners:[1,10,1],stock:[-30,40],g:[-15,25],hg:[-15,25],reserve:[0,1e8],mgmt:[0,50],floor:[0,1e8],repairs:[0,20]};
 const keys=Object.keys(ranges);
 const columns='id,cbsa,date,price,units,rent,rent1,rent2,rent3,rent4,tax,insurance,utilities,reno,rate,down,vacancy';
 const extra='kind,address,zip,sqft,beds,baths,year,condition,lat,lon,source,url';
 const rules={max:[0,1e8],monthly:[-1e6,1e6],gap:[-1e8,1e8],floor:[-1e8,1e8]};
 const esc=s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
 const usd=n=>n==null?'—':n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
 const pc=x=>Number(x.toFixed(2))+'%';
 const amount=n=>`<b class="${n<0?'neg':'pos'}">${usd(n)}</b>`;
 const clean=(s,max=85)=>String(s).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,max);
 const value=(k,v,r=ranges[k])=>{
  if(!Number.isFinite(v)||v<r[0]||v>r[1]||(r[2]&&!Number.isInteger(v)))throw Error('Check '+k+' limits.');
  return v;
 };
 function project(x){return Object.fromEntries(keys.map(k=>[k,value(k,x[k])]))}
 function validate(x,inv){
  const checked=project(x);
  if((inv&&checked.down<25)||(inv&&checked.equiv!==0))throw Error('Rental financing requires 25% down or more and no occupied unit.');
  return checked;
 }
 function tokenize(text){
  if(typeof text!=='string'||text.length>2e6)throw Error('Choose a CSV up to 2 MB.');
  const rows=[];let quoted=false,closed=false,row=[],s='';
  text=text.replace(/^\uFEFF/,'')+'\n';
  for(let i=0;i<text.length;i++){
   const a=text[i];
   if(quoted){
    if(a==='"'){
      if(text[i+1]==='"'){s+='"';i++}else{quoted=false;closed=true}
    }else s+=a;
   }else if(a==='\n'||a===','){
    row.push(s.trim());s='';closed=false;
    if(row.length>40)throw Error('Too many columns.');
    if(a==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
   }else if(a==='\r')continue;
   else if(a==='"'&&!s&&!closed)quoted=true;
   else if(a==='"'||(closed&&a.trim()))throw Error('Check quoting.');
   else s+=a;
   if(s.length>1000)throw Error('Cell too long.');
  }
  if(quoted||rows.length<2||rows.length>maxRows+1)throw Error('Use a header and 1–500 complete rows.');
  const names=rows.shift().map(x=>x.toLowerCase());
  if(names.some(k=>!(columns+','+extra).split(',').includes(k))||new Set(names).size!==names.length)throw Error('Use unique column names from the CSV template or Property Analyzer.');
  return rows.map((fields,i)=>{
   if(fields.length!==names.length)throw Error('Row '+(i+2)+' • Wrong column count.');
   return Object.fromEntries(names.map((name,j)=>[name,fields[j]]))
  });
 }
 function fromCSV(text,cities,defaultCity,inv,F){
  const seen=new Set();
  return tokenize(text).map((r,i)=>{
   try{
    const c=r.cbsa?cities.find(z=>String(z.cbsa)===r.cbsa):defaultCity;
    if(!c)throw Error('Unknown CBSA. Use a supported five-digit code.');
    if(r.kind&&r.kind.toLowerCase()!=='subject')throw Error('Use subject rows only. Closed sales and rents belong in Property Analyzer.');
    const label=clean(r.id||r.address||'');
    if(!label)throw Error('Supply a property id or address.');
    const key=c.id+'|'+label.toLowerCase();
    if(seen.has(key))throw Error('Duplicate ID in one metro.');
    seen.add(key);
    if(r.date&&(!/^\d{4}-\d\d-\d\d$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date))throw Error('Use YYYY-MM-DD.');
    function n(k){
     const v=(r[k]||'').replace(/^\$/,'');
     if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(v))throw Error('Provide numeric '+k+'.');
     return Number(v.replaceAll(',',''));
    }
    const p=value('p',n('price')),units=value('units',n('units'));
    const x={...F.defaults({...c,p},inv),p,units};
    const defaults=[];
    for(const [col,field] of Object.entries({tax:'t',insurance:'ins',utilities:'utilities',reno:'reno',rate:'rate',down:'down',vacancy:'v'})){
     if(r[col])x[field]=n(col);else defaults.push(col);
    }
    for(let j=units+1;j<=4;j++)if(r['rent'+j])throw Error('Rent supplied for a unit beyond the unit count.');
    const rents=Array.from({length:units},(_,j)=>value('r',n(r['rent'+(j+1)]?'rent'+(j+1):'rent')));
    setRents(x,rents);validate(x,inv);
    return {label,metro:c.n,cityId:c.id,inv,kind:'csv',date:r.date||'Undated',x,note:'CSV • '+(r.cbsa?'row CBSA':'import metro')+' • '+(defaults.length?'Defaults for '+defaults.join(', '):'All seven cost and loan fields supplied')};
   }catch(e){throw Error('Row '+(i+2)+' • '+e.message)}
  });
 }
 function setRents(x,rents){
   const leased=x.inv?rents:rents.slice(1);
   x.r=leased.length?leased.reduce((a,b)=>a+b,0)/leased.length:rents[0];
   x.equiv=x.inv?0:rents[0];
 }
 function fromWatch(records,cities,inv,F){
  return records.filter(s=>s?.inv===inv).map(s=>{
   const c=cities.find(m=>m.n===s.metro);
   if(!c||!s.d?.address)throw Error('Check your Property Analyzer watchlist.');
   const x=F.defaults(c,inv);
   for(const k of keys)if(k in s.d)x[k]=s.d[k];
   const rents=Array.from({length:value('units',x.units)},(_,j)=>value('r',s.d['rent'+(j+1)]));
   setRents(x,rents);validate(x,inv);
   return {label:clean(s.d.address),metro:c.n,cityId:c.id,inv,kind:'watch',date:clean(s.date),x,note:'Saved in Property Analyzer. Uses saved terms and the current Deal Room hurdles.'}
  });
 }
 function stress(x){return {...x,r:x.r*.9,equiv:x.equiv*.9,v:Math.min(x.v+3,100),ins:x.ins*1.25,reno:x.reno*1.25,hg:x.hg-2}}
 function run(F,d){
   const x=d.x,b=F.run(x,true),s=F.run(stress(x),true);
   return {...d,gap:b.gap,monthly:b.first,cash:b.cash,stress:s.gap,yield:1200*(x.r*(x.units-1)+(x.equiv||x.r))/x.p,ask:x.p};
 }
 function match(d,r){
  return (r.max==null||d.ask<=r.max)&&(r.monthly==null||d.monthly>=r.monthly)&&(r.gap==null||d.gap>=r.gap)&&(r.floor==null||d.stress>=r.floor);
 }
 function target(F,x,r){
   const base=F.solve(x,{target:r.gap??0,minFlow:r.monthly}).offer;
   const downside=r.floor==null?Infinity:F.solve(stress(x),{target:r.floor}).offer;
   return base==null||downside==null?null:Math.floor(Math.min(base,downside,r.max??Infinity));
 }
 function fileDeal(d,code){
  return {schema,type:'invite',code,cityId:d.cityId,inv:d.inv,example:d.kind==='market',terms:validate(d.x,d.inv)};
 }
 function readPacket(text,cities,F){
  if(text.length>16000)throw Error('Review file too large.');
  let p;try{p=JSON.parse(text)}catch{throw Error('Choose a valid review JSON file.')}
  if(p?.schema!==schema||typeof p.code!=='string'||!/^[a-f0-9]{24}$/.test(p.code))throw Error('Check the review file and version.');
  if(p.type==='reply'){
   return {type:'reply',code:p.code,rating:value('rating',p.rating,[1,5,1])}
  }
  const c=cities.find(z=>z.id===p.cityId);
  if(p.type!=='invite'||!c||typeof p.inv!=='boolean'||typeof p.example!=='boolean'||!p.terms)throw Error('Invalid invitation.');
  const x={...F.defaults(c,p.inv),...validate(p.terms,p.inv)};
  return {type:'invite',code:p.code,d:{cityId:c.id,metro:c.n,inv:p.inv,kind:'handoff',label:'Review '+p.code.slice(0,6),date:'Private file',x,note:p.example?'Metro example only • no listing':'Shared inputs • verify the numbers independently'}};
 }
 function download(filename,data,type='application/json'){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 const sessions=new Map();
 let active=null;
 function selected(){return active?{...active,x:{...active.x}}:null}


 const button=(action,label,cls='')=>`<button type="button" class="${cls}" data-dr="${action}">${label}</button>`;
 const field=(k,label)=>`<label>${label}<input type="number" id="dr-${k}" step="any" min="${rules[k][0]}" max="${rules[k][1]}" placeholder="Any"></label>`;
 const labels={market:'Metro examples',watch:'Watchlist',csv:'Inventory',handoff:'Partner file'};
 function readRules(inv){
   const r={};
   try{
    const saved=JSON.parse(localStorage.getItem(storage+inv));
    for(const [k,v] of Object.entries(rules))if(saved?.[k]!=null)r[k]=value(k,saved[k],v)
   }catch{return {}}
   return r
 }
 function session(inv,cities,F){
  if(!sessions.has(inv)){
   const rows=cities.map(c=>run(F,{label:c.n,metro:c.n,cityId:c.id,x:F.defaults(c,inv),inv,kind:'market',date:'Dec 2026',note:'Market proxy • no listing'}));
   sessions.set(inv,{source:'market',list:{market:rows,watch:[],csv:[],handoff:[]},choice:{},compare:{},votes:new Map(),rules:readRules(inv),order:'stress',query:'',only:false})
  }
  return sessions.get(inv)
 }
 function replaceList(S,k,list){
  S.list[k].forEach(d=>S.votes.delete(d));
  S.list[k]=list;delete S.choice[k];delete S.compare[k];
 }
 function load(text,ctx){
  const F=scope.Finance,S=session(!!ctx.inv,ctx.cities,F);
  const rows=fromCSV(text,ctx.cities,ctx.city,!!ctx.inv,F).map(d=>run(F,d));
  replaceList(S,'csv',rows);active=rows[0]||null;S.source='csv';S.query='';S.only=false;
  return rows.length
 }
 function intro(inv,ctx){
 return `<div class="stack">
 <section class="panel stack">
 <div class="between"><div><div class="eyebrow">Deal finder · ${inv?'Pure rentals':'Live in unit one'}</div><h2>Which deal deserves a closer look?</h2></div>${button('property','Analyze one property ↗')}</div>
 <div class="row" id="dr-sources"></div><div class="notice" id="dr-mode"></div>
 <details id="dr-files"><summary>Import listings or a partner file · Find public inventory</summary><div class="stack">
 <div class="fields"><label>Authorized inventory CSV<input type="file" id="dr-csv" accept=".csv,text/csv"></label><label>Invitation or reply JSON<input type="file" id="dr-json" accept=".json,application/json"></label></div>
 <div class="row">${button('template','Download CSV header')}${button('clear','Clear imports & votes')}</div>
 <div class="small">One row per property. Provide <b>id, price, units, rent</b>. Price covers the building. Rent is monthly per unit, overridable with rent1–rent4. Live-in uses rent1 as the apartment you would otherwise rent. Optional five-digit cbsa overrides the selected market for each row. Without it, all rows use <b>${esc(ctx.city.n)}</b> at import. Change the strategy before loading.</div>
 <p class="small">Tax, rate, down and vacancy are percentages. Insurance is annual, reno is upfront and utilities are monthly dollars. Enter final investor-adjusted values. Missing fields use model defaults. Maximum 500 rows, 2 MB. Use local IDs. Imports stay in this tab until cleared or reloaded.</p>
 <div class="row">${[
 ['HUD homes','https://www.hud.gov/topics/homes_for_sale'],
 ['Detroit property programs','https://detroitmi.gov/how-do-i/find-information/properties'],
 ['Pittsburgh residential rehab','https://pghlandbank.org/pilot-residential-rehab-for-sale/'],
 ['Rochester property sales','https://www.cityofrochester.gov/departments/neighborhood-and-business-development/city-rochester-city-owned-real-estate']
 ].map(([a,b])=>`<a href="${b}" target="_blank" rel="noopener noreferrer">${a} ↗</a>`).join('')}</div>
 <p class="small muted">Outside sources may include vacant lots, pending sales or occupancy restrictions. Confirm current status, eligibility, rent rolls and rehab obligations. Use data you have permission to analyze. There is no automatic listing feed.</p>
 </div></details>
 <div id="dr-notice" role="status" class="small"></div>
 <div class="fields">
 <label>Find city or ID<input type="search" id="dr-q" placeholder="All records" autocomplete="off"></label>
 ${field('max','Price cap ($)')}${field('monthly','Monthly edge / owner ≥')}${field('gap','Ending gap / owner ≥')}${field('floor','Stress gap / owner ≥')}
 </div>
 <div class="between"><div class="row"><label><input type="checkbox" id="dr-only"> Matches only</label>${button('save','Save alert rules')}${button('reset','Reset filters')}</div>
 <label>Rank by<select id="dr-order"><option value="stress">Stress gap</option><option value="gap">Ending gap</option><option value="monthly">Monthly edge</option><option value="yield">Gross yield</option><option value="ask">Lowest price</option></select></label></div>
 <p class="small muted">Rules recheck when you open this view or import a file. Only saved thresholds persist on this browser. No background notifications. Gaps are per owner versus renting and investing. Monthly edge averages year one.</p>
 <div id="dr-alerts" role="status"></div>
 <div id="dr-list" class="table-wrap list" tabindex="0" aria-label="Deal rankings" style="max-height:360px"></div>
 </section>
 <section class="panel stack" id="dr-pick"></section>
 <section class="panel stack" id="dr-vote"></section>
 </div>`
 }
 function card(d,F,r,comp){
   const x=d.x,offer=target(F,x,r);
   return `<div class="${comp?'stack':'grid2'}"><div class="stack"><div><h3>${esc(d.label)}</h3><div class="small muted">${esc(d.metro)} · ${esc(d.date)} · ${esc(d.note)}</div></div>
   <div class="kpi"><small>Maximum modeled offer · whole building</small><strong>${offer==null?'Unresolved':usd(offer)}</strong>
   <div class="small">${offer==null?'No feasible price found in the search range.':usd(Math.abs(offer-x.p))+(offer<x.p?' below':' above')+(d.kind==='market'?' modeled price':' ask')}</div></div></div>
   <div>${[
    ['Price',usd(x.p)],['Purchase cash / owner',usd(d.cash)],['Monthly edge / owner',amount(d.monthly)],['Ending gap / owner',amount(d.gap)],['Stress gap / owner',amount(d.stress)],
    ['Hold · owners',x.years+' yr · '+x.owners],['Units · typical rent',x.units+' · '+usd(x.r)],...(!x.inv?[['Own equivalent',usd(x.equiv||x.r)]]:[]),['Vacancy · tax',pc(x.v)+' · '+pc(x.t)],['Annual insurance',usd(x.ins)],['Upfront work',usd(x.reno)],['Note · down',pc(x.rate)+' · '+pc(x.down)],['Price growth · fund',pc(x.hg)+' · '+pc(x.stock)]
   ].map(([k,v])=>`<div class="between line"><span>${k}</span><b>${v}</b></div>`).join('')}</div></div>`;
 }


 function render(root,ctx){
 const F=scope.Finance,inv=!!ctx.inv,cities=ctx.cities,S=session(inv,cities,F);
 const $=id=>root.querySelector('#dr-'+id);
 const msg=s=>{$('notice').textContent=s};
 root.innerHTML=intro(inv,ctx);
 try{
   const raw=JSON.parse(localStorage.getItem('rei:underwriting:v1')||'[]');
   const watch=fromWatch(raw,cities,inv,F).map(d=>run(F,d));
   if(JSON.stringify(watch)!==JSON.stringify(S.list.watch))replaceList(S,'watch',watch)
 }catch{replaceList(S,'watch',[]);msg('Watchlist unavailable. Check browser storage or the saved terms.')}
 if(S.source==='market')S.choice.market=S.list.market.find(d=>d.cityId===ctx.city.id);
 function controls(){
  $('sources').innerHTML=Object.entries(labels).filter(([k])=>!['handoff','csv'].includes(k)||S.list[k].length).map(([k,t])=>button('source-'+k,t+' · '+S.list[k].length,k===S.source?'primary':'')).join('')+button('import','Import file ↓');
  $('mode').textContent={
    market:'Metro examples use smoothed 2–4 unit prices and modeled rents. None is an active listing. Stress here follows Property Analyzer, so rankings can differ from Cities.',
    csv:'Local inventory · availability, unit count and rents have not been verified. Reimport after any price or status change.',
    watch:'Saved snapshots from Property Analyzer for this strategy. Compare the hold and ownership terms before using dollar ranks.',
    handoff:'Local invitation · verify these inputs independently. Your partner’s rating is absent from the file.'
  }[S.source];
  for(const k of Object.keys(rules))$(k).value=S.rules[k]??'';
  $('q').value=S.query;$('order').value=S.order;$('only').checked=S.only;
 }
 function list(){
   const source=S.list[S.source],r=S.rules;
   const sorted=source.filter(d=>(d.metro+' '+d.label).toLowerCase().includes(S.query.toLowerCase().trim())).sort((a,b)=>(b[S.order]-a[S.order])*(S.order==='ask'?-1:1));
   const matches=sorted.filter(d=>match(d,r)),rows=S.only?matches:sorted;
   const runs=new Set(rows.map(d=>d.x.years+'|'+d.x.owners));
   $('alerts').innerHTML=`<b>${Object.keys(r).length?matches.length+' of '+sorted.length+' meet your rules':sorted.length+' records · set thresholds to flag matches'}</b>${runs.size>1?' <span class="tag">Mixed holds or owner counts</span>':''}`;
   if(!rows.includes(S.choice[S.source]))S.choice[S.source]=rows[0];
   const chosen=S.choice[S.source];
   $('list').innerHTML=rows.length?`<table><thead><tr>${['Select a record','Check','Units','Hold','Owners','Price','Monthly','Ending gap','Stress gap','Gross yield','Compare'].map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${rows.map(d=>`<tr class="${d===chosen?'focus':''}"><td>${button('pick-'+source.indexOf(d),esc(d.label),'flat')}${d.kind==='market'?'':`<br><small>${esc(d.metro)} · ${esc(d.date)}</small>`}</td><td>${!Object.keys(r).length?'—':match(d,r)?'<b class="pos">Match</b>':'Outside'}</td><td>${d.x.units}</td><td>${d.x.years} yr</td><td>${d.x.owners}</td><td>${usd(d.ask)}</td><td>${amount(d.monthly)}</td><td>${amount(d.gap)}</td><td>${amount(d.stress)}</td><td>${pc(d.yield)}</td><td>${button('compare-'+source.indexOf(d),'Compare')}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">No results here. Check filters or add records.</p>';
   pick(chosen);
 }
 function pick(d){
  active=d||null;
  $('pick').hidden=$('vote').hidden=!d;
  if(!d){$('pick').replaceChildren();$('vote').replaceChildren();return}
  const other=S.compare[S.source],comp=!!other&&d!==other;
  $('pick').innerHTML=`<div class="between"><h2>${comp?'Compare two deals':'Offer review'}</h2><div class="row">${comp?button('unpin','Remove comparison'):''}${button('report','Report on selection ↗','primary')}</div></div>
   ${comp?'<div class="grid2">'+card(d,F,S.rules,true)+card(other,F,S.rules,true)+'</div><div class="small muted">The first record is your selection. Votes and reports apply to that record.</div>':card(d,F,S.rules,false)}
   <div class="small muted">The ceiling solves for your base ending gap (zero when blank), with any monthly, price and stress limits you entered. A match uses only thresholds you explicitly set. Offer tests leave rent and utility quotes fixed. Tax and repair percentages follow price.</div>
   <p class="small muted">Stress cuts rents and avoided rent 10%, adds 3 points to vacancy and subtracts 2 points from appreciation. Premiums and initial work rise 25%. This is a judgment scenario. Confirm financing eligibility and local limits.</p>`;
  vote(d);
 }
 function vote(d){
  const v=S.votes.get(d)||{},guest=d.kind==='handoff';
  const scores=`<div class="row">${[1,2,3,4,5].map(n=>button('score-'+n,n)).join('')}<span class="muted small">1 · pass on it &nbsp; 3 · investigate &nbsp; 5 · shortlist</span></div>`;
  const review=guest?(v.a?`<p>You chose <b>${v.a} / 5</b>. Send the reply file to the first reviewer.</p><div class="row">${button('reply','Download rating','primary')}</div>`:scores):
  v.b?`<div class="grid2">${[['First reviewer',v.a],['Second reviewer',v.b]].map(([title,n])=>`<div class="kpi"><small>${title}</small><strong>${n} / 5</strong><div class="track"><i style="width:${20*n}%"></i></div></div>`).join('')}</div>
  <p>${Math.abs(v.a-v.b)>=2?'Your scores differ by at least two points. Compare which rents, repairs or exit assumptions you trust before shortlisting.':Math.min(v.a,v.b)>=4?'Both reviewers would investigate. Obtain actual leases, insurance and inspection quotes before setting a bid.':'Your scores are similar. Decide what further evidence would change your view.'}</p>`:
  !v.a?`<p>Reviewer one, how strongly would you pursue this deal? Choose privately. Your score hides until reviewer two decides.</p>${scores}`:
  `<p>First score locked. Pass the device for a second vote or exchange files below.</p>${scores}
   <details><summary>Review on a second device</summary><p>Keep this tab open. Download an invitation and send it separately to your partner. They can open Deal Room and import it under “Import file”. Use that same control to open their reply here.</p>
   <p class="small muted">The file includes metro, strategy, numbers and a random review code. It omits your score, private label, notes, URL and ZIP. The numbers can still identify a deal. Files are unencrypted. Replacing this inventory, clearing reviews or reloading loses your saved vote.</p>
   <div class="row">${button('invite','Download invitation')}${button('import','Import partner reply')}</div></details>`;
  $('vote').innerHTML=`<div class="between"><div><div class="eyebrow">Independent ratings · ${esc(d.label)}</div><h2>${guest?'Partner review':v.b?'Compare your votes':'Would you pursue it?'}</h2></div>${v.a?button('restart','Start over'):''}</div>${review}<p class="small muted">Votes live only in this page session. No accounts, identity verification or remote sync.</p>`;
 }
 function batch(){controls();list()}
 function jump(k){$(k).scrollIntoView?.({block:'center'})}
 function resetSource(k){S.source=k;S.query='';S.only=false;batch()}
 function saveRules(){
  try{localStorage.setItem(storage+inv,JSON.stringify(S.rules));msg('Saved thresholds for this strategy. Reopen this view or load a file to check matches.')}
  catch{msg('Browser storage is unavailable. The current rules apply in this tab.')}
 }
 function handle(cmd){
   const [action,id]=cmd.split('-'),source=S.list[S.source],d=S.choice[S.source],v=S.votes.get(d)||{};
   if(action==='property')return ctx.go('property');
   if(action==='report'&&d){scope.Briefing?.choose?.('deals');return ctx.go('report',d.cityId,d.inv)}
   if(action==='import'){$('files').open=true;jump('files');return}
   if(action==='source'){msg('');resetSource(id);return}
   if(action==='template')return download('deal-room.csv',columns+'\r\n','text/csv;charset=utf-8');
   if(action==='save'){for(const k of Object.keys(rules))if(!$(k).reportValidity())return;return saveRules()}
   if(action==='reset'){S.rules={};S.order='stress';resetSource(S.source);msg('Thresholds cleared on screen. Save to replace any stored rules.');return}
   if(action==='clear'){
    if(!scope.confirm('Remove all Deal Room imports and votes for both strategies in this tab? This leaves Property Analyzer saves and alert rules intact.'))return;
    for(const session of sessions.values()){session.votes.clear();replaceList(session,'csv',[]);replaceList(session,'handoff',[]);session.source='market';delete session.code}
    resetSource('market');msg('Imports and votes removed.');return
   }
   if(!d)return;
   if(action==='pick'||action==='compare'||action==='unpin'){
    if(action==='pick')S.choice[S.source]=source[+id];
    if(action==='compare'){
     if(d===source[+id]){msg('Select a different record to compare with this one.');return}
     S.compare[S.source]=source[+id]
    }
    if(action==='unpin')delete S.compare[S.source];
    list();jump('pick');return;
   }
   if(action==='score'){
    if(!v.a)v.a=+id;else if(!v.b)v.b=+id;
    S.votes.set(d,v);vote(d);return
   }
   if(action==='restart'){S.votes.delete(d);vote(d);return}
   if(action==='invite'){
    v.code=v.code||Array.from(scope.crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
    return download('review-'+v.code.slice(0,6)+'.json',JSON.stringify(fileDeal(d,v.code),null,2))
   }
   if(action==='reply')return download('reply-'+S.code.slice(0,6)+'.json',JSON.stringify({schema,type:'reply',code:S.code,rating:v.a}))
 }
 root.firstElementChild.addEventListener('click',e=>{const b=e.target.closest('button[data-dr]');if(b)handle(b.dataset.dr)});
 function read(){
  const r={};
  for(const k of Object.keys(rules)){
   if(!$(k).validity.valid){msg('Correct the highlighted threshold. The last valid results remain visible.');return}
   if($(k).value!=='')r[k]=+$(k).value
  }
  msg('');S.rules=r;S.query=$('q').value;S.order=$('order').value;S.only=$('only').checked;list();
 }
 for(const k of ['order','q','only',...Object.keys(rules)])$(k).oninput=read;
 function applyReview(data){
  const p=readPacket(data,cities,F);
  if(p.type==='reply'){
   for(const s of sessions.values())for(const [d,v] of s.votes)if(v.code===p.code&&!v.b){
    v.b=p.rating;s.choice[d.kind]=d;s.query='';s.only=false;s.source=d.kind;
    if(s!==S||d.kind==='market'&&d.cityId!==ctx.city.id)return ctx.go('deals',d.cityId,d.inv);
    batch();msg('Partner reply applied.');jump('vote');return
   }
   throw Error('No outstanding invitation matches this reply. Use the original tab and keep it open.')
  }
  const t=session(p.d.inv,cities,F);
  replaceList(t,'handoff',[run(F,p.d)]);t.code=p.code;t.source='handoff';t.only=false;t.query='';
  if(t!==S)return ctx.go('deals',p.d.cityId,p.d.inv);
  batch();msg('Invitation opened. Check all terms before rating.');jump('pick')
 }
 for(const key of ['csv','json'])$(key).onchange=async e=>{
  const input=e.target,file=input.files[0];if(!file)return;
  try{
   if(file.size>(key==='csv'?2e6:16000))throw Error('File too large.');
   const data=await file.text();
   if(!input.isConnected)return;
   if(key==='csv'){
    const n=load(data,ctx);batch();msg(n+' inventory records loaded. '+$('alerts').textContent);
   }else applyReview(data)
  }catch(err){msg(err.message)}finally{input.value=''}
 };
 batch();
 }
 scope.Deals={render,selected,load,fromCSV,fromWatch,stress,target,match,run,fileDeal,readPacket};

})(typeof window==='undefined'?globalThis:window);
