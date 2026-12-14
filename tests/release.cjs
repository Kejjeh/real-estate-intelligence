'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),cp=require('node:child_process');
process.chdir(path.resolve(__dirname,'..'));
const html=fs.readFileSync('site/index.html','utf8');
const files=Array.from(html.matchAll(/script defer src="([^"]+)"/g),a=>a[1]);
for(const f of files)new vm.Script(fs.readFileSync('site/'+f,'utf8'),{filename:f});
assert.ok(html.includes('Data Provided by Zillow Group.')&&html.includes('redfin.com'));
const allow=/\.(js|html|txt|svg|css)$/;
for(const f of fs.readdirSync('site',{recursive:true})){
 const file=path.join('site',f);if(!fs.statSync(file).isFile())continue;
 if(f==='share.png'){
  const img=fs.readFileSync(file);
  assert.equal(img.readUInt32BE(0),0x89504e47);assert.equal(img.readUInt32BE(16),1200);assert.equal(img.readUInt32BE(20),630);
  continue;
 }
 assert.ok(allow.test(f),f);
 const body=fs.readFileSync(file,'utf8');
 assert.ok(!/(?:C:\\[U]sers|file:\/\/\/|@gmail\.com|libfil[e]_|github_pa[t]_|gh[pousr]_[a-z0-9]{20,}|PRIVATE KEY|[\u0000-\u0008\u000e-\u001f]|\ufffd)/i.test(body),'Review '+f);
}
global.window=global;
for(const f of files.filter(s=>s.startsWith('data/')))require('../site/'+f);
require('../site/finance.js');
assert.equal(Coverage.metros.length,387);
assert.equal(new Set(Coverage.metros.map(c=>c.id)).size,387);
assert.equal(Markets.length,53);
assert.equal(new Set(Markets.map(c=>c.cbsa)).size,53);
assert.equal(Atlas.paths.length,51);
for(const m of Coverage.metros){
 const [x,y]=Atlas.points[m.id];
 assert.ok(x>0&&x<960&&y>0&&y<580,m.n);
 assert.ok(m.hpiYoY==null||Math.abs(m.hpiYoY)<100,m.n);
}
for(let i=0;i<2;i++){
 let count=0,wins=0;
 assert.deepEqual(Markets.map(c=>c.cases[i].rank).sort((a,b)=>a-b),Array.from({length:53},(_,i)=>i+1));
 for(const c of Markets){
  const a=c.cases[i],h=LegacyHistory.rows[c.id][i].gaps[9];
  assert.equal(Coverage.metros.find(m=>m.id===c.cbsa).n,c.n);
  assert.ok(LabData.groups[c.n]);assert.equal(h.length,16);
  assert.equal(a.wins,h.filter(v=>v>0).length);
  if(a.sig==='Green')count++;wins+=a.wins;
  const x=Finance.defaults(c,!!i),gap=Finance.run(x,true).gap;
  assert.equal(Math.round(gap),a.gap);assert.equal(a.when.length,3);
  if(a.beRate!=null)assert.ok(Math.abs(Finance.run({...x,rate:a.beRate},true).gap)<c.p*.0015);
  const s=Finance.solve(x);
  for(const [key,v] of Object.entries({rate:s.rate,p:s.offer,r:s.rent,hg:s.hg})){
    if(v!==null)assert.ok(Math.abs(Finance.run({...x,[key]:v},true).gap)<.01,c.n+' '+key)
  }
 }
 assert.equal(count,[9,7][i]);assert.equal(wins,[583,511][i]);
}
require('../site/checks.js');
assert.equal(typeof BuildingCostGuide.html,'function');
assert.equal(Markets.filter(m=>Array.isArray(LocalChecks[m.id])).length,53,'building cost guide must preserve city law sources');
for(const test of ['parcels','research','audit','finance','property','export','lab','risk','studio','replay','analyst','areas','building','partners','deals','validation','draft','compare','evidence','context','districts','atlasstudy','expanded','acquire','independent','diligence','alerts','matches','move','rents','decision','rochester','shortlist','watch','review'])cp.execFileSync(process.execPath,['tests/'+test+'.cjs'],{stdio:'inherit'});
console.log('Release passed for 387 metros, 106 underwriting screens, static integrity and regression cases.');
