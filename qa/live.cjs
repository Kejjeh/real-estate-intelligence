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
  assert.ok(await page.locator('h1').isVisible())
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
 await open('overview');
 if(!mobile){
  const pdf=await page.pdf({landscape:true,format:'Letter',preferCSSPageSize:true});
  assert.ok(pdf.length>20000&&pdf.slice(0,5).toString()==='%PDF-');
  console.log('Print produced',pdf.length,'bytes');
 }
 await page.locator('.showcase a.cta').click();
 await page.waitForURL(url=>url.hash==='#draft/14/rental');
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
 assert.deepEqual(errors,[]);
 console.log('Live checks passed',width,height);
 await context.close();
}
(async()=>{
 const browser=await chromium.launch();
 try{await check(browser,1440,960);await check(browser,390,844)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

