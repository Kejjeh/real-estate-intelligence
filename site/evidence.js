/* A relative screen for the depth and alignment of the 53 public benchmarks. */
(() => {
 'use strict';
 const atlas=new Map(Coverage.metros.map(m=>[m.id,m]));
 const salesPoints={'150+':60,'50–149':40,'15–49':20,'<15':0};
 const joint={A311:'Washington–Baltimore',A421:'Los Angeles–Riverside'};
 const region={'0100':'Northeast','0200':'Midwest','0300':'South','0400':'West'};
 const labels={A:'Strong',B:'Moderate',C:'Limited',D:'Sparse'};
 const costs={A:0,B:5,C:10,D:15};
 const counties=new Set(['40380','10580','25540']);
 const base='https://github.com/Kejjeh/real-estate-intelligence/blob/main/';
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 function get(c){
  const id=String(c.cbsa),m=atlas.get(id);
  if(!m||!Object.hasOwn(salesPoints,c.sample)) throw Error('Evidence requires a supported investment market with a sales band');
  const hpiMatch=String(c.area)===id, saleMatch=String(c.rid)===id;
  const local=/^A\d{3}$/.test(c.cpi), shared=joint[c.cpi];
  const taxSource=counties.has(id)?'county':id==='35620'?'city':'metro';
  const sales=salesPoints[c.sample], geography=10*Number(hpiMatch)+10*Number(saleMatch);
  const history=local?(shared?5:10):0, tax=taxSource==='metro'?10:0;
  const score=sales+geography+history+tax;
  const grade=!sales?'D':score>=85?'A':score>=60?'B':score>=35?'C':'D';
  return {grade,score,label:labels[grade],penalty:costs[grade],sales,geography,history,tax,taxSource,
   hpiMatch,saleMatch,series:shared?shared+' shared index':local?'Local index':(region[c.cpi]||'Other')+' regional index',
   area:m.fh,division:m.quality==='Division proxy'};
 }
 // Subtract a fixed penalty so a weak grade can never improve a negative outcome.
 function adjust(c,caseData=c){
  const margin=Number.isFinite(caseData.score)?caseData.score:100*caseData.stress/c.p;
  if(!Number.isFinite(margin))throw Error('Evidence sort requires a strategy case');
  return +((margin-get(c).penalty).toFixed(2));
 }
 function badge(c){
  const e=get(c);
  return `<span class="tag" title="Relative evidence · ${e.score}/100 · judgment" aria-label="Evidence grade ${e.grade}, ${e.label}"><b>${e.grade}</b> · ${e.label}</span>`;
 }
 function panel(c){
  const e=get(c),band=c.sample==='<15'?'Fewer than 15':c.sample;
  const field=(name,n,max,s)=>`<div class="line"><div class="between"><strong>${name}</strong><span>${n} / ${max}</span></div><div class="small muted">${s}</div></div>`;
  const sale=e.saleMatch?'Sales match the metro code.':'Sales use another area code. Check the boundaries.';
  const price=e.hpiMatch?'The price index uses the metro code.':e.division?'The price index covers a division of the metro.':'The price index uses another area code.';
  const reason=!e.sales?'Fewer than 15 sales cap the grade at D.':e.sales===20?'Verify comparable duplex sales first.':e.geography<20?'Check that the property falls inside the areas used for pricing.':'Check unit size and actual leases against the metro rent estimate.';
  const source=e.taxSource==='county'?'County proxy':e.taxSource==='city'?'New York City Class 1 proxy':'Metro owner tax proxy';
  return `<details class="evidence">
   <summary>Data confidence · ${badge(c)} · ${e.score}/100</summary>
   <p>This grade compares the depth and geographic fit of the inputs across 53 metros. ${reason}</p>
   <div class="grid2">
    <div>
     ${field('Recent sales',e.sales,60,`${esc(band)} reported sales from September to November 2026. Prices pool two-, three- and four-unit buildings.`)}
     ${field('Geographic match',e.geography,20,`${price} ${sale} Metro ${esc(c.cbsa)} · FHFA ${esc(c.area)} · Redfin ${esc(c.rid)}.`)}
    </div>
    <div>
     ${field('Early rent history',e.history,10,`${esc(e.series)} (CPI ${esc(c.cpi)}) extends estimates back to 2000. Local multifamily ZORI begins in ${esc(c.zori)}.`)}
     ${field('Tax geography',e.tax,10,`${source} · ${Number(c.t).toFixed(2)}% in the owner case. Recheck assessment changes, exemptions and the property's classification.`)}
    </div>
   </div>
   <p class="small muted" style="margin-top:12px">Even grade A uses a broad home price index, estimated rents, a state insurance proxy and vacancy across rental types. Confirm legal units, leases, an insurance quote and current local rules before bidding.</p>
   <div class="notice">Judgment only. A starts at 85, B at 60 and C at 35. The evidence ranking deducts 0, 5, 10 or 15 points respectively for grades A through D from the stressed gap as a percentage of price. This grade deducts ${e.penalty} points for sorting only. The modeled dollars and signal stay unchanged. <a href="${base}docs/evidence.md" target="_blank" rel="noopener">Grade rules ↗</a> · <a href="${base}DATA_SOURCES.md" target="_blank" rel="noopener">Sources ↗</a></div>
  </details>`;
 }
 window.Evidence=Object.freeze({get,adjust,badge,panel});
})();
