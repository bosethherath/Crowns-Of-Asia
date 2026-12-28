let token;try{token=localStorage.tk}catch{}if(!token){token=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');try{localStorage.tk=token}catch{}}
db={};let es,on=[],fx,mute=false,lastLog;
document.head.insertAdjacentHTML('beforeend',`<style>body{background:radial-gradient(ellipse at 50% 0,#fff3cf55,transparent 60%),repeating-linear-gradient(115deg,#0000 0 3px,#6b4a1d0b 3px 4px),var(--p);min-height:100vh}
h1{color:#f8e3a8;background:linear-gradient(#5a1f18,#341009);border:3px double #d6ad55;border-radius:6px;padding:10px;text-shadow:0 2px 2px #000}
button{background:linear-gradient(#fbf0cc,#d9bd7c);color:#2f1c0c;box-shadow:0 3px 0 #7c5a2a;border-radius:6px}button:active{transform:translateY(3px);box-shadow:none}
#map{border:8px ridge #a67c3a;border-radius:8px;box-shadow:0 8px 24px #0007,inset 0 0 60px #0006;background:radial-gradient(circle,#b9d2c8,#5f8e8c)}
.av,.card,#panel{box-shadow:0 4px 12px #0004}#panel{background:var(--c);border:3px double #9a7434;border-radius:6px;padding:10px}</style>`);
$('msg').insertAdjacentHTML('afterend','<div id="net" class="row"></div>');
async function post(o){try{const x=await(await fetch('/api',{method:'POST',body:JSON.stringify({token,code,...o})})).json();if(x.err||x.note)say(x.err||x.note);return x}catch{say('Connection lost. Retrying will work once you are back online.');return{err:1}}}
function connect(c,id){code=c;me=id;history.replaceState(0,'','?room='+c);es?.close();es=new EventSource(`/events?code=${c}&token=${token}`);
es.onmessage=e=>{const d=JSON.parse(e.data);if(d.closed)return leave('The host closed the room.');R=d.R;P=d.P;on=d.on;draw()};es.onerror=()=>{say('Reconnecting…');if(es.readyState==2)leave('You are no longer in that room.')}}
function leave(t){es?.close();es=R=null;code='';history.replaceState(0,'','/');$('game').hidden=true;$('lobby').hidden=$('join').hidden=false;$('room').innerHTML=$('net').innerHTML='';say(t)}
enter=async a=>{const x=await post({t:a,name:$('name').value,code:a=='join'?$('code').value.trim().toUpperCase():''});if(!x.err)connect(x.code,x.id)};
save=o=>{if(o.cfg)post({t:'cfg',cfg:o.cfg});if(o.teams)for(const i in o.teams)if(o.teams[i]!==R.teams[i])post({t:'cfg',team:[i,o.teams[i]]})};
put=o=>post({t:'put',...o,msg:o.chat?.at(-1)[1],chat:undefined});start=()=>post({t:'start'});
act=(a,v)=>{const m={t:'act',a,v,sel,from};for(const k of['sell','buy','give','want','to'])m[k]=$(k)?.value;post(m);if(a=='march')from=null};
const base=draw,B=(k,l,w='')=>`<button data-n="${k}" data-w="${w}">${l}</button>`;
draw=()=>{base();if(!R)return;const host=R.host==me,g=G();
$('net').innerHTML=Object.entries(P).map(([i,p])=>`<span>${on.includes(i)?'🟢':'⚪'} ${E(p.name)}${!g&&i!=R.host?(p.ready?' ✔ ready':' …'):''}${host&&!g&&i!=me?B('kick','Remove',i):''}</span>`).join(' ')+B('copy','Copy invite link')+B('mute',mute?'Sounds off':'Sounds on')+(!g&&!host?B('ready',P[me]?.ready?'Not ready':'I am ready'):'')+(host?(g?B('pause',R.paused?'Resume':'Pause')+B('chat',R.cfg.chat?'Turn chat off':'Turn chat on')+B('end','End match'):'')+B('close','Close room'):'');
if(R.paused)say('The host has paused the match.');
if(g){$('map').insertAdjacentHTML('beforeend',T.map(x=>`<text x="${x.x}" y="${x.y-13}" style="font-size:15px;opacity:.6">${{P:'🌾',H:'⛰',M:'🏔',D:'🏜',F:'🌳',S:'🐎'}[x.t]}</text>`).join('')+'<text x="940" y="640" style="font-size:60px">✵</text>');if(lastLog&&g.log[0]!=lastLog)beep(/took|failed/.test(g.log[0])?70:520,.5);lastLog=g.log[0]}};
function beep(f,d=.08){if(mute)return;fx=fx||new AudioContext();fx.resume();const o=fx.createOscillator(),e=fx.createGain();o.type=f<200?'sine':'triangle';o.frequency.value=f;e.gain.setValueAtTime(f<200?.4:.12,fx.currentTime);e.gain.exponentialRampToValueAtTime(.001,fx.currentTime+d);o.connect(e).connect(fx.destination);o.start();o.stop(fx.currentTime+d)}
addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;beep(440+Math.random()*60);const k=b.dataset.n,w=b.dataset.w;if(!k)return;
if(k=='copy'){const u=location.origin+'/?room='+code;navigator.clipboard?.writeText(u);say('Invite link: '+u)}else if(k=='mute'){mute=!mute;draw()}else if(k=='ready')put({ready:!P[me].ready});else if(k=='chat')post({t:'cfg',cfg:{chat:!R.cfg.chat}});else if(k=='kick')post({t:'kick',who:w});else post({t:k})},true);
say('');const inv=new URLSearchParams(location.search).get('room');if(inv){$('code').value=inv;post({t:'join',code:inv}).then(x=>x.err?say('Enter your name, then press Join room.'):connect(x.code,x.id))}
