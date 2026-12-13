(function(global){
'use strict';
const names=['Share one unit','Rent both units','One unit each','Share, then rent'];
const money=n=>(n<-.5?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const diff=n=>(n>=.5?'+':'')+money(n);
const pct=n=>n.toFixed(2)+'%';
const signed=n=>`<b class="${n<-.5?'neg':'pos'}">${diff(n)}</b>`;
const tag=c=>c.census?'<span class="tag">2BR ±'+money(c.moe)+'</span>':global.Evidence?.badge?.(c)||'';
const yr=n=>n?'Year '+n:'Beyond test';
function path(c,i,move,stress){
 const x=global.Finance.defaults(c,i===1);
 if(i===2)x.occupied=2;
 if(i===3)x.convert=move;
 if(stress)Object.assign(x,{r:x.r*.9,v:Math.min(100,x.v+2),ins:x.ins*1.25,repairs:x.repairs+.5,floor:x.floor*4/3});
 const a=global.Finance.run(x),factor=(1+x.stock/100)**(1/12);
 let cost=0;
 const years=a.years.map(y=>{
  const unit=x.r*(1+x.g/100)**(y.year-1);
  const tenants=i===2?0:i===1||i===3&&y.year>move?2:1;
  const extraRent=i===2?unit/x.owners:0;
  for(let m=0;m<12;m++)cost=cost*factor+extraRent;
  const flow=(y.noi-y.debt-y.mip)/12/x.owners,saved=y.saved/12/x.owners;
  return {year:y.year,tenants,rent:unit*tenants,collected:y.income/12,
   saved,monthly:y.flow/12,flow,shared:y.flow/12-extraRent,netHousing:(tenants===2?unit/x.owners:0)-flow,
   noi:y.noi,coc:1200*flow/a.cash,economic:100*y.flow/a.cash,matched:y.gap,common:y.gap-cost,
   scheduleYield:1200*unit*tenants/x.p,effectiveYield:100*y.income/x.p,
   fundGain:a.cash*((1+x.stock/100)**y.year-1),sale:y.sale,stock:y.stock,extra:y.extra,cost};
 });
 return {name:names[i],i,x,cash:a.cash,blocked:i!==1&&!!c.cases[0].limit,years,
  parity:years.find(y=>y.common>=0)?.year||null,likeParity:years.find(y=>y.matched>=0)?.year||null};
}
const memo=new WeakMap();
function model(c,move=2){
 if(c.census&&memo.get(c)?.move===move)return memo.get(c).cases;
 if(!Number.isInteger(move)||move<1||move>9)throw new RangeError('Choose a move year from 1 to 9');
 const cases=names.map((_,i)=>({...path(c,i,move,false),stress:path(c,i,move,true)}));
 if(c.census)memo.set(c,{move,cases});
 return cases;
}
function active(cases,year,stress){
 return cases.map(d=>{
  const selected=stress?d.stress:d;
  return {...selected,current:selected.years[year-1],first:selected.years[0],baseGap:d.years[year-1].common,stressGap:d.stress.years[year-1].common};
 });
}
function winner(paths){
 const ranked=paths.filter(p=>!p.blocked).sort((a,b)=>b.current.common-a.current.common);
 const best=Math.max(0,ranked[0].current.common);
 const leaders=ranked.filter(p=>Math.abs(p.current.common-best)<.005).map(p=>p.name);
 if(best<.005)leaders.push('Rent & invest');
 if(leaders.length===2&&leaders.includes(names[0])&&leaders.includes(names[3]))return 'Share until sale';
 return leaders.join(' / ');
}
function rows(markets,move,year,stress){
 const out=[['Metro','CBSA','Recent sales band','Strategy','Case','Move out after year','Sale year','National loan cap exceeded','Price','Down %','Note %','Vacancy %','Fund %','Cash each','Potential gross yield %','Year 1 scheduled tenant yield %','Year 1 effective tenant yield %','Year 1 scheduled rent / mo','Year 1 expected receipts / mo','Year 1 building NOI','Year 1 property cash flow / mo each','Year 1 avoided rent / mo each','Year 1 matched benefit / mo each','Year 1 shared benefit / mo each','Year 1 housing cost / mo each','Year 1 cash on cash %','Year 1 with rent saved %','First parity vs sharing in 10y','First matched parity in 10y','Year of sale tenant units','Year of sale property cash flow / mo each','Year of sale saved rent / mo each','Growth on initial cash each','Matched gap each','Extra housing cost compounded each','Shared baseline gap each','Base shared gap each','Stress shared gap each']];
 for(const c of markets)for(const p of active(model(c,move),year,stress)){
  const {x,first:f,current:s}=p;
  out.push([c.n,c.cbsa,c.sample,p.name,stress?'Operating stress':'Base',p.i===3?move:'',year,p.blocked?'Yes':'No',x.p,x.down,x.rate,x.v,x.stock,p.cash,2400*x.r/x.p,f.scheduleYield,f.effectiveYield,f.rent,f.collected,f.noi,f.flow,f.saved,f.monthly,f.shared,f.netHousing,f.coc,f.economic,p.parity||'>10',p.likeParity||'>10',s.tenants,s.flow,s.saved,s.fundGain,s.matched,s.cost,s.common,p.baseGap,p.stressGap].map(v=>typeof v==='number'?+v.toFixed(4):v));
 }
 if(markets[0]?.census){
  out[0].push('Rent 90% margin ($)','Monthly utility deduction','Annual property tax %','Insurance per year');
  for(let i=1;i<out.length;i++){
   const c=markets[Math.floor((i-1)/4)],x=Finance.defaults(c,(i-1)%4===1);
   out[i].push(c.moe,c.utilityDeduction,x.t,x.ins*(stress?1.25:1));
  }
  return out
 }
 out[0].push('Evidence grade (judgment)');
 for(let i=1;i<out.length;i++)out[i].push(global.Evidence?.get?.(markets[Math.floor((i-1)/4)])?.grade||'');
 return out;
}
const css=`.cmp .cp-unit{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:10px 0}.cmp .cp-unit span{padding:6px 1px;background:var(--soft);text-align:center;font-size:12px;border-radius:6px}.cmp .cp-unit .cash-unit{background:var(--sel);color:var(--good)}
.cmp .cp-head{background:linear-gradient(115deg,#10393c,#145953);color:white;border-radius:14px;padding:22px 24px}
.cmp .cp-head .eyebrow{color:#91ebcb}.cmp .cp-head h2{font-size:clamp(21px,2.3vw,32px);margin:5px 0}.cmp .cp-head p{color:#dcf3ec;margin:0;max-width:90ch}
.cmp .cp-card{border-top:4px solid var(--line);display:flex;flex-direction:column;gap:4px}
.cmp .cp-card strong{font-size:clamp(18px,1.8vw,27px)}.cmp .cp-card h3{margin:0;font-size:16px}.cmp .cp-card .line{font-size:12px;gap:5px}
.cmp .cp-card .cp-end{margin-top:auto}.cmp .cp-card small{color:var(--muted)}.cmp .cp-card.cp-lead{border-color:var(--accent)}
.cmp .cp-knobs{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:16px;align-items:center}.cmp input[type=range]{padding:0;width:100%;accent-color:var(--accent);cursor:pointer}
.cmp .cp-table th[scope=row]{position:sticky;left:0;top:auto;white-space:normal;width:28%;min-width:130px;z-index:1}.cmp .cp-table td{vertical-align:middle}.cmp .cp-table tr.cp-bold td{background:var(--sel);font-weight:650}
.cmp details summary{cursor:pointer}.cmp .cp-limit{color:var(--bad);font-size:12px}
@media(max-width:700px){.cmp .cp-knobs{grid-template-columns:1fr 1fr;gap:12px}.cmp .cp-knobs label:first-child{grid-column:1/-1}.cmp .cp-knobs select{font-size:13px;padding:8px}.cmp .cp-head{padding:16px}.cmp .cp-card{padding:10px}.cmp .cp-card h3{font-size:14px}.cmp .cp-unit span{font-size:11px}.cmp .cp-card .line{align-items:flex-start;flex-direction:column;gap:1px}.cmp .cp-card .line b{font-size:14px}.cmp .cp-table th[scope=row]{min-width:108px;max-width:130px}}
@media print{.cmp .cp-table th[scope=row]{position:static}}`;
function table(paths,metrics){
 return `<div class="table-wrap cp-table" tabindex="0"><table><thead><tr><th scope="col">Measure</th>${paths.map(p=>`<th scope="col">${p.name}${p.blocked?' *':''}</th>`).join('')}</tr></thead><tbody>${metrics.map(([name,format,bold])=>`<tr${bold?' class="cp-bold"':''}><th scope="row">${name}</th>${paths.map(p=>`<td>${format(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function card(p,year,move,leading){
 const {first:f,current:s}=p;
 const line=(label,v)=>`<div class="between line"><span>${label}</span><b>${v}</b></div>`;
 const use=[['Shared','Tenant'],['Tenant','Tenant'],['Owner A','Owner B'],s.tenants===1?['Shared','Tenant']:['Tenant','Tenant']][p.i];
 return `<article class="panel cp-card${leading?' cp-lead':''}">
 <h3>${p.name}</h3><small>${p.i===3?'Move after year '+move:p.i===2?'Each lives separately':p.i===1?'Both live elsewhere':'Both share a unit'}</small>
 <div class="cp-unit" aria-label="Use at sale">${use.map(u=>`<span class="${u==='Tenant'?'cash-unit':''}">${u}</span>`).join('')}</div>
 <small>Year ${year} · vs sharing</small><strong>${signed(s.common)}</strong>
 ${p.blocked?'<span class="cp-limit">Over loan cap</span>':''}
 <div class="cp-end">${line('Cash at closing',money(p.cash))}${line('Y1 tenant yield',pct(f.scheduleYield))}${line('Y1 property / mo',diff(f.flow))}${line('Y1 rent saved / mo',money(f.saved))}${line('Y1 vs sharing / mo',diff(f.shared))}${line('First parity',yr(p.parity))}</div></article>`;
}
function chart(paths,year){
 const W=700,H=236,L=76,R=671,Y=201,T=22;
 const values=paths.flatMap(p=>p.years.map(y=>y.common));
 const low=Math.min(0,...values),high=Math.max(0,...values);
 const x=i=>L+i*(R-L)/9,y=v=>Y-(v-low)*(Y-T)/(high-low||1);
 const compact=n=>(n<0?'−':'')+'$'+(Math.abs(n)>=1e6?(Math.abs(n)/1e6).toFixed(1)+'m':Math.abs(n)>=1000?Math.round(Math.abs(n)/1000)+'k':Math.round(Math.abs(n)));
 const curves=paths.map((p,i)=>{
  const color=['var(--accent)','#477ed1','var(--gold)','#af6cbd'][i],dash=['','8 4','2 3','12 5 2 5'][i];
  return {legend:`<span class="small"><svg width="25" height="9" aria-hidden="true"><path stroke="${color}" stroke-width="3" stroke-dasharray="${dash}" d="M0 4H25"/></svg> ${p.name}</span>`,
   svg:`<polyline fill="none" stroke-width="3" stroke-linejoin="round" stroke="${color}" stroke-dasharray="${dash}" points="${p.years.map((v,j)=>x(j)+','+y(v.common)).join(' ')}"/>`+
   p.years.map((v,j)=>`<circle cx="${x(j)}" cy="${y(v.common)}" r="${v.year===year?5:2.5}" fill="${color}"><title>${p.name}, year ${v.year}, ${diff(v.common)}</title></circle>`).join('')};
 });
 return `<div class="row">${curves.map(q=>q.legend).join('')}</div>
 <svg style="width:100%;max-height:320px" viewBox="0 0 ${W} ${H}" role="img" aria-label="Per-owner advantage at each year-end sale. Full values follow in the annual table.">
 <rect fill="var(--soft)" x="${x(year-1)-17}" y="7" width="34" height="${H-12}" rx="9"/>
 ${[low,0,high].filter((v,i,a)=>a.indexOf(v)===i).map(v=>`<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" stroke="${v===0?'var(--muted)':'var(--line)'}"/><text x="${L-9}" y="${y(v)+5}" font-size="15" text-anchor="end" fill="var(--muted)">${compact(v)}</text>`).join('')}
 ${paths[0].years.map((v,i)=>`<text x="${x(i)}" y="223" font-size="15" text-anchor="middle" fill="var(--ink)">${v.year}</text>`).join('')}
 ${curves.map(q=>q.svg).join('')}</svg>`;
}
function narrative(paths,year){
 const allowed=paths.filter(p=>!p.blocked);
 const best=Math.max(0,...allowed.map(p=>p.current.common));
 const text=best>0?`${diff(best)} each against renting one unit together and investing the difference.`:
 `Even the strongest purchase within the loan cap trails sharing a rental by ${money(Math.abs(Math.max(...allowed.map(p=>p.current.common))))} each.`;
 const [a,b]=paths,more=b.cash-a.cash;
 const phrase=(v,n)=>`${money(Math.abs(v))} ${v>=0?'more':'less'} ${n}`;
 return `<div class="cp-head" aria-live="polite">
 <div class="eyebrow">Highest modeled wealth · Year ${year} · per owner</div>
 <h2>${winner(paths)}</h2><p>${text}</p>
 <p style="margin-top:12px">Renting out both units takes <b>${money(more)} more upfront</b> than sharing one. At ${b.x.stock}% that extra cash could earn ${money(b.current.fundGain-a.current.fundGain)} by sale. It’s already counted in the comparison.</p>
 <p>In year one, renting out both units provides <b>${phrase(b.first.flow-a.first.flow,'property cash flow per month')}</b>. After allowing for ${money(a.first.saved)} in monthly rent saved by sharing, the difference is <b>${diff(b.first.monthly-a.first.monthly)} per month</b>.</p></div>`;
}
function details(c,paths,year,move,stress){
 const [a,b,,d]=paths,after=d.years[move];
 const best=Math.max(0,...paths.filter(p=>!p.blocked).map(p=>p.current.common));
 const table1=table(paths,[
  ['Down payment',p=>pct(p.x.down)],['Mortgage rate',p=>pct(p.x.rate)],['Cash to close each',p=>money(p.cash),1],
  ['Scheduled rent / mo',p=>money(p.first.rent)],['After vacancy / mo',p=>money(p.first.collected)],
  ['Tenant gross yield',p=>pct(p.first.scheduleYield),1],['Effective tenant yield',p=>pct(p.first.effectiveYield)],
  ['Annual building NOI',p=>money(p.first.noi)],['Property cash / mo each',p=>signed(p.first.flow),1],
  ['Rent avoided / mo each',p=>money(p.first.saved)],['Net housing cost / mo each',p=>money(p.first.netHousing),1],
  ['Benefit vs equivalent rental / mo each',p=>signed(p.first.monthly)],['Benefit vs sharing / mo each',p=>signed(p.first.shared)],
  ['Cash on cash',p=>pct(p.first.coc),1],['Including housing savings',p=>pct(p.first.economic)]
 ]);
 const table2=table(paths,[
  ['Tenant units',p=>p.current.tenants],['Property cash / mo',p=>signed(p.current.flow)],['Rent avoided / mo',p=>money(p.current.saved)],
  ['Sale after costs & debt',p=>money(p.current.sale)],['Owner side fund',p=>money(p.current.extra)],['Matched renter fund',p=>money(p.current.stock)],
  ['Gap vs equivalent rental',p=>signed(p.current.matched),1],['Separate housing adjustment',p=>diff(-p.current.cost)],['Gap vs sharing one rental',p=>signed(p.current.common),1],
  ['First parity vs equivalent rental',p=>yr(p.likeParity)],['First parity vs shared rental',p=>yr(p.parity)],
  ['Base vs sharing',p=>signed(p.baseGap)],['Operating stress vs sharing',p=>signed(p.stressGap),1],
  ['Change under stress',p=>signed(p.stressGap-p.baseGap)]
 ]);
 return `${narrative(paths,year)}
 ${a.blocked?'<div class="notice"><b>* Owner financing exceeds the national loan ceiling.</b> The three live-in illustrations are excluded from the lead. Confirm alternative financing before relying on any comparison.</div>':''}
 ${c.thin?'<div class="notice"><b>Thin price sample.</b> Fewer than 15 reported sales. Verify a specific property before relying on the modeled advantage.</div>':''}
 <div class="grid4">${paths.map(p=>card(p,year,move,!p.blocked&&p.current.common>0&&Math.abs(p.current.common-best)<.005)).join('')}</div>
 <div class="small muted">Each card shows the two units at sale. Y1 means the first year. Parity is the first year-end sale in ten years that would catch up to sharing a rental. A later sale can reverse the result.</div>
 <section class="panel stack">
 <div class="between"><h2>Does the sale date change the answer?</h2><span class="tag">${stress?'Operating stress':'Base case'}</span></div>
 ${chart(paths,year)}
 <div class="small muted">Horizontal axis shows sale year. Above $0, buying leaves each person ahead of renting one shared unit. The two shared paths coincide until move-out.</div>
 <div class="notice">${year<=move?`Selling in year ${year} avoids the conversion. `:''}If you hold through year ${move+1}, both units bring in a modeled ${money(after.collected)} a month after vacancy. Property cash flow is ${diff(after.flow)} each per month, compared with ${diff(a.years[move].flow)} if you stay. Moving also gives up ${money(a.years[move].saved)} each in monthly housing savings. The net change is <b>${diff(after.shared-a.years[move].shared)} each per month.</b></div>
 <details><summary>All ten sale years · per owner</summary>${table(paths,a.years.map((v,j)=>['Year '+v.year,p=>signed(p.years[j].common),v.year===year]))}</details></section>
 <section class="panel stack"><div class="between"><h2>Year one · cash and housing</h2><span class="tag">${pct(2400*a.x.r/c.p)} potential gross yield</span></div>
 <p class="small muted">Potential yield counts two full market rents. Tenant yield counts only leased units. The effective yield deducts expected vacancy of ${pct(a.x.v)}. Rent, yield and net operating income (NOI) cover the whole duplex.</p>
 ${table1}
 <div class="small muted">NOI deducts operating costs before debt. Property cash flow also pays principal, interest and mortgage insurance. Net housing cost adds outside rent when both units are leased and subtracts property cash flow. A negative housing cost means a surplus. Cash on cash uses only property cash flow. The row below adds housing savings.</div></section>
 <section class="panel stack"><h2>Year ${year} · exit accounts per owner</h2>${table2}
 <div class="notice">Each matched renter gets the same space as the buyers. When each buyer occupies a unit, the matched renter pays for two units. For the common comparison, subtract the compounded cost of that second rental. All other paths assume the partners share one unit in the building or elsewhere.</div>
 <div class="small muted">Operating stress cuts both rents and housing savings 10%, adds two vacancy points and 25% to insurance, and raises upkeep to 2% with a $4,000 annual floor. The comparison is conditional. No likelihood is assigned.</div></section>
 <section class="panel compact"><h2>What stays fixed</h2>
 <p>Two equal partners. ${money(c.p)} building, ${money(a.x.r)} monthly rent per unit, ${a.x.stock}% assumed fund return with monthly matching, and ${a.x.hg}% yearly price and rent growth. Self-managed and pre-tax. Purchase costs are ${a.x.buy}% and sale costs are ${a.x.sell}%. No refinancing, moving costs or renovation budget.</p>
 <p>Live-in cases assume ${a.x.down}% down with FHA-style mortgage insurance, subject to actual eligibility. Pure rental uses ${b.x.down}% down. Conversion keeps the initial loan and increases modeled property tax by 15% and insurance by 25% from the first fully rented year. Verify loan, occupancy, reassessment and insurance terms. Figures use metro estimates and pooled two-to-four-unit sales.</p>
 <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/compare.md" target="_blank" rel="noopener">Assumptions and equations ↗</a></section>`;
}
const setting={year:10,move:2,stress:false,sort:-1};
function catalog(cities,c,move,year,stress,sort){
 const data=cities.map(city=>({city,paths:active(model(city,move),year,stress)}));
 const key=row=>row.paths[sort].blocked?-Infinity:row.paths[sort].current.common;
 data.sort((a,b)=>(sort<0?0:key(b)-key(a))||a.city.n.localeCompare(b.city.n));
 const body=data.map(({city,paths})=>`<tr class="${city.id===c.id?'focus':''}"><td><button class="flat" data-cp-id="${city.id}">${city.n}</button></td>
 <td>${tag(city)}</td><td>${winner(paths)}</td>${paths.map(p=>`<td>${p.blocked?'Over cap':signed(p.current.common)}</td>`).join('')}</tr>`).join('');
 return `<p class="small muted">Year ${year} · ${stress?'Operating stress':'Base case'} · per owner vs sharing. The lead includes renting and investing at $0. Loan cap failures cannot lead. ${c.census?'The 90% survey margin applies to the median two-bedroom gross rent only.':'Data confidence is a separate judgment.'} Select a city to open its comparison.</p>
 <div class="table-wrap list" tabindex="0" style="max-height:490px"><table><thead><tr><th>Market</th><th>${c.census?'Rent margin':'Confidence'}</th><th>Highest modeled wealth</th>${names.map(n=>`<th>${n}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
}
function render(root,ctx){
 const {city:c,cities}=ctx;
 const opts=Array.from({length:9},(_,i)=>`<option value="${i+1}">Year ${i+1}</option>`).join('');
 root.innerHTML=`<div class="cmp stack"><style>${css}</style>
 <section class="panel stack"><div class="between"><div><div class="eyebrow">Same duplex · four choices</div><h2>${c.n} ${tag(c)}</h2></div>
 <button data-cp-reset>Reset</button></div>
 <div class="cp-knobs"><label><span>Sell in year <output data-cp-marker></output></span><input data-cp-year type="range" min="1" max="10" step="1" aria-label="Sale year"></label>
 <label>Move out after<select data-cp-move>${opts}</select></label><label>Conditions<select data-cp-case><option value="base">Base case</option><option value="stress">Operating stress</option></select></label></div>
 <div class="muted small">All four strategies stay visible. Move-out applies only to “Share, then rent”. The reference is two friends renting one equivalent unit together and investing.</div></section>
 <div data-cp-output class="stack"></div>
 <section class="panel stack"><div class="between"><h2>All ${cities.length} markets</h2><div class="row"><button data-cp-file="csv">CSV ↓</button><button data-cp-file="xlsx">Excel ↓</button></div></div>
 <div class="row"><label>Sort by<select data-cp-sort><option value="-1">Market name</option>${names.map((name,i)=>`<option value="${i}">${name} · largest advantage</option>`).join('')}</select></label></div>
 <div data-cp-grid></div>
 <p class="small muted">Download all ${cities.length*4} cases with the current sale year, move-out timing and stress setting.</p></section></div>`;
 const el=k=>root.querySelector('[data-cp-'+k+']');
 let move,data;
 function draw(){
  const {year,stress}=setting;
  if(move!==setting.move){move=setting.move;data=model(c,move)}
  el('marker').textContent=year;
  el('output').innerHTML=details(c,active(data,year,stress),year,move,stress);
  list();
 }
 function list(){el('grid').innerHTML=catalog(cities,c,setting.move,setting.year,setting.stress,setting.sort)}
 function init(){
  el('year').value=setting.year;el('move').value=setting.move;el('case').value=setting.stress?'stress':'base';el('sort').value=setting.sort;draw()
 }
 el('year').oninput=e=>{setting.year=+e.target.value;draw()};
 el('move').onchange=e=>{setting.move=+e.target.value;draw()};
 el('case').onchange=e=>{setting.stress=e.target.value==='stress';draw()};
 el('sort').onchange=e=>{setting.sort=+e.target.value;list()};
 el('grid').onclick=e=>{const b=e.target.closest('button[data-cp-id]');if(b)ctx.select(+b.dataset.cpId)};
 el('reset').onclick=()=>{Object.assign(setting,{year:10,move:2,stress:false,sort:-1});init()};
 for(const b of root.querySelectorAll('[data-cp-file]'))b.onclick=()=>global.Exports.save((c.census?'census-scenarios-year-':'duplex-comparison-year-')+setting.year,rows(cities,setting.move,setting.year,setting.stress),b.dataset.cpFile==='xlsx');
 init();
}
global.Compare={model,active,rows,winner,render};
})(window);
