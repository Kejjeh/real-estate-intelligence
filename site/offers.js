
(function(){
'use strict';
const source='https://city.milwaukee.gov/dcd/city-real-estate/cityhouses/extendedlisting';
const rows=[
 ['3205-07 North 20th Street',10000,1],
 ['3158-60 North 35th Street',15000,1],
 ['2416-18 North 39th Street',18750,1],
 ['3237-39 North 26th Street',35000,1],
 ['2470-72 North 41st Street',59900,1],
 ['2623-25 North 56th Street',105000,1],
 ['2929-31 North 11th Street',19000,0],
 ['2801-03 North 16th Street',70000,0]
];
const usd=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
function render(root,ctx){
 const city=ctx.cities.find(c=>c.n==='Milwaukee, WI');
 const offers=rows.filter(d=>!ctx.inv||d[2]).sort((a,b)=>a[1]-b[1]);
 root.innerHTML=`<div class="stack"><section class="panel stack"><div class="between"><h2>Municipal sale leads · Milwaukee, WI</h2><span class="tag">Checked Dec 13, 2026</span></div>
 <p>Selected city-owned homes on the <a href="${source}" target="_blank" rel="noopener">Department of City Development’s extended list ↗</a>. These are dated asking prices. Check availability, unit count, essential repairs, restrictions and current offers with the assigned broker. A paired street number alone cannot establish that a property is a legal duplex.</p>
 <div class="notice">Inventory is as-is and can change. Review the city’s deposit and repair deadlines. This exercise does not establish FHA eligibility or financing for rehabilitation. ${ctx.inv?'Pure rental mode hides owner-only entries.':'The buyer category here reflects the published city list.'} The comparison uses the Milwaukee metro regardless of the toolbar selection.</div>
 <div class="table-wrap"><table><thead><tr><th>City-listed property</th><th>Asking price</th><th>Published buyer category</th><th>Review</th></tr></thead><tbody>${offers.map(([place,p,allow],i)=>`<tr><td><a href="${source}#:~:text=${encodeURIComponent(place)}" target="_blank" rel="noopener">${place} ↗</a></td><td>${usd(p)}</td><td>${allow?'Owner or investor':'Owner only'}</td><td><button data-lead="${i}">Study</button></td></tr>`).join('')}</tbody></table></div></section>
 <section class="panel stack" id="leadEntry"><div><div class="eyebrow">Your estimates</div><h2 id="leadTitle"></h2></div>
 <div class="fields"><label>Legal units<input id="leadUnits" type="number" min="1" max="4" required></label><label>Rent / unit ($/mo)<input id="leadRent" type="number" min="1" step=".01" required></label><label>Initial work ($)<input id="leadWork" type="number" min="0" step=".01" required></label><label>Annual tax ($)<input id="leadTax" type="number" min="0" step=".01" required></label><label>Annual insurance ($)<input id="leadIns" type="number" min="0" step=".01" required></label></div>
 <div class="muted small">Use your estimates for occupancy and annual bills after rehabilitation. The Deal Room assumes equal rents, immediate occupancy, metro vacancy, common expenses based on price and standard financing. Check downtime, financing and tax resets separately. The date denotes when the price was checked.</div>
 <label><input id="leadAgree" type="checkbox">I have checked use, price and the required work. Replace my current ${ctx.inv?'rental':'owner'} CSV batch with this case.</label>
 <div class="between"><button class="primary" id="leadRun">Open in Deal Room →</button><span class="muted" id="leadMessage" role="status"></span></div></section></div>`;
 const get=id=>root.querySelector('#lead'+id);
 let i=0;
 const fields=['Units','Rent','Work','Tax','Ins'].map(get);
 function pick(j){
   i=j;root.querySelectorAll('[data-lead]').forEach(b=>{const selected=+b.dataset.lead===i;b.textContent=selected?'Selected':'Study';b.setAttribute('aria-pressed',selected);b.className=selected?'primary':''});
   get('Title').textContent=offers[i][0]+' · '+usd(offers[i][1]);get('Agree').checked=false;
   fields.forEach(f=>f.value='');get('Message').textContent='';
 }
 root.querySelectorAll('[data-lead]').forEach(b=>b.onclick=()=>{pick(+b.dataset.lead);get('Entry').scrollIntoView({block:'center'})});
 pick(0);
 get('Run').onclick=()=>{
   if(!fields.every(el=>el.reportValidity()))return;
   if(!get('Agree').checked){get('Message').textContent='Check the property and confirm replacement first.';return}
   const [place,p]=offers[i],[units,r,reno,tax,ins]=fields.map(f=>+f.value);
   const text='id,cbsa,date,price,units,rent,reno,tax,insurance\n'+[place,city.cbsa,'2026-12-13',p,units,r,reno,(tax*100/p).toFixed(6),ins].join(',');
   try{Deals.load(text,{...ctx,city})}catch(e){get('Message').textContent=e.message;return}
   ctx.go('deals',city.id,ctx.inv)
 }
}
window.PublicOffers={rows,render};
})();
