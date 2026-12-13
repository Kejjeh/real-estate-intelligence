/* December decisions. Scores reuse the checked acquisition and exit matrix. */
(function(scope){
'use strict';

 const campaigns=[2000,2006,2012,2019,2021], words={buy:'Buy this duplex',wait:'Wait one year',rent:'Rent to the end',sell:'Sell now',hold:'Hold one year'};
 function begin(id,inv,start=2006,n=1){
   if(![1,2].includes(n)||!Number.isInteger(start)||start<2000||start>2024)throw Error('Invalid era');
   const entries=scope.ReplayData.deals[id], history=scope.LegacyHistory;
   if(!entries||!history.rows[id]||scope.ReplayData.version!==history.version)throw Error('Unsupported benchmark');
   const card=()=>({in:null,out:null,pass:false,history:[]});
   return {id,inv:!!inv,start,year:start,end:Math.min(2025,start+10),pending:[],players:Array.from({length:n},card)};
 }
 function choices(s,p){
   if(s.year>=s.end||p.out!==null||p.pass)return [];
   if(p.in!==null)return ['hold','sell'];
   return s.year+1===s.end?['buy','rent']:['buy','wait','rent'];
 }
 function turn(s){return s.players.findIndex((p,i)=>choices(s,p).length&&!s.pending[i])}
 function advance(s,choice){
   const i=turn(s);
   if(i===-1||!choices(s,s.players[i]).includes(choice))throw Error('Invalid decision');
   s.pending[i]=choice;
   if(turn(s)!==-1)return;
   s.players.forEach((p,index)=>{
     const a=s.pending[index];
     if(!a)return;
     p.history.push([s.year,a]);
     if(a==='buy')p.in=s.year;
     if(a==='rent')p.pass=true;
     if(a==='sell')p.out=s.year;
   });
   s.pending=[];s.year++;
   if(turn(s)===-1){
     s.year=s.end;
     s.players.forEach(p=>{if(p.in!==null&&p.out===null)p.out=s.end});
   }
 }
 function score(s,p,date=s.year){
   if(date>s.year||date<s.start||!Number.isInteger(date))throw Error('Unrevealed year');
   if(p.in===null||date<=p.in)return 0;
   const cut=Math.min(date,p.out??date),duration=cut-p.in;
   const diff=scope.LegacyHistory.rows[s.id][+s.inv].gaps[duration-1][p.in-2000];
   const index=scope.ReplayData.base;
   return diff*(index[date-2000]/index[cut-2000]);
 }
 function refs(s,p,date=s.year){
   if(p.in===null||date<=p.in)return 0;
   let code=scope.ReplayData.deals[s.id][p.in-2000][2+Number(s.inv)][2],total=0;
   for(let y=p.in;y<Math.min(date,p.out??date);y++) {total+=code%10;code=Math.floor(code/10)}
   return total
 }
 function hindsight(s){
   if(s.year!==s.end)throw Error('Finish before comparing all dates.');
   const options=[{in:null,out:null}];
   for(let a=s.start;a<s.end;a++)for(let b=a+1;b<=s.end;b++)options.push({in:a,out:b});
   return options.map(o=>({...o,gap:score(s,o)})).sort((a,b)=>b.gap-a.gap)
 }
 const money=n=>(n<-.5?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
 const signed=n=>(n>=.5?'+':'')+money(n);
 const cash=n=>`<span class="${n>.49?'pos':n<-.49?'neg':''}">${signed(n)}</span>`;
 const rate=n=>(n>0?'+':'')+n.toFixed(1)+'%';
 const hold=p=>p.in===null?'Rent throughout':`${p.in} → ${p.out}`;
 const status=p=>p.pass?'Renting through exit':p.out?`Sold in ${p.out} · invested`:p.in?`Bought in ${p.in} · ${p.in<2012?'backcast':'pooled sales'}`:'Renting · free to buy';
 const who=(s,i)=>s.players.length===1?'Your path':`Player ${i+1}`;
 const series=(s,n)=>100*(scope.ReplayData.base[n-2000]/scope.ReplayData.base[s.start-2000]-1);
 const entire=s=>({in:s.start,out:s.end});
 const stamp=y=>`Dec ${y}`;
 const info=(label,value,sub)=>`<div class="time-k"><small>${label}</small><strong>${value}</strong><small>${sub}</small></div>`;
 const card=(label,amt,tail='')=>`<div class="kpi"><small>${label}</small><strong>${amt}</strong><small>${tail}</small></div>`;
 function skyline(){
  return `<svg class="tm-sky" viewBox="0 0 410 180" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
  <circle cx="264" cy="90" r="82" fill="#ffd987" opacity=".13"/><circle cx="264" cy="90" r="55" fill="#ffd080" opacity=".9"/>
  <path d="M45 144v-20h20V84h18v28h22V70h22V54h10V29h4v25h8v56h13V77h18v20h18V66h18v58h34V90h15V75h18v28h29V37h19v15h15v24h18V32h29v55h17v93H45Z" fill="#33716d"/>
  <path d="M30 178v-36l54-32 51 32v36m-4 0v-58l52-44 56 44v58l-3-63 29-24v-20h13v20l38 24v63m-4 0v-38l37-29 45 29v38" fill="#123d42" stroke="#78c6ae" stroke-width="2"/>
  <path d="M71 151h10m6 0h10m54-22h15m8 0h15m7 0h13m-58 19h15m30 0h13m49-21h12m8 0h12m-32 20h12m8 0h12m44 2h10m7 0h10" stroke="#ffcb78" stroke-width="10"/>
  <path d="M0 173H410M7 178H410" stroke="#95d9c0" opacity=".6" stroke-width="2"/></svg>`
 }
 const css=`.tm .tm-banner{background:linear-gradient(116deg,#103839,#1e5958);color:#edf9f6;position:relative;overflow:hidden;border-radius:16px;padding:22px 25px}
 .tm .tm-sky{position:absolute;bottom:0;right:0;max-width:43%;opacity:.92;pointer-events:none}
 .tm .tm-copy{position:relative;max-width:60%}.tm .tm-banner p{color:#c5dfdc;margin:0}.tm .tm-year{font:normal clamp(46px,6vw,74px)/1.1 Georgia,serif;letter-spacing:-.055em;margin:6px 0 9px}
 .tm .tm-top{font-size:11px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;color:#9bf0cf}
 .tm .tm-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}.tm .time-k{display:grid;gap:4px}
 .tm .time-k strong{font-size:clamp(19px,2vw,29px);font-weight:660;line-height:1.15;letter-spacing:-.03em}
 .tm .tm-dates{display:flex;gap:3px}.tm .tm-dates i{height:5px;flex:auto;border-radius:6px;background:var(--line)}.tm .tm-dates i.done{background:var(--accent)}
 .tm .tm-choice{display:flex;flex-wrap:wrap;gap:10px}.tm .tm-choice button{flex:1 1 122px;min-height:45px}.tm .tm-choice button:first-child{flex-grow:1.5}
 .tm .tm-series{width:100%;display:block;min-height:110px;max-height:265px}
 .tm .tm-score{font-size:24px;letter-spacing:-.04em}.tm .tm-legend{display:inline-flex;align-items:center;gap:7px}.tm .tm-legend:before{content:'';width:17px;height:4px;background:var(--col);border-radius:2px}
 .tm .tm-pick[aria-pressed=true]{box-shadow:inset 0 0 0 1px var(--accent);color:var(--accent);background:var(--sel)}
 .tm .tm-first{font-weight:650}.tm .tm-group{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
 .tm .tm-sub{font-size:12px}.tm .tm-era{max-width:115px}
 .tm .tm-action{border-top:4px solid var(--accent)}.tm .tm-action h2{margin-bottom:0}
 .tm .tm-clock{display:grid;gap:8px}
 @media(max-width:630px){.tm .tm-banner{padding:16px}.tm .tm-copy{max-width:100%}.tm .tm-copy p{max-width:67%;font-size:12px}.tm .tm-stats{grid-template-columns:1fr 1fr}
 .tm .tm-sky{max-width:39%}.tm .tm-sky circle{opacity:.52}.tm .tm-choice button{font-size:13px;padding:8px}.tm .tm-year{font-size:39px}}
 @media(prefers-reduced-motion:no-preference){.tm .tm-year,.tm .tm-score{animation:tmIn .26s ease-out both}@keyframes tmIn{from{opacity:.6;transform:translateY(3px)}}}`;


 function facts(s){
   const d=scope.ReplayData,t=s.year-2000,row=d.deals[s.id][t];
   const hpi=row[0]===null?null:row[0]/100;
   const latest=t?100*(d.base[t]/d.base[t-1]-1):null;
   return {row,hpi,latest};
 }
 function context(s){
   const {row,hpi,latest}=facts(s);
   if(s.year===s.end){
    const values=Array.from({length:s.end-s.start},(_,i)=>scope.ReplayData.deals[s.id][s.start-1999+i][0]);
    const delta=100*(values.reduce((p,r)=>p*(1+r/10000),1)-1);
    return info('Local prices',rate(delta),'Broad index growth')+info('Equity fund',rate(series(s,s.end)),'With dividends')+
      info('Years tested',s.end-s.start,`${s.start} to ${s.end}`)+info('Holding rule','1 deal','Sale by end date');
   }
   const [upfront,loan]=row[s.inv?3:2];
   return info('Closing cash each',money(upfront),'Down payment + fees')+
     info('Loan / month each',money(loan),'First payment incl. loan insurance')+
     info('Tenant gross yield',(row[1]/(s.inv?10:20)).toFixed(1)+'%','Both units at market rent · '+(row[1]/10).toFixed(1)+'%')+
     info('Local prices · 1y',hpi==null?'—':rate(hpi),'Broad FHFA proxy');
 }
 function annual(s){
   const {hpi,latest}=facts(s);
   if(s.year===s.start)return '<div class="small muted">The closing estimates are rounded. The result uses the full model. One purchase at most, with rent and investing before buying and after any early exit.</div>';
   const change=amount=>amount>0?'rose '+Math.abs(amount).toFixed(1)+'%':amount<0?'fell '+Math.abs(amount).toFixed(1)+'%':'was flat';
   const headline=latest<=-25?'Stocks plunged':hpi<=-10?'Local home prices tumbled':latest>=25?'The stock fund surged':hpi>=10?'Home prices jumped':hpi<0&&latest<0?'A down year for both markets':'Year in review';
  return `<div class="notice"><b>${s.year} · ${headline}.</b> The local home price index ${change(hpi)}. The S&amp;P 500 fund ${change(latest)} with dividends. ${s.year<s.end?'The quotes above are for a fresh purchase. Existing loans keep their terms unless the refinance rule applies.':''}</div>`;
 }
 function scorecards(s){
   return `<div class="${s.players.length>1?'grid2':'stack'}">${s.players.map((p,i)=>{
    let diff=score(s,p),delta=diff-score(s,p,s.year-1),active=p.in!=null;
    let plan=active&&s.year===s.end?hold(p):status(p);
    const extra=active?` · ${refs(s,p)} refi${refs(s,p)===1?'':'s'}${refs(s,p)>refs(s,p,s.year-1)?' · new since last turn':''}`:'';
    return `<div class="panel"><div class="between"><b>${who(s,i)}</b><span class="tag">${plan}</span></div>
      <div class="tm-score"><strong>${cash(diff)}</strong></div><div class="small muted">${s.year===s.end?'Ending gap':p.out?'Gap carried forward':active?'If sold now':'Tracking the renter'} per owner · ${signed(delta)} over the past year${extra}</div></div>`;
   }).join('')}</div>`
 }
 function chart(s,compact){
  const paths=s.players.map((p,i)=>[who(s,i),p]),colors=['var(--accent)','var(--gold)','var(--muted)'];
  if(s.players.length===1||s.year===s.end)paths.push(['Buy at start',entire(s)]);
  const dates=Array.from({length:s.year-s.start+1},(_,i)=>s.start+i);
  const v=paths.map(([,p])=>dates.map(y=>score(s,p,y)));
  const w=compact?340:726,h=compact?196:225,x0=compact?67:82,x1=w-24,y1=h-34,top=20;
  const lo=Math.min(0,...v.flat()),hi=Math.max(0,...v.flat()),interval=(hi-lo)||1000;
  const y=z=>top+(y1-top)*(hi-z+interval*.09)/(interval*1.18);
  const x=i=>x0+i*(x1-x0)/(dates.length-1);
  const label=n=>(n<0?'−':'')+'$'+(Math.abs(n)>=1000000?(Math.abs(n)/1e6).toFixed(2)+'m':Math.abs(n)>5000?Math.round(Math.abs(n)/1000)+'k':Math.round(Math.abs(n)));
  const ticks=[hi,0,lo].filter((z,i,a)=>a.indexOf(z)===i&&(z===0||Math.abs(y(z)-y(0))>15));
  const draw=ticks.map(z=>`<path d="M${x0} ${y(z)}H${x1}" stroke="${z===0?'var(--muted)':'var(--line)'}" stroke-dasharray="${z===0?'4 4':'0'}"/><text x="${x0-8}" y="${y(z)+4}" text-anchor="end">${label(z)}</text>`).join('')+
  dates.map((year,i)=>!compact||i===0||i===dates.length-1||i%3===0&&i<dates.length-2?`<text text-anchor="middle" x="${x(i)}" y="${h-8}">${year}</text>`:'').join('')+
  v.map((a,j)=>{const color=colors[j];
   return `<polyline points="${a.map((n,i)=>x(i)+','+y(n)).join(' ')}" stroke="${color}" stroke-width="2.7" fill="none" stroke-linejoin="round" ${j?'stroke-dasharray="6 4"':''}/>`+a.map((n,i)=>`<circle cx="${x(i)}" cy="${y(n)}" r="${j?3.5:5}" fill="${j?color:'var(--panel)'}" stroke="${color}" stroke-width="2"><title>${paths[j][0]} · ${dates[i]} · ${signed(n)}</title></circle>`).join('')
  }).join('');
  const rows=dates.slice(1).map((date,i)=>`<tr><td>${date}</td>${v.map(row=>`<td>${cash(row[i+1])}</td>`).join('')}</tr>`).join('');
  return `<section class="panel stack"><div class="between"><h2>Gap against renting</h2><div class="row small">${paths.map(([name],i)=>`<span class="tm-legend" style="--col:${colors[i]}">${name}</span>`).join('')}</div></div>
  <svg class="tm-series" viewBox="0 0 ${w} ${h}" role="img" aria-label="Liquidation gap each December. Exact figures are in the table below." font-size="12" fill="var(--muted)">${draw}</svg>
  <div class="small muted">Above $0 favors buying. Values assume sale at the indicated December or investment of an earlier sale’s difference. At the opening decision, both paths start at parity. Identical lines overlap.</div>
  <details><summary>Annual dollar gaps per owner</summary><div class="table-wrap"><table><thead><tr><th>December</th>${paths.map(([name])=>`<th>${name}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></details></section>`
 }
 function verdict(s){
  const final=s.players.map(p=>score(s,p)),win=Math.max(...final),top=final.indexOf(win);
  const tie=s.players.length===2&&Math.abs(final[0]-final[1])<.005;
  const bothRent=s.players.every(p=>p.in==null);
  const first=score(s,entire(s)),all=hindsight(s),best=all[0];
  const label=s.players.length===1?bothRent?'You stayed with the fund':win>0?'You beat the renter':win<0?'The renter finished ahead':'A draw':
   bothRent?'Both players rented':tie?'The two paths tied':`${who(s,top)} finished ahead`;
  const remark=s.players.length===2&&!tie?
   `${who(s,top)} finished ${money(Math.abs(final[0]-final[1]))} ahead of the other player. ${win<0?'Both buying paths still lost to renting.':''}`:
   bothRent?'The renter benchmark scores $0. See what buying immediately would have earned.':
   `Your gap against renting was ${signed(win)} per owner.`;
  const opportunities=all.filter(p=>p.in!=null);
  const rerun=s.players.map((p,i)=>{
    let alt,caption;
    if(!p.in){alt=entire(s);caption='Buying at the start and holding';}
    else if(p.out<s.end){alt={in:p.in,out:s.end};caption='Holding until '+s.end;}
    else if(p.in>s.start){alt={in:p.in-1,out:p.out};caption='Buying one year earlier';}
    else if(p.out-p.in>1){alt={in:p.in+1,out:p.out};caption='Waiting one more year to buy';}
    else{alt={in:null,out:null};caption='Renting throughout';}
    const delta=score(s,alt)-final[i];
    return '<div class="notice"><b>'+who(s,i)+'</b> · '+caption+' would have changed the final gap by '+cash(delta)+' each.</div>';
  }).join('');
  const chosen=best.in===null?'Keep renting':`Buy ${best.in} · Sell ${best.out}`;
  return `<section class="panel stack tm-action"><div class="between"><h2>${label}</h2><span class="tag">Final score · ${s.end}</span></div>
  <p>${remark}</p>${rerun}
  <div class="grid3">${card('Buy at start',cash(first),`${s.start} to ${s.end}`)}${card('Best with hindsight',cash(best.gap),chosen)}${card('Beats renting',opportunities.filter(p=>p.gap>0).length+' / '+opportunities.length,'Buy / sale date pairs')}</div>
  <div class="small muted">All outcomes use the same final date and each path’s own matched contributions. Best timing is knowable only after the fact. Overlapping windows share many of the same years.</div>
  <div class="row"><button class="primary" data-reset>Replay era</button><button data-next>Try another era</button><button data-receipt>Export choices ↓</button></div></section>`;
 }
 function receipt(s){
   const rows=[['Metro','Mode','Start','End','Person','December','Decision','Gap before choice per owner USD','Refinances if sold by date']];
   s.players.forEach((p,index)=>{
    for(let d=s.start;d<=s.end;d++){
     const action=p.history.find(([year])=>d===year)?.[1];
     const label=action?words[action]:d===s.end&&p.out===s.end?'Final sale':d===s.end?'Finish':'Invest after lock';
     rows.push([s.id,s.inv?'Rent both':'Share one',s.start,s.end,who(s,index),d,label,Math.round(score(s,p,d)*100)/100,refs(s,p,d)]);
    }
   });
   return rows
 }


 const games=new Map();
 function render(root,ctx){
   const {city,inv}=ctx;
   const key=city.id+'/'+Number(inv);
   let s=games.get(key)||begin(city.id,inv),handoff=!!s.pending.length;
   function change(year,n=s.players.length){s=begin(city.id,inv,year,n);handoff=false;draw(true)}
   function draw(move=false){
    const i=turn(s),over=i===-1,now=s.year,first=now===s.start;
    const options=Array.from({length:25},(_,j)=>`<option ${s.start===j+2000?'selected':''}>${2000+j}</option>`).join('');
    const setup=`<div class="between"><div class="tm-group"><span class="small muted">Start over in</span>${campaigns.map(y=>`<button class="tm-pick" data-era="${y}" aria-pressed="${s.start===y}">${y}</button>`).join('')}
       <select aria-label="Choose another start year and reset" class="tm-era">${options}</select></div>
       <div class="tm-group">${['Solo','Two players'].map((text,j)=>`<button class="tm-pick" data-players="${j+1}" aria-pressed="${s.players.length===j+1}">${text}</button>`).join('')}</div></div>`;
    const cover=`<section class="tm-banner" tabindex="-1">${skyline()}<div class="tm-copy"><div class="tm-top">${city.n} · ${inv?'Rent both units':'Share one unit'}</div><h2 class="tm-year">${stamp(now)}</h2>
      <p>${over?'The market has closed. Review each decision below.':first?`Pick a year to buy, then a year to sell. Can you beat renting and investing by December ${s.end}?`:`${s.end-now} ${s.end-now===1?'year':'years'} until the final sale. Each move advances the clock.`}</p></div></section>
     <div class="tm-clock"><div class="between small muted"><span>${stamp(s.start)}</span><span>${now-s.start} of ${s.end-s.start} years</span><span>${stamp(s.end)}</span></div>
     <div class="tm-dates">${Array.from({length:s.end-s.start},(_,j)=>`<i class="${j+s.start<now?'done':''}"></i>`).join('')}</div></div>`;
    const body=`<section class="panel stack"><div class="between"><h2>${over?'Full period':`Market at ${stamp(now)}`}</h2><span class="tag">Reconstruction</span></div>
        <div class="tm-stats">${context(s)}</div>${annual(s)}</section>`;
    let prompt='';
    if(!over){
      const p=s.players[i],hold=p.in!==null;
      const hint=hold?
       `Sell for a gap of ${signed(score(s,p))} each today and invest the proceeds through ${s.end}, or stay in the building.`:
       `Buy at this December’s terms, ${s.end-now>1?'wait for another year of information, ':''}or choose the renter benchmark through ${s.end}.`;
      prompt=handoff?`<section class="panel stack tm-action"><h2>First choice locked</h2><p>Pass the screen to ${who(s,i)}. Both choices will be revealed together.</p><button class="primary" data-accept>Take my turn</button></section>`:
      `<section class="panel stack tm-action"><div class="between"><h2>${s.players.length===2?who(s,i)+' · ':''}${hold?'Keep it or sell?':'Make your call'}</h2><span class="tag">${status(p)}</span></div>
       <p>${hint}</p>
       <div class="tm-choice">${choices(s,p).map((a,j)=>`<button data-act="${a}" class="${j===0?'primary':''}">${words[a]}</button>`).join('')}</div>
       <div class="small muted">${s.players.length===2?'Take turns on one screen. Each player tests a separate two-owner household. ':''}Once you sell or commit to renting, your choice is final.${s.players.length===2?' Remaining players can keep playing.':''}</div></section>`
    }
    const changes=first?'':`<div class="tm-group small muted">${s.players.map((p,k)=>{
     const last=p.history.at(-1);
     return `<span>${who(s,k)} · ${last?last[0]+' '+words[last[1]]:'No choice'}</span>`
    }).join('')}</div>`;
    root.innerHTML=`<style>${css}</style><div class="tm stack">${setup}${cover}
      ${over?verdict(s):''}${over?'':body}${first?'':scorecards(s)}${changes}${prompt}${over?body:''}
      <div class="small muted">Historical simulation. Pre-2012 prices and pre-${city.zori||2015} rents use later anchors. Revised data and modern costs introduce hindsight. These are hypothetical decisions, with no claim of actual lending eligibility.</div>
      ${first?'':chart(s,(root.clientWidth||scope.innerWidth)<550)}
      <details class="panel"><summary>How the clock and score work</summary>
      <p>Everyone starts at parity. Each household has two equal partners. Renter and buyer pay for comparable housing. At closing the renter invests the cash due from the buyer. Whichever path is cheaper each month invests the difference. The renter’s stock account includes dividends. A December purchase earns its first return the next year.</p>
      <p>Before purchase both paths rent, so prior savings cancel. Each exit gap includes sale proceeds net of 6% costs, loan payoff and both investment accounts. After selling, invest both balances through ${s.end}. A shortfall also compounds as a relative gap. The comparison equalizes cash within each pair. Starting cash requirements can differ by purchase date.</p>
      <p>${inv?'Investor loan at 25% down with a 0.75 point premium. Outside housing is identical on both paths.':'Both owners share a unit. Historical FHA costs are modeled with 3.5% down throughout.'} Buy costs 3%. Check for refinancing monthly after seven payments, subject to the one-point rule, eligibility and fees. The opening debt quote includes any FHA premium and omits operating costs. First payments and cash are estimates rounded to $5 and $100.</p>
      <p>Results are nominal, pretax and per owner. A new purchase uses pooled 2–4 unit prices, with two units assumed. Tenant yield counts leased units at 90% of typical rent before vacancy. Resale tracks a broader FHFA price index. Local price growth excludes rent and leverage, so it cannot be compared directly with total fund growth.</p>
      <p>Future turns stay out of the interface until revealed. Data is bundled locally. Changing the market or strategy switches games. Select a preset to reset this game. Scores stay in memory until reload.</p>
      <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/replay.md" target="_blank" rel="noopener">Read the scoring notes ↗</a></details></div>`;
    games.set(key,s);
    const bind=(sel,fn)=>root.querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b));
    bind('[data-era]',b=>change(+b.dataset.era));
    root.querySelector('.tm-era').onchange=e=>change(+e.target.value);
    bind('[data-players]',b=>change(s.start,+b.dataset.players));
    bind('[data-accept]',()=>{handoff=false;draw(true)});
    bind('[data-act]',b=>{advance(s,b.dataset.act);handoff=!!s.pending.length;draw(true)});
    bind('[data-reset]',()=>change(s.start));
    bind('[data-next]',()=>change(campaigns.find(y=>y>s.start)||2000));
    bind('[data-receipt]',()=>{const rows=receipt(s);rows.slice(1).forEach(r=>r[0]=city.n);scope.Exports.save('time-machine-'+s.start+'-'+s.end,rows,false)});
    if(move){
      const hero=root.querySelector('.tm-banner');
      hero.focus({preventScroll:true});
      const anchor=!over&&!first&&scope.innerWidth<680?root.querySelector('.tm-action'):root.querySelector('.tm');
      anchor.style.scrollMarginTop='115px';
      anchor.scrollIntoView?.({block:anchor.matches('.tm-action')?'center':'start'});
    }
   }
   draw()
 }
 scope.Replay={render,begin,choices,advance,turn,score,refs,hindsight,receipt};

})(typeof window==='object'?window:globalThis);
