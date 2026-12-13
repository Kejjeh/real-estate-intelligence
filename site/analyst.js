/* English question routing, local calculation and source tracing. No requests or telemetry. */
(function(scope){
'use strict';

const M=scope.IntentModel,F=scope.Finance,lookup=new Map(M.terms.map((w,i)=>[w,i]));
const topics={deal:'Deal comparison',cash:'Cash flow',offer:'Parity & offers',risk:'Downside',history:'Backtest',rank:'Shortlist',timing:'Signal & timing',drivers:'Sensitivity',sources:'Data origins'};
const $money=n=>n==null?'—':(n<-.5?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const pct=(n,d=2)=>n==null?'—':Number(n.toFixed(d))+'%';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const dollar=n=>`<b class="${n<0?'neg':'pos'}">${n>.49?'+':''}${$money(n)}</b>`;
const name=c=>c.n.split(',')[0];
function route(text){
 const ids=new Set((text.toLowerCase().match(/[a-z]+/g)||[]).map(t=>lookup.get(t)).filter(i=>i!=null));
 const norm=Math.sqrt([...ids].reduce((a,i)=>a+M.idf[i]**2,0));
 if(!norm)return {topic:null};
 const dist=M.rows.map(([key,row,d])=>[key,row.reduce((a,i)=>a+(ids.has(i)?M.idf[i]**2:0),0)/norm/d]).sort((a,b)=>b[1]-a[1]);
 const weights={};
 for (const [t,sim] of dist.slice(0,M.k))weights[t]=(weights[t]||0)+sim**2;
 const votes=Object.entries(weights).sort((a,b)=>b[1]-a[1]);
 return {topic:dist[0][1]<.29?null:votes[0][0],matched:[...ids].map(i=>M.terms[i]),similarity:dist[0][1]}
}
const aliases={'nyc':'New York','pgh':'Pittsburgh','philly':'Philadelphia','stl':'St. Louis','saint louis':'St. Louis','dc':'Washington','kc':'Kansas City','indy':'Indianapolis','vegas':'Las Vegas'};
const normalize=s=>s.toLowerCase().replace(/\.(?!\d)/g,'').replace(/[-–]/g,' ').replace(/\s+/g,' ').trim();
const available=scope.Markets;
const cityKeys=available.map(c=>[normalize(name(c)),c]).concat(Object.entries(aliases).map(([a,n])=>[a,available.find(c=>name(c)===n)])).sort((a,b)=>b[0].length-a[0].length);
function parse(question,ctx){
 let q=String(question).trim().slice(0,400).toLowerCase().replace(/(\d),(\d{3})/g,'$1$2').replace(/(\d),(\d{3})/g,'$1$2').replace(/[–—]/g,'-').replace(/(\d+)-year/g,'$1 year').replace(/(\d+)\s*(?:percent|pct)\b/g,'$1%').replace(/\.(?!\d)/g,'').replace(/\s+/g,' ');
 if(!q)return {error:'Type a housing question or tap one of the examples.'};
 if(/\b(?:crime|race|schools?|safe neighborhood|weather|personal|best area|listings?|realtor|addresses?|neighborhoods?|airbnb|triplex|fourplex|condo|stocks? to buy|refinanc\w*|credit score|salary|legal|law|demograph\w*|bedroom|after.tax|fraud|ethnic\w*)\b/.test(q))return {error:'I can compare whole-metro duplex scenarios. Individual listings, sensitive traits, legal and personal eligibility questions are outside this tool.'};
 q=q.replace(/(\d[%km]?\s+(?:down(?: payment)?|mortgage(?: rate)?|rate|vacancy|fund return|rent|repairs|insurance|appreciation|tax))\s+(?=\$?\d)/g,'$1, ');
 if(/\b(?:increase|decrease|rise|drop|down|fall|cut|up|higher|lower|less|more|raise|add|off|changes?)\s+(?:in (?:rent|rates?|price) )?(?:by )?\d+(?:\.\d+)?\s*%|\d+(?:\.\d+)?\s*%\s+(?:increase|decrease|rise|drop|fall|cut|higher|lower|less|more|off)|\b(?:bps|point|points|squared|not|except|exclude|instead of)\b|[+-]\s*\$?\d/.test(q))return {error:'Use absolute inputs, such as “rate 6%” or “rent $1,200”. Relative changes and exclusions are ambiguous.'};
 const hits=[];
 for(const [key,c] of cityKeys){
  if(!c)continue;
  const pattern=new RegExp('\\b'+key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b(?:,? +'+c.n.slice(-2).toLowerCase()+'\\b)?','g');
  q=q.replace(pattern,(s,idx)=>{hits.push([idx,c]);return '#'.padEnd(s.length)});
 }
 const cities=[...new Set(hits.sort((a,b)=>a[0]-b[0]).map(x=>x[1]))];
 if(cities.length>2)return {error:'Choose one or two named markets for a side-by-side comparison.'};
 if(/\b(?:in|near|around|outside) (?!the\b|a\b|one\b|both\b|my\b|this\b|each\b|rent\b|repairs?\b|rehab\b|renovations?\b|costs?\b|cash\b|property\b|annual\b|taxes?\b|insurance\b|vacancy\b|value\b|monthly\b|year\b|history\b|advance\b|rates?\b|price\b|total\b|upfront\b|initial\b|equities\b|work\b|housing\b|interest\b|every\b|pure\b|rental\b|pmi\b|under\b|fees?\b|stocks?\b|fund\b|down\b|today\b|income\b|operating\b|loan\b|rentals\b|and\b)[a-z]{3,}\b/.test(q.replace(/live in|living in/g,''))||/#\s*,\s*(?:al|ak|az|ar|ca|co|ct|de|fl|ga|hi|id|il|in|ia|ks|ky|la|me|md|ma|mi|mn|ms|mo|mt|ne|nv|nh|nj|nm|ny|nc|nd|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|vt|va|wa|wv|wi|wy|dc)\b(?!\s*(?:a|the|repair|work|price|rent|\d))/.test(q)||/\b(?:brooklyn|bronx|queens|oakland)\b/.test(q)||scope.Coverage.metros.some(m=>{
  const n=normalize(name(m));
  return n.length>3&&new RegExp('\\b'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b').test(q)
 }))return {error:'I found a place outside the 53 financial studies. The Data Library shows broader metro coverage.'};
 q=q.replace(/\s+/g,' ').trim();
 const investor=/\b(?:pure rentals?|rental[ -]only|rental propert(?:y|ies)|investors?|rent(?:ing)? (?:both|all)|investment property|as a rental|fully rented)\b/.test(q);
 const resident=/\b(?:live in|living in|house hack(?:ing)?|fha|owner[ -]?occup\w*|share one)\b/.test(q);
 if(resident&&investor)return {error:'Choose one financing strategy per question. Switch the toolbar to rerun the comparison.'};
 const inv=investor?true:resident?false:ctx.inv;
 q=q.replace(/\b(?:s\s*(?:&|and)\s*p\s*500|sp500|equities|stock market)\b/g,'fund');
 const fields={},fail=error=>({error});let error=null;
 const assign=(key,n,lo,hi)=>{
   if(!Number.isFinite(n)||n<lo||n>hi||key in fields){error='Each term needs one value in range. For two cities I apply the same override to both.';return}
   fields[key]=n
 };
 q=q.replace(/\b(20[012]\d)\b(?!\s*(?:k|%|rent|per|monthly|\$))/g,(s,y,pos)=>{if(q[pos-1]==='$'||/(?:rent|price|repairs?)\s*$/.test(q.slice(0,pos)))return s;assign('vintage',+y,2000,2015);return ' historical '});
 q=q.replace(/\b(?:year|yr)\s*(\d{1,2})\b|\b(\d{1,2})\s*(?:yrs?|years?)\b/g,(s,v,u)=>{assign('years',+(v||u),1,40);return ' '});
 q=q.replace(/\b(?:top|first)\s+(\d{1,2})\b/g,(s,n)=>{assign('top',+n,1,10);return ' top cities '});
 const perc={rate:'mortgage(?: rates?)?|interest(?: rates?)?|note(?: rate)?|rates?|financing',stock:'fund(?: returns?)?|stocks?(?: returns?)?',v:'vacancy(?: rate)?',hg:'appreciation|price growth',g:'rent(?:al)? growth',down:'down(?: payment)?',t:'property taxes?|tax(?: rate)?'};
 const coins={reno:'(?:upfront )?(?:repair(?:s| bill)?|works?|renovations?|rehab|roof)',ins:'(?:annual )?(?:insurance|premium)',r:'(?:monthly )?(?:rents?|per unit|unit rent)',p:'(?:purchase )?(?:asking|price|offer of|building|purchase|buy for|pay)',limit:'under|up to|max budget|budget(?: of)?'};
 function numbers(dic,isPercent){
  const labels=Object.values(dic).join('|');
  const val=isPercent?'(\\d*\\.?\\d+)\\s*%':'\\$?\\s*(\\d+(?:\\.\\d+)?\\s*[km]?)\\b(?!\\s*%)';
  function apply(raw,label){
   const k=Object.keys(dic).find(k=>new RegExp('^(?:'+dic[k]+')$').test(label.trim()));
   if(!k)return '';
   const x=parseFloat(raw)*(/k$/.test(raw)?1000:/m$/.test(raw)?1000000:1);
   const bounds={p:[1000,50000000],limit:[1000,50000000],reno:[0,10000000],ins:[0,100000],r:[0,250000],rate:[0,40],hg:[0,20],g:[0,20],v:[0,100],t:[0,15],stock:[0,40],down:[0,100]};
   assign(k,x,...bounds[k]);return ' '
  }
  q=q.replace(new RegExp('\\b('+labels+')\\b\\s*(?:=|:|of|are|is|at|to|for|drop(?:s|ping)? to|fall(?:s|ing)? to|go(?:es|ing)? to|reaches|costs?)?\\s*'+val,'g'),(s,l,v)=>apply(v,l));
  q=q.replace(new RegExp(val+'\\s*(?:in |for |of |on |a month )?('+labels+')\\b','g'),(s,v,l)=>apply(v,l))
 }
 numbers(perc,true);numbers(coins,false);
 q=q.replace(/\b(?:at|with|@)\s*(\d+(?:\.\d+)?)\s*%/g,(s,v)=>{assign('rate',+v,0,40);return ' '});
 q=q.replace(/\$(\d+(?:\.\d+)?)\s*([km]?)\b/g,(s,v,suffix)=>{const x=+v*(suffix==='k'?1000:suffix==='m'?1000000:1);if(x<10000||/\b(?:repairs?|rehab|roof|insurance|renovation|reserve)\b/.test(q))error='Label each dollar amount, for example “price $180k, rent $1,200, repairs $25k”.';else assign('p',x,10000,50000000);return ' '});
 if(error)return fail(error);
 if(/[0-9%$]/.test(q))return fail('I could not assign all the numbers. Use “price $180k, rent $1,200, rate 6%, repairs $25k, 10 years”. Purchases for backtests run from 2000 to 2015.');
 const stage=q.replace(/\b(?:pure rentals?|rental[ -]only|rental propert(?:y|ies)|investors?|rent(?:ing)? (?:both|all)(?: units)?|investment property|as a rental|fully rented|live in|living in|house hack(?:ing)?|fha|owner[ -]?occup\w*|share one)\b/g,' ');
 const classification=route(stage);
 let topic=classification.topic;
 if(fields.vintage!=null||/\b(?:historical\w*|backtest\w*|past|cohorts?|win rate)\b/.test(q))topic='history';
 else if(fields.top||fields.limit||/\b(?:rank(?:ing)?s?|shortlist|top cities|best (?:cities|markets|metros)|which (?:cities|markets|metros)|where should)\b/.test(q))topic='rank';
 else if(/\b(?:break[ -]?even|parity|maximum (?:offer|price)|max bid)\b/.test(q))topic='offer';
 else if(/\b(?:why|drivers?|sensitivity)\b/.test(q))topic='drivers';
 else if(/\b(?:cash ?flow|monthly payment|mortgage payment|cash to close|noi|cap rate|dscr)\b/.test(q))topic='cash';
 else if(/\b(?:risks?|stress|percentile|odds|chance|probabilit\w*|monte carlo|downside)\b/.test(q))topic='risk';
 else if(/\b(?:when|turn green|green year)\b/.test(q)&&!fields.years)topic='timing';
 if(/\b(?:put down|down payment)\b/.test(q))topic='cash';
 if(/\b(?:mortgage rate|interest rate|rate|rates)\b/.test(q)&&!Object.keys(fields).length&&!/\b(?:win|parity|break[ -]?even|scenario|wait|maximum|minimum|cap|tax|vacancy)\b/.test(q))topic='sources';
 if(!topic&&(cities.length||Object.keys(fields).length||investor||resident))topic='deal';
 if(!topic||(!cities.length&&!Object.keys(fields).length&&!investor&&!resident&&classification.similarity<.29))return fail('I could not match that question. Try a suggested comparison or a term such as “minimum rent”.');
 const {limit,top,vintage,...mods}=fields;
 if(['history','timing','sources'].includes(topic)&&Object.keys(mods).length)return fail('The fixed historical, source and signal records use their original assumptions. Ask for a new deal comparison to change the inputs.');
 if(topic==='rank'&&cities.length&&/\bwhy\b/.test(q))topic='drivers';
 if(topic==='rank'&&cities.length)return fail('Ask for a shortlist without city names, or compare up to two named markets.');
 if(topic==='rank'&&(mods.p!=null||mods.r!=null))return fail('Keep each market’s own price and rent in a ranking. Try a ceiling such as “under $200k”.');
 if(!cities.length&&/\b(?:vs|versus|compare)\b/.test(q)&&!/\b(?:rent\w*|buy\w*)\b/.test(q))return fail('Name two study markets, such as Pittsburgh and Detroit.');
 if(cities.length===1&&/\b(?:vs|versus|compare)\b/.test(q)&&!/\b(?:rent\w*|buy\w*|fund|benchmark)\b/.test(q))return fail('Only one study city was recognized. Spell out two names from the city selector.');
 return {topic,inv,cities:cities.length?cities:[ctx.city],usedDefault:!cities.length,limit,top,vintage,mods,classification,strict:/\b(?:strict\w*|shortlist)\b/.test(q)}
}


function evaluate(c,query){
 const {inv,mods}=query,x=Object.assign(F.defaults(c,inv),mods);
 if(mods.p!=null)x.utilities=.003*x.p/12;
 const d=F.run(x,true),stress=F.run({...x,r:.90*x.r,ins:x.ins*1.25,v:Math.min(100,x.v+2),repairs:2,floor:4000},true);
 const y=1200*(x.inv?2:1)*x.r/x.p;
 return {c,x,d,stress,y,h:c.cases[+inv],sim:scope.Paths[c.id][+inv]}
}
function contributions(left,right){
 const groups=[['Price & common expenses',['p','utilities']],['Unit rent',['r']],['Vacancy',['v']],['Property tax rate',['t']],['Insurance premium',['ins']]];
 const values=Array.from({length:32},(_,mask)=>{
  const x={...right.x};
  groups.forEach(([,keys],i)=>{if(mask&1<<i)for(const k of keys)x[k]=left.x[k]});
  return F.run(x,true).gap
 });
 return groups.map(([title],i)=>{
  let part=0;
  for(let m=0;m<32;m++){
   const bit=1<<i;if(m&bit)continue;
   const n=m.toString(2).split('1').length-1;
   part+=(values[m|bit]-values[m])/[5,20,30,20,5][n]
  }
  return [title,part]
 }).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))
}
function lines(cols,rows){
 return `<div class="table-wrap" tabindex="0"><table><thead><tr>${cols.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}
function bars(seq){
 const max=Math.max(1,...seq.map(a=>Math.abs(a[1])));
 return seq.map(([k,v])=>`<div style="padding:5px 0"><div class="between small"><span>${esc(k)}</span>${dollar(v)}</div><div style="margin-top:4px;position:relative;height:9px;background:var(--soft);border-radius:3px"><span style="position:absolute;inset-block:0;left:50%;border-left:1px solid var(--muted)"></span><span style="position:absolute;height:9px;width:${50*Math.abs(v)/max}%;${v<0?'right':'left'}:50%;background:${v<0?'var(--bad)':'var(--accent)'};border-radius:2px"></span></div></div>`).join('')
}
const details=(label,body)=>`<details><summary>${label}</summary>${body}</details>`;
const open=(label,tab,id)=>`<button type="button" data-drill="${tab}" data-market="${id}">${esc(label)} ↗</button>`;
const labels={p:'price',r:'unit rent',ins:'annual insurance',rate:'note',reno:'initial work',down:'down payment',hg:'price growth',g:'rent growth',stock:'fund return',t:'tax rate',v:'vacancy',years:'years'};
function strip(mods){
 return Object.entries(mods).map(([key,n])=>`<span class="tag">${labels[key]} ${['p','r','ins','reno'].includes(key)?$money(n):key==='years'?n:pct(n)}</span>`).join('')
}
function explainPair(rows){
 const [a,b]=rows,by=contributions(a,b);
 return `<section><h3>What explains the difference?</h3><p>Switching from ${b.c.n} to ${a.c.n} changes ending wealth by ${dollar(a.d.gap-b.d.gap)} per person. <b>${by[0][0]}</b> has the largest absolute effect.</p>${bars(by)}<p class="muted small">Each bar averages a change over all 120 orders of substituting five inputs. Positive amounts favor ${name(a.c)}. These are exact Shapley contributions to the modeled difference, rounded to dollars. They describe the calculator, without establishing causation.</p></section>`
}
function sensitivity({x,d}){
 const seq=[['10% lower unit rent',{r:x.r*.9}],['Additional $25k work',{reno:x.reno+25000}],['Appreciation −2 points',{hg:x.hg-2}],['Fund return +2 points',{stock:x.stock+2}],['Mortgage rate +1 point',{rate:x.rate+1}],['Premium +25%',{ins:x.ins*1.25}],['Vacancy +2 points',{v:Math.min(100,x.v+2)}]]
 .map(([k,v])=>[k,F.run({...x,...v},true).gap-d.gap]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
 return `<section><h3>What moves the result?</h3>${bars(seq)}<div class="small muted">Each test changes one assumption. The bars show how much the ending gap changes per owner. The size of each shock is a judgment.</div></section>`
}
function answer(q){
 const custom=Object.keys(q.mods).length>0;
 const rows=q.cities.map(c=>evaluate(c,q));
 const [a,b]=rows,t=q.topic,years=a.x.years;
 const by=(label,fn)=>[label,...rows.map(fn)];
 const compare=arr=>lines(['Measure',...rows.map(r=>r.c.n)],arr);
 const tag=q.inv?'Rent both units':'Share one unit';
 const positive=a.d.gap>=0;
 const strategy=q.inv?'rental investor':'owner-occupant';
 let summary='',body='',source='finance',next='landlord',nav='Calculator',foot='',members=rows;
 const raw=[by('Building price',r=>$money(r.x.p)),by('Rent / unit / month',r=>$money(r.x.r)),by('Tenant gross yield',r=>pct(r.y)),by('Full potential yield',r=>pct(2400*r.x.r/r.x.p)),by('Monthly cash per owner',r=>dollar(r.d.cashFlow)),by('Rent saved per owner',r=>$money(r.d.savedEach)),by('Vacancy',r=>pct(r.x.v)),by('Mortgage note',r=>pct(r.x.rate)),by('Down payment',r=>pct(r.x.down)),by('Property tax',r=>pct(r.x.t)),by('Annual insurance',r=>$money(r.x.ins)),by('Initial work',r=>$money(r.x.reno)),by('Appreciation / yr',r=>pct(r.x.hg)),by('Rent growth / yr',r=>pct(r.x.g)),by('Fund return / yr',r=>pct(r.x.stock))];
 const measures=[by('Gap at sale / owner',r=>dollar(r.d.gap)),by('Operating stress / owner',r=>dollar(r.stress.gap)),by('Cash due / owner',r=>$money(r.d.cash)),by('Monthly edge · year one',r=>dollar(r.d.first))];
 const gaps=rows.slice().sort((u,v)=>v.d.gap-u.d.gap);
 const pairSummary=b?Math.abs(a.d.gap-b.d.gap)<.5?'These cases tie to the nearest dollar.':`${name(gaps[0].c)} leads by ${$money(Math.abs(a.d.gap-b.d.gap))} per owner.${gaps[0].d.gap<0?' Renting beats both.':''}`:`${positive?'Buying':'Renting'} leads in ${name(a.c)} by ${$money(Math.abs(a.d.gap))} per owner.`;
 if(t==='rank'){
  const all=available.filter(c=>q.limit==null||c.p<=q.limit).map(c=>evaluate(c,q));
  if(q.strict&&custom)return {error:'The stricter screen uses fixed simulation inputs. Remove the overrides or ask for “top cities” instead.'};
  const good=all.filter(r=>q.strict?r.sim.strict:r.stress.gap>=0&&r.d.gap>=r.x.p*.05&&!r.c.thin&&(q.inv||r.d.base<=1599375)).sort((x,y)=>y.stress.gap/y.x.p-x.stress.gap/x.x.p);
  members=good.slice(0,q.top||5);
  summary=`${good.length} of ${all.length} markets pass ${q.strict?'the stricter screen':'the green test'}${q.limit!=null?' at or below '+$money(q.limit):''}.`;
  body=members.length?lines(['Market','Tenant gross yield','Base / owner','Stress / owner','Stress / price'],members.map(r=>[esc(r.c.n),pct(r.y),dollar(r.d.gap),dollar(r.stress.gap),pct(100*r.stress.gap/r.x.p)])):'<p>No qualifying metros. Try a higher ceiling or a lower note.</p>';
  foot='Sorted by stressed advantage divided by full price. Green requires a 5% base cushion per owner, a nonnegative operating stress, sufficient sales and a national FHA ceiling check. '+(q.strict?'The stricter screen adds positive historical sensitivity medians, at least 12 wins, a nonnegative monthly edge and positive simulated tenth percentile.':'')+' These are judgment rules.';
  source='results';next='cities';nav='Rankings';
 }else if(t==='history'){
  const vintage=q.vintage;
  const data=rows.map(r=>scope.LegacyHistory.rows[r.c.id][+q.inv].gaps[9]);
  if(vintage!=null){
   summary=`December ${vintage} purchase · December ${vintage+10} sale`;
   body=bars(rows.map((r,i)=>[r.c.n,data[i][vintage-2000]]))+'<p class="small muted">Simulated ten-year advantage per owner.</p>'
  }else{
   summary=`${name(a.c)} beat renting in ${a.h.wins} of 16 reconstructed holds.`;
   body=compare([by('Wins out of 16',r=>r.h.wins),by('Win share',r=>pct(r.h.wins*100/16,1)),by('Median gap / owner',r=>dollar(r.h.mid)),by('Alt. price anchor',r=>dollar(r.h.alt)),by('Lower rent',r=>dollar(r.h.lower)),by('$25k more work',r=>dollar(r.h.rehab))]);
   body+=details('See every purchase year',lines(['Purchase',...rows.map(r=>r.c.n)],Array.from({length:16},(_,i)=>[i+2000,...data.map(d=>dollar(d[i]))])));
  }
  foot='The 2000–15 purchase windows overlap by nine years. Later anchors and revised data introduce hindsight. These simulations do not measure odds for a new buyer.';
  source='audit';next='backtest';nav='Backtesting'
 }else if(t==='timing'){
  summary=`${a.c.n} · ${a.h.sig} for an ${strategy}.`.replace('an rental','a rental');
  body=compare([by('Signal',r=>r.h.sig),by('Base',r=>r.h.when[0]??'—'),by('Bull',r=>r.h.when[1]??'—'),by('Bear',r=>r.h.when[2]??'—'),by('Parity note',r=>pct(r.h.beRate))]);
  foot='First green purchase under each assumed rate path. The benchmark moves toward 5.75%, 4.50% or 8% by 2030. A dash in the scenario rows means none by 2036. The base path gets the most weight by judgment. No odds are assigned.';
  source='results';next='cities';nav='Market screen'
 }else if(t==='sources'){
  summary='These figures combine metro-level estimates.';
  body=compare([...raw,by('Pooled sales',r=>esc(r.c.sample)),by('HPI geography',r=>esc(scope.Coverage.metros.find(m=>m.id===r.c.cbsa).quality))]);
  foot='Prices use pooled 2–4 unit sales, September–November 2026. Unit rents use 90% of October metro rent. Annual insurance is an estimate. Tax and vacancy rates are proxies. None is a verified quote for one building.';
  source='warehouse';next='data';nav='Data Library'
 }else if(t==='risk'){
  if(!custom){
   summary=`The ${name(a.c)} downside case ends at ${$money(a.sim.p10)} per owner relative to renting.`;
   body=compare([by('10th percentile',r=>dollar(r.sim.p10)),by('Median',r=>dollar(r.sim.p50)),by('90th percentile',r=>dollar(r.sim.p90)),by('Worst 5% mean',r=>dollar(r.sim.tail)),by('Win share in model',r=>pct(r.sim.simWin,1)),by('Reserve · 95th percentile',r=>$money(r.sim.reserve))]);
   foot='10,000 seeded ten-year simulations per market, including possible refinance, major repairs and early sales. The downside case is the tenth percentile. Path shares depend on assumptions and have no validated predictive interpretation.';
   source='risk';next='risk';nav='Risk simulator'
  }else{
   summary='Edited terms · deterministic stress only';
   body=compare([...measures,by('Stress + $25k work',r=>dollar(r.stress.gap-12500*(1+r.x.stock/100)**years))])+ (b?explainPair(rows):sensitivity(a));
   foot='Default simulation percentiles do not apply to edited inputs. The additional repair has no resale credit.';
  }
 }else if(t==='offer'){
  for(const r of rows)r.be=F.solve(r.x);
  summary=a.be.offer==null?'No interior price threshold in the search range.':`${name(a.c)} reaches parity at a price of ${$money(a.be.offer)}.`;
  body=compare([by('Price at parity',r=>$money(r.be.offer)),by('Rate at parity',r=>pct(r.be.rate)),by('Required unit rent',r=>$money(r.be.rent)),by('Required tenant yield',r=>pct(r.be.tenantYield)),by('First year ahead',r=>r.be.year??'—'),by('Max total initial work',r=>{let n=r.x.reno+2*r.d.gap/(1+r.x.stock/100)**years;return n<0?'Behind at $0':$money(n)}),measures[0]]);
  foot='Each line varies one assumption. The price test holds common expenses fixed. A dash means no threshold within the bounds tested. This price is conditional on a financial model and does not measure fair market value.'
 }else if(t==='cash'){
  summary=`${name(a.c)} · ${$money(Math.abs(a.d.first))} monthly ${a.d.first<0?'shortfall':'edge'} per owner.`;
  body=compare([by('Down payment / owner',r=>$money(r.x.p*r.x.down/200)),measures[2],measures[3],by('P&I · building / mo',r=>$money(F.pay(r.d.loan,r.x.rate,360))),by('PITI + MIP · building / mo',r=>$money(r.d.piti)),by('NOI · building / yr',r=>$money(r.d.noi)),by('Cap rate',r=>pct(r.d.cap)),by('Debt coverage',r=>r.d.dscr==null?'—':r.d.dscr.toFixed(2)+'×'),measures[0]]);
  foot='Year one. The monthly edge includes the housing benefit when living in one unit. Net operating income and debt coverage use collected rent only. The cash due covers the down payment, closing costs and initial work.'
 }else{
  summary=pairSummary;body=compare(measures)+(b?explainPair(rows):sensitivity(a))
 }
 const fixed=['sources','history','timing','rank'].includes(t)||t==='risk'&&!custom;
 if(!fixed)body+=details('Review purchase assumptions',compare(raw));
 if(!fixed||t==='rank')foot+=' Joint operating stress cuts unit rents by 10%, adds two vacancy points and 25% to premiums, and raises upkeep to 2% with a $4,000 floor.';
 const note=`<div class="row"><span class="tag">${tag}</span><span class="tag">${topics[t]}</span>${t==='rank'?'':rows.map(r=>`<span class="tag">${esc(r.c.n)}${q.usedDefault?' · selected':''}</span>`).join('')}${!fixed||t==='rank'?strip(q.mods):''}</div>`;
 const buttons=members.slice(0,2).map(r=>open(members.length>1?name(r.c):nav,next,r.c.id)).join('');
 const assumptions=!fixed||t==='rank'?` ${years} years, ${pct(a.x.rate)} note and ${pct(a.x.stock)} annual fund return. Both owners share costs equally. Comparisons use the same cash and assume no refinance. ${q.inv?'':'FHA eligibility requires a local check.'}`:'';
 return {summary,rows,members,html:`${note}<h2>${esc(summary)}</h2>${body}<p class="muted small">${esc(foot.trim()+assumptions)}</p><div class="between"><div class="row">${buttons}</div><a class="small" href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/${source}.md" target="_blank" rel="noopener">Evidence & method ↗</a></div>${custom?'<small>Links open the standard market view. Custom inputs stay in this answer.</small>':''}`}
}


function render(root,ctx){
 const samples=['Detroit vs Pittsburgh as a pure rental','Top 5 cities under $250k','What can I offer in Cleveland at 6%?','Stress test Memphis with $25k repairs','How did Rochester do in 2006?','Why does Philadelphia win?','Cash flow in Albany at 6% with rent $1,400','What is the downside in Pittsburgh?'];
 const key=ctx.city.n.split(',')[0];
 const choices=[`What moves the result in ${key}?`,...samples];
 root.innerHTML=`<div class="stack"><section class="panel stack"><div class="between"><div class="eyebrow">Private · runs in your browser</div><span class="tag">English · 53 duplex markets</span></div><h2>What would you like to test?</h2>
 <form class="stack" autocomplete="off"><label>Ask about the selected market or name up to two cities<input aria-label="Investment question" required type="search" maxlength="400" placeholder="Detroit vs Pittsburgh at 6% with $25k repairs" /></label>
 <div class="between"><div class="row"><button class="primary" type="submit">Run analysis</button><button type="button" data-clear>Clear</button></div><span class="muted small">Each question starts fresh. Check the interpreted terms below.</span></div></form>
 <div class="row">${choices.slice(1,5).map((t,i)=>`<button data-question="${i+1}" class="small">${esc(t)}</button>`).join('')}</div>
 ${details('More questions & accepted inputs',`<div class="row">${choices.slice(5).map((t,i)=>`<button data-question="${i+5}" class="small">${esc(t)}</button>`).join('')}</div>
 <p style="margin-top:12px">Try “Pittsburgh, price $190k, rent $1,250, mortgage 6%, repairs $25k, 8 years”. Use one value per term. Price and initial repairs apply to the whole duplex. Rent is monthly per unit. Rates are actual note rates, including any investor spread. Other inputs include vacancy, appreciation, rent growth, fund return, annual insurance, tax rate and down payment.</p>
 <p>Annual percentages are absolute. Avoid relative changes, complex conditions and addresses. Initial financing follows the selected strategy. The same edits apply to both cities. For ranking, “under $250k” limits the purchase price. For a historical entry year, choose 2000–15.</p>
 <p>Topics are matched to labeled example questions by a small nearest-neighbor classifier with explicit rules. A parser extracts supported values, then financial functions calculate each response. It can misread questions or skip unsupported wording. This tool cannot access live listings, browse the web or determine financing eligibility. <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/analyst.md" target="_blank" rel="noopener">How it works ↗</a></p>`)}
 </section><section class="panel stack" aria-label="Analysis" aria-live="polite" data-output></section></div>`;
 const input=root.querySelector('input'),out=root.querySelector('[data-output]');
 function run(){
  const q=parse(input.value,ctx),r=q.error?q:answer(q);
  if(r.error){out.innerHTML=`<div class="notice">${esc(r.error)}</div>`;return}
  out.innerHTML=r.html;
  out.querySelectorAll('[data-drill]').forEach(b=>b.onclick=()=>ctx.go(b.dataset.drill,+b.dataset.market,q.inv))
 }
 root.querySelector('form').onsubmit=e=>{e.preventDefault();run()};
 root.querySelectorAll('[data-question]').forEach(b=>b.onclick=()=>{input.value=choices[+b.dataset.question];run()});
 root.querySelector('[data-clear]').onclick=()=>{input.value='';out.innerHTML='<p class="muted">Choose a suggested question or type your own.</p>';input.focus()};
 input.oninput=()=>{out.innerHTML='<p class="muted">Run the analysis to apply the new wording.</p>'};
 input.value=choices[0];run()
}
scope.Analyst={route,parse,evaluate,contributions,answer,render};

})(window);
