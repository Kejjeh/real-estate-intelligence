'use strict';
// Exercise only the publicly released application. Browser profile and PDF stay ephemeral.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const home='https://kejjeh.github.io/real-estate-intelligence/';
async function check(browser,width,height){
 const mobile=width<700,context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 const page=await context.newPage(),errors=[];
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const open=async t=>{
  if(mobile)await page.click('#menu');
  await page.click('[data-tab="'+t+'"]');
  await page.waitForURL(url=>url.hash.startsWith('#'+t+'/'));
  assert.ok(await page.locator('h1#heading').isVisible())
 };
 await page.goto(home,{waitUntil:'load'});
 await page.locator('.hero-map svg').waitFor();
 await page.click('#theme');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 await open('cities');
 await page.selectOption('#scope','strict');
 assert.equal(await page.locator('#rankings tbody tr').count(),7);
 await page.click('#rental');
 assert.equal(await page.locator('#rankings tbody tr').count(),4);
 await page.fill('#filter','Pittsburgh');
 await page.click('#rankings tbody [data-city]');
 assert.equal(await page.locator('#profile h2').innerText(),'Pittsburgh, PA');
 await open('map');
 await page.selectOption('#atlas-layer','hpiYoY');
 await page.selectOption('#atlas-scope','100');
 assert.equal(await page.locator('circle[data-metro]').count(),100);
 await page.click('[data-zoom="1"]');
 await open('risk');
 await page.locator('[data-status]').filter({hasText:'Complete'}).waitFor();
 assert.ok(await page.locator('[data-output] svg').count()>=2);
 const base=await page.locator('[data-output]').innerText();
 await page.selectOption('select[name=scenario]','housing');
 await page.click('[data-risk] button[type=submit]');
 await page.locator('[data-status]').filter({hasText:'Complete'}).waitFor();
 assert.notEqual(await page.locator('[data-output]').innerText(),base);
 await open('landlord');
 const calc=page.locator('[data-finres]');
 const before=await calc.innerText();
 await page.fill('input[name=p]','310000');
 await page.waitForFunction(prev=>document.querySelector('[data-finres]').innerText!==prev,before);
 await page.locator('[data-finres] .kpi').first().waitFor();
 assert.ok(!page.url().includes('310000'));
 await page.click('[data-op="reset"]');
 await page.click('#theme');
 await open('pricing');
 assert.equal(await page.locator('#locTable tbody tr').count(),387);
 await open('score');
 await page.locator('#exportBook').waitFor();
 await open('proof');
 await page.selectOption('#city','41');
 await page.click('[data-duplex="1"]');
 await page.selectOption('#dp-scenario','claim');
 await page.click('#dp-review');
 assert.equal(await page.inputValue('[data-dg="r2"]'),'825');
 await page.click('#dg-transaction summary');
 await page.selectOption('[data-tx="k"]','r2');
 await page.selectOption('[data-tx="status"]','Conflict');
 await page.click('[data-tx="add"]');
 assert.match(await page.innerText('[data-tx="rows"]'),/Conflict/);
 console.log('Four-market study and private transaction review passed',width);
 await open('proof');
 await page.selectOption('#city','54');
 await page.locator('#roc-detail').waitFor();
 assert.equal(await page.locator('[data-roc]').count(),5);
 await page.click('[data-roc="4"]');
 assert.match(await page.innerText('#roc-detail'),/21 open violations/);
 await page.click('#roc-review');
 assert.equal(await page.inputValue('[data-dg="tax"]'),'3506');
 await open('proof');
 await page.selectOption('#city','14');
 assert.equal(await page.locator('[data-case]').count(),12);
 await open('ballot');
 await page.locator('#lockVotes').waitFor();
 await open('draft');
 await page.click('#owner');
 await page.locator('#lineup button').filter({hasText:'Memphis'}).first().click();
 assert.ok(page.url().endsWith('/45/owner/54'));
 await page.reload();
 assert.equal(await page.locator('#city1').inputValue(),'54');
 await open('overview');
 if(!mobile){
  const pdf=await page.pdf({landscape:true,format:'Letter',preferCSSPageSize:true});
  assert.ok(pdf.length>20000&&pdf.slice(0,5).toString()==='%PDF-');
  console.log('Print produced',pdf.length,'bytes');
 }
 await page.locator('.showcase a.cta').click();
 await page.waitForURL(url=>url.hash==='#draft/14/rental/28');
 const advance=page.locator('#content #next');
 const titles=['The opening numbers.', 'The rent was optimistic.', 'The bills come in.', 'The roof needs work.', 'You have to sell in year 3.'];
 for(const title of titles){
  await advance.click();
  assert.equal(await page.locator('#content #title').innerText(),title);
 }
 await page.getByText('Renting and investing wins.',{exact:true}).waitFor();
 await open('partners');
 await page.locator('[data-pt-one]').click();
 assert.equal(await page.locator('[data-pt-slider]').getAttribute('max'),'10');
 await page.locator('[data-pt-reset]').click();
 assert.equal(await page.locator('[data-pt-slider]').getAttribute('max'),'25');
 await open('validation');
 await page.locator('[data-era="crash"]').click();
 assert.equal(await page.locator('[data-first]').inputValue(),'2007');
 assert.equal(await page.locator('[data-last]').inputValue(),'2010');
 await page.locator('[data-cohort]').selectOption('core');
 await open('building');
 await page.locator('#bx-count').selectOption('4');
 await page.locator('#bx-go').click();
 await page.waitForURL(url=>url.hash.startsWith('#report/'));
 await page.locator('#makePdf').waitFor();
 assert.match(await page.locator('#casePick option:checked').textContent(),/3D Explorer/);
 assert.match(await page.locator('#content').innerText(),/4 units/);
 console.log('Live game, buyout reset, validation interval and four-unit report passed',width);
 await open('cities');
 await page.click('#reset');
 await page.selectOption('#city','14');
 await page.click('#owner');
 const cities=async()=>page.locator('#rankings tbody tr').evaluateAll(rows=>Object.fromEntries(rows.map(row=>[row.querySelector('[data-city]').dataset.city,parseFloat(row.cells[4].innerText)])));
 const liveIn=await cities();
 assert.equal(Object.keys(liveIn).length,53);
 assert.match(await page.locator('#profile [data-local-law]').getAttribute('href'),/^https:/);
 const yieldCell=page.locator('#rankings tr.focus td').nth(4);
 assert.equal(await yieldCell.innerText(),'10.63%');
 await page.click('#rental');
 assert.equal(await yieldCell.innerText(),'21.26%');
 const leased=await cities();
 assert.equal(Object.keys(leased).length,53);
 for(const [id,yieldPct] of Object.entries(liveIn)){
  assert.ok(yieldPct>0&&Math.abs(2*yieldPct-leased[id])<.016,'Tenant yield mismatch '+id);
 }
 console.log('All 106 displayed tenant yields checked',width);
 await page.click('#evidenceOrder');
 await page.selectOption('#grade','A');
 assert.equal(await page.locator('#rankings tbody tr').count(),8);
 await page.click('#compareMode');
 await page.waitForURL(url=>url.hash==='#compare/14/rental');
 assert.equal(await page.locator('.cp-card').count(),4);
 assert.equal(await page.locator('[data-cp-grid] tbody tr').count(),53);
 await open('all');
 await page.selectOption('#city','387');
 assert.match(await page.locator('#as-profile').innerText(),/Carson City/);
 assert.equal(await page.locator('#as-rows tbody tr').count(),387);
 await page.click('#compareMode');
 await page.waitForURL(url=>url.hash==='#scenarios/387/rental');
 assert.equal(await page.locator('[data-cp-grid] tbody tr').count(),387);
 await open('areas');
 assert.equal(await page.locator('#city option').count(),387);
 assert.match(await page.locator('#pc-title').innerText(),/Carson City/);
 await page.selectOption('#city','28');
 assert.match(page.url(),/#areas[/]28[/]rental[/]42003/);
 assert.equal(await page.locator('#pc-tract option').count(),4);
 assert.match(await page.locator('#pc-external').getAttribute('href'),/www.arcgis.com/);
 // Validate every market on the public build without requesting third-party images.
 if(!mobile){
  const metros=await page.locator('#city option').evaluateAll(items=>items.map(o=>[o.value,o.textContent]));
  const starts=new Set();
  for(const [id,name] of metros){
   await page.selectOption('#city',id);
   const sample=await page.evaluate(()=>({
    title:document.querySelector('#pc-title').textContent,
    tract:document.querySelector('#pc-tract').value,
    results:document.querySelectorAll('#pc-results .kpi').length,
    maps:document.querySelectorAll('#pc-tiles img').length
   }));
   assert.equal(sample.title,name);
   assert.match(sample.tract,/^[0-9]{11}$/);
   assert.ok(page.url().endsWith('#areas/'+id+'/rental/'+sample.tract),name);
   assert.equal(sample.results,4,name);
   assert.equal(sample.maps,0,name);
   starts.add(sample.tract);
   // Throttle route changes to keep the browser history API responsive.
   await page.waitForTimeout(135);
  }
  assert.equal(starts.size,387);
  console.log('All 387 public parcel views rendered with distinct starting tracts and four calculator results.');
 }
 await page.selectOption('#city','387');
 await open('districts');
 assert.match(await page.locator('#content h2').first().innerText(),/Carson City/);
 await open('map');
 await page.selectOption('#atlas-scope','all');
 await page.selectOption('#atlas-layer','rent2');
 assert.match(await page.locator('#atlas-count').innerText(),/387 with data/);
 await open('draft');
 await page.selectOption('#city','14');
 await page.click('#owner');
 assert.equal(await page.locator('#content #yield0').innerText(),'10.63%');
 await page.click('#rental');
 assert.equal(await page.locator('#content #yield0').innerText(),'21.26%');
 await open('acquire');
 for(const id of ['28','35','51','54','41','14','22','23','33','45']){
  await page.selectOption('#city',id);
  assert.ok(await page.locator('#ac-view tbody tr').count()>0);
 }
 await page.click('[data-ac="watch"]');
 assert.ok(page.url().endsWith('/watch'));
 await page.selectOption('#watch-filter','all');
 assert.ok(await page.locator('[data-watch]').count()>=12);
 await page.selectOption('#watch-city','54');
 assert.ok(await page.locator('[data-watch]').count()>=3);
 console.log('Live duplex watch passed',width,await page.evaluate(()=>ListingSnapshot.date));
 await page.click('[data-ac="feed"]');
 assert.ok(page.url().endsWith('/feed'));
 await page.reload();
 await page.locator('[data-lead="0"]').waitFor();
 assert.ok(await page.locator('[data-lead]').count()>0);
 await page.click('[data-lead="0"]');
 assert.equal(await page.inputValue('#city'),'23');
 assert.equal(await page.inputValue('#ac-p'),'');
 await page.click('[data-ac="results"]');
 assert.match(await page.locator('#ac-view').innerText(),/0 sold/);
 console.log('Verified ten acquisition views, unpriced city inventory and empty private outcomes',width);
 await open('rents');
 await page.click('#owner');
 const population=await page.evaluate(()=>({
  ids:Rents.study.map(String),assessors:Rents.coverage().filter(a=>a.roll).length,zips:Object.keys(LocalStudy.zips).length,
  mix:Object.keys(LocalStudy.mix).length,rolls:Object.keys(LocalStudy.more).length,
  tracts:Object.values(LocalStudy.tracts).flat().length,
  local:Object.values(Acquired).filter(d=>d.samples?.length).length
 }));
 assert.equal(population.ids.length,25);
 assert.ok(population.assessors>=25);
 await page.selectOption('#city','199');
 assert.match(await page.innerText('#rt-stock'),/Broome County/);
 await page.selectOption('#city','54');
 await page.fill('#rt-zip','14621');
 assert.match(await page.innerText('#rt-recent'),/Monthly cash/);
 await page.click('#rt-latest');
 assert.match(await page.innerText('#dg-results'),/Total funding through early sale/);
 await open('rents');
 assert.equal(population.zips,23611);
 assert.equal(population.mix,23611);
 assert.equal(population.tracts,9901);
 assert.ok(population.rolls>=10&&population.local>=7);
 if(!mobile)for(const id of population.ids){
  await page.selectOption('#city',id);
  assert.equal(await page.inputValue('#city'),id);
  assert.ok(await page.locator('#rt-county option').count()>0,id);
  assert.ok(await page.locator('#rt-tracts tbody tr').count()>0,id);
 }
 await page.selectOption('#city','35');
 await page.fill('#rt-zip','44114');
 assert.match(await page.locator('#rt-local').innerText(),/small or uncertain/);
 await page.selectOption('#city','28');
 await page.fill('#rt-zip','15210');
 assert.match(await page.locator('#rt-local').innerText(),/933/);
 await page.click('#rt-review');
 assert.equal(await page.inputValue('[data-dg="r2"]'),'660');
 assert.equal(await page.inputValue('[data-dg="other"]'),'25000');
 await page.fill('[data-dg="roof"]','26917');
 assert.match(await page.locator('#dg-bid').innerText(),/51,917/);
 assert.ok(!page.url().includes('26917'));
 assert.match(await page.locator('#dg-results').innerText(),/Review incomplete/);
 await open('move');
 assert.equal(await page.locator('#mv-all tbody tr').count(),387);
 await page.click('#mv-owner2');
 await page.selectOption('#mv-other','33340');
 await open('areas');
 await page.locator('#mt-summary').waitFor();
 await open('acquire');
 await page.click('[data-ac="board"]');
 assert.equal(await page.locator('#ib-start').count(),1);
 console.log('Rent coverage, weak proxy warning, repair and lease transfer, two-owner review, comparable sales and monitored CSV passed',width,JSON.stringify(population));
 console.log('Live yields, evidence sorting, four strategies, 387 metro scenarios and county detail passed',width);
 assert.deepEqual(errors,[]);
 console.log('Live checks passed',width,height);
 await context.close();
}
(async()=>{
 const browser=await chromium.launch();
 try{await check(browser,1440,960);await check(browser,390,844)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


