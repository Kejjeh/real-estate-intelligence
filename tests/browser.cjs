'use strict';

// Run from the repository root with the Playwright package and Chromium installed.
// The static server intentionally uses a project prefix, as on GitHub Pages.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const site = path.resolve(__dirname, '../site');
const prefix = '/test-project/';
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.geojson': 'application/geo+json', '.csv': 'text/csv', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon'
};
const tabs = ['overview', 'analyst', 'cities', 'compare', 'all', 'scenarios', 'map', 'districts', 'areas', 'acquire', 'rents', 'diligence', 'move', 'draft', 'replay',
  'partners', 'deals', 'landlord', 'buy', 'property', 'building', 'report',
  'backtest', 'risk', 'clusters', 'lab', 'validation', 'data', 'methods', 'pricing','proof','score','ballot'];

async function serve(req, res) {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname === '/favicon.ico') return res.writeHead(204).end();
    if (!pathname.startsWith(prefix)) return res.writeHead(404).end();
    const file = path.resolve(site, pathname.slice(prefix.length) || 'index.html');
    if (!file.startsWith(site + path.sep)) return res.writeHead(403).end();
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}

async function checkLayout(page, label, width) {
  const dimensions = await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const viewport = document.documentElement.clientWidth;
    const actual = document.scrollingElement.scrollWidth;
    const offenders = [];
    if (actual > viewport + 1) {
      for (const node of document.querySelectorAll('body *')) {
        if (node.getBoundingClientRect().right <= viewport + 1) continue;
        if (node.parentElement?.closest('.table-wrap, .scroll')) continue;
        offenders.push(node.tagName.toLowerCase() + '#' + node.id + '.' + node.className);
        if (offenders.length === 8) break;
      }
    }
    return { viewport, actual, offenders };
  });
  assert.ok(dimensions.viewport <= width + 1, label + ' missing responsive viewport ' + JSON.stringify(dimensions));
  assert.ok(dimensions.actual <= dimensions.viewport + 1, label + ' page overflow ' + JSON.stringify(dimensions));
}

async function checkPage(page, tab, width, report) {
  await page.waitForURL(url => url.hash.split('/')[0] === '#' + tab);
  await page.locator('h1:visible').first().waitFor();
  await page.locator('#content').waitFor();
  // Playwright CSS locators pierce the game's open shadow root. A text read on
  // the host alone can be empty even when the game is fully interactive.
  if (tab === 'draft') await page.locator('#content #title').waitFor();
  else await page.waitForFunction(() => document.getElementById('content')?.innerText.trim().length > 30);
  assert.ok((await page.locator('h1:visible').first().innerText()).trim(), 'Missing heading for ' + tab);
  await checkLayout(page, tab, width).catch(err => report(err.message));
  return page.locator(tab === 'draft' ? '#content #title' : '#content').innerText();
}

async function checkDownload(page, ext) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator(ext === 'pdf' ? '#makePdf' : '[data-export="' + ext + '"]:visible').first().click()
  ]);
  assert.equal(path.extname(download.suggestedFilename()).toLowerCase(), '.' + ext);
  assert.equal(await download.failure(), null);
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  if (ext === 'csv') {
    const lines = body.toString('utf8').trim().split(/\r?\n/);
    assert.ok(lines.length >= 3 && lines[0].includes(','), 'Missing Cities CSV header or rows');
    assert.match(body.toString('utf8'), /Cleveland|Pittsburgh|Milwaukee|Buffalo/i);
  } else if (ext === 'pdf') {
    assert.equal(body.subarray(0, 4).toString('ascii'), '%PDF', 'Missing PDF signature');
    assert.ok(body.includes(Buffer.from('%%EOF')), 'Missing PDF trailer');
  } else {
    assert.equal(body.readUInt32LE(0), 0x04034b50, 'Missing ZIP signature');
    for (const part of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']) {
      assert.ok(body.includes(Buffer.from(part)), 'Missing workbook part ' + part);
    }
  }
  await download.delete();
}

