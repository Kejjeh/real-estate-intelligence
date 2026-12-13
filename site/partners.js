/* Two equal partners, annual decisions and a separate matched account per owner. */
(function(global){
'use strict';

const F=global.Finance;
const strategies={together:'Stay together',cover:'Missed payments',buyout:'Buy out B',sell:'Sell early',move:'Move out'};
const usd=n=>n==null?'—':(n<-.5?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const sign=n=>(n>=.5?'+':'')+usd(n);
const diff=n=>`<span class="${n<-.5?'neg':'pos'}">${sign(n)}</span>`;
const pwr=n=>1+n/100;
const defaults=(c,inv=false)=>({
 p:c.p,r:c.r,v:c.v,rate:c.rate,ins:c.ins,t:c.t,inv:Boolean(inv),
 years:25,event:5,max:4,interval:4,save:400,buffer:5000,budget:2000,
 support:6,discount:5,reno:0,stock:8,hg:3,g:3,ig:4,inflation:3,fee:0
});
const groups=[
 [['years','Horizon (years)',2,40],['event','Decision year',1,39],['max','Building cap',1,10],['interval','Minimum years apart',1,40]],
 [['save','Monthly saving each ($)',0,50000],['buffer','Keep per buyer ($)',0,1000000],['budget','Monthly income goal ($)',1,100000],['support','Months A covers B',1,12],['discount','Early sale discount (%)',0,60,.1]],
 [['p','First duplex price ($)',10000,50000000],['r','Unit rent per month ($)',0,100000],['reno','Work per building ($)',0,5000000],['rate','Base mortgage rate (%)',0,25,.01],['t','Owner tax rate (%)',0,15,'any'],['ins','Owner policy per year ($)',0,1000000],['v','Vacancy (%)',0,100,.01],['fee','Management (%)',0,30,.1]],
 [['stock','Fund return (%)',-10,25,.1],['hg','Price growth (%)',-10,15,.1],['g','Rent growth (%)',-10,15,.1],['ig','Premium growth (%)',-10,25,.1],['inflation','Inflation (%)',-5,15,.1]]
];
function valid(x){
 return typeof x.inv==='boolean'&&x.event<x.years&&groups.flat().every(([key,,lo,hi,step])=>Number.isFinite(x[key])&&x[key]>=lo&&x[key]<=hi&&(step||Number.isInteger(x[key])));
}
// Each lot gets a fresh debt schedule. New acquisitions never duplicate the housing benefit.
function lot(x,start,mode){
 const rental=x.inv||start>0;
 const z=F.defaults({...x,p:x.p*pwr(x.hg)**start,r:x.r*pwr(x.g)**start,ins:x.ins*pwr(x.ig)**start},rental);
 return F.run({...z,owners:1,years:x.years-start,mgmt:x.fee,stock:x.stock,hg:x.hg,g:x.g,ig:x.ig,inflation:x.inflation,
  floor:3000*pwr(x.inflation)**start,utilities:x.p*.003/12*pwr(x.inflation)**start,
  reno:x.reno*pwr(x.inflation)**start,convert:mode==='move'&&!rental?x.event:0});
}
function simulate(x,mode='together'){
 if(!valid(x)||!Object.hasOwn(strategies,mode)||(mode==='move'&&x.inv))throw Error('Check scenario inputs and decision year.');
 const assets=[],rows=[],growth=pwr(x.stock),r=growth**(1/12);
 // Last-day value of the first n month-end deposits of a given year.
 const accrual=n=>Array.from({length:n},(_,i)=>r**(11-i)).reduce((a,b)=>a+b,0);
 const annual=x.save*accrual(12);
 let pool=[0,0],fund=[0,0],joined=true,sold=false,last=0,missed=0,peak=0,target=null;
 const initial=lot(x,0,mode);
 const opening=initial.cash/2;
 fund=[opening,opening];
 assets.push({start:0,ledger:initial});
 for(let y=1;y<=x.years;y++){
  const decision=mode!=='together'&&y===x.event;
  const calls=[0,0],start=y-1,owners=joined?2:1;
  let acquired=y===1?initial.cash:0,pause=0,buyout=0,early=0,short=0,help=0;
  const event=[];
  if(y===1)event.push('Open jointly');
  // Retain the buffer only after follow-on purchases. No new capital calls for expansion.
  if(!sold&&assets.length<x.max&&start-last>=x.interval){
   const next=lot(x,start,mode);
   short=Math.max(0,x.buffer+next.cash/owners-(joined?Math.min(...pool):pool[0]));
   if(short<1e-7){
    acquired=next.cash;
    for(let i=0;i<owners;i++)pool[i]-=acquired/owners;
    last=start;
    assets.push({start,ledger:next});
    event.push('Add #'+assets.length);
   }else{missed++;event.push('Defer')}
  }
  let value=0,debt=0,noi=0,income=0,service=0,housing=0,edge=0,liquid=0;
  for(const asset of assets){
   const idx=start-asset.start,d=asset.ledger,a=d.years[idx],prev=d.years[idx-1];
   // Recover year-end value of this year's monthly cash differences only.
   edge+=a.extra-a.stock-(prev?prev.extra-prev.stock:-d.cash)*growth;
   value+=a.property;debt+=a.bal;noi+=a.noi;income+=a.income;service+=a.debt+a.mip;
   housing+=a.saved;liquid+=a.sale;
  }
  const operating=assets.length;
  peak=Math.max(peak,operating);
  if(decision&&mode==='cover'){
   pause=x.save*accrual(x.support);help=x.save*x.support;
   event.push('A covers B');
  }
  for(let i=0;i<2;i++){
   pool[i]=pool[i]*growth+annual+(i<owners?edge/owners:0);
   fund[i]=fund[i]*growth+annual+(i===0?pause:-pause);
  }
  if(decision&&mode==='cover'&&pool[1]<0){
   // A also covers any unsettled B deficit at this year-end.
   help-=pool[1];pool[0]+=pool[1];pool[1]=0;
  }
  if(decision&&mode==='buyout'){
   buyout=Math.max(0,value-debt)/2;
   pool[0]-=buyout;pool[1]+=buyout;joined=false;
   event.push('A buys B');
  }
  if(decision&&mode==='sell'){
   early=value*(1-x.discount/100)*.94-debt;
   pool[0]+=early/2;pool[1]+=early/2;
   liquid=0;assets.length=0;sold=true;event.push('Exit all');
  }
  if(decision&&mode==='move')event.push('Both move');
  for(let i=0;i<2;i++){
   if(pool[i]<-1e-7){calls[i]=-pool[i];fund[i]+=calls[i]}
   pool[i]=Math.max(0,pool[i]);
  }
  const owner=[pool[0]+liquid/(joined?2:1),pool[1]+(joined?liquid/2:0)];
  const gap=owner.map((z,i)=>z-fund[i]);
  const real=(noi-service)/12/pwr(x.inflation)**y;
  if(target===null&&real>=x.budget)target=y;
  rows.push({y,operating,count:assets.length,acquired,short,help,buyout,early,decision,event:event.join(' · '),
   value:sold?0:value,debt:sold?0:debt,noi,income,service,housing,flow:noi-service,real,
   pool:[...pool],calls,fund:[...fund],owner,gap,joined,liquid});
 }
 return {mode,rows,end:rows.at(-1),shock:rows[x.event-1],peak,missed,target,opening,calls:[0,1].map(i=>rows.reduce((n,a)=>n+a.calls[i],0))};
}


const labels=['Year','Operating buildings','Closing count','Event','Purchase cash','Shortage each','Gross value','Mortgage debt','Effective rent','Operating costs','Debt service + MI','Net cash','Avoided rent','Real monthly cash','A covers B','Buyout','Early net proceeds','A call','B call','A liquid','B liquid','A net wealth','B net wealth','A benchmark','B benchmark','A gap','B gap'];
const values=a=>[a.y,a.operating,a.count,a.event,a.acquired,a.short,a.value,a.debt,a.income,a.income-a.noi,a.service,a.flow,a.housing,a.real,a.help,a.buyout,a.early,...a.calls,...a.pool,...a.owner,...a.fund,...a.gap].map(n=>typeof n==='number'?Math.round(n):n);
const item=(key,v)=>`<div class="between line"><span>${key}</span><b>${v}</b></div>`;
const kpi=(key,v,s)=>`<div class="kpi"><small>${key}</small><strong>${v}</strong><div class="small muted">${s}</div></div>`;
const table=(heads,body)=>`<div class="table-wrap" tabindex="0" aria-label="Scrollable results"><table><thead><tr>${heads.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tick=n=>`${n<0?'−':''}$${Math.abs(n)>=1e6?(Math.abs(n)/1e6).toFixed(1)+'M':Math.abs(n)>=1000?(Math.abs(n)/1000).toFixed(1)+'k':Math.abs(n).toFixed(0)}`;
function chart(s,b){
 const narrow=global.innerWidth<710||global.innerWidth>=1220&&global.innerWidth<1490;
 const w=narrow?400:620,h=217,l=64,r=w-17,bottom=h-28,top=15;
 const series=[s.rows.map(z=>z.gap[0]),s.rows.map(z=>z.gap[1]),b.rows.map(z=>z.gap[0])];
 const low=Math.min(0,...series.flat()),high=Math.max(0,...series.flat()),range=high-low||1;
 const X=i=>l+i*(r-l)/(series[0].length-1),Y=v=>top+(high-v)*(bottom-top)/range;
 let html='';
 for(const q of [0,.25,.5,.75,1]){
  const y=Y(low+range*q);
  html+=`<path stroke="var(--line)" d="M${l} ${y}H${r}"/><text fill="var(--muted)" text-anchor="end" x="${l-8}" y="${y+4}">${tick(low+range*q)}</text>`;
 }
 html+=`<path stroke="var(--muted)" stroke-width="1" d="M${l} ${Y(0)}H${r}"/>`;
 const cols=['var(--accent)','var(--gold)','var(--muted)'];
 for(const i of [0,1,2]){
  html+=`<polyline fill="none" stroke-width="${[3,2.6,2.2][i]}" stroke="${cols[i]}" stroke-dasharray="${['none','8 7','2 8'][i]}" stroke-linejoin="round" points="${series[i].map((v,j)=>X(j)+','+Y(v)).join(' ')}"/>`;
 }
 s.rows.forEach((a,j)=>{
  if(j===0||j===s.rows.length-1||a.y%5===0&&j<s.rows.length-2)html+=`<text x="${X(j)}" y="${bottom+20}" fill="var(--muted)" text-anchor="middle">${a.y}</text>`;
  if(a.acquired)html+=`<circle cx="${X(j)}" cy="${Y(a.gap[0])}" r="4.2" fill="var(--accent)" stroke="var(--panel)" stroke-width="1.5"><title>Year ${a.y} · ${usd(a.acquired)} at closing</title></circle>`;
  if(a.decision)html+=`<path stroke="var(--bad)" stroke-dasharray="3 4" d="M${X(j)} ${top}V${bottom}"><title>${a.event}</title></path>`;
 });
 html+=`<path data-pt-marker stroke="var(--ink)" stroke-width="1.2" d="M0 ${top}V${bottom}"/>`;
 const width=(r-l)/(s.rows.length-1);
 s.rows.forEach((a,j)=>{
  html+=`<rect x="${Math.max(0,X(j)-width/2)}" y="${top}" width="${width}" height="${bottom-top}" fill="transparent" style="cursor:pointer" data-pt-year="${a.y}"><title>Year ${a.y} · A ${sign(a.gap[0])} · B ${sign(a.gap[1])}</title></rect>`;
 });
 return `<svg viewBox="0 0 ${w} ${h}" data-xl="${l}" data-spacing="${width}" role="img" aria-label="Nominal advantages if sold in each year. Select year below for exact values" font-size="11" style="width:100%;display:block">${html}</svg>`;
}
function explain(x,s){
 const a=s.shock;
 switch(s.mode){
 case 'buyout':return `<b>Year ${x.event} · A takes the entire portfolio.</b> B receives ${usd(a.buyout)} for half the gross equity. ${a.buyout===0?'A assumes all underwater debt. ':''}A needs ${usd(a.calls[0])} in extra cash after using available funds for operations and the buyout. Both keep their own invested balances. Releasing B from the mortgage would require lender approval.`;
 case 'cover':return `<b>Year ${x.event} · B misses ${x.support} monthly deposits.</b> A contributes ${usd(a.help)} on B’s behalf, including any uncovered deficit at year-end. No repayment or ownership change. A’s renter account gets the same extra contributions, B’s gets correspondingly less.`;
 case 'sell':return `<b>Year ${x.event} · Both owners sell.</b> The price falls ${x.discount}% below the projected value. Proceeds are ${sign(a.early/2)} each after fees and debt. Both invest their resulting balances and continue saving to year ${x.years}.`;
 case 'move':return `<b>Year ${x.event} · Both move out.</b> From year ${x.event+1}, the original unit earns tenant rent. Its housing benefit ends. The building’s tax rises 15% and insurance rises 25%. The mortgage stays in place.`;
 default:return `<b>Both stay through year ${x.years}.</b> They split the first ${usd(s.opening*2)} closing equally and share every building. The side accounts finance later purchases. ${s.missed?`Cash limits postpone expansion in ${s.missed} eligible year${s.missed===1?'':'s'}.`:'No eligible purchase is delayed by the cash test.'}`;
 }
}
function summary(x,s,b,runs){
 const choice=Object.values(runs).map(v=>`<tr${v===s?' style="background:var(--sel)"':''}><td><button class="flat" data-pt-compare="${v.mode}">${strategies[v.mode]}</button></td><td>${v.peak}</td><td>${usd(v.calls[0])}</td><td>${usd(v.calls[1])}</td><td>${diff(v.end.gap[0])}</td><td>${diff(v.end.gap[1])}</td><td>${diff(v.end.gap[0]+v.end.gap[1]-2*b.end.gap[0])}</td></tr>`).join('');
 const ledger=s.rows.map(a=>`<tr><td><button class="flat" data-pt-year="${a.y}">${a.y}</button></td><td>${a.event||'—'}</td><td>${a.operating}</td><td>${usd(a.acquired)}</td><td>${usd(a.income)}</td><td>${usd(a.income-a.noi)}</td><td>${usd(a.service)}</td><td>${diff(a.flow)}</td><td>${usd(a.housing)}</td><td>${usd(a.calls[0])}</td><td>${usd(a.calls[1])}</td><td>${diff(a.gap[0])}</td><td>${diff(a.gap[1])}</td></tr>`).join('');
 return `<div class="notice" aria-live="polite">${explain(x,s)}</div>
 <div class="grid4">${kpi('A · advantage at exit',diff(s.end.gap[0]),'vs. matched renter fund')}${kpi('B · advantage at exit',diff(s.end.gap[1]),`after ${x.years} years`)}${kpi('Peak buildings',s.peak,`${s.end.count} held before final exit`)}${kpi('A · extra cash calls',usd(s.calls[0]),`${usd(s.opening)} due initially`)}</div>
 <section class="split"><div class="panel stack"><div class="between"><h2>What if you sell sooner?</h2><span class="tag">Nominal USD</span></div>
 <div class="small row"><b style="color:var(--accent)">━ A</b><b style="color:var(--gold)">┅ B</b><b class="muted">··· Stay together, each</b></div>
 <div>${chart(s,b)}<label>Inspect year<input type="range" min="1" max="${x.years}" step="1" data-pt-slider></label></div>
 <p class="small muted">Above zero favors owning. Points mark purchases. ${s.mode==='together'?'The three paths overlap.':'The vertical dashed line marks your decision.'} Values show each owner’s wealth advantage after selling in that year. No sale costs apply to funds.</p></div>
 <div class="panel" data-pt-detail aria-live="polite"></div></section>
 <div class="grid2"><section class="panel"><h2>Can rent cover your target?</h2>
 ${item('First year reaching goal',s.target===null?'Never':`Year ${s.target}`)}
 ${item('Final monthly cash, today’s dollars',diff(s.end.real))}
 <div class="track" style="margin:10px 0"><i style="width:${Math.max(0,Math.min(100,100*s.end.real/x.budget))}%"></i></div>
 <p class="small muted">Target is ${usd(x.budget)} a month for all properties combined. Cash is rent after expenses and debt, excluding the value of living there. Crossing the target once does not guarantee lasting income.</p></section>
 <section class="panel"><h2>How did each person finish?</h2>
 ${[0,1].map(i=>item((i?'B':'A')+' · proceeds and side fund',usd(s.end.owner[i]))+item((i?'B':'A')+' · renter fund',usd(s.end.fund[i]))).join('')}
 <p class="small muted">Financing and partner transfers can change each person’s matching contributions. Outside housing costs cancel when both paths rent.</p></section></div>
 <section class="panel stack"><h2>Same assumptions, different decisions</h2>${table(['Decision','Peak buildings','A calls','B calls','A gap','B gap','Joint change vs. staying'],choice)}
 <p class="small muted">Choose any row to inspect it. The final column compares both partners’ combined advantage with staying together. Calls cover cash shortfalls beyond planned savings. They exclude the initial purchase and A’s extra scheduled deposits for B.</p></section>
 <details class="panel"><summary>Open the annual ledger · ${x.years} years</summary>${table(['Year','Event','Buildings','Cash to buy','Collected rent','Costs','Debt + MI','Net cash','Saved rent','A calls','B calls','A gap','B gap'],ledger)}
 <p class="small muted" style="margin-top:12px">Buildings count during the operating year. Cash flows are for all buildings. Each year’s gap assumes liquidation. “Defer” means liquid funds fell short of the purchase and buffer test.</p></details>`;
}


function render(root,ctx){
 const c=ctx.city;
 const base=defaults(c,ctx.inv);
 let x={...base},mode='buyout',lens=x.event,selected;
 const fields=i=>`<div class="fields">${groups[i].map(([k,label,min,max,step=1])=>`<label>${label}<input type="number" required name="${k}" min="${min}" max="${max}" step="${step}" value="${base[k]}"></label>`).join('')}</div>`;
 const options=Object.keys(strategies).filter(k=>k!=='move'||!ctx.inv);
 const one=s=>root.querySelector(s);
 root.innerHTML=`<div class="stack"><section class="panel stack">
 <div class="between"><div><div class="eyebrow">Two partners · ${c.n}</div><h2 style="margin:5px 0 0">What if one of you wants out?</h2></div>
 <div class="row"><button data-pt-one>One duplex</button><button data-pt-reset>Reset portfolio</button></div></div>
 <p class="muted">Start with a 50/50 ${ctx.inv?'rental':'owner-occupied'} duplex. Reinvest monthly savings and any housing advantage in a fund. Buy more rentals only when there’s enough cash. Choose what happens during the partnership.</p>
 <div class="row" role="group" aria-label="Partnership decisions">${options.map(k=>`<button data-pt-mode="${k}">${strategies[k]}</button>`).join('')}</div>
 <form class="stack" autocomplete="off">${fields(0)}
 <details><summary>Savings, income target and exit terms</summary>${fields(1)}<p class="small muted" style="margin-top:8px">Only the early sale uses a discount. The missed payments scenario shifts the first months of B’s deposits to A.</p></details>
 <details><summary>Purchase terms, operating costs and returns</summary>${fields(2)}<div style="margin-top:12px">${fields(3)}</div><p class="small muted" style="margin-top:8px">Use the owner benchmark for the note, tax and premium. Each rental adds 0.75 points to the note, 15% to tax and 25% to the premium.</p></details>
 </form><div class="small muted" data-pt-summary></div></section>
 <div class="stack" data-pt-out></div>
 <section class="panel stack"><div class="between"><h2>Take the ledger with you</h2><div class="row"><button data-pt-download="csv">CSV ↓</button><button data-pt-download="xlsx">Excel ↓</button></div></div>
 <details><summary>What this projection assumes</summary>
 <p>Two equal owners split the initial purchase. The first building ${ctx.inv?'uses 25% down':'uses a 3.5% down FHA scenario and both share one unit'}. Each additional building is a local rental duplex with 25% down. A new 30-year fixed loan starts at each purchase. Buyer fees are 3% and sale fees 6%. There is no refinancing, income tax or loan approval check.</p>
 <p>Each renter invests the first closing cash, recurring deposits and any required cash calls. Each buyer invests the same deposits plus the difference in housing cash costs. A positive gap means higher modeled wealth from buying. Operating deficits settle at year-end and produce a matched cash call if they exhaust the invested balances. No intrayear liquidity test is included.</p>
 <p>Expansion occurs at the beginning of the first eligible year with sufficient funds. Default savings are $400 monthly per person with a $5,000 per buyer buffer for follow-on purchases. These are editable examples. All money earns the selected fund return. The buffer can be spent on operating costs or buying B out. Other than missed contributions, partnership changes occur after the decision year’s operating results.</p>
 <p>The calculation uses the full duplex rent estimate and metro price proxy for each acquisition, grown at your selected rates. A partner taking over the shared home is assumed to value its full rent. Buyouts ignore transfer fees, lender restrictions, refinancing and taxes. Positive results can depend on large extra contributions.</p>
 <p><a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/partners.md" target="_blank" rel="noopener">Calculation details and scope ↗</a></p></details></section></div>`;
 const form=one('form'),out=one('[data-pt-out]'),badge=one('[data-pt-summary]');
 form.onsubmit=e=>e.preventDefault();
 function inspect(){
  const a=selected.rows[lens-1];
  const graph=out.querySelector('svg'),left=+graph.dataset.xl+(lens-1)*Number(graph.dataset.spacing);
  one('[data-pt-marker]').setAttribute('transform',`translate(${left} 0)`);
  one('[data-pt-slider]').value=lens;
  one('[data-pt-detail]').innerHTML=`<div class="between"><h2>Year ${lens}</h2><span class="tag">${a.event||'Operating year'}</span></div>
  ${item('Buildings at year-end',a.count)}
  ${item('Gross value less debt',usd(a.value-a.debt))}
  ${item('Net cash / month',diff(a.flow/12))}
  ${item('Rent avoided / month',usd(a.housing/12))}
  ${item('Cash calls · A / B',usd(a.calls[0])+' / '+usd(a.calls[1]))}
  ${item('Invested · A / B',usd(a.pool[0])+' / '+usd(a.pool[1]))}
  ${item('Wealth gap · A',diff(a.gap[0]))}
  ${item('Wealth gap · B',diff(a.gap[1]))}
  ${a.short>0?`<p class="small muted">The cash test missed by ${usd(a.short)} for the buyer with less invested.</p>`:''}`;
 }
 function update(){
  selected=null;
  x={...base};
  for(const el of form.elements)if(el.name)x[el.name]=el.valueAsNumber;
  root.querySelectorAll('[data-pt-mode]').forEach(btn=>{
   const on=btn.dataset.ptMode===mode;btn.classList.toggle('primary',on);btn.setAttribute('aria-pressed',String(on));
  });
  const ok=valid(x)&&form.checkValidity();
  root.querySelectorAll('[data-pt-download]').forEach(btn=>{btn.disabled=!ok});
  if(!ok){
   badge.textContent='';
   out.innerHTML='<div class="notice" role="alert">Use valid values for all inputs. The decision year must be earlier than the final year.</div>';
   return;
  }
  const runs=Object.fromEntries(options.map(k=>[k,simulate(x,k)]));
  selected=runs[mode];
  badge.textContent=`${usd(x.p)} initial price · ${usd(x.r)} unit rent · ${usd(x.save)}/month each · ${x.stock}% annual fund return · ${x.hg}% annual appreciation · Pretax scenario`;
  out.innerHTML=summary(x,selected,runs.together,runs);
  lens=x.event;inspect();
  one('[data-pt-slider]').oninput=e=>{lens=+e.target.value;inspect()};
 }
 function reset(single){
  form.reset();
  if(single){form.elements.years.value=10;form.elements.max.value=1;form.elements.save.value=0}
  mode=single?'together':'buyout';
  update();
 }
 root.onclick=e=>{
  const b=e.target.closest('[data-pt-mode],[data-pt-compare],[data-pt-year],[data-pt-download],[data-pt-reset],[data-pt-one]');
  if(!b)return;
  const d=b.dataset;
  if(d.ptMode||d.ptCompare){mode=d.ptMode||d.ptCompare;update();if(d.ptCompare)one('[data-pt-detail]').scrollIntoView({block:'center'})}
  else if('ptOne' in d||'ptReset' in d)reset('ptOne' in d);
  else if(d.ptYear){lens=+d.ptYear;inspect();if(b.tagName==='BUTTON')one('[data-pt-detail]').scrollIntoView({block:'center'})}
  else if(d.ptDownload&&selected){
   const suffix=['Market','Scenario','Strategy',...Object.keys(x).filter(k=>k!=='inv')];
   const extra=[c.n,strategies[mode],ctx.inv?'Rental':'Owner',...suffix.slice(3).map(k=>x[k])];
   global.Exports.save('portfolio-'+c.id+'-'+mode,[[...labels,...suffix],...selected.rows.map(a=>[...values(a),...extra])],d.ptDownload==='xlsx');
  }
 };
 form.oninput=update;update();
}
global.Partners={defaults,simulate,render,strategies,values,labels};

})(typeof window==='undefined'?globalThis:window);
