// The Duplex Draft shares the platform engine and market inputs.
(function(){
// Only the first operating year enters these cash metrics. The exit score
// continues to come from the complete matched investment ledger.
function metrics(x,d){
 const y=d.years[0], leased=x.units-(x.inv?0:1);
 const saved=y.saved/(12*x.owners), flow=d.firstRent-d.firstExpense;
 return {leased,tenant:1200*leased*x.r/x.p,potential:1200*x.units*x.r/x.p,
  effective:100*y.income/x.p,noi:y.noi,saved,flow,benefit:d.first,
  cashReturn:d.cash>0?1200*flow/d.cash:null,
  crossing:d.years.find(row=>row.gap>=0)?.year??null};
}
const switches=new WeakMap();
function setStrategy(root,inv){return switches.get(root)?.(!!inv)}
function render(root,ctx){
 const shadow=root.attachShadow({mode:'open'});
 shadow.innerHTML=`<style>
*{box-sizing:border-box}:host{display:block;color-scheme:light;border-radius:20px;overflow:hidden;margin:0;background:#f5f3ec;color:#172e30;font:15px/1.48 "Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums}
main{max-width:1060px;margin:auto;padding:16px 24px 40px}header,.between,.row,.controls,.labels,.fig{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{padding-bottom:14px;border-bottom:1px solid #193c3529}.brand{display:flex;align-items:center;gap:11px;font:700 20px Georgia;letter-spacing:-.65px}
.sub,.eyebrow{font:bold 11px/1.45 "Segoe UI",Arial;letter-spacing:1.6px;text-transform:uppercase}
button,select,input{font:inherit;color:inherit;max-width:100%;cursor:pointer;accent-color:#153c34}button,select{border:1px solid #c9d1c9;border-radius:9px;background:transparent;font-size:14px;font-weight:600;padding:10px 15px}button:hover,select:hover{background:#e9eee4}button:focus-visible,select:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid #126da5;outline-offset:3px}button:disabled{opacity:.4;cursor:default}
a{color:#145d55;text-underline-offset:3px}.tabs{display:flex;background:#e2e6dd;padding:4px;border-radius:10px}.tabs button{padding:7px 13px;border:0;font-size:13px;border-radius:7px}.tabs button[aria-pressed=true]{background:#fffef9;box-shadow:0 2px 5px #112d3118}.new{border:0;padding:7px;font-size:13px}
.intro{text-align:center;padding:24px 0 17px}.eyebrow{color:#306056}h1,h2,p{margin:0}h1{color:#172e30;background:#f5f3ec;font:normal clamp(36px,5vw,64px)/1.04 Georgia,serif;letter-spacing:-.055em;margin:7px 0 11px}.intro p{max-width:730px;margin:auto;color:#465b57;text-wrap:balance}
#progress{display:flex;justify-content:center;align-items:center;gap:7px;margin-top:16px}#progress button{min-height:26px;width:55px;border:0;border-radius:5px;position:relative;padding:0;background:none}#progress button:before{content:'';display:block;border-radius:6px;height:5px;background:#93aba2}#progress button[aria-current]:before{background:#153f37}#progress button:disabled:before{background:#a9b4a9}
.duel{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;position:relative}.vs{position:absolute;left:50%;top:112px;transform:translate(-50%,-50%) rotate(-10deg);color:#fcf9ed;background:#183332;font:italic 20px/48px Georgia;border-radius:50%;box-shadow:0 0 0 5px #f5f3ec;width:48px;text-align:center;z-index:3;pointer-events:none}
.team{min-width:0;background:#fffefa;border-radius:18px;overflow:hidden;border:1px solid #1b382922;box-shadow:0 3px 8px #1e402906;--team:#aa412a;--tint:#fff0df}.b{--team:#155b85;--tint:#e4f1f8}.team .scene{background:var(--tint)}.choose{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:16px 20px 0}.player{color:var(--team);display:flex;gap:7px;align-items:center;font-weight:800;font-size:11px;letter-spacing:1px;text-transform:uppercase}.pin{display:inline-block;width:10px;height:10px;background:var(--team);border-radius:50%}.choose select{font-size:17px;max-width:71%;padding:7px 9px;background:#ffffff66;border:1px solid #152e3026;min-width:0}.town{display:block;width:100%;height:auto;max-height:208px}.statrow{display:grid;gap:5px;grid-template-columns:1fr 1fr 1fr;padding:15px 20px}.statrow>div:last-child{text-align:right}.statrow>div:nth-child(2){text-align:center}small,summary,footer,.muted{font-size:13px;color:#51645e}.statrow b{display:block;font-size:20px;letter-spacing:-.6px}.reveal{padding:15px 20px 18px;border-top:1px dashed #c5d0c6}.score{font:normal clamp(32px,4.4vw,54px)/1.15 Georgia;letter-spacing:-.05em;color:var(--team)}.loss{color:#9e3930}.reveal .between{margin-top:6px;font-size:13px}.reveal .sub{color:var(--team)}
.controls{justify-content:center;margin:20px 0 16px;flex-wrap:wrap}.go{background:#163d36;color:#fff;border-color:#163d36;padding:14px 29px;font-weight:650;font-size:16px;box-shadow:0 3px 7px #23343018}.go:hover{background:#28594f}.aside{text-align:center;font-size:13px;color:#51645e}.panel{border-radius:15px;background:#fffefa;border:1px solid #1b382922;padding:20px 24px;margin:16px 0}h2{font:normal 26px/1.2 Georgia;letter-spacing:-.7px}#insight{padding:18px 21px;background:#e2ebdf;border-radius:14px;margin-top:16px;font-size:15px}#insight b{display:block;font-size:17px;margin-bottom:3px}#chart{width:100%;display:block;overflow:visible}#chart text{fill:#50665f;font-family:"Segoe UI",Arial}.legend{display:flex;gap:15px;font-size:12px;flex-wrap:wrap}.legend span:before{content:'';display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--color);margin-right:6px}.tally{position:sticky;top:0;z-index:5;background:#fffefa;display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:10px 0}.tally>div{border-radius:9px;background:#fff0df;padding:10px 13px;font-size:13px}.tally>div+div{background:#e4f1f8}.tally b{display:block;font-size:20px}.sliders{display:grid;grid-template-columns:1fr 1fr;gap:16px 30px;margin:19px 0}input[type=range]{display:block;width:100%;margin:11px 0}label{display:block;font-weight:600}output{float:right;color:#14614c}details{border-top:1px solid #cdd4c9;padding:15px 0;margin-top:18px}summary{cursor:pointer;font-weight:bold;font-size:14px}details p,details ul{margin:11px 0;max-width:90ch;font-size:14px}footer{margin-top:14px;line-height:1.75}.fade{animation:r .32s ease-out both}@keyframes r{from{transform:translateY(5px)}}[hidden]{display:none!important}#lineup{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:10px 0}#lineup button{background:#fffefa;text-align:left;padding:16px}#lineup button:hover{border-color:#23705c}#lineup b{font-size:16px;display:block}#lineup small{font-weight:400}
@media(max-width:720px){main{padding:14px 12px 26px}header{flex-wrap:wrap;gap:12px}.tabs{order:3;width:100%}.tabs button{width:50%}.intro{padding:20px 0 13px}.intro p{font-size:14px}.duel{gap:8px}.team{border-radius:12px}.choose{display:grid;gap:8px;padding:11px 9px 0;grid-template-columns:minmax(0,1fr)}.choose select{font-size:14px;padding:6px 2px;max-width:100%;width:100%}.player{font-size:10px}.town{height:98px;object-fit:cover}.statrow{grid-template-columns:1fr;gap:7px;padding:11px 10px}.statrow>div,.statrow>div:last-child,.statrow>div:nth-child(2){text-align:left;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1px 5px}.statrow b{font-size:14px}.statrow small{font-size:11px}.vs{width:30px;font-size:14px;line-height:30px;top:126px;box-shadow:0 0 0 3px #f5f3ec}.reveal{padding:12px 10px}.reveal .sub{font-size:9px;letter-spacing:.5px}.reveal .between{flex-wrap:wrap;gap:1px 8px;font-size:12px}.score{font-size:clamp(20px,6.3vw,33px)}.panel{padding:15px}.sliders,#lineup{grid-template-columns:1fr;gap:9px}.fig{align-items:start;flex-direction:column}.controls{gap:8px;margin-top:16px}.go{font-size:14px;padding:12px 16px}.controls button:not(.go){font-size:13px;padding:12px}.brand{font-size:19px}#insight{font-size:14px;padding:14px}#insight b{font-size:15px}.scene{overflow:hidden}.town{width:118%;margin-left:-9%}#progress{margin-top:9px}}
@media(prefers-reduced-motion:reduce){.fade{animation:none}}
.lease{margin:0 20px 13px;padding:7px 10px;background:var(--tint);border-radius:7px;font-size:12px;color:#294247;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:3px 8px}.lease b{color:var(--team)}.statrow{padding-bottom:9px}.reveal .between b{white-space:nowrap}.reveal .edge{border-top:1px solid #d4dbd5;padding-top:6px;font-weight:700;color:var(--team)}.reveal details{margin-top:9px;padding:8px 0 0}.reveal summary{font-size:13px;color:#255854}.overview-link{display:inline-block;margin-top:10px;color:#115d55;font-size:13px;font-weight:650}.reveal .monthly{margin:14px 0 5px;font-size:10px;letter-spacing:1.1px} @media(max-width:720px){.lease{margin:0 9px 9px;padding:6px;display:grid;font-size:11px;line-height:1.3}.statrow>div{align-content:start}.statrow small,.statrow b{width:100%;display:block}.statrow small{line-height:1.2}.reveal>.between{display:grid;gap:0;line-height:1.35}.reveal>.between b{font-size:14px}.reveal .monthly{font-size:9px}.reveal .score{overflow-wrap:anywhere}.reveal summary,.overview-link{font-size:12px}}
@media(max-width:420px){.lease{padding:6px 4px;font-size:10px}.reveal summary{line-height:1.35}.reveal small{font-size:11px}.reveal .between{font-size:11px}.reveal .sub{letter-spacing:.25px}}
</style><main>
<header><div class="brand"><svg width="34" height="35" viewBox="0 0 36 36" aria-hidden="true"><path fill="#b3492b" d="M1 14 12 4l11 10v18H1z"/><path fill="#145a77" d="M14 14 25 4l10 10v18H14z"/><path fill="#f5f3ec" d="M6 18h4v6H6zm14 0h4v6h-4zm7 0h4v6h-4z"/></svg>The Duplex Draft</div>
<div class="tabs"><button id="live">Share one unit</button><button id="invest">Rent both units</button></div><button id="again" class="new">↻ Start over</button></header>
<section class="intro" aria-live="polite"><div id="round" class="eyebrow"></div><h1 id="title"></h1><p id="story"></p><div id="progress"></div></section>
<div class="duel"><section class="team a" id="A"></section><div class="vs">vs</div><section class="team b" id="B"></section></div>
<div id="insight" aria-live="polite" hidden></div>
<div class="controls"><button id="prev">← Back</button><button id="next" class="go"></button></div>
<p class="aside" id="terms"></p>
<div id="extras" hidden>
<section class="panel"><div class="fig"><h2>Pick the exit year.</h2><div id="legend" class="legend"></div></div><div id="plot"></div>
<label>Sell at the end of <output id="out"></output><input id="exit" type="range" min="1" max="10" value="10" step="1"></label><p class="muted" id="chartnote"></p></section>
<section class="panel" id="bench"><div class="between"><h2>Make your own case</h2><button id="undo">Undo edits</button></div><div id="tally" class="tally"></div><div class="sliders" id="knobs"></div><p id="offer" class="muted"></p></section></div>
<section id="pairings"><div class="sub" style="margin-top:25px">More matchups</div><div id="lineup"></div></section>
<details><summary>Scoring, assumptions &amp; sources</summary>
<p>Two people each champion a different market. If you bought in either, both co-owners would split all costs and proceeds equally. Each dollar figure in the score is one person’s final wealth with that property minus their wealth renting equivalent housing and investing in an S&amp;P 500 fund with dividends reinvested. The highest positive gap wins. If both are negative, renting wins.</p>
<p>The fund starts with that owner’s share of the down payment, closing fees and any initial work. Monthly, whichever side spent less invests the difference. The fund earns an assumed 8% compounded annually unless edited. The monthly benefit adds rent avoided to property cash flow. A positive benefit means the ownership path costs less than renting. Cash due excludes reserves. Outcomes are nominal and pretax.</p>
<p>Tenant gross yield divides annual rent on the rented units by price. Full potential assumes both units are leased. Effective yield uses tenant rent after vacancy. Net operating income (NOI) subtracts all operating costs, including the upkeep allowance. Cash flow also deducts loan payments and mortgage insurance. Cash-on-cash return divides annual property cash flow by the cash invested at closing, excluding the value of living there. A negative property cash flow is the amount the owners contribute. The first break-even sale is the earliest modeled year-end sale that matches or beats renting and investing, even if the lead later reverses.</p>
<ul><li>Two equal units. Self-managed for up to ten years. Price and rent each rise 3% annually. Insurance rises 4%. Taxes scale with value. Baseline upkeep is the higher of 1.5% of value and $3,000 a year. Common expenses start at 0.3% of price. The upkeep floor and common expenses rise 3% yearly.</li>
<li>Fixed 30-year loan. Occupants share one unit and use a 3.5% down FHA scenario with financed 1.75% upfront insurance and ongoing mortgage insurance. Rental investors put down 25%, pay 0.75 points more, and face a 15% tax and 25% insurance surcharge. Outside housing costs cancel in rental mode. No refinancing. Actual loan eligibility and local limits are unchecked.</li>
<li>Buy costs 3% and sale costs 6%. Initial repairs get no resale credit. The downside rounds are cumulative hypothetical changes applied from purchase. These are separate reruns of the same decision. The repair bill is for the entire building. Rent adjustments also change the cost of equivalent housing.</li></ul>
<p>December 13, 2026 research snapshot. Each price uses pooled 2–4 unit sales in September–November, rounded to $1,000. Unit rent uses 90% of the October metro rent index, rounded to $10. These are imperfect matches. The drawings illustrate the game and do not represent actual listings. The exercise uses judgment scenarios and makes no probability claims.</p>
<div id="local"></div>
<p><a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/DATA_SOURCES.md" target="_blank" rel="noopener">Detailed inputs</a> · <a href="https://github.com/Kejjeh/real-estate-intelligence/blob/main/docs/finance.md" target="_blank" rel="noopener">Financial engine</a></p></details>
<footer>Built from <a href="https://kejjeh.github.io/real-estate-intelligence/">Real Estate Intelligence</a> · <a href="https://www.redfin.com/news/data-center/">Redfin</a> · <a href="https://www.zillow.com/research/data/">Data Provided by Zillow Group.</a><br>Research exercise only. Verify the leases, building condition, taxes and insurance for any actual purchase.</footer>
</main>`;
 const markets=ctx.cities;



const $=id=>shadow.getElementById(id);
const usd=n=>n==null?'—':'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const usdSign=n=>(Math.round(n)<0?'−':Math.round(n)>0?'+':'')+usd(n);
const pct=n=>Number(n.toFixed(2))+'%';
const city=id=>markets.find(c=>c.id===+id),short=c=>c.n.split(',')[0];
const pair=['A','B'];
let ids=[ctx.city.id,ctx.second||(ctx.city.id===28?14:28)],inv=ctx.inv,level=0,edits={},year=10;
const scenarios=[
 ['Pick your duplex.','Choose a city each. Either way, you’d own the building together, 50/50. Which one leaves you richer after ten years?','Reveal the numbers'],
 ['The opening numbers.','You buy at the modeled price. You collect the estimated rent and sell in ten years. Who beats renting and investing?','Check the leases'],
 ['The rent was optimistic.','Signed leases come in 10% below the estimate. Apply that cut to both buildings and the equivalent rent.','Open the expense file'],
 ['The bills come in.','Vacancy rises 2 points, insurance costs 25% more, and upkeep climbs to 2% with a $4,000 annual floor. Keep the rent cut.','Read the inspection'],
 ['The roof needs work.','Add $25,000 of repairs at closing. That’s $12,500 each, plus a decade of missed investment returns. Keep the other setbacks.','One partner needs out'],
 ['You have to sell in year 3.','One of you needs the cash. You sell the whole building after three years and split the proceeds. Is either city still worth it?','Play another round']
];
const matches=[[14,28,'Detroit vs. Pittsburgh','Lower price vs. lower insurance'],[45,54,'Memphis vs. Rochester','Two high yields, different costs'],[35,9,'Cleveland vs. Philadelphia','Small price vs. bigger rent']];
function streetside(k){
 const warm=k===0,ink='#17343c',shade=warm?'#ae4734':'#28678b',body=warm?'#e58254':'#6ba8c0',light='#fff0c8',roof=warm?'#344751':'#263f57',haze=warm?'#f3d3b7':'#bfdce5',tree=warm?'#bc632e':'#346c69',sun=warm?'#ffb347':'#fff9d4';
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const win=(x,y,width=21,height=27)=>`<g transform="translate(${x} ${y})"><rect width="${width}" height="${height}" rx="1" fill="${ink}" stroke="${light}" stroke-width="3"/><path fill="#ffc674" d="M2 2h${width-4}v${height*.47-3}H2z"/><path d="M0 ${height/2}h${width}M${width/2} 0v${height}" stroke="${light}" stroke-width="1.8"/><path d="M-4 ${height+2}h${width+8}" stroke="${ink}" stroke-width="2"/></g>`;
 const trees=(x,y,z)=>`<g transform="translate(${x} ${y}) scale(${z})"><ellipse cy="-42" rx="22" ry="34" fill="${tree}"/><ellipse cx="12" cy="-48" rx="19" ry="24" fill="${warm?'#ec9945':'#77a384'}"/><path d="M0 0v-55M0-28l-13-15M0-39l13-11" stroke="${ink}" fill="none" stroke-width="3"/></g>`;
 const peaked=`<path fill="${shade}" stroke="${ink}" stroke-width="2.5" d="M121 182V85l67-48h90l54 47v98z"/>
 <path d="M187 37h92l62 51H230z" fill="${roof}" stroke="${ink}" stroke-width="3"/>
 <path fill="${body}" d="M121 182V88l62-51 62 51v94z"/>
 <path d="M107 93l76-64 75 64-6 6-69-56-70 56z" stroke="${ink}" stroke-width="2.5" fill="${light}"/>
 ${repeat(11,i=>`<path d="M123 ${92+i*8}H244" stroke="${shade}" opacity=".54"/>`)}
 <circle cx="183" cy="71" r="9" fill="${ink}" stroke="${light}" stroke-width="3"/>
 ${win(138,94)}${win(173,94)}${win(207,94)}${win(268,100,19,24)}${win(302,100,16,24)}
 ${win(136,148,25,23)}${win(207,148,22,23)}${win(264,146,20,24)}${win(301,146,18,24)}
 <path d="M172 181v-35h24v35" fill="${ink}" stroke="${light}" stroke-width="2"/><path fill="#eba747" d="M177 150h14v12h-14z"/>
 <path d="M112 138l13-11h117l14 11z" stroke="${ink}" stroke-width="2" fill="${roof}"/>
 <path d="M114 140h139M120 141v41m45-41v41m37-41v41m45-41v41" stroke="${light}" stroke-width="5"/>
 <path d="M115 182h138m-135-16h47m37 0h46" stroke="${ink}" stroke-width="2"/>`;
 const flat=`<path d="M117 181V49h208l26 18v114z" fill="${shade}" stroke="${ink}" stroke-width="3"/>
 <path d="M117 181V49h208v132z" fill="${body}"/>
 ${repeat(14,i=>`<path d="M118 ${62+i*8}H324" stroke="${shade}" opacity=".35"/>`)}
 <path stroke="${ink}" stroke-width="3" fill="${light}" d="M111 45h219v10H111zM117 62h208M221 54v127"/>
 ${repeat(2,i=>`<g transform="translate(${i*104} 0)">${win(133,79,23,31)}${win(179,79,23,31)}${win(177,137,27,31)}
 <path d="M130 180v-48h29v48z" fill="${ink}" stroke="${light}" stroke-width="3"/><path d="M135 138h19v16h-19z" fill="#ffbf6c"/><circle cx="152" cy="162" r="2" fill="${light}"/>
 <path d="M121 128l9-9h33l7 9z" fill="${roof}" stroke="${ink}" stroke-width="2"/><path d="M123 181h44m-41-5h38m-36-5h33" stroke="${light}" stroke-width="3"/></g>`)}${win(331,89,11,23)}${win(331,142,11,23)}
 <path d="M116 181h235" stroke="${ink}" stroke-width="3"/>`;
 return `<svg class="town" viewBox="0 0 460 197" role="img" aria-label="Illustration of a two-unit house" preserveAspectRatio="xMidYMax slice">
 <circle cx="${warm?80:367}" cy="66" r="34" fill="${sun}"/>
 <path d="M0 122Q55 83 100 93T240 89T460 100V186H0z" fill="${haze}"/>
 ${repeat(21,i=>{let h=28+(i*23+19*k)%67;return `<rect x="${i*23}" y="${160-h}" width="21" height="${h}" fill="${shade}" opacity=".14"/>`})}
 <path d="M0 162q52-22 115 0t195-4q80-23 150-3v38H0z" fill="${warm?'#92a485':'#8cb5a9'}"/>
 <path d="M${warm?292:49} 23q6-2 11 4 3-7 10-7m18 10q5-2 9 3 3-6 8-6" stroke="${ink}" fill="none" stroke-width="1.7"/>
 ${trees(397,179,1.12)}${trees(62,178,1.08)}<path d="M0 184h460v13H0z" fill="${ink}"/>
 <path d="M0 184h460" stroke="${light}" stroke-width="3"/>
 <path d="M273 61V20h17v41z" fill="${shade}" stroke="${ink}" stroke-width="2"/>
 ${warm?peaked:flat}${trees(91,184,.7)}${trees(368,184,.57)}
 ${repeat(12,i=>`<ellipse cx="${i<6?i*19:350+(i-6)*22}" cy="181" rx="12" ry="${6+(i%3)*2}" fill="${i%2?'#1c4f49':'#3d6a4d'}"/>`)}
 </svg>`
}
function params(c,l=level,change=edits){
 const x=Finance.defaults(c,inv);
 if(l>=2)x.r*=.9;
 if(l>=3){x.ins*=1.25;x.v=Math.min(100,x.v+2);x.floor=4000;x.repairs=2}
 if(l>=4)x.reno=25000;
 if(change.discount!=null)x.r=c.r*(1-change.discount/100);
 for(const p of ['reno','hg','stock','rate'])if(change[p]!=null)x[p]=change[p];
 return x
}
function score(l=level,change=edits){
 return ids.map(id=>{const c=city(id),x=params(c,l,change),d=Finance.run(x);return {c,x,d,g:d.years[year-1].gap}})
}
function outcome(r){
 const [a,b]=r.map(s=>Math.round(s.g));
 return Math.max(a,b)<0?'fund':a===b?'tie':Math.max(a,b)===0?'parity':a>b?0:1
}
function card(i){
 const tag=pair[i],c=city(ids[i]);
 $(tag).innerHTML=`<div class="scene"><div class="choose"><span class="player"><i class="pin"></i>Player ${i+1}</span>
 <select id="city${i}" aria-label="Player ${i+1} market">${markets.map(m=>`<option value="${m.id}" ${m.id===c.id?'selected':''} ${ids[1-i]===m.id?'disabled':''}>${m.n}</option>`).join('')}</select></div>${streetside(i)}</div>
 <div class="statrow"><div><small>Price</small><b>${usd(c.p)}</b></div><div><small>Unit rent / mo</small><b id="unit${i}"></b></div><div><small>Tenant gross yield</small><b id="yield${i}"></b></div></div>
 <div class="lease"><b id="occupied${i}"></b><span id="potential${i}"></span></div>
 <div class="reveal" id="reveal${i}" ${level?'':'hidden'}></div>`;
 $('city'+i).onchange=e=>{ids[i]=+e.target.value;reset()}
}
function chart(r){
 const narrow=root.clientWidth<610,W=narrow?360:880,H=narrow?215:232,left=narrow?52:76,right=W-17,top=24,bot=H-30;
 const values=r.flatMap(z=>z.d.years.map(y=>y.gap)),min=Math.min(0,...values),max=Math.max(0,...values);
 const step=Math.max(1000,Math.ceil((max-min)/5000)*1000),lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step;
 const px=n=>left+(n-1)*(right-left)/9,py=g=>top+(hi-g)/(hi-lo||1)*(bot-top),colors=['#b54b2f','#136291'];
 let body='';
 for(let z=lo;z<=hi;z+=step)body+=`<path d="M${left} ${py(z)}H${right}" stroke="${z===0?'#606d67':'#dce2db'}" stroke-dasharray="${z===0?'5 4':'0'}"/><text x="${left-8}" y="${py(z)+4}" text-anchor="end">${z===0?'$0':(z<0?'−':'')+'$'+(Math.abs(z)/1000)+'k'}</text>`;
 body+=`<path d="M${px(year)} ${top}V${bot}" stroke="#72897e" stroke-width="1.5"/>`;
 for(let i=1;i<=10;i++)body+=`<text x="${px(i)}" y="${bot+20}" text-anchor="middle" font-weight="${i===year?800:400}">${i}</text>`;
 r.forEach(({c,d},i)=>{
 body+=`<polyline points="${d.years.map(v=>px(v.year)+','+py(v.gap)).join(' ')}" fill="none" stroke="${colors[i]}" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" ${i?'stroke-dasharray="7 4"':''}/>`;
 body+=d.years.map(v=>`<circle cx="${px(v.year)}" cy="${py(v.gap)}" r="${v.year===year?5:3}" stroke="white" stroke-width="1.5" fill="${colors[i]}"><title>${c.n} · Year ${v.year} · ${usdSign(v.gap)}</title></circle>`).join('')
 });
 $('legend').innerHTML=r.map((s,i)=>`<span style="--color:${colors[i]}">${s.c.n}</span>`).join('')+'<span style="--color:#6d786c">$0 = parity</span>';
 $('plot').innerHTML=`<svg id="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gap versus renting for sale years one to ten. Values above zero favor buying." font-size="${narrow?10:12}">${body}</svg>`;
 $('out').textContent='Year '+year;
 $('chartnote').textContent=r.map(s=>short(s.c)+' '+usdSign(s.g)).join('   ·   ')+'  /  per owner at sale. '+r.map(s=>{const v=s.d.years.find(t=>t.gap>=0);return short(s.c)+(v?' first breaks even in year '+v.year:' never breaks even within ten years')}).join('. ')+'.'
}


function update(){
 const r=score();
 $('local').innerHTML=r.map(({c,x})=>`<p><b>${c.n}</b> · ${pct(x.v)} vacancy · ${pct(x.t)} property tax · ${usd(x.ins)} annual starting insurance · ${c.sample.replace('<','Under ')} sales in the price window. <a href="https://kejjeh.github.io/real-estate-intelligence/#cities/${c.id}/${inv?'rental':'owner'}" target="_blank" rel="noopener">Full market research ↗</a></p>`).join('');
 $('terms').textContent=`${inv?'Rent both units · 25% down':'Share one unit · FHA 3.5% down'} · ${pct(r[0].x.rate)} mortgage · ${pct(r[0].x.stock)} fund return · ${year} years · Two equal owners`;
 for(const [i,{c,x,d,g}] of r.entries()){
  const m=metrics(x,d),rate=v=>v==null?'—':v.toFixed(2)+'%';
  $('unit'+i).textContent=usd(x.r);$('yield'+i).textContent=rate(m.tenant);
  $('occupied'+i).textContent=m.leased+' of '+x.units+' units rented';
  $('potential'+i).textContent='Full potential '+rate(m.potential);
  if(!level)continue;
  const panel=$('reveal'+i),expanded=panel.querySelector('details')?.open;
  const line=(name,value,cls='')=>`<div class="between ${cls}"><span>${name}</span><b>${value}</b></div>`;
  panel.innerHTML=`<div class="sub">Year ${year} · per owner</div><div class="score ${g<0?'loss':''}">${usdSign(g)}</div><small>vs. renting &amp; investing</small>
  ${line('Cash at closing',usd(d.cash))}
  ${line('First break-even sale',m.crossing?'Year '+m.crossing:'None by yr 10')}
  <div class="sub monthly">Year one · per owner</div>
  ${line('Cash flow / mo',usdSign(m.flow))}
  ${inv?line('Annual cash return',rate(m.cashReturn)):line('Rent avoided / mo',usdSign(m.saved))}
  ${inv?line('Annual cash flow',usdSign(m.flow*12)):line(m.flow>0?'Housing surplus / mo':'Housing cost / mo',usd(m.flow))}
  ${line('Benefit / mo vs. rent',usdSign(m.benefit),'edge')}
  <details ${expanded?'open':''}><summary>Year 1 breakdown</summary>
  <div class="sub monthly">Per owner</div>
  ${line('Rent collected / mo',usd(d.firstRent))}
  ${line('Costs + debt / mo',usd(d.firstExpense))}
  ${inv?'':line('Annual cash flow',usdSign(m.flow*12))+line('Cash-on-cash',rate(m.cashReturn))}
  <div class="sub monthly">Whole building</div>
  ${line('Scheduled rent / yr',usd(m.leased*x.r*12))}
  ${line('After vacancy / yr',usd(d.years[0].income))}
  ${line('Effective yield',rate(m.effective))}
  ${line('Annual NOI',usdSign(m.noi))}
  <small>Cash return excludes rent avoided.</small>
  </details>
  <a class="overview-link" href="#compare/${c.id}/${inv?'rental':'owner'}">Compare 4 strategies ↗</a>
  <br><small>Starts with ${short(c)} defaults.</small>`;
 }
 if(!level)return;
 const winner=outcome(r),change=level>1?outcome(score(level-1,{})):null;
 let result=winner==='fund'?'Renting and investing wins.':winner==='tie'?'A tie to the nearest dollar.':winner==='parity'?'The better deal breaks even.':`${short(r[winner].c)} leads by ${usd(Math.abs(r[0].g-r[1].g))} per owner.`;
 let detail='';
 if(winner==='fund'){
  detail=`Even the better deal falls ${usd(Math.max(r[0].g,r[1].g))} short of renting. ${year<10?'Drag the sale year forward to see how much time matters.':'Try reducing the upfront work or increasing the rent below.'}`
 }else if(typeof winner==='number'){
  const me=r[winner],other=r[1-winner],diff=me.g-other.g;
  const flip=typeof change==='number'&&change!==winner&&Object.keys(edits).length===0&&year===10;
  detail=(flip?'The lead changed hands. ':'')+`An extra ${usd(2*diff/(1+me.x.stock/100)**year)} in day-one work on the ${short(me.c)} building alone would erase that lead.`;
  if(other.g<0)detail+=` ${short(other.c)} trails renting.`;
 }else detail='Adjust the sale year or the rent to test how close the decision is.';
 if(Object.keys(edits).length===0&&year===(level===5?3:10)){
  if(level===2)detail+=` Both cities now collect less rent.${inv?'':' The cheaper alternative apartment also reduces the value of living in the building.'}`;
  if(level===4)detail+=` The ${usd(r[0].x.reno/2)} repair share costs each owner ${usd(r[0].x.reno/2*(1+r[0].x.stock/100)**year)} in ending wealth, including missed growth.`;
 }
 $('insight').innerHTML=`<b>${result}</b>${detail}`;
 chart(r);
 $('tally').innerHTML=r.map(s=>`<div>${short(s.c)}<b>${usdSign(s.g)}</b>Year ${year} · per owner</div>`).join('');
 $('offer').innerHTML='<b>Total initial repairs the deal can absorb</b><br>'+r.map(s=>{
 const limit=s.x.reno+2*s.g/(1+s.x.stock/100)**year;
 return short(s.c)+' · '+(limit>=0?usd(limit):'behind even without repairs')
 }).join(' &nbsp; / &nbsp; ')+'<br>Whole building, at parity with renting. Assumes repairs add no resale value.';
}
function sliders(){
 const x=params(city(ids[0]),level,{});
 const settings=[['discount','Rent below estimate',0,35,1,level>=2?10:0],['reno','Repairs at closing',0,100000,1000,x.reno],['hg','Annual appreciation',-5,9,.25,x.hg],['stock','Annual fund return',0,16,.25,x.stock],['rate','Mortgage note rate',2,13,.01,x.rate]];
 $('knobs').innerHTML=settings.map(([key,name,min,max,step,base])=>{
  const v=edits[key]??base;
  return `<label>${name}<output id="read${key}">${key==='reno'?usd(v):pct(v)}</output><input id="edit${key}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"></label>`
 }).join('');
 for(const [key] of settings)$('edit'+key).oninput=e=>{let v=+e.target.value;edits[key]=v;$('read'+key).textContent=key==='reno'?usd(v):pct(v);custom();update()}
}
function custom(){
 $('round').textContent='Free play · Both deals change together';
 $('title').textContent='Name your terms.';
 $('story').textContent=`You’re editing round ${level}. The next round restores the original assumptions.`;
}
function show(l,scroll=true){
 level=l;edits={};year=l===5?3:10;ctx.reflect(ids[0],inv,ids[1]);
 $('exit').value=year;
 const [title,story,next]=scenarios[l];
 $('live').setAttribute('aria-pressed',!inv);$('invest').setAttribute('aria-pressed',inv);
 $('round').textContent=l?`Round 0${l} / 05 · ${l===5?'Early exit':'Ten-year hold'}`:'Two players  /  53 markets  /  One decision';
 $('title').textContent=title;$('story').textContent=story;
 $('progress').innerHTML=scenarios.map(([t],i)=>`<button aria-label="${i<=l?t:("Round "+i)}" title="${i<=l?t:'Round '+i}" ${i===l?'aria-current="step"':''} ${i>l?'disabled':''}></button>`).join('');
 Array.from($('progress').children).forEach((b,i)=>b.onclick=()=>show(i));
 $('next').textContent=next+'  →';$('prev').hidden=!l;
 $('extras').hidden=$('insight').hidden=!l;$('pairings').hidden=!!l;
 pair.forEach((_,i)=>card(i));if(l)sliders();
 update();
 for(const el of [$('title'),$('insight')]){el.classList.remove('fade');void el.offsetWidth;el.classList.add('fade')}
 if(scroll)window.scrollTo(0,0)
}
function reset(){show(0)}
$('lineup').innerHTML=matches.map(m=>`<button><b>${m[2]}</b><small>${m[3]} →</small></button>`).join('');
Array.from($('lineup').children).forEach((b,i)=>b.onclick=()=>{ids=matches[i].slice(0,2);reset()});
$('again').onclick=()=>{ids=[ctx.city.id,ctx.second||(ctx.city.id===28?14:28)];inv=ctx.inv;reset()};
function switchMode(next){
 if(inv===next)return true;
 inv=next;ctx.reflect(ids[0],inv,ids[1]);
 $('live').setAttribute('aria-pressed',!inv);$('invest').setAttribute('aria-pressed',inv);
 if(level)sliders();
 update();
 return true
}
switches.set(root,switchMode);
$('live').onclick=()=>switchMode(false);
$('invest').onclick=()=>switchMode(true);
$('exit').oninput=e=>{year=+e.target.value;custom();update()};
$('undo').onclick=()=>show(level,false);
$('prev').onclick=()=>show(Math.max(0,level-1));
$('next').onclick=()=>show((level+1)%6);
window.addEventListener('resize',()=>{if(level)chart(score())},{signal:ctx.signal});
show(0,false)


}
window.Draft={render,metrics,setStrategy};
})();