async function checkProperty(page, width) {
  const id = 'CI local deal';
  await page.locator('#pr-form [name="address"]').fill(id);
  await page.locator('#pr-form [name="units"]').fill('3');
  await page.locator('#pr-rents [name="rent3"]').waitFor();
  await page.locator('#pr-results .kpi').first().waitFor();
  const results = page.locator('#pr-results');
  const before = await results.innerText();
  await page.locator('#pr-form [name="p"]').fill('317123');
  await page.waitForFunction(old => document.querySelector('#pr-results .kpi') &&
    document.getElementById('pr-results').innerText !== old, before);
  await page.locator('#content [data-action="save"]').click();
  const saved = page.locator('#pr-list').getByText(id, { exact: false }).first();
  await saved.waitFor();
  await checkLayout(page, 'property watchlist', width);
  await page.reload();
  await saved.waitFor();
  assert.ok(!decodeURIComponent(page.url()).includes(id), 'Local input in URL');
}

async function checkBacktest(page) {
  const length = page.locator('#bt-length');
  await length.selectOption('5');
  assert.equal(await page.locator('#bt-year option').count(), 21, 'Wrong 5-year cohort count');
  assert.ok(await page.locator('#bt-scenario').isDisabled());
  await length.selectOption('10');
  assert.equal(await page.locator('#bt-year option').count(), 16, 'Wrong 10-year cohort count');
  assert.ok(await page.locator('#bt-scenario').isEnabled());
}

