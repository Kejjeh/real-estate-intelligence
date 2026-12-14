/* An invitation carries only a random round ID and public market codes.
   No automatic writes to a server, no account, no ballot in the URL. */
(function(){
'use strict';
const options=['Pass','Discuss','Visit'], byId=id=>Coverage.metros.find(m=>m.id===id);
const key='rei:shortlist:2';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
function parse(code){
 if(typeof code!=='string'||!/^[a-f0-9]{16}(?:[.][0-9]{5}){2,10}$/.test(code))return null;
 const [nonce,...ids]=code.split('.');
 if(new Set(ids).size!==ids.length||!ids.every(byId))return null;
 return {nonce,ids,code};
}
function valid(v,n){return typeof v==='string'&&v.length===n&&/^[012]+$/.test(v)}
function reply(room,inv,v){return room.code+'-'+Number(inv)+'-'+v}
function match(room,inv,s){
 if(typeof s!=='string')return null;
 const v=s.trim().split('-').at(-1);
 return valid(v,room.ids.length)&&s.trim()===reply(room,inv,v)?v:null;
}
function render(root,ctx){
 const {inv,invite}=ctx,mode=inv?'rental':'owner';
 const fallback=Array.from(new Set([ctx.city.cbsa,'19820','38300']));
 let ids=read(key,fallback);
 if(!Array.isArray(ids)||ids.length>10||!ids.every(byId)||ids.length!==new Set(ids).size)ids=fallback;
 const address=room=>location.origin+location.pathname+'#ballot/'+byId(room.ids[0]).rank+'/'+mode+'/'+room.code;
 const voted=room=>key+':'+mode+':'+room.code;
 const label=inv?'Pure rental':'Live in one unit';
 const q=id=>root.querySelector('#'+id);
 const heading=`<div class="eyebrow">${label} · Two ballots</div>`;
 function status(s){q('ballotStatus').textContent=s}
 const statusLine='<p id="ballotStatus" role="status" class="muted"></p>';
 function output(title,value,description){
 q('packet').innerHTML=`<h3>${title}</h3><p>${description}</p><div class="row"><input aria-label="${title}" id="packetText" readonly><button id="copyPacket">Copy</button></div>`;
 q('packetText').value=value;
 q('copyPacket').onclick=async()=>{try{await navigator.clipboard.writeText(value);status('Copied.')}catch{q('packetText').select();status('Copy the selected text.')}};
 }
 function setup(){
 const last=parse(read(key+':last:'+mode,null));
 root.innerHTML=`<div class="stack"><section class="panel">${heading}<h2>Which cities would you both visit?</h2>
 <p>Pick 2–10 metros. Lock your own choices, send the invitation and paste your friend’s reply here. Each person votes before seeing the other’s picks.</p>
 ${last?`<p><a id="resume" href="${address(last)}">Resume the last ${label.toLowerCase()} vote →</a></p>`:''}
 <div class="row"><label>Add a metro<select id="addCity">${Coverage.metros.slice().sort((a,b)=>a.n.localeCompare(b.n)).map(m=>`<option value="${m.id}">${m.n}</option>`).join('')}</select></label><button id="addOne">Add city</button><button id="saveList">Save shortlist</button></div>
 <div id="picks"></div><button class="primary" id="lockVotes">Lock my votes &amp; create invitation</button>${statusLine}</section>
 <section class="panel"><h3>How this works</h3>Saved lists and votes stay in this browser. Use separate browsers or devices. Invitations include only metro IDs, strategy and a random identifier. Reply codes contain readable votes. Keep this browser’s saved data until both sides have compared. No automatic sync or identity verification.</section></div>`;
 q('addCity').value=ctx.city.cbsa;
 const pending={};
 function paint(){
 q('picks').innerHTML=cards(ids);
 root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{ids=ids.filter(id=>id!==b.dataset.remove);paint()});
 for(const id of ids){const el=q('pick'+id);el.value=pending[id]??'';el.onchange=()=>pending[id]=el.value}
 }
 q('addOne').onclick=()=>{const v=q('addCity').value;if(ids.includes(v)||ids.length>=10)return status('Choose another city or remove one. Limit 10.');ids.push(v);paint();status('City added.')};
 q('saveList').onclick=()=>status(write(key,ids)?'List saved on this device.':'Storage unavailable.');
 q('lockVotes').onclick=()=>{
 const votes=ids.map(id=>q('pick'+id).value).join('');
 if(ids.length<2||!valid(votes,ids.length))return status('Choose at least two cities and vote on every one.');
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('');
 const room=parse([nonce,...ids].join('.'));
 if(!write(voted(room),votes))return status('Local storage is required to keep your votes for this invitation.');
 write(key,ids);write(key+':last:'+mode,room.code);
 location.hash=address(room).split('#')[1];
 };
 paint();
 }
 function cards(list,guest=false){
 return list.map(id=>{
 const m=byId(id),r=Research.estimate(m,inv);
 return `<div class="voteLine"><div><a href="#pricing/${m.rank}/${mode}" target="_blank" rel="noopener">${m.n} ↗</a><br><small>${r.d.tenantYield.toFixed(1)}% tenant yield · ${r.basis} · ${r.call}</small></div>
 <label>Your vote for ${m.n}<select id="pick${id}"><option value="">Choose…</option>${options.map((o,i)=>`<option value="${i}">${o}</option>`).join('')}</select></label>
 ${guest?'':`<button data-remove="${id}" aria-label="Remove ${m.n}">Remove</button>`}</div>`;
 }).join('');
 }
 if(!invite)return setup();
 const room=invite,host=read(voted(room),null),mine=valid(host,room.ids.length);
 const guestKey=voted(room)+':reply',otherKey=voted(room)+':other';
 const guestVotes=read(guestKey,null);
 root.innerHTML=`<div class="stack"><section class="panel">${heading}<h2>${mine?'Your votes are locked':'Make your own picks'}</h2>
 <p>${mine?'Open the invitation on a separate device or browser. Your choices stay here.':'Choose for each city, then send the reply code to your friend. No account needed.'}</p>
 <div id="voteCards">${mine?room.ids.map(id=>byId(id).n).join(' · '):cards(room.ids,true)+'<button id="respond" class="primary">Lock votes &amp; get reply code</button>'}</div>
 <div id="packet"></div>${statusLine}</section>
 <section class="panel" id="exchange" hidden><h3>Compare your choices</h3><label>Partner reply code<input id="replyCode" maxlength="110" autocomplete="off"></label><button id="revealVotes">Reveal both ballots</button><div id="results" aria-live="polite"></div></section>
 <p>Reply codes show votes in plain text. Copy only to your partner. <a href="#ballot/${ctx.city.id}/${mode}">Start a new list</a></p></div>`;
 function locked(votes){
 q('exchange').hidden=false;
 if(mine)output('Invitation link',address(room),'Send this link first. Return to this browser to compare.');
 else{
 q('voteCards').replaceChildren();
 output('Your reply code',reply(room,inv,votes),'Send this code back. Ask for your partner’s code to see the comparison here.');
 }
 function reveal(other){
 const same=room.ids.filter((_,i)=>other[i]==='2'&&votes[i]==='2').length;
 q('results').innerHTML=`<h3>${same} ${same===1?"city":"cities"} you would both visit</h3>`+room.ids.map((id,i)=>`<div class="line between"><a href="#pricing/${byId(id).rank}/${mode}">${byId(id).n}</a><span>You · ${options[votes[i]]} &nbsp; / &nbsp; Partner · ${options[other[i]]}</span></div>`).join('');
 if(mine)output('Your return code',reply(room,inv,votes),'Send this to your partner to reveal the same results.');
 }
 q('revealVotes').onclick=()=>{
 const other=match(room,inv,q('replyCode').value);
 if(!other){q('results').textContent='This code does not match the list and strategy.';return}
 write(otherKey,other);reveal(other);
 };
 const saved=read(otherKey,null);if(valid(saved,room.ids.length))reveal(saved);
 }
 if(mine)locked(host);
 else if(valid(guestVotes,room.ids.length))locked(guestVotes);
 else q('respond').onclick=()=>{
 const v=room.ids.map(id=>q('pick'+id).value).join('');
 if(!valid(v,room.ids.length))return status('Vote on every city before continuing.');
 if(!write(guestKey,v))status('Storage unavailable. Keep this tab open.');
 locked(v);
 };
}
window.Ballot={render,parse,reply,match,valid};
})();
