const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({args:['--no-sandbox']})
try{
for(const width of [1400,390]){
 const p=await b.newPage({viewport:{width,height:880}})
 p.setDefaultTimeout(20000)
 const errors=[]
 p.on('pageerror',e=>{console.log('Browser error',e);errors.push(e)})
 const goto=path=>p.goto('http://127.0.0.1:8765/'+path),click=selector=>p.locator(selector).first().click(), check=async label=>{
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'overflow '+label)
  assert.equal(errors.length,0)
  console.log('CHECK browser',width,label)
 }
 await goto('plan.html')
 await p.waitForSelector('#map path')
 assert.equal(await p.locator('#map path').count(),3109)
 await p.selectOption('#layer','hpi');await p.selectOption('#mapYear','2015')
 await p.selectOption('#zoom','NY');await check('map')
 if(width===1400){
  await click('#spans summary')
  await click('[data-do=period][data-id="5"]')
  await click('[data-do=weather]')
  await p.waitForFunction(()=>document.getElementById('loading').innerText.includes('Updated'),null,{timeout:60000})
  assert.ok((await p.innerText('#weatherStamp')).includes('2021–2025'))
  await click('#spans summary')
 }
 await click('button[data-id="rank"]');await p.selectOption('#mode','growth')
 await p.selectOption('#density','rural');await check('ranking')
 await p.selectOption('#level','z');await p.selectOption('#mode','zip')
 await click('#scorelist [data-do=pick]');await p.waitForSelector('#comparison');await check('insurance')
 await p.fill('#q','10462');await click('#matches [data-id="z10462"]')
 assert.ok((await p.innerText('#screen')).includes('$2,448'))
 await click('#screen [data-id="c36005"]')
 await click('#screen [data-do=local]');await p.waitForSelector('[data-note]')
 await check('local')
 await click('[data-id="budget"]');await p.selectOption('#partners','2')
 await p.selectOption('#buyYear','7');await p.waitForSelector('#forecast table');await check('buying')
 await click('[data-id="history"]');await p.selectOption('#histHold','10');await check('history')
 for(const signal of ['price','jobs','sites']){
  await p.selectOption('#histHold','5')
  await p.selectOption('#signal',signal)
  const txt=await p.locator('#screen .cards').innerText()
  assert.ok(!txt.includes('—'))
  console.log('CHECK signal',signal,txt.replaceAll('\n',' '))
 }
 await click('[data-id="data"]');await check('sources')
 await goto('climate.html#z10462,c36005')
 await p.waitForSelector('[data-series] table');assert.equal(await p.locator('[data-series]').count(),2)
 for(const span of [3,5,10,20,30]){
  await p.getByRole('button',{name:span+' years',exact:true}).click()
  await p.waitForFunction(n=>[...document.querySelectorAll('[data-series]')].every(el=>el.innerText.includes((2026-n)+'–2025')),span)
 }
 await p.fill('#f0','2050');await p.fill('#f1','2054');await click('#apply')
 await p.waitForFunction(()=>document.body.innerText.includes('2050–2054 warming'))
 await check('periods');await p.close()
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})