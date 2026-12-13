// Run with the privately held original. The release contains analytical derivatives only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const D=require('../site/backtest.js').parse(fs.readFileSync(process.argv[2],'utf8'));
if (crypto.createHash('sha256').update(JSON.stringify(D)).digest('hex')!=='bdba6950bf15b68db46cb24c9e9487e3bb39071728fdd04968b369430e9245f4')throw Error('Unreviewed source revision');
require('../site/finance.js');
const F=globalThis.Finance;
global.window=global;
require('../site/data/history.js');
require('../site/data/coverage.js');
const loc={"2":"https://www.indy.gov/activity/landlord-registration-program","3":"https://cincyweb.cincinnati-oh.gov/buildings/property-maintenance-code-enforcement/residential-rental-registration/","4":"https://www.columbus.gov/Business-Development/Building-Zoning-Services/Rental-Registry","5":"https://www.kcmo.gov/city-hall/departments/health/environmental-health-services/landlord-information-supporting-documents-for-healthy-homes-rental-inspection-program","7":"https://louisvilleky.gov/government/codes-regulations/about-rental-registry"};
const name=c=>c.n.split(',')[0],state=c=>c.n.slice(-2),money=n=>'$'+Math.round(n).toLocaleString('en-US'),pct=n=>n.toFixed(2)+'%',link=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener">'+label+'</a>';
const named='Pittsburgh|Cleveland|Buffalo|Rochester|Baltimore|Milwaukee|St. Louis|Columbus|Indianapolis|Kansas City|Richmond|Albany'.split('|');
const laws={
Detroit:[13,'Check rental registration and the certificate of compliance. '+link('https://detroitmi.gov/node/63381','Recalculate taxes after a transfer')+' because taxable value can reset.'],
Memphis:['https://www.tn.gov/attorneygeneral/working-for-tennessee/consumer/resources/laws.html','Check Tennessee’s residential landlord and tenant rules in Shelby County, especially notices and deposits.'],
Pittsburgh:['https://www.pittsburghpa.gov/Business-Development/Permits-Licenses-and-Inspections/Licensing/Registrations','Check whether the city’s voluntary rental registry has become mandatory and whether occupancy affects it.'],
Rochester:[2,'Check the certificate of occupancy, lead zone and owner-occupied duplex exceptions.'],
Cleveland:[0,'Check lead-safe certification for the rented unit. Verify affidavits for any owner-occupied exemption.'],
Indianapolis:[loc[2],'Check landlord registration and whether the rented portion receives different '+link(D.law[17],'property tax treatment')+'.'],
Philadelphia:[14,'Verify the license and inspection requirements for each rented unit.'],
Albany:[6,'Check residential occupancy permits and renewal dates.'],
Cincinnati:[loc[3],'Check rental registration and local agent requirements.'],
Baltimore:[16,'Check licensing, inspections, lead documentation and permitted unit count.'],
Milwaukee:[15,'Review the ownership registration requirement when both units are rented.'],
Buffalo:[3,'Check the annual registry for non-owner-occupied doubles and inspection coverage.'],
Columbus:[loc[4],'Confirm registration and the owner contact on file.'],
'St. Louis':[5,'Check housing conservation districts and occupancy permits before tenants move in.'],
'Kansas City':[loc[5],'Check Healthy Homes permits and inspections on the Missouri side.'],
Louisville:[loc[7],'Check the rental registry and renewal requirements.']};
const stlaws={NY:[7,'Verify local Good Cause Eviction coverage and small-landlord exemptions.'],CA:[8,'Review local and state rent caps and whether the owner-occupied duplex exception applies.'],WA:[9,'Verify rent stabilization coverage, exceptions and notice rules.'],OR:[10,'Check the annual rent increase ceiling and age exemptions.'],TN:laws.Memphis.slice(0,1).concat('Check county coverage, deposit handling and notice rules.')};
function risk(c){
 let item=laws[name(c)]||stlaws[state(c)]||['https://www.nolo.com/landlord-tenant/state-landlord-tenant-laws.html','Check local rental licensing, deposit deadlines, habitability rules and termination notices.'];
 const rule=link(D.law[item[0]]||item[0],'Landlord rules')+' · '+item[1]+(state(c)==='NY'&&laws[name(c)]?' '+link(D.law[7],'Check Good Cause coverage and exemptions.'):'');
 const high=c.t>=1.4?'High tax burden. ':'';let ins=c.ins/c.p[26]>=.012?'High premium relative to price. ':'';
 ins+=['FL','TX','VA','MD','RI','NC'].includes(state(c))?'Price flood and wind separately where exposed.':state(c)==='CA'?'Check wildfire eligibility and earthquake coverage.':['OK','TN','MO','IN','OH','KY','CO','MI','WI'].includes(state(c))?'Check wind, hail and water backup deductibles.':'Check flood maps, water backup, roof age and replacement cost.';
 return '<p>'+rule+'</p><p><b>Taxes</b> · '+high+pct(c.t)+' effective rate. Check the assessed value after sale, local levies and homestead eligibility for the rented portion.</p><p><b>Insurance</b> · '+money(c.ins)+' owner estimate per year. '+ins+'</p>'
}
const notes={Detroit:'The low price creates the largest yield cushion. Check occupied-unit rents, renovation bids and post-sale taxes before relying on it.',Memphis:'High modeled rents relative to price offset elevated vacancy. Check collections and turnover on the actual block.',Pittsburgh:'The combination of modest prices, lower insurance costs and a substantial sales sample makes this a useful first search.',Rochester:'Lower vacancy helps offset the highest tax estimate among the New York markets here.',Cleveland:'A large sample and low entry price help. Price lead work and mechanical replacements before making an offer.',Indianapolis:'The operating margin narrows when you rent both units. Confirm tax classification and achievable rents.',Philadelphia:'Rent savings carry more weight here. Confirm rental licensing and verify the building is legally divided.',Albany:'The model benefits from low vacancy. The rental-only result is more sensitive to insurance and repairs.',Cincinnati:'The owner case barely clears the stress test. One large repair can reverse it.',Baltimore:'Monthly medians vary sharply. Compare recent sales on the same blocks and verify legal occupancy.',Milwaukee:'The owner case has a positive base gap, but higher reserves and lower collected rents erase it.',Buffalo:'High vacancy and taxes leave almost no margin in the base rental-only case.'};
const near=(x,step=1)=>Math.round(x/step)*step;
const rows=D.cities.map(c=>{
 const m=Coverage.metros.find(m=>m.n===c.n);
 if(!m||m.rank!==c.rank)throw Error('Geography changed');
 return {n:c.n,id:c.rank,cbsa:m.id,rate:D.rates[26],p:near(c.p[26],1000),r:near(.9*c.r[26],10),ins:near(c.ins,25),t:c.t,v:c.vn,
   thin:c.count.at(-1)<15,sample:c.count.at(-1)<15?'<15':c.count.at(-1)<50?'15–49':c.count.at(-1)<150?'50–149':'150+',
   area:c.hid,zori:c.sy,cpi:c.cpi,rid:c.rid,zid:c.zid,check:risk(c),note:notes[name(c)]||'',named:named.includes(name(c)),cases:[]}
});
for (const inv of [false,true]){
 const strategy=Number(inv);
 const order={Green:0,Amber:1,Red:2};
 for(const c of rows){
   const d=D.cities.find(v=>v.rank===c.id);
   function project(z,t=0,end=c.rate){
     const x=F.defaults({...z,p:z.p*1.025**t,r:z.r*1.035**t,ins:z.ins*1.04**t,rate:c.rate+(end-c.rate)*Math.min(1,t/4)},inv);
     x.floor*=1.03**t;
     const test=v=>F.run(v,true).gap;
     const y=F.run(x,true),stress=test({...x,r:x.r*.9,ins:x.ins*1.25,v:x.v+2,floor:x.floor*4/3,repairs:2});
     const limit=!inv&&y.base>1599375;
     const sig=limit?'Red':y.gap>=.05*x.p&&!c.thin&&stress>=0?'Green':y.gap>=-.05*x.p?'Amber':'Red';
     return {x,sig,limit,gap:near(y.gap),stress:near(stress),first:near(y.first),score:near(stress*10000/x.p)/100}
   }
   const raw=project({...c,p:d.p[26],r:d.r[26]*.90,ins:d.ins});
   const {x,...result}=project(c),be=F.solve(x);
   const when=[5.75,4.5,8].map(end=>{
     for(let t=0;t<=10;t++)if(project(c,t,end).sig==='Green')return 2026+t;
     return null
   });
   const h=LegacyHistory.rows[c.id][strategy];
   const med=a=>{const s=a.slice().sort((a,b)=>a-b);return near((s[7]+s[8])/2)};
   const wins=a=>a.filter(v=>v>0).length,base=h.gaps[9];
   const shocks=[{r:x.r*.9},{reno:25000},{hg:1},{stock:10},{rate:x.rate+1},{ins:x.ins*1.25},{v:x.v+2}].map(s=>near(F.run({...x,...s},true).gap-result.gap));
   c.cases.push({...result,legacy:raw.gap,original:raw.sig,oldScore:raw.score,when,beRate:be.rate==null?null:near(be.rate*100)/100,beYield:near(be.yield*100)/100,
   beRent:near(be.rent),offer:be.offer==null?null:near(be.offer),yield:near(x.r*240000/x.p)/100,wins:wins(base),mid:med(base),alt:med(h.alt),lower:med(h.lower),rehab:med(h.rehab),shocks})
 }
 const list=rows.map(c=>c.cases[strategy]);
 list.sort((a,b)=>order[a.sig]-order[b.sig]||b.score-a.score||b.wins-a.wins).forEach((o,i)=>o.rank=i+1);
 list.sort((a,b)=>order[a.original]-order[b.original]||b.oldScore-a.oldScore||b.wins-a.wins).forEach((o,i)=>o.oldRank=i+1);
 list.sort((a,b)=>b.mid-a.mid).forEach((o,i)=>o.histRank=i+1);
}
const out=path.resolve(__dirname,'../site/data/markets.js');
fs.writeFileSync(out,'window.Markets='+JSON.stringify(rows.sort((a,b)=>a.n.localeCompare(b.n)))+';\n');


