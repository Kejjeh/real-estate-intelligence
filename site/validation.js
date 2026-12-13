(function(scope){
'use strict';
const data=scope.ValidationData;
const sum=(a,f)=>a.reduce((s,r)=>s+f(r),0);
function aggregate(group='transfer',first=data.start,last=data.end){
 const folds=data.rows.filter(r=>r.year>=first&&r.year<=last);
 const n=sum(folds,r=>r[group].n),k=sum(folds,r=>r[group].k);
 if(!n)throw Error('Choose at least one complete year');
 return data.names.map((name,i)=>{
  const raw=j=>sum(folds,r=>r[group].metrics[i][j]);
  const avg=(j,w='n')=>sum(folds,r=>r[group].metrics[i][j]*r[group][w])/(w==='n'?n:k);
  return {i,name,n,k,mae:avg(0),rmse:Math.sqrt(avg(1)),bias:avg(2),rank:raw(3)/folds.length,
   coverage:100*raw(4)/n,width:avg(5),score:avg(6),top:avg(7,'k'),declines:raw(8),hits:raw(9),count:folds.length,
   wins:folds.filter(r=>r[group].metrics[i][0]<r[group].metrics[0][0]).length}
 })
}
const fmt=(v,d=2)=>v.toFixed(d),pc=v=>fmt(v,1)+'%';
const table=(headers,rows)=>`<div class="table-wrap" tabindex="0"><table><thead><tr>${headers.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const card=(key,value,detail)=>`<div class="kpi"><small>${key}</small><strong>${value}</strong><small>${detail}</small></div>`;
function render(root){
 if(scope.Coverage.hashes['hpi_at_metro.csv']!==data.sha){
  root.innerHTML='<p class="notice">The price data and evaluation dates differ. Validation results are withheld until the public study is rerun.</p>';return
 }
 const years=data.rows.map(r=>`<option>${r.year}</option>`).join('');
 root.innerHTML=`<div class="stack"><section class="panel stack">
 <div class="between"><h2>Do the models travel?</h2><span class="tag">Historical experiment</span></div>
 <p>Each year, train on earlier observations from the same 53 markets. Test the resulting models on those cities and up to ${data.count-data.original} additional markets they have never seen. The target is annual change in a broad home price index.</p>
 <div class="fields">
 <label>Test population<select data-cohort><option value="transfer">Unseen markets</option><option value="core">Original 53</option></select></label>
 <label>Compare with persistence<select data-model>${data.names.map((m,i)=>i?`<option value="${i}">${m}</option>`:'').join('')}</select></label>
 <label>From<select data-first>${years}</select></label><label>Through<select data-last>${years}</select></label></div>
 <div class="row"><button data-era="all">All years</button><button data-era="crash">2007–10</button><button data-era="recent">2020 onward</button></div>
 </section><div class="stack" aria-live="polite" data-results></div></div>`;
 const el=k=>root.querySelector('[data-'+k+']');
 el('model').value='5';
 function show(){
  const start=+el('first').value,end=+el('last').value,key=el('cohort').value,i=+el('model').value;
  const report=aggregate(key,start,end),a=report[i],p=report[0];
  const delta=p.mae-a.mae,change=delta>=0?'less':'more';
  const series=data.rows.filter(r=>r.year>=start&&r.year<=end).map(r=>({year:r.year,v:r[key].metrics[0][0]-r[key].metrics[i][0],pop:r[key].n}));
  const max=Math.max(.01,...series.map(t=>Math.abs(t.v)));
  const bars=series.map(({year,v,pop})=>`<div style="display:grid;align-items:center;grid-template-columns:46px 1fr 63px;gap:8px;padding:3px 0" title="${pop} observations in ${year}"><span>${year}</span><div style="height:10px;background:var(--soft);position:relative;border-radius:4px"><i style="position:absolute;left:50%;inset-block:0;border-left:1px solid var(--muted)"></i><i style="position:absolute;${v<0?'right':'left'}:50%;height:100%;width:${50*Math.abs(v)/max}%;background:var(--${v<0?'bad':'accent'});border-radius:3px"></i></div><b style="text-align:right" class="${v<0?'neg':'pos'}">${v>0?'+':''}${fmt(v)}</b></div>`).join('');
  const names=s=>s.i===i?`<b class="tag">${s.name}</b>`:s.name;
  const controls=report.slice().sort((x,y)=>x.mae-y.mae);
  const avg=sum(series,({year,pop})=>pop*data.rows.find(r=>r.year===year)[key].mean)/a.n;
  el('results').innerHTML=`<div class="grid4">${card('Eligible metro-years',a.n.toLocaleString('en-US'),a.count+' annual blocks')}${card(a.name+' mean error',fmt(a.mae)+' pp','Absolute error')}${card('Persistence error',fmt(p.mae)+' pp','Repeat lagged growth')}${card('80% band coverage',pc(a.coverage),'Mean width '+fmt(a.width)+' pp')}</div>
   <section class="notice">${a.name} had <b>${fmt(Math.abs(delta))} percentage points ${change} absolute error</b> than persistence on average. It beat persistence in ${a.wins} of ${a.count} years. Cities share national shocks, so the number of independent economic cycles is much smaller than the observation count.</section>
   <div class="grid2"><section class="panel"><h2>Annual edge over persistence</h2><p class="small muted">Absolute error reduction in percentage points. Bars to the right favor ${a.name}.</p><div class="small">${bars}</div></section>
   <section class="panel stack"><div><h2>Scoreboard</h2><p class="small muted">Each row uses the same calendar and test sample. Lower MAE and RMSE indicate smaller errors.</p></div>
   ${table(['Method','MAE','RMSE','Bias','Rank ρ'],controls.map(s=>[names(s),fmt(s.mae),fmt(s.rmse),fmt(s.bias),fmt(s.rank)]))}
   <p class="small muted">MAE averages absolute misses. RMSE puts more weight on large misses. Positive bias means overprediction. Rank ρ averages the annual Spearman correlations between predicted and actual growth.</p>
   <div><h3>What the interval misses</h3><p>An 80% range around ${a.name} covered ${pc(a.coverage)} of outcomes. The range uses earlier errors in the original 53 markets only. Coverage can deteriorate during a common shock.</p></div>
   ${table(['Method','Covered','Width','Score'],controls.map(s=>[names(s),pc(s.coverage),fmt(s.width),fmt(s.score)]))}
   <p class="small muted">The interval score penalizes both excessive width and outcomes outside the band. Lower is better.</p></section></div>
   <section class="panel stack"><h2>How useful were the rankings?</h2><p>Pick the highest predicted 10% of markets in each year, rounding up. The average realized price growth across all eligible observations was ${pc(avg)}. The overlap column counts top picks that actually finished in the top group.</p>
   ${table(['Method','Selected','Mean growth','Declines','Overlap'],controls.map(s=>[names(s),s.k,pc(s.top),s.declines,pc(100*s.hits/s.k)]))}
   <p class="small muted">Index growth excludes rents, loan interest, expenses and transaction costs. No capital allocation or investor return is simulated here.</p></section>
   <section class="panel stack"><h2>Why these numbers differ from Model Lab</h2><p>For a year ending in Q3, the latest features come from Q1 of the prior year, six months before the return window opens. Training excludes outcomes after two years before the target. Both test groups use identical fitted models. Model Lab uses a different feature cutoff and a different geographic split.</p><p>${data.count} FHFA series cover the original 53 and up to ${data.count-data.original} unseen markets. ${data.noIndex} metro lacks an index. In this period ${data.rows.filter(r=>r.year>=start&&r.year<=end).reduce((n,r)=>n+r.noFeatures+r.noOutcome,0)} additional metro-years lack a full input window or outcome. Revised indexes, current boundaries and division proxies limit real-time claims.</p>
   <div class="row"><a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/validation.md" target="_blank" rel="noopener">Experiment design ↗</a><a href="https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_metro.csv" target="_blank" rel="noopener">FHFA quarterly source ↗</a></div></section>`;
 }
 function period(from,to){el('first').value=String(from);el('last').value=String(to);show()}
 for(const b of root.querySelectorAll('[data-era]'))b.onclick=()=>b.dataset.era==='all'?period(data.start,data.end):b.dataset.era==='crash'?period(2007,2010):period(2020,data.end);
 for(const s of root.querySelectorAll('select'))s.onchange=()=>{
  if(+el('first').value>+el('last').value)el(s===el('first')?'last':'first').value=s.value;show()
 };
 period(data.start,data.end)
}
scope.Validation={aggregate,render};
})(window);
