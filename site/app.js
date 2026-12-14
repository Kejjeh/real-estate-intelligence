/* Static application. Route state is restricted to public view, market IDs, strategy and optional game or ballot state. */
(function () {
'use strict';

const tabs=[
['overview','Overview','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','Explore'],
['analyst','Ask a question','M4 4h16v12H9l-5 4zM8 8h8m-8 4h4'],
['cities','Cities','M2 21h20M4 21V8h6v13m0-16 9-2v18M7 12h.1M7 16h.1M14 8h1M14 12h1M14 16h1'],
['compare','Compare strategies','M4 5h16M4 5l5-3M4 5l5 3M20 18H4m16 0-5 4m5-4-5-4'],
['all','All 387 metros','M3 20h18M5 17V9h4v8m2 0V3h4v14m2 0v-6h3v6'],
['rents','Local rents','M3 18h18M4 13l6-5 3 3 7-7m-5 0h5v5'],
['move','Relocation','M12 21c5-5 8-9 8-12a8 8 0 1 0-16 0c0 3 3 7 8 12M9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
['pricing','Local prices','M3 21V9l9-6 9 6v12H3M9 21v-8h6v8'],
['scenarios','Census scenarios','M3 3h18v18H3zM3 10h18M10 10v11'],
['map','Interactive Map','M2.5 5.5 9 3l6 3 6.5-2.5v15L15 21l-6-3-6.5 2.5zM9 3v15m6-12v15'],
['districts','Within each metro','M3 3h18v18H3zM12 3v18M3 13h9m0-5h9'],
['areas','Parcels','M4 4l6 2 5-3 6 3-2 14-8-1-5 2-3-7 1-10M10 6l1 13m4-16 1 9 4 2'],
['draft','Duplex Draft','M12 8 6 3 1 8v12h10V8m1 0 6-5 5 5v12H13V8M6 20v-6m12 6v-6','Play together'],
['ballot','Shared shortlist','M4 4h16v16H4zM7 12l4 4 6-8'],
['replay','Time Machine','M2 12 11 5v14L2 12M12 12l9-7v14l-9-7'],
['partners','Partners & Portfolio','M10 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 20v-2a5 5 0 0 1 10 0v2M12 20v-2a5 5 0 0 1 10 0v2'],
['acquire','Acquisitions','M3 20h18M5 17V9h4v8m3 0V4h4v13m3 0v-5','Underwrite'],
['diligence','Due diligence','M4 3h16v18H4zM7 8l2 2 5-5M8 15h8m-8 3h5'],
['deals','Deal Room','M3 5h7l2 3h9v12H3zM7 12h10m-10 4h6'],
['proof','Real duplexes','M3 3h18v18H3zM7 8h10M7 12h10M7 16h6'],
['landlord','Landlord','M3 11 12 3l9 8M5 10v11h14V10m-10 11v-7h6v7'],
['buy','Buy vs. Rent','M4 7h16l-4-4m4 14H4l4 4M4 7v4m16 6v-4'],
['property','Property Analyzer','M13 3H5v18h7m0-18v6h6l-6-6M8 13h2M8 17h2M19 19l3 3M20 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0'],
['building','3D Explorer','M12 2 2 7v10l10 5 10-5V7L12 2M2 7l10 5 10-5M12 12v10M2 12l10 5 10-5'],
['report','Investment Report','M6 3h12v18H6zM9 7h6m-6 4h6m-6 4h3'],
['backtest','Backtesting','M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-2v6l4 3','Research'],
['risk','Forecasts & Risk','M3 19h18M4 16l5-7 4 5 6-11M4 12l6-8 5 4'],
['clusters','Market Clusters','M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M15 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 9l3 6m4 0 3-4M9 6l6 1'],
['lab','Model Lab','M8 3h8m-6 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10'],
['score','Prediction record','M3 3v18h18M7 16l4-6 4 3 5-8'],
['validation','Validation','M12 3 4 6v6q0 5 8 9 8-4 8-9V6zM8 12l3 3 5-6'],
['data','Data Library','M3 6C3 1 21 1 21 6S3 11 3 6v12c0 4 18 4 18 0V6M3 12c0 4 18 4 18 0','Reference'],
['methods','Methodology','M12 5q-4-3-10-1v15q6-2 10 1 4-3 10-1V4q-6-2-10 1v15']
];
const repo='https://github.com/Kejjeh/real-estate-intelligence/blob/main/';
const $=id=>document.getElementById(id), icon=d=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const integer=x=>Math.round(Math.abs(x)).toLocaleString('en-US'),money=x=>x==null?'—':(x<-.5?'−':'')+'$'+integer(x),pct=(x,d=2)=>x==null?'—':x.toFixed(d)+'%',moneySign=x=>(x>=.5?'+':'')+money(x),cash=x=>`<b class="${x<0?'neg':'pos'}">${moneySign(x)}</b>`;
const kpi=(k,v,n='')=>`<div class="kpi"><small>${k}</small><strong>${v}</strong><div class="small muted">${n}</div></div>`,item=(k,v)=>`<div class="between line"><span>${k}</span><b>${v}</b></div>`;
const badge=s=>`<span class="signal ${s}">${s}</span>`,cityButton=c=>`<button class="flat" data-city="${c.id}">${c.n}</button>`,jump=(t,label,cl='flat')=>`<button class="${cl}" data-go="${t}">${label}</button>`;
const med=arr=>{let a=arr.filter(Number.isFinite).sort((a,b)=>a-b);return (a[(a.length-1)>>1]+a[a.length>>1])/2};
const tier=(id)=>Coverage.metros.find(m=>m.rank===Number(id));
let pendingReview=null;
const wide=tab=>['rents','diligence','move','areas','all','districts','map','scenarios','pricing','score','ballot'].includes(tab);
const tenant=(c,inv)=>1200*c.r*(1+Number(inv))/c.p;
const rows=inv=>Markets.map(c=>({...c,...c.cases[+inv],...Paths[c.id][+inv]})).sort((a,b)=>a.rank-b.rank);
const current=id=>Markets.find(c=>c.id===Number(id)), root=$('content');
const note=(file,title)=>`<a href="${repo+file}" target="_blank" rel="noopener">${title} ↗</a>`;
const widths=(z,m)=>Math.max(0,Math.min(100,100*z/m));
const year=y=>y??'—', mode=i=>i?'Pure rental':'Owner-occupied';
const study=inv=>inv?'25% down · 7.98% investor rate':'3.5% down · 7.23% FHA scenario';
function overview(el,{city,inv}){
 const a=rows(inv),g=a.filter(c=>c.sig==='Green'),y=a.filter(c=>c.sig==='Amber'),red=a.length-g.length-y.length,lead=g[0],strong=g.slice().sort((a,b)=>b.stress-a.stress)[0],selected=city.cases[+inv];
 const moneyRank=(c)=>`<tr><td><span class="rank">${c.rank}</span> ${cityButton(c)}</td><td>${pct(tenant(c,inv))}</td><td>${cash(c.gap)}</td><td>${cash(c.stress)}</td><td>${pct(c.beRate)}</td></tr>`;
 const recent=Coverage.metros.filter(c=>c.hpiYoY!==null),freq=recent.filter(c=>c.hpiYoY<0).length;
 const rehab=g.filter(c=>c.stress+c.shocks[1]>=0);
 el.innerHTML=`<div class="stack">
 <section class="showcase">
 <div class="show-copy"><div class="eyebrow">The Duplex Draft &nbsp; / &nbsp; Two players</div>
 <h2>Two friends.<br>One building.</h2>
 <p>Detroit or Pittsburgh? Each of you picks a city. Open the leases, read the inspection and find out who still beats the stock market.</p>
 <div class="row"><a class="cta" href="#draft/14/rental">Play the matchup <span>↗</span></a>${jump('replay','Rewind time  →','replay-link')}</div></div>
 <a class="hero-house" href="#building/${city.id}/${inv?'rental':'owner'}" aria-label="Explore the illustrative 3D duplex">${Building.scene(2,34,.68,-1,true)}
 <span>Explore in 3D ↗</span></a>
 </section>
 <div class="tour"><b>60-second tour</b><a href="#draft/14/rental/28">01 &nbsp; Pick a city</a><a href="#proof/14/rental">02 &nbsp; Test real rents</a><a href="#ballot/14/rental">03 &nbsp; Vote separately</a><a href="#score/14/rental">04 &nbsp; Check the model</a></div>
 <section class="panel stack"><div class="between"><h2>Before you make an offer</h2><a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/rents.md">Evidence guide</a></div>
 <div class="notice"><b>Research only.</b> A favorable metro result can still require monthly cash from both owners. Check the recent price window, the stress case and a forced early sale before treating any screen as a lead. <a href="#proof/28/owner">See the five-market audit →</a> · <a href="#acquire/54/owner/watch">Open Duplex watch →</a></div>
 <div class="rt-grid">${[['rents','Check rents','Survey margins and signed leases'],['areas','Compare sales','Nearby transfers and error checks'],['diligence','Test the building','Bids, carrying costs and financing'],['move','Compare daily life','Two independent priority lists']].map(([k,v,n],i)=>'<a href="'+hash(k)+'"><small>0'+(i+1)+'</small><b>'+v+'</b><small>'+n+'</small></a>').join('')}</div>
 <small>Market screens rely on historical estimates. Verify each property with independent documents, a lender and an inspection. A positive model gap can coexist with a monthly cash shortfall.</small></section>
 <div class="quick-flow">${[['analyst','Ask a question','Compare 53 markets'],['deals','Review deals','Screen and vote'],['partners','Plan together','Test a partner exit'],['report','Write a report','Download a PDF']].map(([t,a,b])=>`<button data-go="${t}">${icon(tabs.find(q=>q[0]===t)[2])}<span>${a}<small>${b}</small></span></button>`).join('')}</div>
 <section class="spotlight"><div><div class="eyebrow">${mode(inv)} duplex · 10 years</div>
 <h2>${g.length} of ${a.length} markets earn a green signal</h2><p>${lead.n.split(',')[0]} has the largest cushion relative to price. ${lead.id===strong.id?'It also leads':strong.n.split(',')[0]+' leads'} in dollars, at <b>${money(strong.stress)}</b> per owner after stress.</p>
 ${jump('cities','Explore rankings  →','cta')}</div>${MapView.mini(inv)}</section>
 <div class="grid4">${kpi('30-year fixed benchmark','7.23%','Freddie Mac · Dec 10, 2026')}${kpi('Median metro price growth',pct(med(recent.map(c=>c.hpiYoY))),`${freq} of ${recent.length} fell · year to Q3`)}${kpi('Median tenant yield',pct(med(a.map(c=>tenant(c,inv)))),inv?'Both units leased · 53 metros':'One unit leased · 53 metros')}${kpi('Median vacancy',pct(med(Coverage.metros.map(c=>c.vac)),1),'75 metros · Q1–Q3 2026')}</div>
 <div class="split"><section class="panel stack"><div class="between"><h2>Leading markets</h2>${jump('cities','All 53 →')}</div>
 <div class="table-wrap list"><table><thead><tr><th>Market</th><th>Tenant yield</th><th>Base gap</th><th>Stressed</th><th>Max rate</th></tr></thead><tbody>${g.slice(0,5).map(moneyRank).join('')}</tbody></table></div>
 <div class="small muted">Ranked by signal, then stressed advantage per dollar of price. Gaps compare net wealth with renting and investing at 8% a year. ${study(inv)}.</div></section>
 <section class="panel"><div class="between"><h2>Signal breakdown</h2><span class="tag">Judgment</span></div>
 <div class="scale" style="margin:20px 0 12px">${[[g.length,'#149675'],[y.length,'#e3a131'],[red,'#cf5964']].map(([n,color])=>`<i style="flex:${n};background:${color}"></i>`).join('')}</div>
 ${item(badge('Green')+'  Clears both tests',g.length)}${item(badge('Amber')+'  Limited cushion',y.length)}${item(badge('Red')+'  Shortfall or loan cap',red)}
 <p class="small muted" style="margin-top:15px">Add a $25,000 initial repair to the stressed case and ${rehab.length} remain above parity${rehab.length?' — '+rehab.map(c=>c.n.split(',')[0]).join(', '):''}. ${jump('methods','See rules →')}</p></section></div>
 <section class="grid2"><div class="panel stack"><div class="between"><h2>${city.n}</h2><div class="row">${Evidence.badge(city)}${badge(selected.sig)}</div></div><div>${item('Modeled building price',money(city.p))}${item('Rent per unit / month',money(city.r))}${item('Ten-year gap per owner',cash(selected.gap))}${item('Parity offer',money(selected.offer))}</div>
 <div class="row">${jump('compare','Compare strategies','primary')}${jump('landlord','Edit deal')}${jump('backtest','Study past purchases','btn')}</div></div>
 <div class="panel stack"><h2>What the evidence covers</h2>
 <p>Coverage extends to 387 metro areas. All have Census-based break-even estimates. The 53 duplex studies also have sale prices and reconstructed investment histories. The latest mortgage benchmark is 1.08 points above the end of 2025.</p><p>Prices pool sales of two- to four-unit buildings. The model treats each as a duplex and discounts typical metro rent by 10%. Verify each unit’s lease and condition locally.</p>
 <div class="row">${jump('all','All 387 metros →')}${jump('districts','Local evidence →')}${jump('data','Inspect sources →')}</div></div></section>
 </div>`;
}
function sorting(data,cols,order){
 const list=data.slice();
 list.sort((a,b)=>{
  for(let [key,dir] of order){
    let col=cols.find(k=>k[0]===key),u=col[2](a),v=col[2](b);
    if(u==null||v==null){if(u==null&&v==null)continue;return u==null?1:-1}
    const q=typeof u==='number'?u-v:String(u).localeCompare(String(v)); if(q)return q*dir;
  }return a.rank-b.rank;
 });return list
}
function drawTable(box,list,cols,order,click){
 box.innerHTML=`<table><thead><tr>${cols.map(([key,title])=>{
 const i=order.findIndex(s=>s[0]===key);
 return `<th><button class="flat" data-sort="${key}">${title}${i===-1?'':(order[i][1]>0?' ↑':' ↓')+(order.length>1?i+1:'')}</button></th>`}).join('')}</tr></thead><tbody>${list.map(c=>`<tr class="${c.id===state.id?'focus':''}">${cols.map(([,label,val,fmt])=>`<td>${fmt?fmt(val(c),c):val(c)??'—'}</td>`).join('')}</tr>`).join('')}</tbody></table>${list.length?'':'<p style="padding:20px">No matches. Clear a filter to see other markets.</p>'}`;
 box.querySelectorAll('[data-sort]').forEach(b=>b.onclick=e=>{
 const key=b.dataset.sort,old=order.find(s=>s[0]===key),dir=old?-old[1]:1;
 const fresh=e.shiftKey?order.filter(s=>s!==old):[];
 order.splice(0,order.length,...fresh,[key,dir]);click();
 box.querySelector(`[data-sort="${key}"]`)?.focus({preventScroll:true})
 })
}
function controls(){return `<div class="row"><button data-export="csv">CSV ↓</button><button data-export="xlsx">Excel ↓</button></div>`}
function exportsFor(el,name,cols,rows){
 el.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>{
 const data=[cols.map(c=>c[1]),...rows().map(r=>cols.map(c=>c[2](r)??''))];
 Exports.save(name,data,b.dataset.export==='xlsx')})
}


const filters={q:'',signal:'',scope:'',sales:false,grade:'',order:[['rank',1]]};
const locName=c=>LabData.names[LabData.groups[c.n]];
const marketMeta=c=>Coverage.metros.find(m=>m.id===c.cbsa);
const flags=c=>[c.thin?'Thin sales':'',c.limit?'Loan ceiling':'',c.v>=8?'Vacancy ≥8%':'',c.t*(state.inv?1.15:1)>=1.4?'Tax ≥1.4%':'',c.ins*(state.inv?1.25:1)/c.p>=.012?'Premium ≥1.2%':'',marketMeta(c).quality!=='MSA'?'Division HPI':''].filter(Boolean);
const historyWin=c=>100*c.wins/16;
const shockTests=['a 10% cut to rent','$25,000 of immediate work','1% annual appreciation','a 10% fund return','a mortgage rate one point higher','a 25% insurance increase','two extra vacancy points'];
function explainCity(c,inv){
 const [a,b]=c.cases,lead=a.gap-b.gap,low=Math.min(...c.shocks),shock=shockTests[c.shocks.indexOf(low)];
 const difference=lead===0?'Both strategies tie at year ten.':(lead>0?'Sharing a unit':'Renting both units')+' leads by '+money(Math.abs(lead))+' per owner after ten years.';
 const input=MetroContext.rows[c.cbsa],quart=Districts.rows[c.cbsa].q;
 const cap=c.limit?'The assumed loan exceeds the national ceiling. ':c.thin?'Fewer than 15 sales make this price particularly uncertain. ':'';
 const takeaway=c.beRent==null?'':c.beRent<=c.r?'The model can absorb about '+money(c.r-c.beRent)+' less monthly rent per unit before the ten-year advantage disappears.':'This price needs about '+money(c.beRent-c.r)+' more rent per unit each month to reach parity.';
 return `<div class="grid2"><div><h3>What drives the decision?</h3><p>${cap}${difference} ${takeaway}</p>
 <p class="small muted">Of seven individual tests, ${shock} cuts the ${inv?'rental':'live-in'} result most, by ${money(Math.abs(low))} each. ${c.note||''}</p></div>
 <div><h3>How local is this rent?</h3><p>${integer(input.duplex)} housing units were in two-unit buildings. The middle half of qualifying tract medians ranged from ${money(quart[2])} to ${money(quart[4])} per month.</p>
 <p class="small muted">ACS 2020–24 · ${integer(quart[1])} qualifying tracts · two-bedroom gross rent including utilities. The investment model separately estimates ${money(c.r)} per unit using a later metro rent index.</p></div></div>`
}
function localDue(c,inv){
 const [authority,url,prompt]=LocalChecks[c.id],esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const x=Finance.defaults(c,inv);
 return `<p>${esc(prompt)} <a data-local-law href="${esc(url)}" target="_blank" rel="noopener">${esc(authority)} ↗</a></p>
 <p class="small muted">Check the property’s jurisdiction. City rules may cover only part of this metro.</p>
 <p><b>Tax estimate</b> · ${pct(x.t)} of value, or ${money(x.t*x.p/100)} in year one. Verify the post-sale assessment, special levies and any occupancy exemption.</p>
 <p><b>Insurance estimate</b> · ${money(x.ins)} in year one. Get an address-specific quote including the rental use, replacement limit and exclusions.</p>
 <p class="small muted">Pure rental raises the owner tax and insurance proxies by 15% and 25%, respectively. ${note('docs/checks.md','Local source register')}</p>`
}
function cities(el,ctx){
 const {city,inv}=ctx,a=rows(inv),c=a.find(d=>d.id===city.id);
 for(const m of a){
  const x=Finance.defaults(m,inv),d=Finance.run(x);
  m.ledger=d;m.cross=d.years.find(t=>t.gap>=0)?.year??null;
  m.grade=Evidence.get(m).grade;
  m.backed=Evidence.adjust(m,m)
 }
 const priority=a.slice().sort((a,b)=>['Green','Amber','Red'].indexOf(a.sig)-['Green','Amber','Red'].indexOf(b.sig)||b.backed-a.backed||a.rank-b.rank);
 priority.forEach((m,i)=>m.evidenceRank=i+1);
 const d=c.ledger, round=v=>v==null?null:Math.round(v*100)/100;
 const cols=[
 ['n','Market',c=>c.n,(_,c)=>`<span class="rank">${filters.order[0][0]==='eRank'?c.evidenceRank:c.rank}</span>${cityButton(c)}`],
 ['rank','Base rank',c=>c.rank],['sig','Signal',c=>c.sig,badge],['grade','Evidence',m=>m.grade,(_,m)=>Evidence.badge(m)],['yield','Tenant yield %',m=>round(m.ledger.tenantYield),x=>pct(x)],
 ['entryCash','Upfront each $',m=>Math.round(m.ledger.cash),money],['netCash','Monthly cash $',m=>Math.round(m.ledger.cashFlow),cash],['saved','Rent saved $',m=>Math.round(m.ledger.savedEach),money],['monthly','Monthly edge $',m=>m.first,cash],
 ['gap','Base gap $',c=>c.gap,cash],['stress','Stress gap $',c=>c.stress,cash],['wins','Past wins %',historyWin,(x,c)=>`<span title="${c.wins} wins in 16 holds">${pct(x,1)}</span>`],
 ['strict','Stricter screen',c=>c.strict?'Pass':'—'],['p10','Sim. P10 $',c=>c.p10,cash],['tail','Worst 5% mean $',c=>c.tail,cash],['median','Past median $',c=>c.mid,cash],['rate','Parity rate %',c=>c.beRate,x=>pct(x)],['required','Parity tenant yield %',c=>c.beYield==null?null:round(c.beYield*(inv?1:.5)),x=>pct(x)],['fullReq','Parity full yield %',c=>c.beYield,x=>pct(x)],
 ['base','Base year',c=>c.when[0]],['bull','Bull year',c=>c.when[1]],['bear','Bear year',c=>c.when[2]],
 ['price','Price $',c=>c.p,money],['r','Unit rent $',c=>c.r,money],['offer','Parity price $',c=>c.offer,money],
 ['effective','Effective yield %',m=>round(m.ledger.effectiveYield),x=>pct(x)],['potential','Full potential %',m=>m.yield,x=>pct(x)],['noi','Building NOI $',m=>Math.round(m.ledger.noi),money],['coc','Cash-on-cash %',m=>round(m.ledger.coc),x=>pct(x)],['cross','First parity year',m=>m.cross],['eRank','Evidence rank',m=>m.evidenceRank],['score','Stress / price %',c=>c.score,x=>pct(x)],['vac','Vacancy %',c=>c.v,x=>pct(x)],['tax','Modeled tax %',c=>round(c.t*(inv?1.15:1)),x=>pct(x)],['ins','Modeled premium $',c=>Math.round(c.ins*(inv?1.25:1)),money],
 ['authority','Local authority',m=>LocalChecks[m.id][0]],['sourceLink','Official guidance',m=>LocalChecks[m.id][1],(url,m)=>`<a href="${url}" target="_blank" rel="noopener">Check rules ↗</a>`],['diligence','Local check',m=>LocalChecks[m.id][2]],['flags','Review flags',c=>flags(c).join(' · ')||'Standard checks'],['count','Sales',c=>c.sample.replace('<','Under ')],['cluster','HPI cluster',locName],['hist','Past rank by median',c=>c.histRank],
 ['reno','Past + work $',c=>c.rehab,cash],['lower','Past low rent $',c=>c.lower,cash],['alt','Past alt anchor $',c=>c.alt,cash],['legacy','Legacy base $',c=>c.legacy,cash],['oldRank','Legacy rank',c=>c.oldRank],['reserve','Sim. P95 reserve $',c=>c.reserve,money],['p50','Sim. median $',c=>c.p50,cash],['p90','Sim. P90 $',c=>c.p90,cash],['strategy','Strategy',()=>mode(inv)],['cbsa','CBSA',c=>c.cbsa]
 ];
 el.innerHTML=`<div class="stack">
 <section class="panel stack"><div class="between"><div class="row"><h2>Duplex rankings</h2>${jump('all','All 387 metros →')}${jump('compare','Compare strategies →')}</div>${controls()}</div>
 <p class="small muted">Two equal partners · ${study(inv)} · ten years · self-managed. Positive gaps favor buying over renting and investing. Signals and timing are judgment. ${jump('methods','Assumptions →')}</p>
 <div class="row"><label>Find a metro<input id="filter" type="search" placeholder="City or state"></label><label>Signal<select id="signal"><option value="">All signals</option><option>Green</option><option>Amber</option><option>Red</option></select></label>
 <label>Screen<select id="scope"><option value="">All markets</option><option value="strict">Stricter screen</option><option value="named">12 cities of interest</option><option value="work">Stress + $25k repairs ≥ 0</option><option value="edge">Positive monthly edge</option><option value="trend">Same HPI cluster</option></select></label>
 <label>Evidence<select id="grade"><option value="">All grades</option><option>A</option><option>B</option><option>C</option><option>D</option></select></label>
 <label><input id="liquid" type="checkbox">15+ reported sales</label><button class="flat" id="reset">Reset</button></div>
 <div class="row"><button id="standardOrder">Original rank</button><button id="evidenceOrder">Best evidence-backed opportunities</button><span class="small muted" id="orderNote"></span></div>
 <div class="between small muted"><span id="count" role="status"></span><span>Sort by heading · Shift adds a column · scroll for thresholds and years →</span></div>
 <div id="rankings" class="table-wrap list" style="max-height:430px" tabindex="0" aria-label="Market results"></div>
 <div class="small muted">Tenant yield counts ${inv?'two leased units':'one leased unit'} before vacancy and costs. Monthly cash and rent saved are per owner, averaged over year one. Add them for monthly edge. Evidence grades reflect data quality within this study. ${note('docs/evidence.md','Grade rules')}</div><div class="small muted">Past wins and medians span 16 overlapping 2000–15 purchases, each held ten years. Base, bull and bear years mark the first green purchase under each rate path. A dash means none through 2036, or no break-even rate within 0–40%.</div></section>
 <section class="panel stack" id="profile"><div class="between"><div class="row"><h2>${c.n}</h2>${badge(c.sig)}${Evidence.badge(c)}<span class="tag">#${c.rank} of 53</span></div><div class="row">${jump('compare','Compare four strategies','primary')}${jump('districts','Within this metro','btn')}${jump('landlord','Edit assumptions','btn')}${jump('risk','Test risks','btn')}</div></div>
 ${explainCity(c,inv)}
 <div class="grid4">${kpi('Modeled price',money(c.p),`${c.sample.replace('<','Under ')} reported sales · pooled 2–4`)}${kpi('Monthly unit rent',money(c.r),`${pct(d.tenantYield)} tenant yield · ${pct(c.yield)} full potential`)}${kpi('Ten-year advantage',cash(c.gap),`${moneySign(c.first)} monthly · year one`)}${kpi('Stressed advantage',cash(c.stress),`${pct(c.score)} of full price`)}</div>
 <div class="grid4">${kpi('Upfront each',money(d.cash),'Down payment and closing costs')}${kpi('Monthly cash each',cash(d.cashFlow),'After expenses and financing')}${kpi('Rent saved each',money(d.savedEach),'Monthly housing benefit')}${kpi('Monthly edge each',cash(d.first),'Cash plus rent saved · year one')}</div>
 <div class="grid2"><div>${item('Building NOI · year one',money(d.noi))}${item('Tenant yield after vacancy',pct(d.effectiveYield))}</div><div>${item('Cash-on-cash · excludes rent saved',pct(d.coc))}${item('First break-even sale',c.cross?'Year '+c.cross:'Beyond 10 years')}</div></div>
 ${Evidence.panel(c)}
 <details><summary>Stricter screen · ${c.strict?"Pass":"Falls short"} · 10th percentile ${moneySign(c.p10)} per owner</summary><p>From 10,000 paths, the median gap is ${moneySign(c.p50)}. The worst 5% average ${moneySign(c.tail)}. These are simulated outcomes under chosen assumptions.</p><p>Require green, at least 12 past wins, positive historical medians for each alternate price, rent and repair test, a nonnegative first-year edge and positive simulated 10th percentile. This extra screen is a judgment. ${note("docs/results.md","Compare results")}</p></details>
 <div class="grid2"><div><h3>What would make the deal work?</h3>
 ${item('Maximum purchase price',money(c.offer))}${item('Mortgage rate at parity',pct(c.beRate))}${item('Tenant yield at parity',pct(c.beYield==null?null:c.beYield*(inv?1:.5)))}${item('Full yield at parity',pct(c.beYield))}${item('Monthly unit rent at parity',money(c.beRent))}${item('First green · base / bull / bear',c.when.map(year).join(' / '))}</div>
 <div><h3>How robust was the historical result?</h3>
 ${item(`${c.wins} of 16 wins · median gap`,cash(c.mid))}${item('Rebuilt from current price',cash(c.alt))}${item('Rent at 75% of typical',cash(c.lower))}${item('Extra $25,000 at closing',cash(c.rehab))}${item('Original forward gap · rank '+c.oldRank,cash(c.legacy))}</div></div>
 <p class="small muted">Break-evens change one input at a time. The maximum price holds common expenses at the original dollar amount. Historical sensitivities are separate runs. The current screen uses rounded model inputs.</p>
 <div class="grid2"><div><h3>Local checks</h3><div class="row" style="margin-bottom:12px">${(flags(c).length?flags(c):['Standard checks']).map(t=>`<span class="tag">${t}</span>`).join('')}</div>
 ${localDue(c,inv)}</div>
 <div><h3>Change to ten-year gap per owner</h3>${['10% lower rent','$25,000 repair at purchase','1% appreciation','10% fund return','One point higher note','25% higher premium','Two points more vacancy'].map((t,i)=>`<div class="line"><div class="between small"><span>${t}</span>${cash(c.shocks[i])}</div><div class="track" style="height:4px;margin-top:5px"><i style="background:var(--bad);width:${widths(Math.abs(c.shocks[i]),Math.max(...c.shocks.map(Math.abs)))}%"></i></div></div>`).join('')}</div></div>
 <div class="between small muted"><span>${marketMeta(c).quality} · ${marketMeta(c).fh} · ${locName(c)}</span>${jump('backtest','See every cohort →')}</div>
 </section></div>`;
 const update=()=>{
  let list=a.filter(d=>(!filters.grade||filters.grade===d.grade)&&d.n.toLowerCase().includes(filters.q.trim().toLowerCase())&&(!filters.sales||!d.thin)&&(!filters.signal||d.sig===filters.signal)&&
  (!filters.scope||({strict:d.strict,named:d.named,work:d.stress+d.shocks[1]>=0,edge:d.first>=0,trend:locName(d)===locName(c)})[filters.scope]));
  const key=filters.order[0][0],asc=filters.order[0][1]===1;
  $('evidenceOrder').setAttribute('aria-pressed',String(key==='eRank'&&asc));$('standardOrder').setAttribute('aria-pressed',String(key==='rank'&&asc));
  $('orderNote').textContent=key==='eRank'?'Evidence rank keeps signal groups and deducts 0 / 5 / 10 / 15 points from stress per price for grades A / B / C / D. Original ranks and dollars stay fixed.':'Rank is the original financial ordering. Grade A has the strongest evidence in this study.';
  result=sorting(list,cols,filters.order);$('count').textContent=`${result.length} of 53 · select a city for its profile`;
  drawTable($('rankings'),result,cols,filters.order,update)
 };
 let result;
 for(let [id,key] of [['filter','q'],['signal','signal'],['scope','scope'],['liquid','sales'],['grade','grade']]){
  const el=$(id),val=id==='liquid'?'checked':'value';el[val]=filters[key];el.oninput=()=>{filters[key]=el[val];update()}
 }
 $('evidenceOrder').onclick=()=>{filters.order=[['eRank',1]];update()};
 $('standardOrder').onclick=()=>{filters.order=[['rank',1]];update()};
 $('reset').onclick=()=>{Object.assign(filters,{q:'',signal:'',scope:'',sales:false,grade:'',order:[['rank',1]]});cities(el,ctx)};
 update();exportsFor(el,'duplex-'+(inv?'rental':'owner'),cols,()=>result)
}
function library(el,ctx){
 const markets=Coverage.metros;
 el.innerHTML=`<div class="stack"><div class="grid4">${kpi('Metro profiles',markets.length,'2025 Census vintage')}${kpi('FHFA price series',markets.filter(c=>c.hid).length,'13 division proxies')}${kpi('Vacancy observations',markets.filter(c=>c.vac!=null).length,'Metro means · 2026 Q1–Q3')}${kpi('Financial studies',Markets.length,'Two strategies each')}</div>
 <section class="panel stack"><div class="between"><h2>Geographic crosswalk</h2>${controls()}</div>
 <p class="muted">All 50 states and DC. Growth rates use nominal FHFA all-transactions indexes. Each percentage compares a metro or its named division with itself. Population change covers five years in total. Price growth over five years is annualized.</p>
 <div class="row"><label>Search names or CBSA codes<input type="search" id="area" placeholder="City, state or code"></label><label>Coverage<select id="subset"><option value="all">All metros</option><option value="study">53 studies</option><option value="large">Largest 100</option><option value="mid">250,000+ residents</option><option value="div">Division proxies</option><option value="missing">Missing HPI or vacancy</option></select></label><span class="muted" id="total"></span></div>
 <div tabindex="0" id="geo" class="table-wrap list" style="max-height:420px" aria-label="Metro crosswalk"></div>
 <div class="small muted">A dash marks missing data. CBSA identifies the metro. HPI ID identifies the price geography. The financial screen uses its own historical vacancy proxy, which may differ from this survey mean. Verified snapshot ${Coverage.asOf}.</div>
 <div class="row">${Coverage.sources.map(s=>`<a href="${s.url}" target="_blank" rel="noopener">${s.name} ↗</a>`).join(' · ')}</div></section>
 <div id="registry"></div><div class="panel row">${note('DATA_SOURCES.md','Data dictionary')}${note('docs/warehouse.md','Warehouse & release checks')}${note('docs/audit.md','Historical audit')}</div></div>`;
 const cols=[['n','Metro',m=>m.n,(v,m)=>current(m.rank)?cityButton(current(m.rank)):`<a href="#all/${m.rank}/${ctx.inv?'rental':'owner'}">${v}</a>`],['id','CBSA',m=>m.id],['pop','Population',m=>m.pop,integer],['pop5','5y pop. %',m=>m.pop5,x=>pct(x)],['hpi','1y HPI %',m=>m.hpiYoY,x=>pct(x)],['hpi5','5y HPI % / yr',m=>m.hpi5,x=>pct(x)],['vac','Vacancy %',m=>m.vac,x=>pct(x)],['type','Price scope',m=>m.quality],['hid','HPI ID',m=>m.hid],['name','Price series',m=>m.fh],['census','Census label',m=>m.full],['rank','Size rank',m=>m.rank],['sample','Quarters',m=>m.vacN],['study','Study',m=>current(m.rank)?'Yes':'No']];
 let out,order=[['pop',-1]];
 function display(){
  const q=$('area').value.trim().toLowerCase(),key=$('subset').value;
  const list=markets.filter(m=>(m.full+m.n+m.id).toLowerCase().includes(q)&&({all:true,study:current(m.rank),large:m.rank<=100,mid:m.pop>=250000,div:m.quality==='Division proxy',missing:m.vac==null||!m.hid})[key]);
  out=sorting(list,cols,order);$('total').textContent=out.length+' metros';drawTable($('geo'),out,cols,order,display)
 }
 $('area').oninput=$('subset').onchange=display;display();exportsFor(el,'metro-crosswalk',cols,()=>out);Registry.render($('registry'),ctx)
}


function methodology(el,ctx){
 const a=rows(ctx.inv);
 el.innerHTML=`<div class="stack compact">
 <section class="panel stack"><h2>Read an investment result</h2><p>The unit of comparison is one equal owner. A green market can still contain a poor deal. Loan qualification, actual leases, property condition and resale value determine what a specific building can support.</p>
 <div class="grid2"><div><h3>Ten-year advantage</h3><p>At purchase, the renter invests the buyer’s cash due at closing. At each month-end, whoever spent less on equivalent housing invests that difference. A rental-only investor pays the same outside rent on both paths, so it cancels.</p>
 <div class="notice">Per-owner gap = (sale price × 94% − debt + buyer fund − renter fund) ÷ 2</div><p class="small muted">The default holds a duplex for ten years and charges 3% at closing. The calculator lets you change each of these terms.</p></div>
 <div><h3>Which rent counts?</h3><p>Tenant gross yield counts scheduled rent from leased units. Full potential yield counts every unit at market rent. Effective yield allows for vacancy and unpaid rent. NOI uses collected tenant rent. The owner’s saved rent is a separate housing benefit.</p>
 <div class="notice">Tenant gross yield = monthly rent × leased units × 12 ÷ building price</div>
 <p class="small muted">Parity means the ending gap reaches zero. Each threshold varies one input at a time.</p></div></div>
 <div class="row">${jump('landlord','Change financial inputs','primary')}${note('docs/finance.md','Cash flows, IRR and taxes')}${note('docs/property.md','Property underwriting')}</div></section>
 <section class="panel"><h2>How cities are ranked</h2><p>The 53 investment studies include a separate A–D judgment of evidence strength. The optional ranking deducts points from stressed advantage per price within each signal group. The 387-metro screen estimates a price ceiling using Census rents and separate cost assumptions.</p><div class="row">${note('docs/evidence.md','Grades')}${note('docs/compare.md','Four strategies')}${note('docs/atlasstudy.md','Metro screen')}${note('docs/districts.md','Local evidence')}</div>
 <p>${badge('Green')} Each owner is ahead by at least 5% of the entire price, the stress gap stays nonnegative and the price sample reports at least 15 sales.</p>
 <p>${badge('Amber')} The base gap is at least −5% of price but one or more green requirements fail.</p><p>${badge('Red')} The base gap is worse or the initial FHA principal exceeds the benchmark’s $1,599,375 national ceiling. Local limits and loan eligibility can be more restrictive.</p>
 <p>Rank within each color by stressed dollars per owner divided by full price, then historical wins. Flags highlight issues for review. No demographic traits or machine learning predictions enter the score.</p>
 <p><b>Combined stress</b> reduces both rents by 10%, raises vacancy by two points, premiums by 25%, maintenance from 1.5% to 2% and the annual floor from $3,000 to $4,000. All other terms stay fixed.</p>
 <h3>First qualifying purchase year</h3><p>These are judgment scenarios. Base gets the most weight. Bull and bear illustrate alternatives without assigned odds. Rates move linearly from 7.23% in 2026 to 5.75%, 4.50% or 8% in 2030, then stay there through 2036. Add 0.75 points for investors. Each year before purchase compounds price by 2.5%, rent by 3.5%, repair floor by 3% and insurance by 4%. Hold taxes as a share of value, vacancy, sales coverage and the ceiling fixed. At each date test a fresh ten-year purchase. The Buy vs. Rent view separately models waiting.</p></section>
 <section class="panel"><h2>Past evidence and forward assumptions</h2><div class="table-wrap"><table><thead><tr><th>Metric</th><th>Original analysis</th><th>Public screen</th></tr></thead><tbody>
 <tr><td>Green signals · ${mode(ctx.inv)}</td><td>${a.filter(c=>c.original==='Green').length}</td><td>${a.filter(c=>c.sig==='Green').length}</td></tr>
 <tr><td>Median projected gap across metros</td><td>${money(med(a.map(c=>c.legacy)))}</td><td>${money(med(a.map(c=>c.gap)))}</td></tr>
 <tr><td>Historical outcomes</td><td>16 cohorts per market</td><td>Preserved · 2000–15 entries</td></tr>
 <tr><td>Forward input precision</td><td>Original model inputs</td><td>$1,000 price · $10 rent · $25 premium</td></tr></tbody></table></div>
 <h3>What was reconstructed?</h3><p>Sale medians pool two to four units. Earlier prices are rebuilt with a broader FHFA index. Rents use 90% of typical metro rent with CPI backcasts. These reconstructions combine later anchors with revised histories, current tax rates and estimated premiums. They cannot identify a property or demonstrate what an investor knew at purchase. Financing availability is hypothetical, especially for early FHA cohorts.</p>
 <p>Historical accounts use total returns with dividends, spread evenly within each year. Ledger results are nominal and before income taxes. Ten-year starts one year apart share nine years of experience. Comparing those win counts as independent trials exaggerates the evidence.</p>
 <p>For a new purchase assume 3% annual appreciation and rent growth, 4% insurance growth and 8% fund returns. The screen assumes no refinance. The historical comparison checks monthly after seven payments for at least a one-point decline. See the full source register for FHA schedules, income, charges and timing.</p>
 <div class="row">${jump('data','Open assumption register →')}${note('docs/audit.md','Independent checks')}${note('docs/results.md','Market results')}</div></section>
 <section class="panel"><h2>Evidence and uncertainty</h2>
 <p>The Model Lab evaluates annual metro price growth on later years and excluded geographies. Models use revised data. Tests on earlier periods are historical reconstructions. The lab reports forecast errors and empirical coverage. The cluster view describes similarities between price histories.</p>
 <p>The risk engine draws 10,000 possible paths under explicit assumptions. Its frequencies reflect the scenario generator. They are separate from both historical win rates and independently calibrated forecasts. No validated ten-year probability is available.</p>
 <div class="row">${note('MODEL_CARDS.md','Model cards')}${note('docs/risk.md','Simulation rules')}${note('docs/warehouse.md','Data releases')}${note('CHANGELOG.md','Change log')}</div>
 <h3>Privacy and sharing</h3><p>View links contain the market, view and strategy. Parcel links include the Census starting tract only. Loading a live map sends the visible tile area to map providers. Address lookups open in ArcGIS. Draft links include both cities and always start at round one. Shortlist invitations add a random code and selected metro IDs. A separate reply code carries votes in plain text. Only send it to your partner. Optional saved inputs use local storage in this browser profile. Other users of the same profile and scripts on the same web origin may have access. Keep sensitive information out of public or shared browsers. Files you download and print can include your own inputs. Issuing a browser print command includes visible columns. Export the table for all fields.</p></section>
 </div>`;
}
let lifetime,studyId=14;
let state={tab:'overview',id:14,inv:false},toastTimer;
function feedback(s){$('status').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('status').textContent='',3600)}
function hash(tab=state.tab,id=state.id,inv=state.inv){return '#'+tab+'/'+id+'/'+(inv?'rental':'owner')+(tab==='acquire'&&id===state.id&&state.acq?'/'+state.acq:tab==='areas'&&state.zone&&tier(id)?.id===state.zone.cbsa?'/'+state.zone.geoid:tab==='proof'&&FieldCases[state.sample]?.[0]===id?'/'+state.sample:tab==='draft'&&current(state.second)&&state.second!==id?'/'+state.second:tab==='ballot'&&state.invite&&inv===state.inv?'/'+state.invite.code:'')}
function closeMenu(){ $('sidebar').classList.remove('open');$('menu').setAttribute('aria-expanded','false') }
function navigate(tab,id=state.id,inv=state.inv,profile=false){
 if(!tier(id)||!tabs.some(t=>t[0]===tab))return;
 if(tab==='compare'&&!current(id))tab='scenarios';
 if(!wide(tab)&&!current(id)){feedback(tier(id).n+' has national coverage only. Returning to '+current(studyId).n+' for this view.');id=studyId}
 const url=hash(tab,id,inv);
 if(location.hash!==url)history.pushState(null,'',url);
 loadRoute(profile)
}
function inventory(target,ctx){
 target.innerHTML='<div class="row bridge"><button id="desk">Screen & compare</button><button id="feed">Milwaukee city offers</button><a class="btn" href="'+hash('acquire',ctx.city.id,ctx.inv)+'">Track acquisitions</a></div><div id="dealbody"></div>';
 const renderSection=pilot=>{ $('desk').className=pilot?'':'primary';$('feed').className=pilot?'primary':'';
 const view=document.createElement('div');$('dealbody').replaceChildren(view);(pilot?PublicOffers:Deals).render(view,ctx)};
 $('feed').onclick=()=>renderSection(true);$('desk').onclick=()=>renderSection(false);renderSection(false)
}
function loadRoute(profile=false){
 const [t,raw,mode,extra]=location.hash.slice(1).split('/');
 if(t==='content'){history.replaceState(null,'',hash());root.focus();return}
 const requested=t==='compare'&&tier(raw)&&!current(raw)?'scenarios':t;
 const def=tabs.find(row=>row[0]===requested)||tabs[0];
 const id=def[0]==='proof'?([28,35,41,51,54].includes(Number(raw))?Number(raw):14):wide(def[0])?(tier(raw)?.rank??state.id):(current(raw)?.id??studyId);
 if(current(id))studyId=id;
 const inv=mode?mode==='rental':state.inv;
 const tab=def[0],comparing=tab==='compare'||tab==='scenarios';state={tab,id,inv};
 if(tab==='draft')state.second=current(extra)?.id!==id&&current(extra)?.id || (id===28?14:28);
 if(tab==='acquire'&&['board','results','feed','watch'].includes(extra))state.acq=extra;
 if(tab==='areas')state.zone=Parcels.zone(tier(id).id,extra);
 if(tab==='proof')state.sample=FieldCases[Number(extra)]?.[0]===id?Number(extra):id===14?FieldCases.findIndex(c=>c[0]===id):-1;
 if(tab==='ballot')state.invite=Ballot.parse(extra);
 $('share').title=tab==='draft'?'Copy both cities and strategy from round one':tab==='ballot'?(state.invite?'Copy invitation without votes':'Copy view only. Lock votes to share a list.'):'Copy market and view link';
 $('share').setAttribute('aria-label',$('share').title);
 if(location.hash!==hash())history.replaceState(null,'',hash());
 closeMenu();setMarkets(tab,id);
 $('compareMode').setAttribute('aria-pressed',String(comparing));
 $('compareMode').title=wide(tab)?'Compare four strategies using a common Census test price':'Compare four strategies using metro sale estimates';
 $('rental').setAttribute('aria-pressed',String(!comparing&&inv));$('owner').setAttribute('aria-pressed',String(!comparing&&!inv));
 $('section').textContent=comparing?'Four strategies / Two owners':tabs.slice(0,tabs.indexOf(def)+1).filter(v=>v[3]).at(-1)[3]+' / '+(inv?'Pure rental':'Owner-occupied');
 $('heading').textContent=def[1];document.title=def[1]+' · Real Estate Intelligence';
 for(let a of $('nav').querySelectorAll('a')){
  if(a.dataset.tab===tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');a.href=hash(a.dataset.tab,wide(a.dataset.tab)?id:studyId)
 }
 lifetime?.abort();lifetime=new AbortController();
 document.body.dataset.view=tab;
 ResearchReview.mount(tab,id,inv);
 const reflect=(id,inv,second)=>{state={...state,id,inv,second};ResearchReview.mount(tab,id,inv);history.replaceState(null,'',hash());$('city').value=id;
 $('rental').setAttribute('aria-pressed',String(inv));$('owner').setAttribute('aria-pressed',String(!inv));
 $('section').textContent='Play together / '+(inv?'Pure rental':'Owner-occupied');
 for(const a of $('nav').querySelectorAll('a'))a.href=hash(a.dataset.tab,id)};
 const chooseCase=sample=>{
   if(state.tab!=='proof'||!FieldCases[sample])return;
   state.id=studyId=FieldCases[sample][0];state.sample=sample;
   history.replaceState(null,'',hash());
   $('city').value=studyId;
   for(const a of $('nav').querySelectorAll('a'))a.href=hash(a.dataset.tab,studyId);
 };
 const locate=geoid=>{
   if(state.tab!=='areas')return;
   state.zone=Parcels.zone(tier(state.id).id,geoid);
   history.replaceState(null,'',hash());
   $('nav').querySelector('[data-tab="areas"]').href=hash();
 };
 const ctx={review:(seed,market=id)=>{pendingReview=seed;navigate('diligence',market,inv)},seed:tab==='diligence'?pendingReview:null,acq:state.acq,selectAcq:k=>{if(state.tab==='acquire'){state.acq=k==='areas'?null:k;history.replaceState(null,'',hash());$('nav').querySelector('[data-tab=acquire]').href=hash()}},zone:state.zone,locate,sample:state.sample,chooseCase,second:state.second,invite:state.invite,city:current(id)||{cbsa:tier(id).id,n:tier(id).n,id},cities:Markets,tab,inv,select:id=>navigate(tab,id),go:navigate,reflect,signal:lifetime.signal};
 const target=document.createElement('div');root.replaceChildren(target);
 pendingReview=null;
 const views={rents:Rents.render,move:Move.render,diligence:Diligence.render,pricing:Research.pricing,score:Research.score,proof:id===54?RochesterStudy.render:state.sample>=0?Research.proof:Shortlist.render,ballot:Ballot.render,overview,cities,compare:Compare.render,scenarios:AtlasStudy.compare,all:AtlasStudy.render,districts:DistrictView.render,analyst:window.Analyst?.render,draft:Draft.render,replay:window.Replay?.render,partners:window.Partners?.render,acquire:Acquire.render,areas:Parcels.render,deals:inventory,building:Building.render,report:Briefing.render,validation:window.Validation?.render,map:MapView.render,landlord:Finance.render,buy:Finance.render,property:Property.render,backtest:Backtest.render,risk:window.Risk?.render,lab:Lab.render,clusters:Lab.render,data:library,methods:methodology};
 if(tab==='lab'||tab==='validation'){
 const tools=document.createElement('div');tools.className='row bridge';tools.innerHTML=jump('lab','Model Lab',tab==='lab'?'primary':'btn')+jump('validation','External validation',tab==='validation'?'primary':'btn')+jump('score','Prediction record','btn')+'<small>Compare results in unseen markets.</small>';root.prepend(tools)}
 if(tab==='areas'||tab==='compare'||(wide(tab)&&!['ballot','score','rents','move','diligence'].includes(tab))){const tools=document.createElement('div');tools.className='row bridge';tools.innerHTML=(current(id)?jump('compare','53 sale studies',tab==='compare'?'primary':'btn'):'')+jump('pricing','Local prices',tab==='pricing'?'primary':'btn')+jump('scenarios','387 scenarios',tab==='scenarios'?'primary':'btn')+jump('map','Metro map',tab==='map'?'primary':'btn')+jump('all','387 price ceilings',tab==='all'?'primary':'btn')+jump('districts','Counties & tracts',tab==='districts'?'primary':'btn')+jump('areas','Parcels',tab==='areas'?'primary':'btn');root.prepend(tools)}
 if(['areas','acquire','rents','move','diligence','property','pricing'].includes(tab)){
 const belt=document.createElement('div');belt.className='row rt-menu';
 belt.innerHTML=[['rents','Local rents'],['areas','Comparable sales'],['diligence','Due diligence'],['move','Relocation'],...(current(id)?[['acquire','Acquisitions']]:[])].map(([k,v])=>'<a class="btn '+(tab===k?'primary':'')+'" href="'+hash(k,id,inv)+'">'+v+'</a>').join('');
 root.insertBefore(belt,target)
 }
 if(tab==='proof'){
  const jump=document.createElement('div');jump.className='notice rt-menu';
  jump.innerHTML='<a href="#acquire/'+id+'/'+(inv?'rental':'owner')+'/watch">Duplex watch →</a> · <b>Property checks</b> · '+[[28,'Pittsburgh'],[41,'Milwaukee'],[35,'Cleveland'],[51,'Buffalo'],[54,'Rochester']].map(([i,n])=>'<a href="#proof/'+i+'/'+(inv?'rental':'owner')+'">'+n+'</a>').join(' · ');root.insertBefore(jump,target)
 }
 views[tab](target,ctx);
 if(!current(id)&&!['areas','score','pricing','ballot','rents','move','diligence'].includes(tab)){
 const tip=document.createElement('div');tip.className='notice localScope';tip.textContent=ctx.city.n+' has a national price screen and Census coverage. Opening a view limited to the 53 investment studies returns to '+current(studyId).n+'.';root.insertBefore(tip,target)
 }
 if(profile&&$('profile')){ $('profile').style.scrollMarginTop='112px';$('profile').scrollIntoView({block:'start'}) }
 else window.scrollTo(0,0);
}
$('nav').innerHTML=tabs.map(([id,title,d,g])=>`${g?`<small>${g}</small>`:''}<a data-tab="${id}" href="#${id}">${icon(d)}${title}</a>`).join('');
function setMarkets(tab,id){
 const full=wide(tab),listKey=tab==='proof'?'pilot':String(full);
 const selector=$('city'),title=full?'Metro area':'Study market';
 selector.previousElementSibling.textContent=title;selector.setAttribute('aria-label',title);
 if(selector.dataset.list!==listKey){
 selector.innerHTML=tab==='proof'?'<option value="14">Detroit, MI</option><option value="28">Pittsburgh, PA</option><option value="35">Cleveland, OH</option><option value="41">Milwaukee, WI</option><option value="51">Buffalo, NY</option><option value="54">Rochester, NY</option>':full?Coverage.metros.slice().sort((a,b)=>a.n.localeCompare(b.n)).map(m=>`<option value="${m.rank}">${m.n}</option>`).join(''):Markets.map(c=>`<option value="${c.id}">${c.n}</option>`).join('');
 selector.dataset.list=listKey
 }
 selector.value=id;
}
$('city').onchange=e=>navigate(state.tab,+e.target.value,state.inv,state.tab==='cities');
function changeMode(inv){
 if(state.tab==='draft'&&Draft.setStrategy(root.firstElementChild,inv))return;
 if(state.tab==='scenarios')return navigate('all',state.id,inv);
 if(state.tab==='compare')return navigate('cities',state.id,inv,true);
 navigate(state.tab,state.id,inv)
}
$('owner').onclick=()=>changeMode(false);
$('rental').onclick=()=>changeMode(true);
$('compareMode').onclick=()=>navigate(wide(state.tab)?'scenarios':'compare');
$('share').innerHTML=icon('M9 15l6-6M8 8l-4 4a5 5 0 0 0 7 7l3-3M16 16l4-4a5 5 0 0 0-7-7l-3 3');
$('share').onclick=async()=>{const url=new URL(location.pathname+hash(),location.origin).href;
 try{await navigator.clipboard.writeText(url);feedback('Link copied. Private inputs stay here.')}catch{window.prompt('Copy this view and market link',url)}};
$('print').innerHTML=icon('M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6zM17 11h1');
$('print').onclick=()=>window.print();
function theme(m){
 document.documentElement.dataset.theme=m;
 $('theme').innerHTML=icon(m==='dark'?'M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2':'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z')
}
try{theme(localStorage.getItem('rei-theme')||'light')}catch{theme('light')}
$('theme').onclick=()=>{const m=document.documentElement.dataset.theme==='light'?'dark':'light';theme(m);try{localStorage.setItem('rei-theme',m)}catch{}};
$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',String($('sidebar').classList.toggle('open')));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
document.addEventListener('click',e=>{
 const b=e.target.closest('#nav [data-tab],button[data-city],button[data-go]');
 if(!e.target.closest('#sidebar,#menu'))closeMenu();
 if(!b||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(b.dataset.city)navigate('cities',+b.dataset.city,state.inv,true);
 else navigate(b.dataset.tab||b.dataset.go)
});
$('jump').onclick=()=>openFinder();
function openFinder(){
 const finder=$('finder'),input=$('findView');
 function matches(){
  const q=input.value.toLowerCase().trim();
  $('options').innerHTML=tabs.filter(row=>row[1].toLowerCase().includes(q)).map(([id,title,d])=>`<button data-route="${id}">${icon(d)}${title}<small>View ↗</small></button>`).join('')+Markets.filter(c=>c.n.toLowerCase().includes(q)&&q).map(c=>`<button data-region="${c.id}">${c.n}<small>Study ↗</small></button>`).join('')+Coverage.metros.filter(m=>q&&!current(m.rank)&&(m.n+m.id).toLowerCase().includes(q)).map(m=>`<button data-outer="${m.rank}">${m.n}<small>Census ↗</small></button>`).join('');
  if(!$('options').children.length)$('options').textContent='No views or markets match.';
 }
 input.value='';input.oninput=matches;matches();finder.showModal();input.focus();
 $('options').onclick=e=>{const b=e.target.closest('button');if(!b)return;finder.close();if(state.tab==='areas'&&(b.dataset.outer||b.dataset.region))navigate('areas',Number(b.dataset.outer||b.dataset.region));else if(b.dataset.outer)navigate('all',Number(b.dataset.outer));else if(b.dataset.region)navigate('cities',Number(b.dataset.region),state.inv,true);else navigate(b.dataset.route,state.id)};
 input.onkeydown=e=>{if(e.key==='Enter')$('options').querySelector('button')?.click()};
}
$('dismiss').onclick=()=>$('finder').close();
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='k'&&(e.metaKey||e.ctrlKey)){e.preventDefault();if(!$('finder').open)openFinder();else $('finder').close()}});
window.addEventListener('hashchange',()=>loadRoute());
loadRoute()

})();

