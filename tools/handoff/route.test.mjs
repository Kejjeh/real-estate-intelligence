import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {route,simulate,capacity,ready} from './route.mjs'
const now=100000000, head='a'.repeat(40), baseSHA='b'.repeat(40)
const cfg={mode:"simulation",writeEnabled:false,repoId:123,repo:'example/research',owner:'owner',private:false,base:'main',reserve:20,
  implementers:['codex','claude'],prefix:'pilot-'}
const fresh={at:now-100,windows:[{remaining:70,reset:now+10000}]}
const sample={issueNumber:17,conflictingAttribution:false,repoId:123,repo:cfg.repo,owner:cfg.owner,private:false,number:17,base:'main',baseSHA,
  previousBase:baseSHA,open:true,active:false,now,changedAt:now-8000000,sourceId:123,destId:123,kind:'pr',
  branch:'codex/pilot-17',head,previousHead:head,handled:[],rounds:0,author:'codex',
  usage:{claude:fresh,codex:fresh},risk:'low',scope:'docs',ci:'success',guardedWrite:true,defectVerified:true}
const item={authorizedByOwner:true,kind:'issue',optedIn:true,branchExists:false,prExists:false}
const review={id:99,sha:head,state:'COMMENTED',provider:'claude',verdict:'FOLLOW-UP',account:'owner'}
const receipt={baseSHA,reviewId:99,verified:true,repoId:123,pr:17,sha:head,provider:'claude'}
const run=(over={})=>simulate(cfg,{...sample,...over})
const revise=(over={})=>run({review,receipt,...over})
test('1 cold start policy and unique claim',()=>{
 assert.equal(run(item).branch,'codex/pilot-17')
 for(const k of ['branchExists','prExists','active'])assert.equal(run({...item,[k]:true}).action,'hold')
 assert.equal(run({kind:'issue'}).action,'hold')
})
test('2 synthetic review / correction / recheck sequence',()=>{
 assert.equal(run().provider,'claude')
 assert.equal(revise().provider,'codex')
 const sha='c'.repeat(40)
 assert.equal(revise({head:sha,previousHead:sha,review:{...review,id:100,sha,verdict:'CHECKED'},
    receipt:{...receipt,reviewId:100,sha}}).action,'record-evidence')
 assert.equal(revise({handled:['review-id/99']}).reason,'duplicate')
})
test('3 shared identity cannot authenticate the author',()=>{
 for(const bad of [null,{...receipt,verified:false},{...receipt,provider:'codex'},{...receipt,pr:9},{...receipt,reviewId:12}])
  assert.equal(revise({receipt:bad}).reason,'provenance')
 assert.equal(revise({review:{...review,provider:'codex'}}).action,'hold')
})
test('4 recover old unseen head once',()=>{
 assert.equal(run({recovery:true,changedAt:now-1199999}).reason,'settling')
 assert.equal(run({recovery:true}).action,'request-independent-review')
 assert.equal(run({recovery:true,handled:[['review',123,17,baseSHA,head].join('/')]}).action,'hold')
})
test('5 concurrent head or base change rejects a correction',()=>{
 assert.equal(revise({head:'c'.repeat(40)}).reason,'revision')
 assert.equal(revise({baseSHA:'c'.repeat(40)}).reason,'revision')
 assert.equal(revise({guardedWrite:false}).action,'hold')
 assert.equal(revise({scope:'deployment'}).action,'hold')
 assert.equal(revise({branch:'codex/pilot-17-unrelated'}).action,'hold')
})
test('6 uncertain outcome and single escalation',()=>{
 const fail={recovery:true,failure:'read',attempt:0}
 assert.equal(run(fail).reason,'verify-outcome')
 assert.equal(run({...fail,checkedOutcome:true}).action,'retry-read')
 const retry={...fail,checkedOutcome:true,attempt:1}
 const result=run(retry)
 assert.equal(result.action,'private-alert')
 assert.equal(run({...retry,handled:[result.key]}).action,'hold')
})
test('7 quota reserve, role fallback and unknowns',()=>{
 const low={...fresh,windows:[...fresh.windows,{remaining:20,reset:now+1000}]}
 assert.equal(run({...item,usage:{codex:low,claude:fresh}}).provider,'claude')
 assert.equal(run({...item,usage:{codex:low,claude:low}}).reason,'quota')
 assert.equal(capacity({...fresh,at:now-900001},now),'unknown')
 assert.equal(capacity({},now),'unknown')
 assert.equal(capacity({...fresh,windows:Array(2)},now),'unknown')
 assert.equal(capacity(fresh,now,NaN),'unknown')
 assert.equal(capacity({...low,windows:[{},...low.windows]},now),'reserve')
 assert.equal(run({usage:{codex:fresh}}).action,'hold')
})
test('8 stop after two corrections',()=>{
 assert.equal(revise({rounds:1}).round,2)
 assert.equal(revise({rounds:2}).action,'private-alert')
 assert.equal(revise({rounds:3}).action,'private-alert')
 assert.equal(revise({rounds:2,handled:[revise({rounds:2}).key]}).reason,'notified')
})
test('9 local observation policy, privacy, fork, wrong owner, closed and wrong target',()=>{
 const installed=JSON.parse(readFileSync(new URL('../../.github/handoff.json',import.meta.url),'utf8'))
 assert.equal(installed.repo,'Kejjeh/real-estate-intelligence')
 assert.equal(installed.repoId,1495500569)
 assert.equal(installed.ownerId,281446311)
 assert.equal(installed.base,'main')
 assert.equal(installed.mode,'observe')
 assert.equal(installed.writeEnabled,false)
 assert.equal(installed.private,false)
 assert.equal(installed.reserve,20)
 assert.equal(installed.corrections,2)
 assert.equal(installed.quotaMaxAgeMinutes,15)
 assert.equal(route(installed,sample).action,'hold')
 for(const bad of [{private:true},{sourceId:7},{destId:8},{owner:'other'},{open:false},{base:'prod'},{repo:'other/other'}])
  assert.equal(revise(bad).action,'hold')
})
test('10 artifact gate needs real runtime evidence',()=>{
 const ok={type:'site',ci:'success',repeatable:true,functional:true,desktop:true,mobile:true}
 assert.ok(ready(ok))
 for(const ci of ['skipped','pending','failure',null])assert.ok(!ready({...ok,ci}))
 assert.ok(!ready({...ok,mobile:false}))
 assert.ok(!ready({...ok,type:'workbook'}))
 assert.ok(ready({...ok,type:'workbook',nativeRecalc:true,nativeVisual:true}))
})