async function checkStudio(page, tab, width) {
  const content = page.locator('#content');
  switch (tab) {
    case 'cities': {
      await page.locator('#evidenceOrder').click();
      assert.equal(await page.locator('#evidenceOrder').getAttribute('aria-pressed'),'true');
      await page.selectOption('#grade','D');
      assert.equal(await page.locator('#rankings tbody tr').count(),3);
      await page.click('#reset');
      await page.selectOption('#city','14');
      const result=async()=>parseFloat(await page.locator('#rankings tbody tr.focus td').nth(4).innerText());
      assert.equal(await result(),10.63);
      assert.ok((await page.locator('#profile [data-local-law]').getAttribute('href')).startsWith('https://'));
      assert.match(await page.locator('#profile').innerText(),/qualifying tracts/);
      await page.click('#rental');
      assert.equal(await result(),21.26);
      await page.click('#owner');
      break;
    }
    case 'compare': case 'scenarios': {
      assert.equal(await page.locator('.cp-card').count(),4);
      const grid=page.locator('[data-cp-grid] tbody tr');
      assert.equal(await grid.count(),tab==='compare'?53:387);
      await page.selectOption('[data-cp-move]','4');
      await page.selectOption('[data-cp-case]','stress');
      await page.locator('[data-cp-year]').fill('3');
      assert.equal(await page.locator('[data-cp-marker]').innerText(),'3');
      await page.click('[data-cp-reset]');
      await checkLayout(page, tab+' year comparison', width);
      break;
    }
    case 'all': {
      assert.equal(await page.locator('#as-rows tbody tr').count(),387);
      await page.selectOption('#city','387');
      assert.ok(page.url().includes('#all/387/'));
      const original=await page.locator('#as-profile').innerText();
      await page.click('#rental');
      assert.notEqual(await page.locator('#as-profile').innerText(),original);
      await page.click('#owner');
      break;
    }
    case 'pricing':
      assert.equal(await page.locator('#locTable tbody tr').count(),387);
      await page.fill('#locFind','19820');
      assert.equal(await page.locator('#locTable tbody tr').count(),1);
      break;
    case 'proof':
      await page.selectOption('#city','35');
      await page.click('[data-duplex="2"]');
      assert.match(await page.innerText('#duplex-detail'),/Summons Approved/);
      assert.equal(await page.locator('#dp-review').count(),0);
      await page.selectOption('#city','28');
      await page.click('[data-duplex="2"]');
      assert.equal(await page.locator('#dp-scenario').count(),0);
      await page.selectOption('#city','51');
      await page.click('[data-duplex="1"]');
      assert.match(await page.innerText('#duplex-detail'),/30 Days Delinquent/);
      await page.selectOption('#city','41');
      await page.click('[data-duplex="1"]');
      await page.selectOption('#dp-scenario','claim');
      await page.click('#dp-review');
      assert.equal(await page.inputValue('[data-dg="r2"]'),'825');
      await page.fill('[data-dg="r2"]','836');
      await page.click('#dg-transaction summary');
      await page.selectOption('[data-tx="k"]','r2');
      await page.selectOption('[data-tx="status"]','Reviewed');
      await page.click('[data-tx="add"]');
      assert.match(await page.innerText('[data-tx="msg"]'),/date/);
      const stamp=await page.locator('#dg-date').getAttribute('max');
      for(const f of ['review','asof'])await page.fill('[data-tx="'+f+'"]',stamp);
      await page.fill('[data-tx="ref"]','TEST_602');
      await page.fill('[data-tx="until"]',stamp);
      for(const [f,n] of Object.entries({rent:850,months:2,concession:28,paid:1672,utilities:0}))await page.fill('[data-cost="'+f+'"]',String(n));
      for(const box of await page.locator('[data-proof]').all())await box.check();
      await page.check('[data-tx="pair"]');
      await page.click('[data-tx="add"]');
      assert.match(await page.innerText('[data-tx="rows"]'),/Recorded/);
      assert.ok(!page.url().includes('TEST_602'));
      await page.fill('[data-dg="r2"]','837');
      assert.match(await page.innerText('[data-tx="rows"]'),/Changed/);
      const [file]=await Promise.all([page.waitForEvent('download'),page.click('[data-tx="save"]')]);
      let body='';for await(const chunk of await file.createReadStream())body+=chunk.toString();
      const audit=JSON.parse(body);await file.delete();
      assert.equal(audit.current.r2,837);assert.equal(audit.baseline.r2,825);
      assert.equal(audit.documents[0].fields.r2,836);assert.ok(audit.documents[0].invalid);
      await checkLayout(page,'Transaction log',width);
      await page.goBack();await page.locator('#duplex-detail').waitFor();
      await page.selectOption('#city','54');
      assert.equal(await page.locator('[data-roc]').count(),5);
      assert.match(await page.innerText('#roc-detail'),/Exemption Approved/);
      await page.click('[data-roc="0"]');
      await page.selectOption('#roc-choice','seller');
      await page.click('#rental');
      assert.match(await page.innerText('#roc-detail'),/18 open violations/);
      assert.equal(await page.inputValue('#roc-choice'),'seller');
      await checkLayout(page,'Rochester property example',width);
      await page.click('#roc-review');
      for(const [k,v] of Object.entries({p:174000,r1:1500,r2:1800,equiv:899,common:150,management:8,other:25000,tax:3247,itax:3247}))
        assert.equal(await page.inputValue('[data-dg="'+k+'"]'),String(v));
      assert.match(await page.innerText('#dg-results'),/Review incomplete/);
      assert.ok(!page.url().includes('174000'));
      await page.goBack();
      await page.locator('#roc-detail').waitFor();
      await page.selectOption('#city','14');
      await page.click('[data-case="6"]');
      assert.match(page.url(),/#proof[/]28[/](owner|rental)[/]6$/);
      await page.locator('#caseprice').waitFor();
      assert.equal(await page.locator('#caseprice').inputValue(),'205000');
      await page.click('[data-case="7"]');
      await page.fill('#caseprice','321987');
      assert.ok(!page.url().includes('321987'));
      await page.reload();
      assert.equal(await page.locator('#caseprice').inputValue(),'292000');
      break;
    case 'score':
      assert.ok((await page.locator('#exportBook').count())===1);
      break;
    case 'map': {
      await page.selectOption('#atlas-layer','rent2');
      assert.match(await page.locator('#atlas-count').innerText(),/387 with data/);
      break;
    }
    case 'districts':
      await page.selectOption('#city','14');
      assert.ok(await page.locator('#ct-pick option').count()>1);
      await page.selectOption('#ct-pick',{index:1});
      await checkLayout(page,'Local areas',width);
      break;
    case 'analyst': {
      const prompt = content.locator('input[aria-label="Investment question"]');
      await content.locator('[data-clear]').click();
      assert.equal(await prompt.inputValue(), '');
      await content.locator('[data-question="1"]').click();
      assert.ok((await prompt.inputValue()).trim(), 'Suggested question was not applied');
      break;
    }
    case 'areas': {
      await content.locator('#dt-select').waitFor();
      assert.ok(await content.locator('#dt-select option').count() > 1, 'Neighborhood selector empty');
      assert.equal(await page.locator('#city option').count(),387);
      await page.selectOption('#city','28');
      assert.match(page.url(),/#areas[/]28[/]owner[/]42003/);
      assert.equal(await page.locator('#dt-study').count(),0);
      assert.equal(await page.locator('#pc-tiles img').count(),0);
      const before=await page.locator('#pc-external').getAttribute('href');
      await page.selectOption('#pc-tract',{index:1});
      assert.notEqual(before,await page.locator('#pc-external').getAttribute('href'));
      const token=page.url().split('/').at(-1);
      await page.fill('#pc-address','123 Private Street');
      await page.fill('#pc-p','173842');
      assert.ok(!page.url().includes('Private')&&!page.url().includes('173842'));
      await page.click('#rental');
      assert.ok(page.url().endsWith('/rental/'+token));
      await page.reload();
      assert.equal(await page.locator('#pc-tract').inputValue(),token);
      assert.equal(await page.locator('#pc-address').inputValue(),'');
      const fixture=route=>route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="22" height="28" fill="#186568"/></svg>'});
      await page.route('https://tiles.arcgis.com/**',fixture);
      await page.route('https://tile.openstreetmap.org/**',fixture);
      await page.click('#pc-load');
      await page.locator('#pc-status[data-load=ready]').waitFor();
      assert.ok(await page.locator('#pc-tiles .pc-boundary').count()>0);
      const point=await page.locator('#pc-coord').innerText();
      await page.locator('#pc-viewport').press('ArrowRight');
      assert.notEqual(point,await page.locator('#pc-coord').innerText());
      await page.click('#pc-plus');
      assert.match(await page.locator('#pc-coord').innerText(),/zoom 18/);
      await checkLayout(page,'loaded parcel map',width);
      await page.click('#pc-off');
      await page.selectOption('#city','387');
      assert.match(await page.locator('#pc-title').innerText(),/Carson City/);
      await page.selectOption('#city','14');
      await page.click('#owner');
      break;
    }
    case 'acquire': {
      await page.selectOption('#city','28');
      await page.fill('#ac-find','15212');
      assert.ok((await page.locator('#ac-table tbody tr').count())>=1);
      await page.click('[data-ac="watch"]');
      assert.ok(page.url().endsWith('/watch'));
      await page.selectOption('#watch-filter','listed');
      assert.ok(await page.evaluate(()=>[...document.querySelectorAll('[data-watch]')].every(el=>!/(pending|off|contingent|sold|conflict)/i.test(el.closest('tr').cells[3].textContent))));
      await page.selectOption('#watch-filter','all');
      for(const market of ['28','35','41','51','54']){
        await page.selectOption('#watch-city',market);
        assert.ok(await page.locator('[data-watch]').count()>=2);
        await page.locator('[data-watch]').first().click();
        assert.doesNotMatch(await page.innerText('#watch-detail'),/NaN|undefined/);
      }
      await checkLayout(page,'duplex watch',width);
      await page.click('[data-ac="feed"]');
      assert.ok(page.url().endsWith('/feed'));
      await page.click('[data-lead="0"]');
      assert.equal(await page.inputValue('#city'),'23');
      assert.equal(await page.inputValue('#ac-p'),'');
      await page.fill('#ac-p','159000');
      await page.fill('#ac-r','1300');
      await page.fill('#ac-equiv','1200');
      await page.fill('#ac-reno','25000');
      await page.check('#ac-verified');
      await checkLayout(page,'lead review',width);
      await page.click('#ac-form button[type=submit]');
      await page.locator('#ac-update').waitFor();
      assert.ok(!page.url().includes('159000'));
      await page.reload();
      assert.ok(page.url().endsWith('/board'));
      await page.locator('[data-record="0"]').waitFor();
      await page.click('[data-record="0"]');
      await page.click('#ac-update');
      await page.fill('#ac-p','132000');
      await page.click('#ac-form button[type=submit]');
      assert.equal(await page.locator('#ac-detail tbody tr').count(),2);
      assert.match(await page.locator('#ac-view').innerText(),/Price cut/);
      await page.click('#ac-detail details summary');
      await page.fill('#ac-sale','127000');
      await page.click('#ac-settle button[type=submit]');
      assert.match(await page.locator('#ac-view').innerText(),/1 sold/);
      await checkLayout(page,'sale results',width);
      assert.ok(page.url().endsWith('/results'));
      await page.selectOption('#city','45');
      assert.ok(page.url().endsWith('/45/owner'));
      assert.ok(await page.locator('#ac-view tbody tr').count()>80);
      await page.selectOption('#city','14');
      break;
    }
    case 'rents': {
      await page.selectOption('#city','28');
      await page.selectOption('#city','54');
      await page.fill('#rt-zip','14621');
      await page.click('#rt-coverage summary');
      assert.ok(await page.locator('#rt-coverage tbody tr').count()>=25);
      await page.click('#rt-latest');
      assert.ok(Number(await page.inputValue('[data-dg="p"]'))>=10000);
      assert.equal(await page.inputValue('[data-dg="r2"]'),'899');
      await page.click('#dg-bills summary');
      await page.selectOption('#dg-for','rental');
      const parts=['100','200','300','45.12','20','1234','85'];
      for(const [i,v] of parts.entries())await page.fill('[data-bill="'+i+'"]',v);
      await page.click('#dg-apply');
      assert.equal(await page.inputValue('[data-dg="itax"]'),'625.12');
      assert.equal(await page.inputValue('[data-dg="ipremium"]'),'1319');
      await page.fill('[data-dg="management"]','8');
      await page.fill('[data-dg="replacement"]','12345');
      await page.fill('[data-dg="replaceMonth"]','24');
      assert.match(await page.innerText('#dg-results'),/Total funding through early sale/);
      assert.ok(!page.url().includes('12345'));
      await page.goBack();
      await page.locator('#rt-zip').waitFor();
      await page.selectOption('#city','28');
      await page.fill('#rt-zip','15210');
      assert.match(await page.locator('#rt-local').innerText(),/933/);
      await page.click('#rt-review');
      assert.equal(await page.locator('[data-dg="r2"]').inputValue(),'660');
      assert.equal(await page.locator('[data-dg="other"]').inputValue(),'25000');
      await page.click('#dg-clear');
      await page.goBack();
      await page.locator('#rt-zip').waitFor();
      break;
    }
    case 'diligence': {
      await page.fill('[data-dg="roof"]','25000');
      assert.match(await page.locator('#dg-bid').innerText(),/25,000/);
      assert.ok(!page.url().includes('25000'));
      await page.click('#dg-clear');
      await page.fill('#dg-code','DEMO_1');
      await page.click('[data-task="work"]');
      await page.selectOption('[data-tx="status"]','Requested');
      await page.selectOption('[data-tx="owner"]','Owner 2');
      await page.fill('[data-tx="due"]','2020-01-01');
      await page.click('[data-tx="add"]');
      assert.match(await page.innerText('#dg-queue'),/Overdue/);
      await page.click('[data-task="premium"],[data-task="ipremium"]');
      for(const [f,n] of Object.entries({policy:1500,extras:125,limit:240000,deductible:1000}))await page.fill('[data-cost="'+f+'"]',String(n));
      await page.selectOption('[data-tx="status"]','Quote');
      await page.fill('[data-tx="ref"]','Q12');
      const quoteDate=await page.locator('#dg-date').getAttribute('max');
      for(const k of ['asof','until'])await page.fill('[data-tx="'+k+'"]',quoteDate);
      await page.click('[data-tx="add"]');
      assert.match(await page.innerText('[data-tx="history"]'),/1,625/);
      const [savedCase]=await Promise.all([page.waitForEvent('download'),page.click('#dg-download')]);
      let payload='';for await(const chunk of await savedCase.createReadStream())payload+=chunk.toString();
      await savedCase.delete();
      await page.click('#dg-clear');
      assert.doesNotMatch(await page.innerText('#dg-queue'),/Overdue/);
      await page.setInputFiles('#dg-restore',{name:'case.json',mimeType:'application/json',buffer:Buffer.from(payload)});
      await page.waitForFunction(()=>document.querySelector('#dg-info')?.textContent.includes('Restored separately'),null,{timeout:4000});
      assert.equal(await page.inputValue('#dg-code'),'DEMO_1');
      assert.match(await page.innerText('#dg-queue'),/Overdue/);
      await page.click('[data-task="premium"],[data-task="ipremium"]');
      await page.click('[data-tx="history"] button');
      assert.equal(await page.inputValue('[data-cost="extras"]'),'125');
      assert.ok(!page.url().includes('DEMO_1'));
      await page.click('#dg-clear');
      break;
    }
    case 'move': {
      assert.equal(await page.locator('#mv-all tbody tr').count(),387);
      await page.selectOption('#mv-other','33340');
      await page.click('#mv-owner2');
      await page.selectOption('#city','14');
      break;
    }
    case 'draft': {
      const title = content.locator('#title');
      const opening = await title.innerText();
      await content.locator('#next').click();
      await content.locator('#chart').waitFor();
      assert.notEqual(await title.innerText(), opening, 'Draft did not advance');
      const revealed=await title.innerText();
      await page.click('#rental');
      assert.equal(await title.innerText(),revealed);
      await page.click('#owner');
      await checkLayout(page, 'draft reveal', width);
      break;
    }
    case 'replay': {
      await content.locator('[data-era="2006"]').click();
      const banner = content.locator('.tm-banner');
      const start = await banner.innerText();
      await content.locator('[data-act="buy"]').click();
      assert.notEqual(await banner.innerText(), start, 'Historical replay did not advance');
      await checkLayout(page, 'replay after purchase', width);
      break;
    }
    case 'deals': {
      await content.locator('#dr-q').fill('Pittsburgh');
      assert.equal(await content.locator('#dr-list tbody tr').count(), 1);
      await content.locator('[data-dr="score-4"]').click();
      await content.locator('[data-dr="score-2"]').click();
      const scores = await content.locator('#dr-vote').innerText();
      assert.match(scores, /4\s*\/\s*5/);
      assert.match(scores, /2\s*\/\s*5/);
      await content.locator('#feed').click();
      await page.waitForFunction(() => document.querySelector('#dealbody')?.innerText.trim().length > 30);
      assert.equal(await content.locator('#dr-q').count(), 0, 'Pilot did not replace the deal table');
      await checkLayout(page, 'Milwaukee pilot', width);
      break;
    }
    case 'building':
      await content.locator('#bx-count').selectOption('3');
      assert.equal(await content.locator('#bx-rows [data-month]').count(), 3);
      await checkLayout(page, 'three-unit building', width);
      break;
    case 'report':
      await checkDownload(page, 'pdf');
      break;
    // Partners and Validation use the common navigation and layout checks.
  }
}

async function followTab(page, tab, phone) {
  if (phone) {
    const menu = page.locator('#menu');
    if (await menu.getAttribute('aria-expanded') !== 'true') {
      await menu.click();
      assert.equal(await menu.getAttribute('aria-expanded'), 'true', 'Mobile menu did not expand');
    }
  }
  await page.locator('[data-tab="' + tab + '"]:visible').first().click();
}

async function exercise(browser, origin, viewport, phone, errors) {
  const context = await browser.newContext({
    viewport, isMobile: phone, hasTouch: phone, acceptDownloads: true, reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  let tab = 'deep link';
  const report = detail => errors.push(viewport.width + 'px ' + tab + ' — ' + detail);
  page.on('pageerror', err => report(err.stack || err.message));
  page.on('console', msg => {
    if (msg.type() === 'error') report('console error ' + msg.text());
  });
  page.on('requestfailed', req => {
    const reason = req.failure()?.errorText || 'request failed';
    if (reason !== 'net::ERR_ABORTED') report(reason + ' ' + req.url());
  });
  page.on('response', res => {
    if (res.status() >= 400) report('HTTP ' + res.status() + ' ' + res.url());
  });

  try {
    await page.goto(origin + prefix + '#cities/26/owner');
    let previous = await checkPage(page, 'cities', viewport.width, report);
    assert.equal(new URL(page.url()).hash, '#cities/26/owner', 'Deep link changed during startup');
    for (tab of tabs) {
      try {
        await followTab(page, tab, phone);
        const content = await checkPage(page, tab, viewport.width, report);
        assert.ok(content !== previous, 'Tab did not change the visible content');
        previous = content;
        if (tab === 'cities') {
          await checkDownload(page, 'csv');
          await checkDownload(page, 'xlsx');
        }
        if (tab === 'property') await checkProperty(page, viewport.width);
        if (tab === 'backtest') await checkBacktest(page);
        await checkStudio(page, tab, viewport.width);
        console.log('Checked ' + viewport.width + 'px ' + tab);
      } catch (err) {
        report(err.stack || err.message);
      }
    }
  } catch (err) {
    report(err.stack || err.message);
  } finally {
    await context.close();
  }
}

async function social(browser,origin,axe=false){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,bypassCSP:axe});
 const guest=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const a=await ctx.newPage(),b=await guest.newPage();
 const errors=[];
 for(const page of [a,b]){
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(9000);
 }
 const go=async tab=>{await a.goto(origin+prefix+'#'+tab+'/14/rental');await a.locator('[data-view="'+tab+'"]').waitFor()};
 try{
 await go('draft');
 await a.locator('#lineup button').filter({hasText:'Memphis'}).first().click();
 const ids=async()=>[await a.locator('#city0').inputValue(),await a.locator('#city1').inputValue()];
 const pair=await ids();
 assert.equal(pair[0],'45');
 assert.ok(a.url().endsWith('/45/rental/'+pair[1]));
 await a.reload();
 assert.deepEqual(await ids(),pair);
 await go('ballot');
 await a.selectOption('#pick19820','2');await a.selectOption('#pick38300','0');
 await a.click('#lockVotes');
 const url=await a.locator('#packetText').inputValue();
 await b.goto(url);
 await b.locator('#respond').waitFor();
 assert.equal(await b.locator('#pick19820').inputValue(),'');
 await b.selectOption('#pick19820','2');await b.selectOption('#pick38300','1');
 await b.click('#respond');
 const response=await b.locator('#packetText').inputValue();
 await a.reload();
 await a.fill('#replyCode',response);
 await a.click('#revealVotes');
 assert.match(await a.locator('#results').innerText(),/1 cities|1 city/);
 await b.fill('#replyCode',await a.locator('#packetText').inputValue());
 await b.click('#revealVotes');
 assert.match(await b.locator('#results').innerText(),/1 cities|1 city/);
 await checkLayout(b,'ballot result',390);
 for(const tab of ['overview','pricing','proof','score','ballot','draft','areas','acquire','rents','diligence','move']){
  await go(tab);
  if(tab==='proof')await a.selectOption('#city','54');
  if(tab==='acquire')await a.click('[data-ac="watch"]');
  await checkLayout(a,tab,390);
  if(axe){
   if(!await a.evaluate(()=>!!window.axe))await a.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const issues=await a.evaluate(async()=> (await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes[0].target]));
   console.log('Accessibility',tab,JSON.stringify(issues));
   assert.ok(!issues.some(v=>['critical','serious'].includes(v[1])),tab+' serious or critical accessibility issues')
  }
 }
 assert.deepEqual(errors,[]);
 console.log('Pair links, independent voting and mobile layouts passed on '+browser.browserType().name());
 }finally{await ctx.close();await guest.close()}
}


async function main() {
  const server = createServer(serve);
  await new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const errors = [];
    await exercise(browser, origin, { width: 1440, height: 960 }, false, errors);
    await exercise(browser, origin, { width: 390, height: 844 }, true, errors);
    await social(browser,origin,true);
    const wk=await require('playwright').webkit.launch();
    try{await social(wk,origin)}finally{await wk.close()}
    if (errors.length) throw Error(errors.length + ' browser test failure(s)\n' + errors.join('\n\n'));
    console.log('Chromium passed all ' + tabs.length + ' tabs at both sizes, game controls, deal review, CSV, Excel and PDF exports.');
  } finally {
    server.close();
    server.closeAllConnections();
    await browser?.close();
  }
}

main().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
