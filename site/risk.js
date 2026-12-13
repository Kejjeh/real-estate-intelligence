/* Browser-only scenario lab. No inputs leave this tab. */
(function(global){
 'use strict';
 const S=global.RiskSim, fmt=n=>Math.round(n).toLocaleString('en-US');
 const money=n=>(n<-.5?'−':'')+'$'+fmt(Math.abs(n)),pct=n=>(100*n).toFixed(1)+'%';
 const cash=n=>'<span class="'+(n<0?'neg':'pos')+'">'+money(n)+'</span>';
 const small=n=>(n<0?'−':'')+'$'+(Math.abs(n)>=1e6?(Math.abs(n)/1e6).toFixed(1)+'m':Math.abs(n)>=1000?fmt(Math.abs(n)/1e3)+'k':fmt(Math.abs(n)));
 const kpi=(label,result)=>'<div class="kpi"><small>'+label+'</small><strong>'+result+'</strong></div>';
 const eachRow=rows=>'<div>'+rows.map(([a,b])=>'<div class="between" style="padding:8px 0;border-bottom:1px solid var(--line)"><span>'+a+'</span><strong>'+b+'</strong></div>').join('')+'</div>';
 const estimates=[
 ['p','Building price ($)',10000,20000000],['r','Rent per unit ($)',1,50000],['rate','Benchmark (%)',0,20],['v','Vacancy (%)',0,100],
 ['t','Owner tax (%)',0,15],['ins','Owner premium ($)',0,100000],['hg','Price growth (%)',-15,20],['g','Rent growth (%)',-10,20],
 ['stock','Fund return (%)',-20,30],['ig','Premium growth (%)',-10,30],['inflation','Inflation (%)',-5,20],
 ['repairs','Major repair (%)',0,100],['miss','Unpaid rent (%)',0,100],['taxJump','Tax reset (%)',0,100],['breakup','Partner exit (%)',0,100],
 ['denied','Refi denial (%)',0,100],['seed','Seed',1,4294967295,1]
 ];
 const input=([key,title,min,max,step],x)=>'<label>'+title+'<input type="number" required name="'+key+'" step="'+(step||'any')+'" min="'+min+'" max="'+max+'" value="'+Number(x[key].toFixed(5))+'"></label>';
 const fields=(a,b,x)=>'<div class="fields">'+estimates.slice(a,b).map(row=>input(row,x)).join('')+'</div>';
 const list=(label,key,opts)=>'<label>'+label+'<select name="'+key+'">'+opts.map(([a,b])=>'<option value="'+a+'">'+b+'</option>').join('')+'</select></label>';
 const wrap=(title,s)=>'<section class="panel" style="min-width:0"><h2>'+title+'</h2>'+s+'</section>';
 const graphic=(name,content)=>'<svg viewBox="0 0 520 265" role="img" aria-label="'+name+'" style="width:100%;display:block;overflow:visible;font-size:14px;fill:var(--muted)">'+content+'</svg>';
 function fan(z){
  const b=z.bands,n=b.length,lo=Math.min(0,...b.map(a=>a[0])),hi=Math.max(0,...b.map(a=>a[6]));
  const X=i=>78+415*(i+.5)/n,Y=v=>223-(v-lo)*190/Math.max(hi-lo,1);
  const band=(l,h,opacity)=>'<path d="'+b.map((a,i)=>(i?'L':'M')+X(i)+','+Y(a[l])).join(' ')+b.map((a,i)=>'L'+X(i)+','+Y(a[h])).reverse().join(' ')+'Z" fill="var(--accent)" fill-opacity="'+opacity+'"/>';
  let html='';
  for(let i=0;i<=4;i++){
   const value=lo+(hi-lo)*i/4;
   html+='<text x="72" y="'+(Y(value)+5)+'" text-anchor="end">'+small(value)+'</text><path d="M78 '+Y(value)+'H498" stroke="var(--line)"/>';
  }
  html+=band(0,6,.15)+band(2,4,.30)+'<path d="M78 '+Y(0)+'H498" stroke-dasharray="5 5" stroke="var(--muted)"/>';
  html+='<path d="'+b.map((a,i)=>(i?'L':'M')+X(i)+','+Y(a[3])).join(' ')+'" stroke="var(--accent)" fill="none" stroke-width="3"/>';
  b.forEach((row,i)=>{
   if(i===0||i===n-1||(i+1)%Math.ceil(n/5)===0&&i<n-2&&i>1)html+='<text x="'+X(i)+'" y="249" text-anchor="middle">Y'+(i+1)+'</text>';
   if(n===1)html+='<path d="M'+X(i)+' '+Y(row[0])+'V'+Y(row[6])+'" stroke="var(--accent)" stroke-width="12" opacity=".35"/>';
   html+='<circle cx="'+X(i)+'" cy="'+Y(row[3])+'" r="3" fill="var(--accent)"/><rect x="'+(X(i)-200/n)+'" y="24" width="'+400/n+'" height="200" fill="transparent"><title>Year '+(i+1)+' · P5 '+money(row[0])+' · P50 '+money(row[3])+' · P95 '+money(row[6])+'</title></rect>';
  });
  return graphic('Annual wealth advantage relative to renting, including sale costs',html);
 }
 function histogram(z){
  const w=450/z.bins.length,top=Math.max(...z.bins);
  let html='<path d="M34 223 H484" stroke="var(--muted)"/><text x="34" y="248">'+small(z.lo)+'</text><text x="484" y="248" text-anchor="end">'+small(z.hi)+'</text>';
  z.bins.forEach((count,i)=>{
   const m=z.lo+z.step*i;
   const h=188*count/top;
   html+='<rect x="'+(34+i*w)+'" y="'+(223-h)+'" width="'+(w-1)+'" height="'+h+'" fill="'+(m+z.step<=0?'var(--bad)':m>=0?'var(--accent)':'var(--gold)')+'"><title>'+money(m)+' to '+money(m+z.step)+' · '+fmt(count)+' paths ('+pct(count/z.n)+')</title></rect>';
  });
  if(z.lo<0&&z.hi>0){
   const x=34+450*(-z.lo)/(z.step*z.bins.length);
   html+='<path d="M'+x+' 26V224" stroke="var(--ink)" stroke-dasharray="5 3"/><text x="'+x+'" text-anchor="middle" y="19">$0</text>';
  }
  return graphic('Frequency of final wealth gaps by dollar interval',html);
 }
 function tornado(z){
  const scale=Math.max(1,...z.sensitivity.flatMap(d=>[Math.abs(d.a),Math.abs(d.b)]));
  return z.sensitivity.map(({label,a,b})=>{
   const l=Math.min(0,a,b),h=Math.max(0,a,b);
   return '<div class="between small" style="margin:10px 0"><span>'+label+'</span><b>'+cash(a)+' / '+cash(b)+'</b></div>'+
    '<div title="Lower input / higher input" style="height:10px;position:relative;background:var(--soft)"><div style="position:absolute;left:50%;height:100%;border-left:1px solid var(--muted)"></div><div style="position:absolute;right:50%;height:100%;width:'+(-l*50/scale)+'%;background:var(--bad)"></div><div style="position:absolute;left:50%;height:100%;width:'+(h*50/scale)+'%;background:var(--accent)"></div></div>';
  }).join('');
 }
 function table(z){
  return '<div class="table-wrap"><table><thead><tr><th>Year</th>'+S.Q.map(p=>'<th>P'+Math.round(p*100)+'</th>').join('')+'</tr></thead><tbody>'+z.bands.map((row,i)=>'<tr><td>'+(i+1)+'</td>'+row.map(v=>'<td>'+cash(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 }
 function exportCSV(x,z){
  let lines=[['year',...S.Q.map(q=>'p'+Math.round(q*100)),...Object.keys(x),'simulations','mean_end_gap','worst_5pct_mean','win_share','nominal_loss_share','reserve_p95']];
  z.bands.forEach((b,i)=>lines.push([i+1,...b.map(t=>t.toFixed(2)),...Object.values(x),z.n,z.avg,z.tail,z.win,z.loss,z.reserve]));
  const a=document.createElement('a');a.download='scenario-quantiles.csv';
  a.href=URL.createObjectURL(new Blob([lines.map(a=>a.join(',')).join('\r\n')],{type:'text/csv'}));
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 }
 function results(x,z){
  const last=z.bands.at(-1),tail=z.tail;
  const left=eachRow([['Nominal loss on purchase',pct(z.loss)],['Underwater at any year-end',pct(z.negEver)],['Underwater at exit',pct(z.negative)],['Negative cumulative flow',pct(z.deficit)],['Early sale',pct(z.early)],['Completed refinance',pct(z.refi)],['Blocked refinance attempt',pct(z.failed)]]);
  const right=eachRow([['Expected gap',cash(z.avg)],['Mean of worst 5%',cash(tail)],['Median gap in today’s dollars',cash(z.real)],['95th percentile price drawdown',pct(z.draw)],['Mean gap / downside deviation',z.downsideRatio==null?'No downside':z.downsideRatio.toFixed(2)],['Initial cash',money(z.fixed.initial)],['Initial + P95 reserve',money(z.fixed.initial+z.reserve)]]);
  return '<div class="between"><h2>'+S.presets[x.scenario][0]+' · '+x.years+' years</h2><button type="button" class="btn" data-export>Export percentiles</button></div>'+
   '<div class="grid4">'+kpi('Paths ahead of renting',pct(z.win))+kpi('Median gap per owner',cash(last[3]))+kpi('5th percentile gap',cash(last[0]))+kpi('P95 extra cash needed',money(z.reserve))+'</div>'+
   '<p class="muted small">Modeled shares of '+fmt(z.n)+' paths under these assumptions. No calibrated odds. All dollar results are per owner, nominal and before income tax unless stated.</p>'+
   '<div class="grid2">'+wrap('Wealth gap by year',fan(z)+'<p class="small muted">The line shows the median. Dark and light bands span the middle 50% and 90%. Above zero favors buying.</p>')+
    wrap('Final wealth gap',histogram(z)+'<p class="small muted">Higher bars contain more simulations. The dashed line marks parity when both gains and losses occur.</p>')+'</div>'+
   '<div class="grid2">'+wrap('Stress events',left+'<p class="small muted">Negative equity compares gross value to debt. Loss includes housing savings, all modeled costs and sale proceeds. Refinancing may fail and later succeed.</p>')+
   wrap('Returns and liquidity',right+'<p class="small muted">The reserve covers peak cumulative shortfall above renting through sale in 95% of these paths. It excludes personal living costs.</p>')+'</div>'+
   '<div class="grid2">'+wrap('Sensitivity to assumptions','<p class="small muted">Change in the fixed-path gap of '+money(z.fixed.gap)+' with just one input lower / higher. Vacancy cannot fall below zero.</p>'+tornado(z))+
   wrap('Matched investment accounts',eachRow([['Mean buyer wealth',money(z.owner)],['Mean renter wealth',money(z.renter)],['Median buyer wealth',money(z.ownerMed)],['Median renter wealth',money(z.renterMed)],['Fixed-path sale equity',money(z.fixed.sale)],['Fixed-path gap',cash(z.fixed.gap)]])+
    '<p class="small muted">The renter invests closing cash. The side with lower monthly costs invests the difference. Ending wealth includes net sale proceeds. The gap is calculated separately in each path, so its median can differ from the two medians subtracted.</p><p class="small muted">The fixed path applies the selected scenario without random shocks. The downside ratio divides the mean gap by the root-mean-square of negative gaps, with zero assigned to nonloss paths.</p>')+'</div>'+
   wrap('Annual gap percentiles',table(z));
 }

 let stopLast=()=>{};
 function render(root,ctx){
  stopLast();
  const defaults=S.defaults(ctx.city,ctx.inv);
  const selectors=list('Scenario','scenario',Object.entries(S.presets).map(([k,[label]])=>[k,label]))+
   list('Hold in years','years',Array.from({length:30},(_,k)=>[k+1,k+1]))+
   list('Shock block','block',[[1,'1 year'],[3,'3 years'],[5,'5 years'],[10,'10 years']])+
   list('Local variation','local',[[0,'None'],[.5,'Half'],[1,'Standard'],[2,'Double']])+
   list('Refinance if eligible','refi',[[1,'Yes'],[0,'No']]);
  root.innerHTML='<div class="stack"><section class="panel stack"><div class="between"><div><div class="eyebrow">10,000 simulated paths</div><h2>'+ctx.city.n+' · '+(ctx.inv?'Rent both':'Live in one')+'</h2></div><span class="tag">Conditional scenarios</span></div>'+
   '<p>Compare a duplex with renting and investing over the same period. The two owners split cash flows equally. Positive gaps favor the purchase. The starting values come from the metro screen.</p>'+
   '<form class="stack" data-risk><div class="fields">'+selectors+'</div><div class="notice" data-help></div>'+
   '<details><summary>Purchase terms and annual growth</summary><p class="muted small">Use the owner tax rate, annual premium and benchmark mortgage rate. '+(ctx.inv?'The rental case adds 15% to tax, 25% to insurance and 0.75 points to the rate. It uses 25% down.':'The owner case uses 3.5% down with financed upfront FHA insurance.')+' Confirm loan limits and financing separately.</p>'+fields(0,11,defaults)+'</details>'+
   '<details><summary>Event assumptions and random seed</summary><p class="muted small">Annual event chances are judgment calls. Denial is conditional on an eligible refinance attempt. Use the same seed for comparable runs.</p>'+fields(11,17,defaults)+'</details>'+
   '<div class="row"><button class="primary" type="submit">Run 10,000 paths</button><button type="button" data-reset>Reset assumptions</button><span class="small muted" role="status" data-status></span></div></form></section>'+
   '<div class="stack" data-output></div>'+
   '<section class="panel stack"><h2>How these scenarios work</h2><details><summary>What varies together</summary><p>Draw consecutive years from 2006–25, wrapping at the end. Each year moves metro price growth, rent growth, vacancy, mortgage rates, premiums, inflation and stock returns together. Demeaned historical shocks are added to the chosen assumptions. Independent local variation widens price, rent and vacancy outcomes.</p><p>At standard variation the local shocks have standard deviations of 2.7, 1.4 and 2.9 percentage points respectively. A 20-year history cannot capture every future event. The event frequencies and presets are judgments. Simulated shares describe a model and carry no claim of forecast accuracy.</p></details>'+
   '<details><summary>Expenses, losses and forced sales</summary><p>Assume 3% purchase expenses, 6% selling expenses and unpaid management. Annual maintenance is the larger of 1.5% of opening value or an initial $3,000 floor. Common costs add 0.3% of value. Major repairs add the larger of $7,500 indexed for inflation or 5% of value. Delinquency removes three months of vacancy-adjusted rent for one unit. Its chance doubles during severe price or stock shocks. A tax reset permanently raises the rate 20%.</p><p>A partner exit triggers a sale at year-end with 2% added costs if earlier than planned. Invest the proceeds, or the other side’s matching cash if closing requires funds, through the chosen horizon. Nominal purchase loss compares sale proceeds and cumulative net housing savings with initial cash. It excludes stock performance. The reserve is the peak cumulative housing shortfall including any sale shortfall.</p></details>'+
   '<details><summary>Financing and investment accounts</summary><p>Use a 30-year fixed note. Owner mortgage insurance is 1.75% upfront and 0.55% annually on declining base principal, rising to 0.75% above $726,200. A rate drop of at least one point triggers a year-end refinance check. Maximum loan-to-value is 80% for occupants and 75% for investors. An approved refinance costs 3% of principal, resets to 30 years and removes insurance. The historical backtest uses monthly checks and also models streamline refinancing.</p><p>Both sides earn the same monthly fund return and invest each month’s cost difference. All results exclude income taxes and personal financial inputs. These paths use two equal units. Property-specific changes on other tabs do not alter these inputs.</p></details></section></div>';
  const form=root.querySelector('[data-risk]'),out=root.querySelector('[data-output]'),status=form.querySelector('[data-status]');
  const field=name=>form.elements.namedItem(name);
  let task=null,timeout=null,revision=0;
  function stop(){
   revision++;
   if(task){task.terminate();task=null}
   clearTimeout(timeout);
   form.removeAttribute('aria-busy');
  }
  stopLast=stop;
  function describe(){
   form.querySelector('[data-help]').textContent=S.presets[field('scenario').value][1];
  }
  function reset(){
   for(const [key,v] of Object.entries(defaults)){
    const el=field(key);
    if(el)el.value=String(typeof v==='boolean'?Number(v):v);
   }
   describe();run();
  }
  function run(){
   stop();
   const invalid=Array.from(form.elements).find(el=>el.willValidate&&!el.validity.valid);
   if(invalid){
    const details=invalid.closest('details');if(details)details.open=true;
    invalid.reportValidity();return;
   }
   const x={...defaults};
   for(const el of form.elements)if(el.name)x[el.name]=el.name==='scenario'?el.value:Number(el.value);
   x.refi=Boolean(x.refi);
   const id=revision,current=()=>id===revision&&root.contains(out);
   out.replaceChildren();form.setAttribute('aria-busy','true');
   status.textContent='Calculating 10,000 paths…';
   function finish(z){
    if(!current())return;
    stop();
    if(z.error){status.textContent='Check the assumptions and try again.';return;}
    out.innerHTML=results(x,z);
    out.querySelector('[data-export]').onclick=()=>exportCSV(x,z);
    status.textContent='Complete · seed '+x.seed.toFixed(0);
   }
   function fallback(){
    if(!current())return;
    if(task){task.terminate();task=null;}
    clearTimeout(timeout);
    timeout=setTimeout(()=>{
     if(!current())return;
     try{finish(S.simulate(x))}catch{finish({error:true})}
    },12);
   }
   try{
    task=new global.Worker('sim.js');
    task.onmessage=e=>finish(e.data);
    task.onerror=e=>{e.preventDefault();fallback()};
    task.onmessageerror=fallback;
    timeout=setTimeout(fallback,20000);
    task.postMessage(x);
   }catch{fallback()}
  }
  form.noValidate=true;
  form.oninput=()=>{
   stop();describe();out.replaceChildren();
   status.textContent='Assumptions changed. Run to update.';
  };
  form.onsubmit=e=>{e.preventDefault();run()};
  form.querySelector('[data-reset]').onclick=reset;
  reset();
 }
 global.Risk={render};
})(globalThis);
