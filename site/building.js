
/* Orthographic projection. All geometry and drawings are illustrative. */
(function(){
'use strict';
const money=v=>Math.round(v).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const colors=['#008269','#2877ab','#ae5229','#8652a2'];
const palette=[['#8ddaca','#53b69f'],['#9ccbea','#67a6cf'],['#f5b386','#dc875f'],['#cbb6e4','#9a82c3']];
function scene(n,deg,spacing,focus,mini=false){
 const theta=deg*Math.PI/180,cos=Math.cos(theta),sin=Math.sin(theta);
 const step=2.13+spacing,high=step*(n-1)+2.12,scale=Math.min(39,429/(high+6.1));
 const screen=([x,y,z])=>[300+scale*(x*cos-y*sin),260+scale*((x*sin+y*cos)*.455+high*.37-z)];
 const pt=p=>screen(p).map(v=>v.toFixed(2)).join(',');
 const group=(body,attrs='')=>`<g ${attrs}>${body}</g>`;
 const poly=(points,c,stroke='none',sw=.7)=>`<polygon points="${points.map(pt).join(' ')}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
 const edge=(from,to,color,w=1)=>`<path d="M${pt(from)} L${pt(to)}" stroke="${color}" stroke-width="${w}" fill="none"/>`;
 const top=(x,y,z,l,b,c)=>poly([[x,y,z],[x+l,y,z],[x+l,y+b,z],[x,y+b,z]],c);
 function cube(x,y,z,l,b,h,a,f,r){
  const t=z+h;
  return poly([[x+l,y,z],[x+l,y+b,z],[x+l,y+b,t],[x+l,y,t]],r)+poly([[x,y+b,z],[x+l,y+b,z],[x+l,y+b,t],[x,y+b,t]],f)+top(x,y,t,l,b,a)
 }
 function tree(x,y,height){
  const [cx,cy]=screen([x,y,height]),rad=scale*.59;
  return top(x-.27,y-.2,.06,1.04,.68,'#85b7a0')+edge([x,y,.08],[x,y,height],'#544833',4)+`<ellipse cx="${cx}" cy="${cy}" rx="${rad}" ry="${rad*1.42}" fill="#286455"/><ellipse cx="${cx-.16*rad}" cy="${cy-.3*rad}" rx="${rad*.85}" ry="${rad*1.12}" fill="#46987a"/><circle cx="${cx-.32*rad}" cy="${cy-.74*rad}" r="${rad*.57}" fill="#7cc499"/>`
 }
 let body=cube(-5.5,-4.65,-.32,11,9.3,.32,'#b7d8bd','#769990','#628485');
 body+=top(-5.5,3.84,.02,11,.8,'#f4e8ce')+top(.05,1.9,.03,1.34,2.18,'#ecdebd');
 for(let j=0;j<8;j++)body+=edge([-5.5+j*1.4,3.85,.03],[-5.5+j*1.4,4.64,.03],'#cbbfa9');
 body+=tree(-4,-3,2)+tree(-4.45,-1.4,1.48)+tree(3.95,-3.5,2.34);
 body+=top(-3.6,-2.45,.04,7.4,5.4,'#8cbda4');
 if(spacing>.12)for(let x of [-3.2,3.2])for(let y of [-2.1,2.1])body+=edge([x,y,.1],[x,y,high],'#9badae',1);
 const ink='#19353e';
 for(let i=0;i<n;i++){
  const z=.1+i*step,[a,b]=palette[i];let floor='';
  floor+=cube(-3.35,-2.32,z-.08,6.7,4.64,.14,'#fbf8e6','#dedbca','#b9b6a9');
  floor+=cube(-3.2,-2.17,z+.05,6.4,4.34,1.9,'#fbf0d6',a,b);
  for(let j=1;j<=8;j++)floor+=edge([-3.2,2.17,z+.14+j*.18],[3.2,2.17,z+.14+j*.18],'#19353e22',.7);
  for(let j=0;j<4;j++){
   const u=[-2.82,-1.51,-.22,1.81][j];
   floor+=cube(u,2.18,z+.6,.87,.038,1.02,'#eddcb8','#fff6db','#b6b8a4')+cube(u+.065,2.23,z+.66,.74,.015,.88,ink,ink,ink);
   for(let k=0;k<2;k++)floor+=cube(u+.11+.34*k,2.25,z+.735,.275,.01,.72,ink,(i+j+k)%3===0?'#ffd475':'#618496',ink);
   floor+=cube(u-.065,2.18,z+.54,1,.18,.08,'#fffaea','#fcf4dd','#999');
  }
  for(let u of [-1.55,-.05,1.21]){
   floor+=cube(3.22,u,z+.62,.045,.78,.94,'#eee','#ccc','#f4eedc')+cube(3.28,u+.064,z+.7,.018,.65,.8,ink,ink,ink)+cube(3.31,u+.12,z+.76,.015,.52,.67,ink,ink,i%2?'#577789':'#f8c874');
  }
  floor+=cube(.91,2.17,z+.06,.70,.085,1.57,'#f3e8c8',ink,ink)+cube(1,2.26,z+.86,.52,.01,.64,'#e8b56a','#f4ca82','#ddd');
  floor+=cube(-3.32,-2.3,z+1.94,6.64,4.6,.085,'#f1e8d1','#fff8e4','#dad5bc');
  if(i>0){
   floor+=cube(.35,2.13,z,2.55,.56,.09,'#f7ecd5','#788a88','#556068');
   for(let j=0;j<8;j++)floor+=edge([.36+j*.36,2.67,z],[.36+j*.36,2.67,z+.57],ink,1.4);
   floor+=edge([.36,2.67,z+.57],[2.9,2.67,z+.57],ink,2.35)
  }
  body+=group(floor,`data-floor="${i}" style="cursor:pointer" opacity="${focus===-1||i===focus?1:.39}"`);
 }
 body+=cube(-3.43,-2.44,high,6.86,4.88,.2,'#3a555a',ink,'#273f44')+top(-3.1,-2.12,high+.21,6.2,4.24,'#627574');
 for(let x of [-2.6,-1.02,.56])for(let y of [-1.55,-.07]){
  body+=cube(x,y,high+.22,1.49,1.39,.10,'#284a5d',ink,ink);
  for(let k=1;k<4;k++)body+=edge([x+.372*k,y,high+.33],[x+.372*k,y+1.39,high+.33],'#82a9b8',.7);
  body+=edge([x,y+.69,high+.33],[x+1.49,y+.69,high+.33],'#82a9b8',.7)
 }
 body+=cube(2.36,-1.72,high+.24,.49,.74,.74,'#ecd7ab','#bb7250','#a05a39')+tree(-4.1,2.8,1.64)+tree(4.44,2.47,1.14);
 if(!mini)for(let i=0;i<n;i++){
  const [x,y]=screen([3.3,-2.2,i*step+1.2]);
  body+=`<g data-floor="${i}" style="cursor:pointer"><path d="M${x},${y}l18,-11h24" fill="none" stroke="#547478" stroke-width="1.5"/><circle cx="${x+42}" cy="${y-11}" r="14" fill="${colors[i]}" stroke="#fff" stroke-width="2"/><text x="${x+42}" y="${y-6}" font-size="14" font-weight="700" text-anchor="middle" fill="white">${i+1}</text></g>`
 }
 return `<svg viewBox="${mini?'45 35 510 430':'-20 0 660 515'}" role="img" aria-label="Illustrative exploded axonometric view with ${n} units" style="display:block;width:100%;max-height:510px;margin:auto">${body}</svg>`
}
function render(root,ctx){
 const c=ctx.city;
 const seeds=Briefing.inputs(ctx);
 let x,rents,source=seeds[0],rotation=36,open=.85,focus=-1;
 const get=id=>root.querySelector('#bx-'+id);
 root.innerHTML=`<div class="stack"><div class="panel between"><label>Starting assumptions<select id="bx-source">${seeds.map((s,i)=>`<option value="${i}">${s.title}</option>`).join('')}</select></label><label>Units<select id="bx-count">${[1,2,3,4].map(n=>`<option value="${n}">${n} unit${n>1?'s':''}</option>`).join('')}</select></label><label>Building price ($)<input id="bx-price" type="number" step="any" min="1000" max="50000000"></label><button id="bx-reset">Reset view</button></div>
 <div class="grid2"><div class="panel"><div class="between"><h2>Inside the building</h2><span class="tag">Schematic</span></div>
 <div id="bx-drawing" style="cursor:grab;touch-action:pan-y;background:radial-gradient(ellipse at 50% 82%,var(--soft),transparent);user-select:none"></div>
 <div class="fields"><label>Rotate<input id="bx-rotate" type="range" min="8" max="82" value="36"></label><label>Separate floors<input id="bx-open" type="range" min="0" max="1.9" value=".85" step=".05"></label></div>
 <p class="muted small">Drag to rotate or select a floor to highlight its contribution. One level represents one unit. Geometry, landscaping and rooftop equipment are illustrative.</p></div>
 <div class="panel stack"><div class="between"><h2 id="bx-title"></h2><button class="flat" id="bx-all">Show all units</button></div>
 <p class="muted small">Edit monthly amounts. The first unit can represent rent saved. Other units earn rent after vacancy, nonpayment, management and leasing costs.</p><div id="bx-rows" class="stack"></div><div id="bx-result" aria-live="polite"></div>
 <button class="primary" id="bx-go">Build the investment report →</button></div></div>
 <div class="notice">Changing unit count keeps the same building price and expenses. Verify unit-specific comps, tax, utility and insurance quotes before comparing offers. ${ctx.inv?'Both owners rent equivalent housing elsewhere.':'Both owners share the first unit.'} This view uses a fresh purchase and holds ownership constant.</div></div>`;
 const draw=()=>{get('drawing').innerHTML=scene(x.units,rotation,open,focus);root.querySelectorAll('[data-unit]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===focus)))};
 const update=()=>{
   const all=Array.from(root.querySelectorAll('[data-month]'));
   const valid=[...all,get('price')].every(el=>el.checkValidity()&&el.value!=='');get('go').disabled=!valid;
   if(!valid){get('result').textContent='Enter a valid price and nonnegative rents. Equivalent rent for a resident must be positive.';return}
   x.p=get('price').valueAsNumber;rents=all.map(el=>el.valueAsNumber);
   const income=ctx.inv?rents:rents.slice(1);
   x.equiv=ctx.inv?0:rents[0];x.r=income.length?income.reduce((s,v)=>s+v,0)/income.length:rents[0];
   const d=Finance.run(x);
   all.forEach((_,i)=>{
    const resident=!ctx.inv&&!i,v=resident?rents[0]:rents[i]*((1-x.v/100)*(1-x.loss/100)*(1-x.mgmt/100)-x.turn/100*x.leasing/12);
    get('net'+i).textContent=money(v)+' / mo '+(resident?'saved':'net of rent losses & fees')
   });
   get('result').innerHTML=`<div class="line between"><span>Building NOI · year 1</span><b>${money(d.noi)}</b></div><div class="line between"><span>Monthly edge / owner</span><b>${money(d.first)}</b></div><div class="line between"><span>Year ${x.years} gap / owner</span><b class="${d.gap>=0?'pos':'neg'}">${money(d.gap)}</b></div><div class="muted small">${x.owners} owners · ${x.rate}% note · ${x.v}% vacancy · ${money(x.ins)} annual premium</div>`
 };
 const rows=()=>{
   get('title').textContent=c.n;get('rows').innerHTML=Array.from({length:x.units},(_,i)=>`<div class="between"><button data-unit="${i}" style="color:white;background:${colors[i]};border:0">Unit ${i+1}</button><label>${ctx.inv||i?'Rent':'Equivalent rent'} ($)<input style="width:155px" type="number" min="${ctx.inv||i?0:0.01}" step="any" max="250000" data-month="${i}" value="${rents[i]??x.r}"></label><small id="bx-net${i}"></small></div>`).join('');
   get('rows').oninput=update;draw();update()
 };
 const load=()=>{source=seeds[+get('source').value];x={...source.x,wait:0,convert:0,buyout:0};focus=-1;
   get('price').value=x.p;get('count').value=x.units;rents=source.rents?.slice()||Array.from({length:x.units},(_,i)=>i||ctx.inv?x.r:x.equiv||x.r);rows()};
 get('source').onchange=load;get('price').oninput=update;
 get('count').onchange=()=>{x.units=+get('count').value;focus=-1;rows()};
 get('rotate').oninput=()=>{rotation=+get('rotate').value;draw()};
 get('open').oninput=()=>{open=+get('open').value;draw()};
 get('all').onclick=()=>{focus=-1;draw()};
 get('reset').onclick=()=>{get('rotate').value=rotation=36;get('open').value=open=.85;load()};
 let moving=null;
 const select=i=>{focus=focus===i?-1:i;draw()};
 get('drawing').onpointerdown=e=>{moving=[e.clientX,rotation,e.target.closest('[data-floor]')?.dataset.floor];get('drawing').setPointerCapture?.(e.pointerId)};
 get('drawing').onpointermove=e=>{if(!moving)return;rotation=Math.min(82,Math.max(8,Math.round(moving[1]+(e.clientX-moving[0])*.37)));get('rotate').value=rotation;draw()};
 get('drawing').onpointerup=e=>{if(moving&&Math.abs(e.clientX-moving[0])<5&&moving[2]!=null)select(+moving[2]);moving=null};
 get('drawing').onpointercancel=()=>{moving=null};
 get('rows').onclick=e=>{if(e.target.dataset.unit!=null)select(+e.target.dataset.unit)};
 get('go').onclick=()=>{Briefing.fromBuilding({x:{...x},rents:[...rents],cityId:c.id,inv:ctx.inv,kind:'building',label:''});ctx.go('report')};
 load();
}
window.Building={scene,render}
})();
