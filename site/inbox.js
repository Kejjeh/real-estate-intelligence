/* Optional read-only monitoring of a local export, with manual review before saving. */
(function(w){
'use strict';
const html=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const key=d=>[+d.inv,d.cityId,d.label.trim().toLowerCase()].join('|');
const usd=n=>'$'+n.toLocaleString('en-US');
function diff(txt,c,inv,ledger,date){
 const rows=Deals.fromCSV(txt,Markets,c,inv,Finance);
 const lookup=new Map(ledger.map(t=>[key(t),t]));
 const out={adds:[],cuts:0,skipped:0,closed:0};
 for(const d of rows){
  if(d.date==='Undated'||d.date>date||d.x.units<2||d.x.units>4)throw Error('Each record needs an observation date through today and 2–4 units.');
  const item=lookup.get(key(d)),prev=item?.events.at(-1);
  if(item?.outcome){out.closed++;continue}
  if(prev&&prev.date>d.date){out.skipped++;continue}
  if(prev&&prev.date===d.date&&Object.keys(d.x).every(k=>d.x[k]===prev.x[k])){out.skipped++;continue}
  const was=prev?.x.p;
  if(was>d.x.p)out.cuts++;
  out.adds.push({d,was})
 }
 return out
}
function render(root,{inv,city,signal,get,apply}){
 root.innerHTML=`<details class="panel"><summary>Watch a local listing export</summary><p>Use a dated, authorized Deal Room CSV with stable IDs. Save updates to the same file from your provider. This page checks for changes once a minute while open here. Each change requires a fresh review. Nothing is written to the file or sent. A missing listing never counts as a sale.</p>
 <p>Choose the correct strategy and metro first. Rows without CBSA inherit ${html(city.n)}. Blank cost fields use defaults. Applying updates creates unchecked observations, replacing the latest assumptions for comparison while keeping history.</p>
 <div class="row"><button id="ib-start" type="button">Choose CSV and watch</button><button id="ib-stop" type="button" disabled>Stop</button></div>
 <p id="ib-note" role="status"></p><div id="ib-rows"></div><button type="button" id="ib-apply" hidden>Append reviewed observations and stop</button></details>`;
 const q=k=>root.querySelector('#ib-'+k);
 let timer=null,handle,version=0,buffer='',busy=false,preview='';
 function stop(){
  clearInterval(timer);version++;handle=null;buffer='';preview='';q('rows').replaceChildren();q('apply').hidden=true;
  q('start').disabled=false;q('stop').disabled=true;q('note').textContent='File watch stopped.'
 }
 const now=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
 async function refresh(commit=false){
  if(!root.isConnected||signal.aborted){stop();return}
  if(!handle||busy)return;
  busy=true;
  const v=version;
  try{
   const f=await handle.getFile();if(f.size>2000000)throw Error('Choose a CSV up to 2 MB.');
   const txt=await f.text();if(v!==version||signal.aborted||!root.isConnected)return;
   const r=diff(txt,city,inv,get(),now());
   const signature=JSON.stringify(r.adds);
   if(commit&&txt===buffer&&preview===signature&&r.adds.length){
    apply(r.adds.map(a=>a.d));stop();return
   }
   const notice=commit?'File changed. Check the new preview. ':'';
   if(!commit&&preview&&signature===preview&&txt===buffer)return;
   preview=signature;buffer=txt;
   q('note').textContent=notice+'Checked '+new Date().toLocaleTimeString()+' · '+r.adds.length+' new observations · '+r.cuts+' price cuts · '+r.skipped+' unchanged or older · '+r.closed+' already closed';
   q('rows').innerHTML=r.adds.length?`<div class="table-wrap rt-list" tabindex="0" role="region" aria-label="Pending records"><table><thead><tr><th>ID</th><th>Metro</th><th>Observed</th><th>Prior</th><th>Current</th><th>Rent</th><th>Inputs</th></tr></thead><tbody>${r.adds.map(({d,was})=>`<tr><td>${html(d.label)}</td><td>${html(d.metro)}</td><td>${d.date}</td><td>${was?usd(was):'New'}</td><td>${usd(d.x.p)}</td><td>${usd(d.x.r)}</td><td>${html(d.note)}</td></tr>`).join('')}</tbody></table></div>`:'';
   q('apply').hidden=!r.adds.length;
   if(r.adds.length){
    // A polling refresh cannot commit a different set while a reviewer is clicking.
    const box=document.createElement('input');box.type='checkbox';box.id='ib-reviewed';
    const label=document.createElement('label');label.append(box,' I reviewed this version of the changes.');
    q('rows').append(label);q('apply').disabled=true;
    box.onchange=()=>{q('apply').disabled=!box.checked}
   }
  }catch(e){if(version===v){stop();q('note').textContent='Stopped without appending. '+e.message}}
  finally{busy=false}
 }
 if(!w.showOpenFilePicker){q('start').disabled=true;q('note').textContent='File monitoring is unavailable in this browser. Use manual CSV import below.'}
 q('start').onclick=async()=>{
  try{
   const [file]=await w.showOpenFilePicker({multiple:false,types:[{description:'Inventory CSV',accept:{'text/csv':['.csv']}}]});
   if(!root.isConnected||signal.aborted)return;
   handle=file;q('start').disabled=true;q('stop').disabled=false;
   timer=setInterval(()=>refresh(),60000);await refresh()
  }catch(e){if(e.name!=='AbortError')q('note').textContent='The file could not be opened. Use manual import.'}
 };
 q('stop').onclick=stop;q('apply').onclick=()=>{if(q('reviewed')?.checked)refresh(true)};signal.addEventListener('abort',stop,{once:true});
 root.querySelector('details').ontoggle=e=>{if(!e.target.open&&handle)stop()}
}
w.LiveInbox={render,diff}
})(typeof window==='undefined'?globalThis:window);