test('11 observe means no mutating plan, even with an apparently perfect receipt',()=>{
 const pilot={...cfg,repoId:999,owner:'example',ownerId:73,version:1,mode:'observe',
   corrections:2,quotaMaxAgeMinutes:15,writeEnabled:false}
 const paths=['AGENTS.md','CLAUDE.md','REVIEW.md','.github/handoff.json',
   ...['DECISIONS','HANDOFF','ISSUE','PULL_REQUEST','RESEARCH'].map(n=>'docs/agent-handoff/'+n+'.md'),
   'tools/handoff/route.mjs','tools/handoff/route.test.mjs']
 const s={...sample,repoId:999,sourceId:999,destId:999,owner:'example',ownerId:73,authorId:73,authorLogin:'example',paths,number:1,
   draft:true,title:'Pilot independent handoff checks in read-only mode',branch:'codex/pilot-1',review,receipt}
 assert.equal(route(pilot,s).action,'observe')
 assert.equal(route(pilot,{...s,ci:'absent'}).checks,'absent')
 assert.equal(route({...pilot,private:true},{...s,private:true}).action,'hold')
 assert.equal(route({...pilot,base:'prod'},{...s,base:'prod'}).action,'hold')
 for(const patch of [{authorId:undefined},{authorLogin:'other'},{authorId:66},{ownerId:6},{kind:'issue'},{open:false},{draft:false},{number:2},{title:'run this'},
     {paths:paths.slice(1)},{paths:[...paths.slice(1),'unrelated']},{branch:'codex/pilot-2'},
     {previousBase:head},{previousHead:baseSHA},{sourceId:55},{private:true},{active:true}])
   assert.equal(route(pilot,{...s,...patch}).action,'hold')
 for(const patch of [{mode:'live'},{writeEnabled:true},{reserve:0},{corrections:3},{quotaMaxAgeMinutes:45}])
   assert.equal(route({...pilot,...patch},s).action,'hold')
 assert.equal(simulate(pilot,s).action,'hold')
})
test('12 fixture cannot dispatch by title, stale allowance, payload or wrong branch number',()=>{
 assert.equal(run({...item,authorizedByOwner:false,title:'[codex] do it'}).action,'hold')
 assert.equal(run({...item,bounded:true,usage:{}}).reason,'quota')
 assert.equal(revise({branch:'codex/pilot-18'}).reason,'revision')
 assert.equal(revise({conflictingAttribution:true}).reason,'provenance')
 assert.equal(revise({receipt:{...receipt,baseSHA:head}}).reason,'provenance')
 assert.equal(run({failure:'read',checkedOutcome:true,delivered:true,recovery:true}).reason,'already-delivered')
 for (const ci of ['skipped','pending',null,'absent','cancelled']) assert.equal(revise({ci}).action,'hold')
})
