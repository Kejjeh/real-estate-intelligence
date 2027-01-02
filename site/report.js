(function(scope){
'use strict';
let chosen='',building=null;
const money=n=>n==null?'—':n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const pc=n=>n==null?'—':Number(n.toFixed(2))+'%';
function inputs(ctx){
 const {city,inv}=ctx,calc=Finance.selected?.(city.id,inv);
 const list=[{title:'Metro benchmark',x:Finance.defaults(city,inv),kind:'market',key:'market',cityId:city.id,inv}];
 const add=(key,title,d)=>{if(d?.x&&d.inv===inv&&d.cityId===city.id)list.push({...d,title,key})};
 add('finance','Calculator draft',{cityId:city.id,inv,x:calc,kind:'finance'});
 add('property','Property Analyzer draft',scope.Property?.selected?.());
 const deal=scope.Deals?.selected?.();
 add('deals',deal?.kind==='market'?'Deal Room · market proxy':'Deal Room · selected case',deal);
 add('building','3D Explorer draft',building);
 return list.sort((a,b)=>Number(b.key===chosen)-Number(a.key===chosen))
}
function inspect(c,s){
 const x={...s.x},a=Finance.run(x),lim=Finance.solve(x);
 const cases=[
 ['Base case',{}],
 ['Rent down 10%',{r:x.r*.9,equiv:x.equiv*.9}],
 ['Two more vacancy points',{v:Math.min(100,x.v+2)}],
 ['Insurance up 25%',{ins:x.ins*1.25}],
 ['Extra $25,000 at purchase',{reno:x.reno+25000}],
 ['Two points less appreciation',{hg:x.hg-2}],
 ['Two points more on the fund',{stock:x.stock+2}],
 ['Combined operating stress',{r:x.r*.9,equiv:x.equiv*.9,v:Math.min(100,x.v+2),ins:x.ins*1.25,repairs:x.repairs+.5,floor:x.floor*4/3}]
 ];
 const shocks=cases.map(([name,over])=>({name,result:Finance.run({...x,...over},true)}));
 const stress=shocks.at(-1).result,drag=shocks.slice(1,-1).sort((u,v)=>u.result.gap-v.result.gap)[0];
 const label=a.gap<0?'Behind renting':stress.gap<0?'Sensitive to costs':'Ahead under operating stress';
 const check=a.sale+a.extra-a.stock;
 if(!Number.isFinite(check)||Math.abs(check-a.gap)>.01)throw Error('Exit accounts failed to reconcile.');
 const compare=a.gap<0?'Renting leads by '+money(-a.gap):'Ownership leads by '+money(a.gap);
 const conclusion=compare+' per continuing owner by year '+x.years+'. The weakest individual test is '+drag.name.toLowerCase()+'. Under that change the gap becomes '+money(drag.result.gap)+'.';
 const assumptions=[
 ['Building price',money(x.p)],['Units / owners',x.units+' / '+x.owners],['Per leased unit',money(x.r)+'/mo'],['Housing saved',x.inv?'None':money(x.equiv||x.r)+'/mo'],
 ['Vacancy / nonpayment',pc(x.v)+' / '+pc(x.loss)],['Initial work',money(x.reno)],['Tax on value',pc(x.t)],['Insurance per year',money(x.ins)],
 ['Upkeep / floor',pc(x.repairs)+' / '+money(x.floor)],['Common bills',money(x.utilities)+'/mo'],['Rent / price growth',pc(x.g)+' / '+pc(x.hg)],['Annual fund return',pc(x.stock)],
 ['Down payment',pc(x.down)],['Note / term',pc(x.wait?x.waitRate:x.rate)+' / '+x.term+' yr'],['Buy / sell fees',pc(x.buy)+' / '+pc(x.sell)],['Lender points',pc(x.points)],
 ['Delay / hold',x.wait+' / '+a.hold+' yr'],['Loan type',x.fha&&!x.inv?'FHA scenario':'Conventional'],['Management',pc(x.mgmt)],['Reserve',money(x.reserve)],
 ['Policy growth',pc(x.ig)],['Refinance',a.refi?'Year '+a.refinance.year:'None executed'],['Buyout year',a.payout?String(x.buyout):'None paid'],['Tax view',x.afterTax?'Illustrative':'Pretax']
 ];
 const paired=[['Cash at purchase',a.cash,stress.cash],['Year 1 monthly edge',a.first,stress.first],['Exit cash incl. reserve',a.sale,stress.sale],['Buyer fund',a.extra,stress.extra],['Renter fund',a.stock,stress.stock],['Ending gap',a.gap,stress.gap]];
 const evidence=s.kind==='market'?'Pooled 2–4 unit sales proxy and discounted metro rent. No specific property was valued.':'Browser scenario. Confirm price, lease terms, repairs and financing independently. Default expenses may be metro proxies.';
 return {s,c,x,a,lim,shocks,stress,label,conclusion,assumptions,paired,evidence}
}
const stressText='Combined stress cuts rent and equivalent rent by 10%, adds two vacancy points and 25% to insurance, and raises upkeep by 0.5 points and its floor by one third. Individual rows are separate runs.';
function pdf(d,show=false){
 const {s,c,x,a,lim,shocks,stress,label,conclusion,assumptions,paired,evidence}=d;
 const ink='.07 .19 .20',teal='.02 .42 .34',dim='.28 .37 .40',paper='.94 .965 .95',amber='.69 .27 .13',white='1 1 1';
 const clean=v=>String(v).replace(/[−—–]/g,'-').replace(/[·]/g,'/').normalize('NFKD').replace(/[^\x20-\x7e]/g,'').replace(/[\\()]/g,'\\$&');
 const pages=[];let p='';
 const rect=(l,t,w,h,color=ink)=>{p+=color+' rg '+[l,792-t-h,w,h].join(' ')+' re f\n'};
 const txt=(l,t,text,size=10,color=ink,font='F1')=>{p+='BT /'+font+' '+size+' Tf '+color+' rg '+l+' '+(792-t)+' Td ('+clean(text)+') Tj ET\n'};
 function wrap(l,t,text,n=90,sz=10,color=dim){
  let line='';for(const word of text.split(/\s+/)){if((line+word).length>n){txt(l,t,line,sz,color);t+=sz+4;line=''}line+=word+' '}txt(l,t,line,sz,color)
 }
 function start(title){
   p='';rect(0,0,612,8,teal);
   txt(36,36,'REAL ESTATE INTELLIGENCE     /     INVESTMENT REVIEW',9,teal,'F2');txt(432,36,'SNAPSHOT    DEC 2026',9,dim,'F2');
   txt(36,75,title,22,ink,'F2');txt(36,98,[c.n,x.inv?'Pure rental':'Owner occupied',s.title,x.years+' years'].join('    /    '),10);
   rect(36,112,540,1,teal);
   rect(36,736,540,1,teal);txt(36,751,'Research scenario only. Verify financing, use, leases, taxes and insurance. Data Provided by Zillow Group.',8,dim);
   txt(36,765,'Redfin Data Center    /    kejjeh.github.io/real-estate-intelligence/#methods',8,dim);txt(535,765,'0'+(pages.length+1),9,teal,'F2')
 }
 start(show&&s.label?String(s.label).slice(0,25):'Investment summary');
 rect(36,130,540,91,ink);txt(52,151,label.toUpperCase(),10,'.58 .91 .77','F2');
 txt(52,188,money(a.gap),19,white,'F2');txt(52,207,'BASE GAP / OWNER',8,white,'F2');
 txt(232,188,money(stress.gap),17,white,'F2');txt(232,207,'STRESS GAP / OWNER',8,white,'F2');
 txt(408,188,money(lim.price),16,white,'F2');txt(408,207,'PARITY PRICE',8,white,'F2');
 wrap(36,247,conclusion,91,11,ink);
 txt(36,302,'Exit accounts',15,ink,'F2');txt(319,302,'Base',10,dim,'F2');txt(460,302,'Stress',10,dim,'F2');
 paired.forEach(([k,v,z],i)=>{let y=313+i*25;if(i%2===0)rect(36,y,540,25,paper);txt(45,y+16,k);txt(319,y+16,money(v),10,ink,'F2');txt(460,y+16,money(z),10,ink,'F2')});
 txt(36,490,'How the advantage develops',15,ink,'F2');
 const vals=a.years.map(v=>v.gap),max=Math.max(1,...vals.map(Math.abs)),w=507/vals.length;
 rect(45,561,515,1,dim);
 vals.forEach((v,i)=>{let h=Math.max(.4,48*Math.abs(v)/max);rect(49+i*w,561-(v>=0?h:0),w*.78,h,v>=0?teal:amber);if(i===0||i===vals.length-1||i%Math.ceil(vals.length/10)===0&&vals.length-1-i>=Math.ceil(vals.length/14))txt(49+i*w,624,'Y'+a.years[i].year,8,dim)});
 txt(36,644,'Sale at each year-end. Above zero favors buying. Amounts include proceeds after debt and both investment accounts.',8,dim);
 wrap(36,673,evidence+' Parity holds other terms fixed. A dash means the threshold is outside the evaluated range. Every gap is a modeled comparison against renting and investing.',99,10);pages.push(p);
 start('Sensitivity & assumptions');
 txt(36,144,'Change tested',12,ink,'F2');txt(311,144,'Result per owner',10,dim,'F2');txt(461,144,'vs. base',10,dim,'F2');
 shocks.forEach(({name,result},i)=>{const y=153+i*21;if(i%2===0)rect(36,y,540,21,paper);txt(43,y+14,name,9);txt(311,y+14,money(result.gap),9,result.gap>=0?teal:amber,'F2');txt(461,y+14,money(result.gap-a.gap),9,ink)});
 wrap(36,342,stressText,106,9);
 txt(36,396,'Model inputs',15,ink,'F2');
 assumptions.forEach(([key,val],i)=>{let l=i%2?310:36,y=407+Math.floor(i/2)*20;if(i%4<2)rect(l,y,266,20,paper);txt(l+6,y+13,key,8.6,dim);txt(l+128,y+13,val,8.7,ink,'F2')});
 txt(36,669,'One-variable break-evens',10,teal,'F2');
 txt(36,687,'Note '+pc(lim.rate)+'    /    Rent '+money(lim.rent)+' per unit    /    Appreciation '+pc(lim.hg)+'    /    First qualifying sale year '+(lim.year??'none'),9,ink);
 txt(36,709,'Read the full cash-flow conventions at github.com/Kejjeh/real-estate-intelligence/blob/main/docs/finance.md',8.8,dim);pages.push(p);
 for(let offset=0;offset<a.years.length;offset+=20){
  start('Annual ledger');
  txt(36,140,'Building value and debt are whole-property amounts. The other dollar columns are per continuing owner.',9,dim);
  const X=[40,72,156,241,326,411,503];
  ['Yr','Property','Debt','Cash edge','Buyer fund','Renter fund','Gap'].forEach((v,i)=>txt(X[i],171,v,9,teal,'F2'));
  a.years.slice(offset,offset+20).forEach((v,i)=>{const y=180+22*i;if(!(i%2))rect(36,y,540,22,paper);
    [v.year,...[v.property,v.bal,v.flow,v.extra,v.stock,v.gap].map(money)].forEach((z,j)=>txt(X[j],y+14,z,8.1,j===6?(v.gap>=0?teal:amber):ink,j===6?'F2':'F1'))
  });
  wrap(36,651,'Each month the household that spends less invests its savings. The renter invests the cash due at purchase. The final gap adds net sale proceeds and the buyer fund, then subtracts the renter fund. A buyout changes the continuing share. Any delay years precede the ledger. Dollar amounts are nominal. '+Finance.saleNote(x,a),99,9.5);
  pages.push(p)
 }
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
 pages.forEach((stream,i)=>{objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+i*2)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream')});
 let bytes='%PDF-1.4\n',table='0000000000 65535 f \n';
 for(let i=1;i<objects.length;i++){table+=String(bytes.length).padStart(10,'0')+' 00000 n \n';bytes+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
 return bytes+'xref\n0 '+objects.length+'\n'+table+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+bytes.length+'\n%%EOF\n'
}

function render(root,ctx){
 const seeds=inputs(ctx);
 root.innerHTML=`<div class="stack"><div class="panel stack no-print"><div class="between"><label>Case to review<select id="casePick">${seeds.map((s,i)=>`<option value="${i}">${s.title}</option>`).join('')}</select></label><div class="row"><button id="makePdf" class="primary">Download PDF ↓</button><button id="reportSheet">Excel ledger ↓</button></div></div>
 <div id="idArea"><label><input type="checkbox" id="withName">Include my property label on the PDF (first 25 Latin characters)</label></div><p class="small muted">Open a case from Landlord, Property Analyzer, 3D Explorer or Deal Room to use its inputs. The PDF contains financial assumptions. The property label stays out by default.</p></div><div class="stack" id="memo"></div></div>`;
 const get=id=>root.querySelector('#'+id);
 const table=(header,rows)=>`<div class="table-wrap"><table><thead><tr>${header.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 function draw(){
  const s=seeds[+get('casePick').value],d=inspect(ctx.city,s),{c,x,a,lim,shocks,stress,label,conclusion,assumptions,paired,evidence}=d;
  chosen=s.key;
  get('idArea').hidden=!s.label||s.kind==='market';get('withName').checked=false;
  const gap=n=>`<b class="${n>=0?'pos':'neg'}">${money(n)}</b>`;
  get('memo').innerHTML=`<section class="panel stack"><div class="between"><div><div class="eyebrow">Investment memo · ${s.title}</div><h2 style="font-size:30px;margin-top:7px">${c.n} · ${x.units} unit${x.units===1?'':'s'}</h2></div><span class="tag">${label}</span></div>
  <div class="grid3">${[['Base gap per owner',gap(a.gap)],['Operating stress',gap(stress.gap)],['Price at parity',money(lim.price)]].map(([name,z])=>`<div class="kpi"><small>${name}</small><strong>${z}</strong></div>`).join('')}</div>
  <p>${conclusion}</p><p class="notice">${evidence} Price at parity is a single-variable comparison. Separate Deal Room and Property Analyzer targets can lower the acceptable offer. The report uses the operating stress in Cities.</p></section>
  <div class="grid2"><section class="panel"><h2>Exit accounts per owner</h2>${table(['Measure','Base','Stress'],paired.map(([k,v,w])=>[k,money(v),money(w)]))}<p class="small muted">Net sale and buyer fund less renter fund · ${x.afterTax?'illustrative taxes':'pretax'} · ${a.hold} years held</p></section>
  <section class="panel"><h2>What could change the outcome?</h2>${table(['Test','Gap','Change'],shocks.map(({name,result:z})=>[name,gap(z.gap),money(z.gap-a.gap)]))}<p class="small muted">${stressText}</p></section></div>
  <section class="panel"><h2>Key assumptions</h2><div class="grid2">${assumptions.map(([key,val])=>`<div class="line between"><span>${key}</span><b>${val}</b></div>`).join('')}</div></section>
  <section class="panel"><h2>Year-end sale test</h2>${table(['Year','Property','Loan','Cash edge','Buyer fund','Renter fund','Gap'],a.years.map(y=>[y.year,...[y.property,y.bal,y.flow,y.extra,y.stock].map(money),gap(y.gap)]))}<div class="muted small">Property and loan amounts cover the building. Other amounts reflect one continuing owner. ${Finance.saleNote(x,a)} Check leases, actual bids for work, legal units, tax resets and financing terms before relying on any screen.</div></section>`;
  get('makePdf').onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([pdf(d,get('withName').checked)],{type:'application/pdf'}));a.download='investment-'+c.cbsa+'-'+(x.inv?'rental':'owner')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
  };
  get('reportSheet').onclick=()=>{const keys=Object.keys(a.years[0]);Exports.save('review-'+c.cbsa,[keys,...a.years.map(y=>keys.map(k=>+y[k].toFixed(4)))],true)}
 }
 get('casePick').onchange=draw;draw()
}
scope.Briefing={inspect,pdf,inputs,render,choose:k=>chosen=k,fromBuilding:s=>{building=s;chosen='building'}};
})(window);
