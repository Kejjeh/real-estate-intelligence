/* Compatibility model for the December 2026 Home buying benchmark. */
(function (scope) {
  'use strict';
  const version = '2026.12';
  function parse(text) {
    // Never parse the DOM, eval, or load scripts from an imported document.
    if (typeof text !== 'string' || text.length > 1500000) throw Error('Choose the original Home-buying.html file.');
    const source = text.match(/const D=(\{"cities":.*\});\s*const M=D\.cities/);
    if (!source) throw Error('Expected the December 2026 Home-buying.html snapshot.');
    const d = JSON.parse(source[1]);
    const valid = (arr,size,min,max) => Array.isArray(arr) && arr.length===size &&
      arr.every(v=>Number.isFinite(v) && v>=min && v<=max);
    if (!valid(d.sp,26,-99,300) || !valid(d.ix,27,1,1e5) || !valid(d.rates,27,0,50) ||
      !valid(d.months,324,0,50) || !Array.isArray(d.cities) || d.cities.length!==53 ||
      new Set(d.cities.map(c=>c.rank)).size!==53) throw Error('Unexpected source coverage.');
    for (const c of d.cities) {
      if (!Number.isInteger(c.rank) || c.rank<1 || c.rank>100 || typeof c.n!=='string' ||
          !valid(c.p,27,1,1e8) || !valid(c.h,27,1,1e5) || !valid(c.r,27,1,1e5) ||
          !valid(c.v,27,0,100) || !valid([c.t,c.ins],2,0,1e5) || c.t>20)
        throw Error('Invalid metro record.');
    }
    return d;
  }
  function premium(date, loan, ltv, prior) {
    if (prior<=200905 && date>=201206) return [.01,.55];
    const [up,annual]=date<200101?[2.25,.5]:date<200810?[1.5,.5]:date<201004?[1.75,.55]:
      date<201010?[2.25,.55]:date<201104?[1,.9]:date<201204?[1,1.15]:
      date<201304?[1.75,1.25]:date<201501?[1.75,1.35]:date<202303?[1.75,.85]:[1.75,.55];
    const high = date>=201206 && loan>(date>=202303?726200:625500);
    return [up,annual+(high?(date<201304?.25:.20):0)-(ltv<=95&&date>=200810?.05:0)];
  }
  function loanPayment(balance, rate) {
    return rate ? balance*(rate/1200)/(-Math.expm1(-360*Math.log1p(rate/1200))) : balance/360;
  }
  // start is the zero-based December purchase year. Invest equal monthly cash differences after market returns.
  function replay(d,c,start,years,investor,opt={}) {
    if (!Number.isInteger(start) || !Number.isInteger(years) || start<0 || years<1 || start+years>25)
      throw Error('Missing exit year.');
    const p=opt.alt ? c.p[26]*c.h[start]/c.h[26] : c.p[start];
    const ltv=investor?75:96.5,spread=investor?.75:0;
    let principal=p*ltv/100, date=(2000+start)*100+12, rate=d.rates[start]+spread;
    const [up,annual]=investor?[0,0]:premium(date,principal,ltv,Infinity);
    let fee=annual,scale=1+up/100, debt=principal*scale, payment=loanPayment(debt,rate), age=0, appraised=p;
    const entry=(p-principal+.03*p+(opt.reno||0))/2;
    let fund=entry*2,other=0,previous=p,drawdown=0,peak=p,interest=0,fees=0,refis=0;
    const ledger=[];
    for (let j=start+1;j<=start+years;j++) {
      const end=p*c.h[j]/c.h[start], gross=c.r[j-1]*(opt.discount??.90);
      const growth=Math.pow(1+d.sp[j]/100,1/12);
      const rent=gross*(investor?2:1)*(1-c.v[j]/100), avoided=investor?0:gross;
      const tax=previous*c.t*.01*(investor?1.15:1), insurance=c.ins*d.ix[j]/d.ix[26]*(investor?1.25:1);
      const repairs=Math.max(.015*previous,3000*c.r[j-1]/c.r[26]), services=.003*previous;
      const operating=rent+avoided-(repairs+tax+insurance+services)/12;
      let paid=0,mip=0,cost=0,reprice=null,annualInterest=0;
      for (let month=1;month<=12;month++) {
        if (age>=60 && date>=200101 && date<201306 && debt/scale<=.78*appraised) fee=0;
        const mi=fee*debt/(scale*1200),oldPayment=payment,accrued=debt*rate/1200;
        annualInterest+=accrued; mip+=mi; paid+=oldPayment;
        debt-=oldPayment-accrued; age++;
        const quote=d.months[12*j+month-1]+spread, value=previous+(end-previous)*month/12;
        const eligible=investor?debt<=.75*value:fee>0 || debt<=.8*value;
        let refi=0;
        if (!opt.noRefi && (month!==12 || j!==start+years) && age>=7 && eligible && quote<=rate-1+1e-7) {
          const next=(j+2000)*100+month, leverage=debt/value*100;
          const [initial,annualFee]=leverage>80 ? premium(next,debt,leverage,date):[0,0];
          fee=annualFee;scale=1;appraised=value;rate=quote;date=next;age=0;
          payment=loanPayment(debt,rate);refi=debt*(.03+initial/100);cost+=refi;refis++;reprice={month,rate};
        }
        const diff=operating-oldPayment-mi-refi;
        fund=fund*growth+Math.max(-diff,0);other=other*growth+Math.max(diff,0);
      }
      previous=end;peak=Math.max(peak,end);drawdown=Math.max(drawdown,1-end/peak);
      interest+=annualInterest;fees+=cost;
      if (opt.ledger) ledger.push({year:2000+j,rent:rent*12,avoided:avoided*12,paid,annualInterest,mip,cost,
        tax,insurance,repairs,services,end,debt,other:other/2,fund:fund/2,gap:(.94*end-debt+other-fund)/2,reprice});
    }
    const sale=(.94*previous-debt)/2;
    return {gap:sale+(other-fund)/2,drawdown,entry,sale,other:other/2,fund:fund/2,interest,fees,refis,ledger};
  }
  const median=arr=>{const s=[...arr].sort((a,b)=>a-b); return .5*(s[Math.floor(s.length/2)]+s[Math.floor((s.length-1)/2)])};
  function build(d) {
    const rows={};
    const round=x=>Math.round(x*100)/100;
    // Compute ten-year medians before rounding to display dollars. The middle
    // pair can lie within a fraction of a cent of a rounding boundary.
    const precision=x=>Math.round(x*1e7)/1e7;
    for (const c of d.cities) {
      rows[c.rank]=[false,true].map(inv=>{
        const gaps=[];
        const alt=[],dd=[],noRefi=[],lower=[],rehab=[],outcomes=[];
        for (let years=1;years<=25;years++) {
          const outcomesByYear=[];
          for (let start=0;start<=25-years;start++) {
            const result=replay(d,c,start,years,inv);
            outcomesByYear.push(years===10?precision(result.gap):round(result.gap));
            if (years!==10) continue;
            for (const [target,options] of [[alt,{alt:true}],[noRefi,{noRefi:true}],[lower,{discount:.75}],[rehab,{reno:25000}]])
              target.push(precision(replay(d,c,start,years,inv,options).gap));
            dd.push(round(result.drawdown*100));
            outcomes.push([Math.round(result.sale),Math.round(result.other),Math.round(result.fund),result.refis]);
          }
          gaps.push(outcomesByYear);
        }
        return {gaps,alt,noRefi,lower,rehab,dd,outcomes};
      });
    }
    return {version,rows};
  }
  if (typeof module!=='undefined' && module.exports) {
    module.exports={parse,premium,loanPayment,replay,median,build}; return;
  }



  let sourceData=null, years=10, cohort=0, variant='base';
  const strategies=['Live in one','Rent both'];
  const choices={base:'Legacy inputs',alt:'Alternate price anchor',noRefi:'No refinancing',lower:'75% of area rent',rehab:'$25k extra work'};
  const money=v=>Math.round(v).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
  const gap=v=>'<b class="'+(v>0?'pos':'neg')+'">'+(v>0?'+':'')+money(v)+'</b>';
  const wins=a=>a.filter(v=>v>0).length;
  const freq=a=>wins(a)+' / '+a.length+' · '+(100*wins(a)/a.length).toFixed(1)+'%';
  const stats=(label,val)=>'<div class="kpi"><small>'+label+'</small><strong>'+val+'</strong></div>';
  const table=(heads,rows)=>'<div class="table-wrap"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  const options=(len,base,selected)=>Array.from({length:len},(_,i)=>'<option '+(i+base===selected?'selected':'')+'>'+(i+base)+'</option>').join('');
  const details=()=>({alt:variant==='alt',noRefi:variant==='noRefi',discount:variant==='lower'?.75:.9,reno:variant==='rehab'?25000:0,ledger:true});
  const selectedSeries=(pair,k)=>variant==='base'?pair[k].gaps[years-1]:pair[k][variant];
  function compact(v) {
    const sign=v>0?'+':v<0?'−':'';
    return sign+(v!==0&&Math.abs(v)<1000?'&lt;1':Math.round(Math.abs(v)/1000))+'k';
  }
  const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  function ledger(result) {
    return '<div class="grid4">'+stats('Entry cash each',money(result.entry))+stats('Sale equity each',money(result.sale))+
      stats('Owner fund each',money(result.other))+stats('Renter fund each',money(result.fund))+'</div>'+
      table(['Year','Rent received','Rent avoided','P&I','Interest in P&I','MIP','Refi','Fees','Tax','Insurance','Repairs','Other','Property','Debt','Gap each'],result.ledger.map(l=>[l.year,money(l.rent),money(l.avoided),money(l.paid),money(l.annualInterest),money(l.mip),l.reprice?months[l.reprice.month-1]+' '+l.reprice.rate.toFixed(2)+'%':'—',money(l.cost),money(l.tax),money(l.insurance),money(l.repairs),money(l.services),money(l.end),money(l.debt),gap(l.gap)]))+
      '<p class="muted small">Annual cash flows and balances are whole-building values. The gap assumes a sale with 6% expenses that year. Annual values along a planned hold may include a refinance a shorter planned hold would skip.</p>';
  }
  function render(root,ctx) {
    const history=scope.LegacyHistory, city=ctx.city, b=Number(!!ctx.inv), pair=history.rows[city.id];
    if (!pair) {root.innerHTML='<div class="notice">This metro has no small-building backtest. Choose an original benchmark metro.</div>';return;}
    cohort=Math.min(cohort,25-years);
    const zero=selectedSeries(pair,0),one=selectedSeries(pair,1),current=b?one:zero;
    const annualRows=current.map((_,i)=>[2000+i,2000+i+years,zero[i],one[i]]);
    const rerender=focus=>{
      render(root,ctx);
      if(focus)root.querySelector('#bt-'+focus)?.focus({preventScroll:true});
    };
    const comparison=Object.entries(choices).map(([k,label])=>{
      const a=k==='base'?pair[b].gaps[9]:pair[b][k];
      return [label,freq(a),gap(median(a)),a.filter((v,i)=>(v>0)!==(pair[b].gaps[9][i]>0)).length];
    });
    const heat=[0,1].map(k=>'<div><div class="between small"><b>'+strategies[k]+'</b><span>'+freq(selectedSeries(pair,k))+'</span></div><div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">'+
      selectedSeries(pair,k).map((v,i)=>'<button type="button" data-vintage="'+i+'" aria-label="'+strategies[k]+' '+(2000+i)+' to '+(2000+i+years)+' '+money(v)+'" aria-pressed="'+(i===cohort)+'" style="flex:1 0 68px;border:1px solid var(--line);outline:'+(i===cohort?'2px solid var(--accent)':'none')+';padding:9px 4px;text-align:center;display:grid;gap:2px;background:color-mix(in srgb,var(--'+(v>0?'good':'bad')+') '+(7+Math.min(22,Math.abs(v)/5000))+'%,var(--panel));color:var(--ink)" title="'+(2000+i)+' to '+(2000+i+years)+' · '+money(v)+'"><small>'+(2000+i)+'</small><b class="'+(v>0?'pos':'neg')+'">'+compact(v)+'</b></button>').join('')+'</div></div>').join('');
    let detail='';
    if(sourceData){
      const result=replay(sourceData,sourceData.cities.find(c=>c.rank===city.id),cohort,years,b,details());
      detail=ledger(result);
    } else if(years===10 && variant==='base'){
      const [sale,other,fund,reprice]=pair[b].outcomes[cohort];
      detail='<div class="grid4">'+stats('Net sale each',money(sale))+stats('Owner fund each',money(other))+stats('Renter fund each',money(fund))+stats('Refinances',reprice)+'</div><p class="muted small">Largest drop in year-end property value from its prior peak, including the purchase, was '+pair[b].dd[cohort].toFixed(1)+'%. Rounding the separate amounts can differ from the final gap by $1.</p>';
    }
    root.innerHTML='<div class="stack"><section class="panel stack"><div class="between"><div><div class="eyebrow">Legacy benchmark · through 2025</div><h2>'+city.n+' · '+strategies[b]+'</h2></div><div class="row"><button id="bt-download">Metro CSV</button><button id="bt-all">All metros XLSX</button></div></div>'+
      '<div class="fields"><label>Hold in years<select id="bt-length">'+options(25,1,years)+'</select></label><label>Ten-year sensitivity<select id="bt-scenario" '+(years!==10?'disabled':'')+'>'+Object.entries(choices).map(([k,v])=>'<option value="'+k+'" '+(k===variant?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Purchase year<select id="bt-year">'+options(26-years,2000,2000+cohort)+'</select></label></div>'+
      '<div class="grid4">'+stats('Wins vs S&amp;P 500',freq(current))+stats('Median gap each',gap(median(current)))+stats('Worst gap each',gap(Math.min(...current)))+stats('Best gap each',gap(Math.max(...current)))+'</div>'+
      '<p class="muted">Two equal co-owners, duplex proxy, December purchases. Positive numbers favor buying after selling expenses, debt payoff and matching each side’s invested cash. Dollar gaps are nominal at each exit.</p></section>'+
      '<section class="panel stack"><h2>Ending gap per owner by purchase year</h2>'+heat+'<div class="muted small">Each cell shows thousands of dollars. Select a year for both strategies. The displayed windows overlap and share market shocks. Win shares measure simulated history, with no implied future odds.</div></section>'+
      '<section class="panel stack"><div class="between"><h2>December '+(2000+cohort)+' to '+(2000+cohort+years)+'</h2><span class="tag">'+strategies[b]+' · '+gap(current[cohort])+'</span></div>'+
      '<div class="notice">'+(cohort<12?'Entry price reconstructed using later market data. ':'Entry uses pooled small-building sales. ')+(2000+cohort<(city.n.startsWith('Birmingham')?2017:2015)?'Starting rent reconstructed from a later level. ':'Starting rent uses a metro index. ')+'Resale tracks broad FHFA values. Insurance and taxes use current proxies carried backward.</div>'+
      detail+'<div class="row">'+(sourceData?'<button id="bt-forget">Clear local ledger inputs</button>':'<label style="min-width:0;max-width:100%">Optional annual ledger · load original Home-buying.html<input id="bt-import" type="file" style="min-width:0;max-width:100%;width:100%" accept=".html,text/html"></label>')+'<span class="muted small" id="bt-status" role="status">Local memory only. Only the original embedded dataset is accepted.</span></div></section>'+
      '<section class="panel stack"><h2>How robust are the 16 ten-year results?</h2>'+table(['One change at a time','Wins','Median gap each','Winners or losers reversed'],comparison)+
      '<p class="small muted">The alternate anchor scales the 2026 building estimate back with FHFA. The rent test replaces 90% with 75% of metro rent for both parties. Extra work costs $25,000 upfront per building with no resale uplift. The benchmark refinances after a one-point drop when eligible, even shortly before sale.</p></section>'+
      '<section class="panel"><h2>Matched purchase years · '+years+'-year holds</h2>'+table(['Purchase','Sale','Owner gap each','Rental gap each'],annualRows.map(([start,end,u,v])=>[start,end,gap(u),gap(v)]))+
      '<p class="small muted">Only completed windows are counted. Screening uses the S&amp;P 500 with dividends reinvested and an annual return spread evenly across months. Historical FHA availability is assumed. Annual repair reserves and owner time can materially change the result.</p></section></div>';
    const el=id=>root.querySelector('#bt-'+id);
    el('length').onchange=e=>{years=+e.target.value;if(years!==10)variant='base';rerender('length')};
    el('scenario').onchange=e=>{variant=e.target.value;rerender('scenario')};
    el('year').onchange=e=>{cohort=+e.target.value-2000;rerender('year')};
    function download(all) {
      const rows=[['metro','sensitivity','purchase','exit','owner_gap_each','rental_gap_each']];
      for(const c of (all?ctx.cities:[city])){
        const series=history.rows[c.id];
        if(!series)continue;
        const rental=selectedSeries(series,1);
        selectedSeries(series,0).forEach((v,i)=>rows.push([c.n,choices[variant],2000+i,2000+i+years,+v.toFixed(2),+rental[i].toFixed(2)]));
      }
      scope.Exports.save('purchase-cohorts-'+years+'y-'+variant,rows,all);
    }
    el('download').onclick=()=>download(false);
    el('all').onclick=()=>download(true);
    root.querySelectorAll('[data-vintage]').forEach((btn,index)=>btn.onclick=()=>{
      cohort=Number(btn.dataset.vintage);rerender();
      root.querySelectorAll('[data-vintage]')[index].focus({preventScroll:true});
    });
    if (sourceData) el('forget').onclick=()=>{sourceData=null;rerender()};
    else el('import').onchange=async e=>{
      const input=e.target,file=input.files[0],status=el('status');
      if(!file)return;
      try{
        if(file.size>1500000 || !scope.crypto?.subtle) throw Error();
        const data=parse(await file.text());
        const bytes=await scope.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
        if(Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')!==history.digest)throw Error();
        if(!input.isConnected)return;
        sourceData=data;rerender();
      }catch{status.textContent='Unable to verify this file. Use the December 2026 benchmark on a secure page.';input.value=''}
    };
  }
  scope.Backtest={render};
})(typeof window==='object'?window:null);
