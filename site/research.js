/* Market evidence and forecast accountability. All calculations run locally. */
(function(){
'use strict';
const dollars=v=>Number.isFinite(v)?(v<-.5?'−':'')+'$'+Math.round(Math.abs(v)).toLocaleString('en-US'):'—';
const pct=x=>Number.isFinite(x)?x.toFixed(2)+'%':'—';
const pp=x=>Number.isFinite(x)?x.toFixed(2)+' pp':'Pending';
const cash=x=>`<b class="${x>=0?'pos':'neg'}">${dollars(x)}</b>`;
const tile=(k,v,sub)=>`<div class="kpi"><small>${k}</small><strong>${v}</strong><div class="small muted">${sub}</div></div>`;
const row=(k,v)=>`<div class="between line"><span>${k}</span><b>${v}</b></div>`;
const table=(name,heads,rows)=>`<div class="table-wrap researchTable" tabindex="0" role="region" aria-label="${name}"><table aria-label="${name}"><thead><tr>${heads.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
const link=(tab,id,inv)=>'#'+tab+'/'+id+'/'+(inv?'rental':'owner');
const guide='<a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/fieldwork.md">Sources, assumptions and tests ↗</a>';
const stress=x=>Finance.run({...x,r:x.r*.9,equiv:x.equiv*.9,v:Math.min(100,x.v+2),ins:x.ins*1.25,repairs:x.repairs+.5,floor:x.floor*4/3},true).gap;
const stressText='Stress cuts rent and avoided rent 10%, adds 2 vacancy points, raises insurance 25% and adds 0.5 points to repairs with a $4,000 floor.';
const terms='Two equal owners, 10 years, 3.5% down at 7.23% with FHA insurance or 25% at 7.98% for rental. No refinance. Annual price and rent growth 3%, premium growth 4%, repairs 1.5% with $3,000 floor, common bills 0.3% of price. Buy costs 3%, sale 6%, self-managed, pretax. Invest equal cash at 8%.';
const source=b=>b.span?b.span+' mo · '+(b.depth==='Thin'?'thin':'15+ sales'):b.basis;
function estimate(m,inv){
 const b=Benchmarks[m.id],a=MetroContext.rows[m.id],hm=Lending.rows[m.id][0];
 const x=AtlasStudy.inputs(a,inv,AtlasStudy.initial,b.p);
 x.r=b.r;
 const d=Finance.run(x,true),bad=stress(x);
 const conflict=!!hm[2]&&(b.p<=hm[2]*.5||b.p>=hm[2]*2);
 const eligible=!conflict&&b.span&&b.span<=12&&b.depth==='15+'&&b.zori;
 return {...m,...b,conflict,hm,x,d,bad,eligible:!!eligible,call:!eligible?'Review':bad>0?'Green':d.gap>0?'Amber':'Red'};
}
function pricing(root,{city,inv}){
 const data=Coverage.metros.map(m=>estimate(m,inv)),c=data.find(m=>m.id===city.cbsa);
 const {x,d,hm}=c,range=hm[2]?dollars(hm[1])+' – '+dollars(hm[3]):'Under 10 loans';
 const alt=hm[2]?Finance.run({...x,p:hm[2],utilities:hm[2]*.003/12},true):null;
 const limits=Finance.solve(x);
 root.innerHTML=`<div class="stack">
 <section class="panel"><div class="eyebrow">National screen &nbsp; / &nbsp; ${inv?'Two units leased':'One unit leased'} · ${c.call}</div>
 <h2>${c.n} · ${dollars(c.p)} per building</h2>
 <p>${c.span?'A median of '+c.months+' monthly medians for 2–4 units over '+c.span+' months through November 2026. '+(c.rid!==c.id?'Uses region '+c.rid+' as a geographic proxy.':'') :c.basis==='Survey scenario'?'No qualifying sales or duplex valuation. The ACS owner value below is a hypothetical test price only.':'The price uses a 2025 financed duplex valuation because the sales data failed screening.'} ${c.blocked?'The recent sales median fell below $25,000 and was excluded.':c.skipped?'Excluded '+c.skipped+' monthly medians below $25,000 across three years.':''} ${c.conflict?'The two sources differ by at least a factor of two. Check local transactions.':''} Treat the building as two identical units.</p>
 <div class="row"><a href="${link('ballot',c.rank,inv)}">Open shared shortlist</a> · <a href="${link('score',c.rank,inv)}">Check prediction record</a> · <a href="${link('districts',c.rank,inv)}">Inspect local rents</a></div>
 <div class="grid4">${tile('Tenant yield',pct(d.tenantYield),dollars(x.r)+' per unit / month')+tile('Property cash',cash(d.cashFlow),'Monthly per owner')+tile('10-year gap',cash(d.gap),'Per owner vs. fund')+tile('After stress',cash(c.bad),'Per owner vs. fund')}</div></section>
 <div class="grid2"><section class="panel"><h3>Does another source agree?</h3>
 ${row('2025 financed duplexes',hm[0].toLocaleString())+row('Middle half of values',range)+row('Median property value',dollars(hm[2]))+row('Gap using that value',alt?cash(alt.gap):'Suppressed')}
 <p class="small muted">HMDA first-lien purchase loans. These rounded values exclude cash purchases. Differences in geography, date and building mix matter. ${c.span?'Use the range to challenge the sale estimate.':'The valuation can also be the input above.'}</p></section>
 <section class="panel"><h3>Where the result changes</h3>
 ${row('Break-even note rate',pct(limits.rate))+row('Rent per unit at parity',dollars(limits.rent))+row('Tenant yield at parity',pct(limits.tenantYield))+row('Tax / vacancy',pct(x.t)+' / '+pct(x.v))+row('Annual premium assumption',dollars(x.ins))}
 <p class="small muted">${c.zori?'90% of October 2026 multifamily ZORI.':'ACS two-bedroom rent less $150 for utilities.'} Change one variable at a time. A dash means no crossing in the tested range.</p></section></div>
 <section class="panel"><h2>All 387 local price tests</h2>
 <p>${data.filter(m=>m.span).length} sales estimates · ${data.filter(m=>m.basis==='Duplex valuation').length} financed values · ${data.filter(m=>m.basis==='Survey scenario').length} survey scenarios. The 53 original studies retain their own cost and price assumptions.</p>
 <div class="row"><label>Find metro<input id="locFind" type="search" placeholder="City or CBSA"></label>
 <label>Evidence<select id="locGroup"><option value="">All sources</option><option value="ready">Eligible for a signal</option><option value="Green">Green under stress</option><option>Review</option><option>Sales</option><option>Duplex valuation</option><option>Survey scenario</option></select></label>
 <label>Sort by<select id="locSort"><option value="bad">Stress gap</option><option value="yield">Tenant yield</option><option value="p">Lowest price</option><option value="rank">Population</option></select></label><button id="locCsv">Download CSV</button><span role="status" id="locCount"></span></div>
 <div id="locTable"></div></section>
 <details class="panel" open><summary>Read the screen</summary><p>Green survives operating stress. Amber leads only in the base case. Red trails at baseline. Review overrides the color for twofold price disagreements, sparse, older, substitute-price or survey-rent inputs. These are judgment rules. Confirm loan limits, taxes, local rules, condition and insurance separately.</p>
 <p>ACS 2020–24 rental vacancy and median tax divided by median value, capped tax entries treated as $10,000. Insurance starts at $2,500 nationally. Pure rentals add 15% to tax and 25% to insurance. ${terms} ${stressText}</p>${guide}</details></div>`;
 const q=k=>root.querySelector('#loc'+k);
 let visible=[];
 function update(){
 const key=q('Sort').value,filter=q('Group').value,term=q('Find').value.trim().toLowerCase();
 const metric=m=>key==='yield'?m.d.tenantYield:key==='p'||key==='rank'?-m[key]:m.bad;
 visible=data.filter(m=>(!filter||filter===m.call||filter===m.basis||filter==='ready'&&m.eligible)&&(m.full+m.n+m.id).toLowerCase().includes(term)).sort((a,b)=>metric(b)-metric(a));
 q('Count').textContent=visible.length+' metros';
 q('Table').innerHTML=visible.length?table('National price tests',['Metro','Judgment','Price basis','Building','HMDA median','Unit rent','Yield','Cash / mo','10y gap','Stress'],visible.map(m=>[`<a href="${link('pricing',m.rank,inv)}">${m.n}</a>`,m.call,source(m),dollars(m.p),dollars(m.hm[2]),dollars(m.r),pct(m.d.tenantYield),cash(m.d.cashFlow),cash(m.d.gap),cash(m.bad)])):'<p>No matches. Try another city or source.</p>';
 }
 for(const k of ['Find','Group','Sort'])q(k).oninput=update;
 q('Csv').onclick=()=>Exports.save('Local-prices-'+(inv?'rental':'owner'),[['Metro','CBSA','Judgment','Basis','Building','HMDA n','HMDA Q1','HMDA median','HMDA Q3','Unit rent','Rent source','Tax %','Vacancy %','Insurance','Tenant yield %','Cash/mo each','Gap each','Stress each'],...visible.map(m=>[m.n,m.id,m.call,source(m),m.p,...m.hm,m.r,m.zori?'ZORI x 90%':'ACS less 150',m.x.t,m.x.v,m.x.ins,m.d.tenantYield,m.d.cashFlow,m.d.gap,m.bad])]);
 update();
}
function testCase(record,inv,override={}){
 const [id,name,ask,p,date,lo,hi,tax,note,url]=record;
 const city=Markets.find(c=>c.id===id);
 const x={...Finance.defaults({...city,p,r:inv?(lo+hi)/2:hi},inv),equiv:inv?0:lo,...override};
 const d=Finance.run(x,true);
 return {name,id,ask,p,date,lo,hi,tax,note,url,city,x,d,bad:stress(x),sold:date.startsWith('20')};
}
function proof(root,{city,inv}){
 const records=FieldCases.map(r=>testCase(r,inv));
 const count=a=>a.filter(r=>r.bad>0).length+' of '+a.length;
 const sold=records.filter(r=>r.sold),others=records.filter(r=>!r.sold);
 const taxTest=FieldCases.filter(r=>r[7]).map(r=>testCase(r,inv,{t:100*r[7]/r[3]}));
 const initial=city.id===28?6:0;
 root.innerHTML=`<div class="stack"><section class="panel"><div class="eyebrow">Detroit &amp; Pittsburgh · December 2026 pilot</div>
 <h2>Do green metros survive a look at the leases?</h2>
 <p>Both metro studies were green. Substitute each building’s reported price and rents while keeping the metro cost assumptions. ${inv?'Both rents count as income.':'Assume the owners occupy the cheaper unit. Its rent is housing value, and only the other unit brings in cash.'}</p>
 <div class="grid3">${tile('Closed sales',count(sold),'Ahead after stress')+tile('Ask or pending',count(others),'Ahead after stress')+tile('Fully verified','0 of 12','Leases, bids and quotes still needed')}</div>
 <p><b>What if the old tax bill held?</b> Among the ${taxTest.length} buildings with tax data, ${count(records.filter(r=>r.tax))} pass stress with metro tax assumptions and ${count(taxTest)} pass with the reported bill. Treat this as a sensitivity check. Reassessment may change the bill.</p>
 <p class="notice">A convenience sample of listing claims, including former rents and vacant units. No lease audit or realized ten-year returns. Sale dates vary. All cases use the same 2026 loan terms. A buyer would need to confirm possession before assuming occupancy.</p></section>
 <section class="panel"><h2>Choose a building to investigate</h2>
 ${table('Listing checks',['Address','Market','Price date','Listed','Test price','Rent / mo¹','Yield','Base gap','Stress gap'],records.map((r,i)=>[`<button class="flat" data-case="${i}">${r.name}</button>`,r.city.n,r.date,dollars(r.ask),dollars(r.p),dollars(r.lo+r.hi),pct(r.d.tenantYield),cash(r.d.gap),cash(r.bad)]))}
 <small>¹ Both units together. Listed is a prior or initial ask where available. Test price is the reported sale or displayed ask. Gaps are per owner.</small></section>
 <section class="panel" id="inspect" tabindex="-1"></section>
 <details class="panel"><summary>Method and evidence limits</summary><p>${terms} ${stressText} Base rent is the average of both units for pure rental. The on-screen overrides apply only to the selected building. Initial work adds cost without a resale premium. Taxes use a modeled share of price and rise with property value.</p>
 <p>Prices come from Redfin sale histories and listing headers. Rent figures come from descriptions. The Detroit tax history is from 2025 where available. Check the source for each property. A past bill can differ materially after purchase. Verify rent rolls, vacancies, written insurance quotes, work bids and lender limits before relying on a result.</p>${guide}</details></div>`;
 const box=root.querySelector('#inspect');
 function show(i){
 const r=records[i],x=r.x;
 root.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.case===i));
 box.innerHTML=`<div class="between"><h2>${r.name} · ${r.city.n}</h2><a target="_blank" rel="noopener" href="${r.url}">Listing &amp; history ↗</a></div>
 <p>${r.note} ${r.tax?'Reported annual tax '+dollars(r.tax)+(r.id===14?' in 2025.':'.'):'No tax amount used from this listing.'}</p>
 <p>Monthly rent split ${dollars(r.lo)} / ${dollars(r.hi)}. ${r.sold?'Reported sale was '+pct((1-r.p/r.ask)*100)+' below the listed figure.':'Closing price unknown.'}</p>
 <div class="grid4">${[['price','Purchase price',r.p],['tax','Annual tax',Math.round(x.t*r.p/100)],['ins','Annual insurance',Math.round(x.ins)],['reno','Initial work',0]].map(([k,label,v])=>`<label>${label}<input required type="number" min="${k==='price'?1000:0}" max="10000000" id="case${k}" value="${v}"></label>`).join('')}</div>
 <div class="row"><button id="resetCase">Restore assumptions</button>${r.tax?'<button id="pastTax">Try reported tax</button>':''}<a href="${link('cities',r.id,inv)}">Metro study</a></div>
 <div id="caseResult" aria-live="polite"></div><small>Initial fields are rounded scenario assumptions. Enter quotes to recalculate here. Sharing the view excludes these edits.</small>`;
 const q=k=>box.querySelector('#case'+k);
 function update(){
 const out=q('Result');
 if([...box.querySelectorAll('input')].some(a=>!a.validity.valid)){out.textContent='Enter valid dollar amounts in all four fields.';return}
 const p=+q('price').value;
 const b=testCase(FieldCases[i],inv,{p,utilities:p*.003/12,ins:+q('ins').value,t:100*q('tax').value/p,reno:+q('reno').value});
 out.innerHTML=`<div class="grid4">${tile('Metro gap',cash(r.city.cases[+inv].gap),'Original study')+tile('Building gap',cash(b.d.gap),'After edits')+tile('Stress gap',cash(b.bad),'After edits')+tile('Cash / month',cash(b.d.cashFlow),'Per owner before rent saved')}</div>`;
 }
 box.querySelectorAll('input').forEach(a=>a.oninput=update);
 box.querySelector('#resetCase').onclick=()=>show(i);
 if(r.tax)box.querySelector('#pastTax').onclick=()=>{q('tax').value=r.tax;update()};
 update();
 }
 root.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{const i=+b.dataset.case;
 if(records[i].id!==city.id){
   const dest=link('proof',records[i].id,inv);
   window.addEventListener('hashchange',()=>{document.querySelector('[data-case="'+i+'"]')?.click()},{once:true});
   location.hash=dest;
   return
 }
 show(i);box.focus()});show(initial);
}
function stats(rows){
 const n=rows.length;
 if(!n)return [0,null,null,null,null,null];
 const mean=f=>rows.reduce((s,r)=>s+f(r),0)/n;
 return [n,mean(r=>Math.abs(r[1]-r[3])),mean(r=>Math.abs(r[2]-r[3])),mean(r=>Math.abs(3-r[3])),mean(r=>r[1]-r[3]),100*mean(r=>+(Math.sign(r[1])===Math.sign(r[3])))];
}
function dashboard(today=Date.now()){
 const dates=[['Forecast check',ForecastBook.checked,12],['FHFA quarter',new Date(Date.UTC(Math.floor((ForecastBook.last-1)/4),((ForecastBook.last-1)%4+1)*3,0)).toISOString().slice(0,10),195],['Loan scenario','2026-12-10',18],['Sale window','2026-11-30',75],['Rent index','2026-10-31',85],['HMDA valuations',Lending.year+'-12-31',570],['ACS survey end','2024-12-31',840]];
 return dates.map(([label,date,max])=>{const age=Math.floor((today-Date.parse(date))/86400000);return [label,date,age,max,age>max?'Review':age<0?'Check clock':'Within window']});
}
function score(root,{city,inv}){
 const k=city.cbsa,series=Holdout[k]||[],all=Object.entries(Holdout);
 const vintage=ForecastBook.book.at(-1),pred=vintage.rows[k],calls=Calls.rows[k]?.[+inv],m=Coverage.metros.find(m=>m.id===k);
 const past=ForecastBook.book.flatMap(v=>Object.values(v.rows).filter(r=>r.length===5).map(r=>[v.t,...r.slice(0,3)]));
 const metric=(name,rows)=>{const [n,a,b,c,d,e]=stats(rows);return [name,n.toLocaleString(),pp(a),pp(b),pp(c),pp(d),pct(e)]};
 const group=core=>all.filter(([key])=>!!Calls.rows[key]===core).flatMap(z=>z[1]);
 const due=Object.entries(Calls.results).filter(([key])=>key.endsWith('/'+Number(inv)));
 const aged=dashboard();
 const grades=['Green','Amber','Red'].map(label=>{
   const issued=Object.keys(Calls.rows).filter(id=>Calls.rows[id][+inv][0]===label);
   const results=issued.map(id=>[Calls.rows[id][+inv][1],Calls.results[id+'/'+Number(inv)]?.gap]).filter(r=>Number.isFinite(r[1]));
   const n=results.length;
   return [label,issued.length,n,n?pct(100*results.filter(r=>r[1]>0).length/n):'Pending',n?dollars(results.reduce((t,[g,v])=>t+Math.abs(g-v),0)/n):'Pending'];
 });
 root.innerHTML=`<div class="stack"><section class="panel">
 <div class="eyebrow">Issued ${vintage.issued} · ${vintage.start} to ${vintage.end}</div><h2>${city.n} · what we predicted</h2>
 <p>One-year growth in the FHFA all-transactions price index. ${m.quality==='Division proxy'?'Uses '+m.fh+' as a division proxy.':!m.hid?'No matched index here.':'The index covers single-family homes broadly.'} The investment comparison is scored separately.</p>
 <div class="grid3">${tile('Forecast',pct(pred?.[0]),'Lagged linear regression')+tile('Last annual change',pct(pred?.[1]),'Persistence benchmark')+tile('Observed growth',pred?(pred.length===5?pct(pred[2]):'Pending'):'Unavailable','First eligible release')}</div>
 <p class="small">${Object.keys(vintage.rows).length} published forecasts this round · ${past.length} matched outcomes across all rounds. <a href="data/score.js">Frozen predictions and source hashes</a></p>
 ${table('Issued forecasts',['Window','Published','Forecast','Observed','Absolute error'],ForecastBook.book.slice().reverse().map(v=>{const r=v.rows[k];return [v.start+' → '+v.end,v.issued,pct(r?.[0]),r?.length===5?pct(r[2]):r?'Pending':'Unavailable',r?.length===5?pp(Math.abs(r[0]-r[2])):'—']}))}
 </section>
 <section class="panel"><div class="eyebrow">Historical replay · revised data</div><h2>Does the model beat simple rules?</h2>
 <p>Compare average absolute errors in percentage points. Lower is better. Each year uses earlier data from the original 53 metros. External markets never enter training. The final row counts only observations that arrived after publication.</p>
 ${table('Forecast accuracy',['Sample','Cases','Model error','Repeat last','Fixed 3%','Model bias','Direction'],[...(series.length?[metric(city.n,series)]:[]),metric('Original 53',group(true)),metric('External metros',group(false)),metric('Live outcomes',past)])}
 <p class="small muted">Bias is forecast minus actual. Direction counts matching signs. Historical testing uses revised values and repeated markets, so treat it as a reconstruction. Every Q3 fit predicts growth from the next Q1 through the following Q1. Targets entering training end at least two quarters before the information date.</p>
 ${series.length?`<details><summary>${city.n} · inspect ${series.length} individual predictions</summary>
 ${table('Annual replay',['Year ending Q1','Forecast','Repeat last','Actual','Miss'],series.slice().reverse().map(([y,f,b,a])=>[y,pct(f),pct(b),pct(a),pp(Math.abs(f-a))]))}</details>`:''}
 <div class="row"><button id="exportHistory">Export historical forecasts</button><button id="exportBook">Export published forecasts</button><a href="#validation/14/owner">Compare six model variants</a></div></section>
 <section class="panel"><h2>Buy versus invest · 10-year record</h2>
 <p>106 original calls locked on ${Calls.issued}. Due ${Calls.due}. ${calls?city.n+' was '+calls[0]+' with a modeled '+dollars(calls[1])+' gap per owner.':'This metro was outside the initial 53 studies.'} ${due.length} reviewed results for this strategy. A future win requires a positive realized gap on the matched-cash comparison.</p>
 ${table('Investment outcomes',['Signal','Issued','Scored','Win rate','Mean absolute miss'],grades)}
 <details><summary>Inspect all 53 ${inv?'rental':'owner'} calls</summary>${table('Investment record',['Market','Call','Gap','Stress','Observed gap','Error'],Markets.map(c=>{const [s,g,h]=Calls.rows[c.cbsa][+inv],v=Calls.results[c.cbsa+'/'+Number(inv)]?.gap;return [c.n,s,cash(g),cash(h),v==null?'Pending':cash(v),dollars(v==null?null:Math.abs(v-g))]}))}</details></section>
 <section class="panel"><div class="eyebrow">Source monitor</div><h2>${aged.filter(r=>r[4]==='Review').length} sources past their review window</h2>
 ${table('Freshness',['Series','Through','Age, days','Review after','Status'],aged)}
 <p class="small">The FHFA ledger refreshes weekly. Other dates describe pinned study inputs. Separate checks stage candidate updates for review. Review windows are editorial judgments. ${guide}</p></section></div>`;
 root.querySelector('#exportHistory').onclick=()=>Exports.save('Historical-tests',[['CBSA','Q1 ending','Model %','Last %','Observed %'],...all.flatMap(([key,rs])=>rs.map(r=>[key,...r]))]);
 root.querySelector('#exportBook').onclick=()=>Exports.save('Issued-forecasts',[['CBSA','Issued','Start','End','Prediction %','Persistence %','Actual %','Matched on'],...ForecastBook.book.flatMap(v=>Object.entries(v.rows).map(([key,r])=>[key,v.issued,v.start,v.end,r[0],r[1],r[2]??'',r[3]??'']))]);
}
window.Research={pricing,proof,score,stats,estimate,stress,testCase,dashboard};
})();
