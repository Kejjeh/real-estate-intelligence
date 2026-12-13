/* The map is self-contained. No geocoding or tile service sees a selection. */
(function () {
  'use strict';
  const {Atlas, Coverage, Markets} = window;
  const esc = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const cities = new Map(Markets.map(c => [String(c.cbsa), c]));
  const byId = new Map(Coverage.metros.map(m => [m.id, m]));
  const shapes = Atlas.paths.map(d => `<path d="${esc(d)}"/>`).join('');
  const number = n => n.toLocaleString('en-US');
  const money = n => n.toLocaleString('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});
  const pct = x => x.toFixed(2)+'%';
  const text = x => String(x);
  const signals = ['Green','Amber','Red'];
  const swatch = (color, label) => `<span><i class="swatch" style="background:${color}"></i>${esc(label)}</span>`;
  const bySignal = {Green:'#0c9266',Amber:'#d88718',Red:'#c74d5d'};
  const cool = ['#815399','#4b76b3','#419cbb','#0b8970','#05543f'];
  const hpiNote = 'FHFA all-transactions HPI through '+Coverage.hpiPeriod+'. This single-family index is a proxy for small multifamily values. Some areas use one division.';
  const gapNote = 'Modeled 10-year ending wealth difference per owner. Positive values favor buying over renting and investing. Scenario outcomes are judgments.';
  const metrics = {
    sig: {label:'Strategy signal', fmt:text, labels:signals, colors:signals.map(s=>bySignal[s]),
      note:'Judgment for each studied market under the selected strategy. Gray points have no financial study.'},
    gap: {label:'Base gap per owner', fmt:money, cuts:[-100000,0,50000],
      labels:['Below −$100k','−$100k to <$0','$0 to <$50k','$50k or more'], colors:['#a42b51','#da7772','#4aafa0','#00745f'], note:gapNote},
    stress: {label:'Stress gap per owner',fmt:money, cuts:[-100000,0,50000],
      labels:['Below −$100k','−$100k to <$0','$0 to <$50k','$50k or more'],colors:['#a42b51','#da7772','#4aafa0','#00745f'],note:gapNote},
    yield: {label:'Tenant gross yield',fmt:pct,cuts:[6,9,12,15],colors:cool,
      labels:['Below 6%','6 to <9%','9 to <12%','12 to <15%','15% or more'],
      note:'Scheduled tenant rents divided by building price before expenses and vacancy. One unit leased if owner-occupied and two with the pure rental strategy.'},
    rent2: {label:'Census · 2BR rent',fmt:money,cuts:[900,1200,1500,2000],colors:cool,labels:['Below $900','$900–1,199','$1,200–1,499','$1,500–1,999','$2,000+'],note:'ACS 2020–24 median monthly two-bedroom gross rent, including tenant-paid utilities. All rental property types.'},
    mix: {label:'Units in 2–4 unit buildings',fmt:pct,cuts:[3,6,9,12],colors:cool,labels:['Below 3%','3 to <6%','6 to <9%','9 to <12%','12% or more'],note:'ACS 2020–24 housing units in buildings with two to four units as a share of all housing units.'},
    censusVac: {label:'Census · rental vacancy',fmt:pct,cuts:[4,6,8,10],colors:[...cool].reverse(),labels:['Below 4%','4 to <6%','6 to <8%','8 to <10%','10% or more'],note:'ACS 2020–24 vacant for rent as a share of rental inventory. Different survey and period from the investment study.'},
    broadband: {label:'Broadband subscriptions',fmt:pct,cuts:[80,85,90,95],colors:cool,labels:['Below 80%','80 to <85%','85 to <90%','90 to <95%','95% or more'],note:'ACS 2020–24 households with a broadband subscription. This cannot confirm availability at an address.'},
    wfh: {label:'Working from home',fmt:pct,cuts:[5,10,15,20],colors:cool,labels:['Below 5%','5 to <10%','10 to <15%','15 to <20%','20% or more'],note:'ACS 2020–24 workers age 16+ working from home.'},
    hpiYoY: {label:'HPI · 1-year change',fmt:pct,cuts:[-2,0,2,5],colors:cool,
      labels:['Below −2%','−2 to <0%','0 to <2%','2 to <5%','5% or more'],note:hpiNote},
    hpi5: {label:'HPI · 5-year annualized',fmt:pct,cuts:[0,3,5,7],colors:cool,
      labels:['Below 0%','0 to <3%','3 to <5%','5 to <7%','7% or more'],note:hpiNote},
    vac: {label:'Rental vacancy',fmt:pct,cuts:[4,6,8,10],colors:[...cool].reverse(),
      labels:['Below 4%','4 to <6%','6 to <8%','8 to <10%','10% or more'],
      note:'Census HVS, '+Coverage.vacPeriod+'. Simple average across available quarters for the whole rental market. The investment study uses a longer window.'},
    pop5: {label:'Population · 5-year change',fmt:pct,cuts:[-2,0,3,6],colors:cool,
      labels:['Below −2%','−2 to <0%','0 to <3%','3 to <6%','6% or more'],note:'Cumulative resident population change between July 2020 and July 2025, using the latest Census vintage in this study.'}
  };
  const state = {key:'sig',scope:'all',filter:'all',a:null,b:null,slot:'a',source:null,z:1,x:480,y:290};
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const alphabetic = [...Coverage.metros].sort((a,b)=>a.n.localeCompare(b.n,'en'));
  const selectOptions = (items,current) => items.map(([v,t])=>`<option value="${esc(v)}"${v===current?' selected':''}>${esc(t)}</option>`).join('');

  function mini(inv) {
    const palette = {Green:'#6cf4c5',Amber:'#ffcc71',Red:'#fa8588'};
    const counts = {Green:0,Amber:0,Red:0};
    const marks = [...Markets].sort((a,b)=>b.cases[+!!inv].rank-a.cases[+!!inv].rank).map(c=>{
      const [x,y] = Atlas.points[c.cbsa], s = c.cases[+!!inv].sig;
      counts[s]++;
      return `<circle cx="${x}" cy="${y}" r="${s==='Green'?10:7.8}" fill="${palette[s]}" stroke="#154545" stroke-width="2.4"><title>${esc(c.n)} · ${s}</title></circle>`;
    }).join('');
    return `<div class="hero-map">
      <svg class="mini" viewBox="0 0 960 580" role="img" aria-label="US map of judgment signals across ${Markets.length} markets">
        <g fill="#316962" stroke="#174e4b" stroke-width="1.8" stroke-linejoin="round">${shapes}</g>${marks}
      </svg>
      <div class="row">${signals.map(s=>swatch(palette[s],counts[s]+' '+s)).join('')}</div>
    </div>`;
  }

  function render(root,ctx) {
    const s = state, inv = +!!ctx.inv;
    const decision = m => cities.get(m.id)?.cases[inv];
    const field=(m,k)=>{
     const c=cities.get(m.id),a=MetroContext.rows[m.id];
     if(k==='yield'&&c)return (1+inv)*1200*c.r/c.p;
     if(k==='mix')return a?.units?100*a.small/a.units:null;
     if(k==='censusVac')return a?.vacancy;
     return Object.hasOwn(m,k)?m[k]:decision(m)?.[k]??a?.[k];
    };
    const value = m => field(m,s.key);
    const fmt = m => value(m)==null ? 'No data' : metrics[s.key].fmt(value(m));
    const first = String(ctx.city?.cbsa || Markets[0].cbsa);
    if(s.source!==first) {
      s.a = s.source = first;
      if(!s.b || s.a===s.b) s.b = String([...Markets].filter(c=>String(c.cbsa)!==s.a)
        .sort((a,b)=>a.cases[inv].rank-b.cases[inv].rank)[0].cbsa);
      s.x=480; s.y=290; s.z=1;
    }
    root.innerHTML = `<style>
      .map-page .map-layout{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(320px,1fr);gap:16px;align-items:start}
      .map-page .atlas-wrap{position:relative;overflow:hidden;border-radius:10px}
      .map-page .atlas{aspect-ratio:96/58;user-select:none}
      .map-page .atlas:focus-visible{outline-offset:-4px}
      .map-page .zoom button{min-width:36px;padding:6px 9px}
      .map-page .zoom{gap:5px}
      .map-page .maptip{position:absolute;pointer-events:none;z-index:2;border:1px solid var(--line);box-shadow:0 4px 15px #0d253028;background:var(--panel);color:var(--ink);border-radius:8px;padding:8px 11px;max-width:210px;font-size:12px}
      .map-page .pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
      .map-page .pair select{padding:8px 5px;font-size:13px}
      .map-page .pair button{font-size:12px;padding:8px 4px}
      .map-page .metric{border-block-end:1px solid var(--line);padding:8px 0}
      .map-page .metric b{font-weight:620}
      .map-page .metric.active{background:var(--soft);border-radius:7px;padding:8px;margin:0 -8px}
      .map-page .legend{gap:5px 13px;font-size:12px}
      .map-page .map-fields{display:grid;gap:10px;grid-template-columns:1.22fr 1fr 1fr}
      .map-page .map-fields select{padding:9px 7px}
      @media(max-width:1160px){.map-page .map-layout{grid-template-columns:minmax(0,1fr)}}
      @media(max-width:660px){.map-page .map-fields{grid-template-columns:repeat(2,minmax(0,1fr))}.map-page .map-fields label:first-child{grid-column:1/-1}.map-page .map-fields select{font-size:14px}}
    </style>
    <div class="map-page stack">
      <div class="map-layout">
        <section class="panel stack">
          <div class="map-fields">
            <label>Map layer<select id="atlas-layer">${selectOptions(Object.entries(metrics).map(([k,v])=>[k,v.label]),s.key)}</select></label>
            <label>Metro group<select id="atlas-scope">${selectOptions([['all','All metros'],['250k','250k+ residents'],['100','Top 100 by size'],['50','Top 50 by size'],['study','Financial studies']],s.scope)}</select></label>
            <label>Show<select id="atlas-filter"></select></label>
          </div>
          <div class="between">
            <span id="atlas-count" class="small muted" role="status"></span>
            <div class="row zoom">
              <button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="1" aria-label="Zoom in">+</button>
              <button data-zoom="0" aria-label="Reset zoom">Fit US</button>
            </div>
          </div>
          <div class="atlas-wrap">
            <svg class="atlas" viewBox="0 0 960 580" tabindex="0" role="img" aria-label="Map of US metros. Press plus or minus to zoom and arrow keys to pan. Use the metro selectors to compare values." aria-describedby="atlas-note">
              <g fill="var(--line)" stroke="var(--panel)" stroke-width="1.65" stroke-linejoin="round">${shapes}</g>
              <g id="atlas-marks"></g>
            </svg>
            <div class="maptip" hidden aria-hidden="true"></div>
          </div>
          <div id="atlas-legend" class="row legend"></div>
          <div class="small muted" id="atlas-note"></div>
          <div class="between">
            <span class="small muted">Select a dot to set a metro. Drag to pan when zoomed.</span>
            <div class="segment" role="group" aria-label="Map selection destination"><button data-slot="a">Set A</button><button data-slot="b">Set B</button></div>
          </div>
        </section>
        <section class="panel" aria-label="Metro comparison">
          <div class="between" style="margin-bottom:12px"><h2>Compare metros</h2><span class="tag">${inv?'Pure rental':'Owner-occupied'}</span></div>
          <div class="pair"><label>A · Metro<select id="atlas-a"></select></label><label>B · Metro<select id="atlas-b"></select></label></div>
          <div id="atlas-stats" aria-live="polite"></div>
        </section>
      </div>
      <p class="small muted">Each dot marks a Census metro center. Alaska and Hawaii appear as insets. Boundaries give state context only. Property-level rents, taxes and insurance require local checks. <a href="atlas-license.txt">Map credits</a></p>
    </div>`;

    const page = root.querySelector('.map-page'), el = query => page.querySelector(query);
    const map = el('.atlas'), marks = el('#atlas-marks'), tip = el('.maptip');
    const slots = ['a','b'];
    let shown = [], inView = new Set(), drag = null, ignoreClick = false;

    function bin(m) {
      const metric = metrics[s.key], n = value(m);
      if(n==null) return -1;
      return metric.cuts ? metric.cuts.filter(v=>n>=v).length : signals.indexOf(n);
    }
    function color(m) {return metrics[s.key].colors[bin(m)] || '#93a5ae'}
    function filterOptions() {
      const choices = [['all','All values'],['data','With data'],['none','No data'],
        ...metrics[s.key].labels.map((v,i)=>[String(i),v])];
      el('#atlas-filter').innerHTML = selectOptions(choices,s.filter);
    }
    function refresh() {
      const metric = metrics[s.key];
      shown = Coverage.metros.filter(m=>{
        const sized = s.scope==='all' || (s.scope==='study' && cities.has(m.id)) ||
            (s.scope==='250k' && m.pop>=250000) || m.rank<=Number(s.scope);
        return sized && (s.filter==='all' || (s.filter==='data' && bin(m)>=0) ||
            (s.filter==='none' && bin(m)<0) || String(bin(m))===s.filter);
      }).sort((a,b)=>Number(bin(a)>=0)-Number(bin(b)>=0) || b.rank-a.rank);
      inView = new Set(shown.map(m=>m.id));
      const counts = metric.labels.map((_,i)=>shown.filter(m=>bin(m)===i).length);
      const missing = shown.filter(m=>bin(m)<0).length;
      el('#atlas-count').textContent = shown.length+' metros · '+(shown.length-missing)+' with data';
      el('#atlas-legend').innerHTML = metric.labels.map((label,i)=>swatch(metric.colors[i],label+' ('+counts[i]+')')).join('')+
        (missing?swatch('#93a5ae','No data ('+missing+')'):'');
      el('#atlas-note').innerHTML = (shown.length?'':'<button data-reset class="flat">No matches. Clear filters</button><br>')+esc(metric.note);
      update();
    }
    function update() {
      for(const k of slots) {
        el('[data-slot="'+k+'"]').setAttribute('aria-pressed',s.slot===k?'true':'false');
        el('#atlas-'+k).innerHTML = selectOptions(alphabetic.filter(m=>inView.has(m.id) || m.id===s[k])
          .map(m=>[m.id,m.n+(inView.has(m.id)?'':' (filtered)')]),s[k]);
      }
      const cols = slots.map(k=>byId.get(s[k]));
      const pair = fn => '<div class="pair">'+cols.map(m=>'<div>'+fn(m)+'</div>').join('')+'</div>';
      const row = (label,fn,key) => `<div class="metric ${key===s.key?'active':''}"><small>${esc(label)}</small>
        ${pair(m=>'<b>'+fn(m)+'</b>')}</div>`;
      const stat = key => row(metrics[key].label, m=>{
        const n=field(m,key);
        if(n==null) return '—';
        if(key==='sig')return `<span class="signal ${esc(n)}">${esc(n)}</span>`;
        return esc(metrics[key].fmt(n));
      },key);
      const keys = ['sig','gap','stress','yield','rent2','mix','censusVac','broadband','wfh','hpiYoY','hpi5','vac','pop5'];
      el('#atlas-stats').innerHTML = stat(s.key)+
        row('Population · '+Coverage.popYear,m=>number(m.pop))+
        keys.filter(k=>k!==s.key).map(stat).join('')+
        '<div style="margin:12px 0">'+pair(m=>cities.has(m.id)?
          `<button class="primary" data-study="${m.id}" style="width:100%" aria-label="Open ${esc(m.n)} study">Open study ↗</button>`:
          '<small>Census screen only</small>')+'</div>'+pair(m=>`<a href="#all/${m.rank}/${inv?'rental':'owner'}">Price ceiling ↗</a>`)+
        '<div class="small muted">'+pair(m=>esc(m.full))+'</div>'+
        '<div class="small muted" style="margin-top:8px">'+pair(m=>m.quality==='Division proxy'?'HPI proxy · '+esc(m.fh):m.quality==='Missing'?'HPI unavailable':'Metro HPI')+'</div>'+
        '<p class="small muted" style="margin-top:12px">Signals and 10-year projections are judgments. A dash means unavailable.</p>';
      draw();
    }
    function draw() {
      tip.hidden=true;
      const w=960/s.z, h=580/s.z;
      s.x=clamp(s.x,w/2,960-w/2); s.y=clamp(s.y,h/2,580-h/2);
      map.setAttribute('viewBox',[s.x-w/2,s.y-h/2,w,h].join(' '));
      map.style.touchAction=s.z===1?'pan-y':'none';
      map.style.cursor=s.z===1?'default':'grab';
      el('[data-zoom="-1"]').disabled=s.z===1;
      el('[data-zoom="1"]').disabled=s.z>=8;
      const factor=clamp(690/(map.clientWidth || 690),.86,1.48)/s.z;
      marks.innerHTML=shown.map(m=>{
        const [x,y]=Atlas.points[m.id], r=(bin(m)<0?3.7:(cities.has(m.id)?7.4:5.2))*factor;
        return `<circle class="dot" data-metro="${m.id}" cx="${x}" cy="${y}" r="${r}" fill="${color(m)}" fill-opacity="${bin(m)<0?.72:1}" vector-effect="non-scaling-stroke"/>`;
      }).join('')+slots.filter(k=>inView.has(s[k])).map(k=>{
        const [x,y]=Atlas.points[s[k]], side=k==='a'?-1:1;
        return `<g transform="translate(${x},${y}) scale(${factor})" pointer-events="none">
          <circle r="10" fill="none" stroke="var(--ink)" stroke-width="2"/>
          <g transform="translate(0,${side*23})"><circle r="10.5" fill="var(--ink)"/>
          <text y="4" text-anchor="middle" font-size="12" font-weight="700" fill="var(--panel)">${k.toUpperCase()}</text></g></g>`;
      }).join('');
    }
    function pick(k,id,center) {
      if(!byId.has(id)) return;
      const other = k==='a'?'b':'a';
      if(s[other]===id) s[other]=s[k];
      s[k]=id;
      if(center && s.z>1) [s.x,s.y]=Atlas.points[id];
      update();
    }
    function zoom(direction) {
      if(!direction) s.z=1;
      else {
        if(s.z===1) {
          const focus = inView.has(s[s.slot])?s[s.slot]:shown[0]?.id;
          if(focus) [s.x,s.y]=Atlas.points[focus];
        }
        s.z=clamp(s.z*(direction>0?2:.5),1,8);
      }
      draw();
    }
    page.addEventListener('change',e=>{
      const id=e.target.id, choice=e.target.value;
      if(id==='atlas-a'||id==='atlas-b')return pick(id.slice(-1),choice,true);
      if(id==='atlas-layer') {s.key=choice;s.filter='all';filterOptions()}
      if(id==='atlas-scope')s.scope=choice;
      if(id==='atlas-filter')s.filter=choice;
      s.z=1;refresh();
    });
    page.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(!button) return;
      const d=button.dataset;
      if(d.study) return ctx.go('cities',cities.get(d.study).id);
      if(d.zoom!=null) return zoom(Number(d.zoom));
      if(d.slot) {s.slot=d.slot;update()}
      if(d.reset!=null) {s.z=1;s.scope='all';s.filter='all';el('#atlas-scope').value='all';filterOptions();refresh()}
    });
    map.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key;
      if(['+','=','-','0'].includes(key)) {e.preventDefault();zoom(key==='0'?0:key==='-'?-1:1);return}
      if(s.z>1 && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)){
        e.preventDefault();
        s.x+=(Number(key==='ArrowRight')-Number(key==='ArrowLeft'))*160/s.z;
        s.y+=(Number(key==='ArrowDown')-Number(key==='ArrowUp'))*100/s.z;
        draw();
      }
    });
    map.addEventListener('pointerdown',e=>{
      ignoreClick=false;
      if(s.z>1 && e.isPrimary && e.button===0) drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:s.x,cy:s.y};
    });
    map.addEventListener('pointermove',e=>{
      if(drag && drag.id===e.pointerId){
        const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
        if(Math.hypot(dx,dy)>4 || ignoreClick){
          if(!ignoreClick) map.setPointerCapture(e.pointerId);
          ignoreClick=true;
          s.x=drag.cx-dx*960/(map.clientWidth*s.z);
          s.y=drag.cy-dy*580/(map.clientHeight*s.z);
          draw();map.style.cursor='grabbing';
        }
        return;
      }
      const m=byId.get(e.target.dataset.metro);
      if(!m || e.pointerType==='touch'){tip.hidden=true;return}
      const rect=map.getBoundingClientRect();
      tip.innerHTML=`<b>${esc(m.n)}</b><br>${esc(metrics[s.key].label)} · ${esc(fmt(m))}`+
        (s.key.startsWith('hpi') && m.quality==='Division proxy'?'<br>Division proxy':'');
      tip.hidden=false;
      const x=e.clientX-rect.left, y=e.clientY-rect.top;
      tip.style.left=clamp(x+12,4,rect.width-tip.offsetWidth-4)+'px';
      tip.style.top=(y>=tip.offsetHeight+12?y-tip.offsetHeight-8:y+14)+'px';
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']) map.addEventListener(type,()=>{
      drag=null;map.style.cursor=s.z===1?'default':'grab';
    });
    map.addEventListener('pointerleave',()=>{tip.hidden=true});
    map.addEventListener('click',e=>{
      const id=e.target.dataset.metro;
      if(!ignoreClick && id)pick(s.slot,id,false);
    });
    filterOptions();
    refresh();
  }
  window.MapView = {render,mini};
})();
