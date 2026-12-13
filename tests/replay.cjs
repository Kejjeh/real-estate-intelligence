'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
for(const f of ['history','replay','markets'])require('../site/data/'+f+'.js');
require('../site/replay.js');
const R=global.Replay,D=global.ReplayData;
assert.equal(D.version,LegacyHistory.version);
assert.equal(Object.keys(D.deals).length,53);
assert.equal(D.base.length,26);
assert.equal(D.base[0],10000);
assert.ok(D.base.every(x=>x>0&&Number.isFinite(x)));
// Dec 2007 → Dec 2008 produced approximately −37% including dividends.
assert.ok(Math.abs(D.base[8]/D.base[7]-.63)<1e-5);
let total=0;
for(const c of Markets){
 const rows=D.deals[c.id];
 assert.equal(rows.length,26);
 for(let i=0;i<=25;i++){
  if(i)assert.ok(Number.isFinite(rows[i][0]));
  if(i===25)continue;
  assert.ok(rows[i][1]>0);
  for(const inv of [false,true]){
   const a=R.begin(c.id,inv,2000+i);
   const b=Number(inv),m=LegacyHistory.rows[c.id][b];
   const [atClose,payment,code]=rows[i][b+2];
   assert.ok(atClose>0&&atClose%100===0&&payment>0&&payment%5===0&&Number.isSafeInteger(code));
   assert.throws(()=>R.score(a,a.players[0],a.year+1),/Unrevealed/);
   assert.throws(()=>R.hindsight(a),/Finish/);
   assert.throws(()=>R.advance(a,'sell'),/Invalid decision/);
   for(let k=1;k<=a.end-a.start;k++){
    R.advance(a,k===1?'buy':'hold');total++;
    assert.equal(R.score(a,a.players[0]),m.gaps[k-1][i]);
    if(k===10)assert.equal(R.refs(a,a.players[0]),m.outcomes[i][3]);
   }
   assert.equal(a.year,a.end);
   assert.equal(a.players[0].out,a.end);
   const best=R.hindsight(a),n=a.end-a.start;
   assert.equal(best.length,n*(n+1)/2+1);
   assert.ok(best[0].gap>=0&&best[0].gap>=R.score(a,a.players[0]));
   assert.equal(R.receipt(a).length,n+2);
   const solo=R.begin(c.id,inv,2000+i);
   R.advance(solo,'rent');assert.equal(solo.year,solo.end);assert.equal(R.score(solo,solo.players[0]),0);
   if(i<=23){
    const early=R.begin(c.id,inv,2000+i);
    R.advance(early,'buy');R.advance(early,'sell');
    assert.equal(early.year,early.end);
    const future=m.gaps[0][i]*(D.base[early.end-2000]/D.base[i+1]);
    assert.equal(R.score(early,early.players[0]),future);
    const late=R.begin(c.id,inv,2000+i);
    R.advance(late,'wait');R.advance(late,'buy');
    assert.equal(R.score(late,late.players[0]),m.gaps[0][i+1]);
   }
  }
 }
}
assert.equal(total,21730);
const game=R.begin(28,false,2006,2);
R.advance(game,'wait');assert.equal(R.turn(game),1);
assert.equal(game.year,2006);
assert.deepEqual(game.players[0].history,[]);
assert.equal(game.players[0].in,null);
R.advance(game,'buy');
assert.equal(game.year,2007);assert.equal(R.turn(game),0);
R.advance(game,'rent');R.advance(game,'hold');
assert.equal(R.turn(game),1);assert.equal(game.year,2008);
R.advance(game,'sell');
assert.equal(game.year,2016);assert.equal(R.turn(game),-1);
assert.equal(R.score(game,game.players[0]),0);
assert.equal(R.score(game,game.players[1]),LegacyHistory.rows[28][0].gaps[1][6]*(D.base[16]/D.base[8]));
assert.throws(()=>R.advance(game,'hold'));
console.log('Time Machine passed',total,'buy and sell dates, reinvestment, hidden turns and duel scoring.');

if(process.env.TEST_UI){
 const {JSDOM}=require('jsdom');
 const w=new JSDOM('<main></main>').window,main=w.document.querySelector('main'),ctx={city:Markets.find(c=>c.id===14),inv:true};
 const click=selector=>{const el=main.querySelector(selector);assert.ok(el,selector);el.click()};
 const errors=[];w.addEventListener('error',e=>errors.push(e.message));
 let download;
 global.Exports={save:(title,items)=>{download={title,items}}};
 R.render(main,ctx);
 assert.ok(!main.querySelector('.tm-series'));
 click('[data-act=buy]');
 assert.equal(main.querySelector('.tm-year').textContent,'Dec 2007');
 assert.ok(main.querySelector('.tm-series'));
 click('[data-act=sell]');
 assert.equal(main.querySelector('.tm-year').textContent,'Dec 2016');
 click('[data-receipt]'); assert.equal(download.items[1][0],'Detroit, MI');
 click('[data-reset]'); click('[data-players="2"]');
 click('[data-act=wait]');
 assert.ok(!main.querySelector('[data-act]'));click('[data-accept]');
 assert.ok(!main.querySelector('.tm-series'));click('[data-act=buy]');
 click('[data-act=rent]');click('[data-accept]');click('[data-act=hold]');click('[data-act=sell]');
 assert.equal(main.querySelector('.tm-year').textContent,'Dec 2016');
 assert.ok(main.textContent.includes('hindsight'));
 click('[data-next]');click('[data-players="1"]');
 for(const year of [2000,2006,2012,2019,2021]){
  click('[data-era="'+year+'"]');
  assert.equal(main.querySelector('.tm-year').textContent,'Dec '+year);
  click('[data-act=buy]');
  while(main.querySelector('[data-act=hold]'))click('[data-act=hold]');
  assert.ok(main.querySelector('[data-reset]'));
  assert.ok(!/NaN|undefined|Infinity/.test(main.innerHTML));
 }
 assert.deepEqual(errors,[]);
 console.log('Time Machine DOM, reveal, handoff, summary and download checks passed.');
 w.close();
}

