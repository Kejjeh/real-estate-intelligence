'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['data/markets','data/context','data/coverage','finance','atlasstudy'])require('../site/'+file+'.js');
const {initial,scenario,inputs}=AtlasStudy;
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);
assert.equal(Coverage.metros.length,387);
assert.equal(new Set(Coverage.metros.map(m=>m.rank)).size,387);
for(const m of Coverage.metros){
 const a=MetroContext.rows[m.id];
 assert.ok(a,m.n);
 const h=scenario(a,false),r=scenario(a,true);
 near(h.tenant*2,r.tenant);
 near(h.saved,(a.rent2-initial.utilities)/2);
 near(r.saved,0);
 near(r.annualPremium,h.annualPremium*1.25);
 near(r.taxPct,h.taxPct*1.15);
 near(h.taxPct,100*(m.id==='35620'?10000:a.tax)/a.value);
 for(const [inv,d] of [[false,h],[true,r]]){
  const x=inputs(a,inv,initial);
  near(d.tenant*(1-x.v/100),d.effective);
  near(d.edge,d.flow+d.saved);
  near(d.entry,initial.price*(inv?.28:.065)/2);
  const y=Finance.run(x).years[0];
  near(d.flow*24,y.noi-y.debt-y.mip);
  near(d.coc,d.flow*1200/d.entry);
  const gap=p=>Finance.run(inputs(a,inv,initial,p),true).gap;
  assert.ok(Number.isFinite(d.ceiling));
  near(gap(d.ceiling),0,.05);
  assert.ok(gap(d.ceiling+1)<0);
  assert.ok(gap(d.ceiling-1)>0);
  const alt=scenario(a,inv,{...initial,price:420000});
  near(alt.ceiling,d.ceiling);
  assert.ok(alt.gap<d.gap);
 }
}
const a=MetroContext.rows['19820'];
assert.ok(scenario(a,false,{...initial,rate:6}).ceiling>scenario(a,false).ceiling);
assert.equal(scenario({...a,tax:null},false).ceiling,null);
assert.equal(scenario(a,true,{...initial,utilities:a.rent2}).ceiling,null);
console.log('All 774 metro thresholds verified above and below parity. Cash, housing and tenant yields reconcile.');
if(process.env.TEST_UI==='1'){
 const {JSDOM}=require('jsdom');
 const root=new JSDOM('<div id="root"></div>').window.document.querySelector('#root');
 const pick=s=>root.querySelector(s);
 let selected,output;
 global.Exports={save:(_,rows)=>{output=rows}};
 const render=(id,inv)=>AtlasStudy.render(root,{city:{cbsa:id},inv,select:m=>selected=m});
 render('35620',false);
 assert.match(pick('#as-profile').textContent,/\$10,000\+/);
 assert.equal(root.querySelectorAll('tbody tr').length,387);
 pick('#as-filter').value='Carson City';pick('#as-filter').dispatchEvent(new root.ownerDocument.defaultView.Event('input'));
 assert.equal(root.querySelectorAll('tbody tr').length,1);
 pick('tbody button').click();assert.equal(selected,387);
 render('16180',true);
 assert.equal(pick('#as-filter').value,'Carson City');
 assert.equal(pick('#as-profile a').getAttribute('href'),'#districts/387/rental');
 pick('[name="price"]').value=400000;pick('[type=submit]').click();
 assert.match(pick('#as-profile').textContent,/400,000/);
 pick('#as-reset').click();pick('[data-as-key=ceiling]').click();pick('#as-csv').click();
 assert.equal(output.length,388);
 assert.ok(output[1][1]>=output[2][1]);
 assert.ok(output.some(row=>row.includes('$10,000+')));
 assert.ok(output.every(row=>row.length===output[0].length));
 console.log('Checked search, selection, toggles, export, tax floor, sorting and reset.')
}

