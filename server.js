const http=require('http'),fs=require('fs'),vm=require('vm'),C=require('crypto');
const page=fs.readFileSync(__dirname+'/public/index.html','utf8'),client=fs.readFileSync(__dirname+'/public/online.js'),FILE=process.env.DATA_FILE||__dirname+'/rooms.json';
// The server runs the same rules code as the page, and is the only one that changes a game.
const els={},el=i=>els[i]||(els[i]={value:'0',style:{},dataset:{},setAttribute(){}});
const X=vm.createContext({document:{getElementById:el,addEventListener(){}},window:{},localStorage:{},innerWidth:900,els});
vm.runInContext(page.split('<script>')[1].split('</script>')[0]+';save=o=>{R={...R,...o}};draw=()=>{}',X);
const run=c=>vm.runInContext(c,X);
let rooms={};try{rooms=JSON.parse(fs.readFileSync(FILE))}catch{}
const live={},fails={},idOf=t=>C.createHash('sha256').update(String(t)).digest('hex').slice(0,10);
function send(c){const r=rooms[c];for(const l of live[c]||[])l.res.write('data: '+JSON.stringify(r?{R:r.R,P:r.P,on:(live[c]||[]).map(x=>x.id)}:{closed:1})+'\n\n')}
const int=(v,n)=>Number.isInteger(+v)&&+v>=0&&+v<n;
function legal(m){return run(`(()=>{const g=G(),a=Q.a;if(!g||g.win||a!='accept'&&g.ps[g.turn].id!=me)return 0;if(a=='accept')return !!g.offer;const t=g.t[Q.sel];
if(['army','build','dev'].includes(a))return !!t&&t.o==g.turn&&(a!='build'||[0,1,2,3,4,5].includes(+Q.v)&&!t.b.includes(+Q.v));
if(a=='march'){const s=g.t[Q.from];return !!s&&!!t&&s.o==g.turn&&Q.from!=Q.sel&&(ADJ[Q.from].includes(Q.sel)||t.o==g.turn&&s.b.includes(5)&&t.b.includes(5))}
return ['end','tech','market','offer','truce'].includes(a)})()`)}
function handle(m){const id=idOf(m.token),name=String(m.name||'').trim().slice(0,14);let c=String(m.code||'').toUpperCase();
if(String(m.token).length<20)return{err:'Bad request.'};
if(m.t=='create'){if(!name)return{err:'Enter your name.'};c=C.randomBytes(4).toString('hex').slice(0,6).toUpperCase();rooms[c]={ban:[],P:{[id]:{name,civ:0}},R:{host:id,seats:[id],teams:{},g:'',cfg:{ally:false,size:2,chat:true,vm:true,ve:true,vt:true,mil:3,eco:80,tr:12,ter:45}}};return{code:c,id}}
const r=rooms[c];if(!r||r.ban.includes(id))return{err:'No room with that code.',miss:1};
const R=r.R,host=R.host==id,me=r.P[id];
if(m.t=='join'){if(!me){if(R.g)return{err:'That match has already started.'};if(R.seats.length>5)return{err:'The room is full.'};if(!name)return{err:'Enter your name.'};R.seats.push(id);r.P[id]={name,civ:R.seats.length-1}}return{code:c,id}}
if(!me)return{err:'You are not in this room.'};
if(m.t=='put'){if('civ'in m&&!R.g&&int(m.civ,6)){me.civ=+m.civ;me.ready=false}if('ready'in m)me.ready=!!m.ready;if(m.re&&R.g)me.re={t:String(m.re.t).slice(0,20),ply:JSON.parse(R.g).ply};if(m.msg&&R.cfg.chat)me.chat=[...(me.chat||[]),[Date.now(),String(m.msg).slice(0,80)]].slice(-8)}
else if(m.t=='act'){if(R.paused)return{err:'The match is paused.'};const M={a:m.a,v:m.v,sel:+m.sel,from:+m.from};for(const k of['sell','buy','give','want'])if(!int(m[k]||0,4))return{err:'Bad choice.'};
if(!int(m.to||0,R.seats.length))return{err:'Bad choice.'};
X.Q=M;X.IN={R,P:r.P,id,m};run(`R=IN.R;P=IN.P;me=IN.id;sel=Q.sel;from=Q.from;busy=0;els.msg={};for(const k of['sell','buy','give','want','to'])$(k).value=String(IN.m[k]||0)`);
if(!legal(M)||(['offer','truce'].includes(m.a)&&+m.to==JSON.parse(R.g).turn))return{err:'That move is not allowed.'};
run('act(Q.a,Q.v)');r.R=run('R');return{note:els.msg.textContent}}
else{if(!host)return{err:'Only the host can do that.'};
if(m.t=='cfg'&&!R.g){for(const[k,v]of Object.entries(m.cfg||{}))if(k in R.cfg)R.cfg[k]=typeof R.cfg[k]=='boolean'?!!v:Math.max(1,Math.min(999,+v||1));if(k=m.team)if(r.P[k[0]]&&int(k[1],3))R.teams[k[0]]=+k[1]}
else if(m.t=='cfg'&&'chat'in(m.cfg||{}))R.cfg.chat=!!m.cfg.chat;
else if(m.t=='kick'&&!R.g&&m.who!=id&&r.P[m.who]){delete r.P[m.who];R.seats=R.seats.filter(x=>x!=m.who);r.ban.push(m.who)}
else if(m.t=='start'&&!R.g){if(R.seats.some(i=>i!=id&&!r.P[i].ready))return{err:'Waiting for everyone to be ready.'};X.IN={R,P:r.P};els.msg={};run('R=IN.R;P=IN.P;busy=0;start()');r.R=run('R');if(!r.R.g)return{err:els.msg.textContent}}
else if(m.t=='pause')R.paused=!R.paused;
else if(m.t=='end'&&R.g){const g=JSON.parse(R.g);g.win='The host ended the match.';R.g=JSON.stringify(g)}
else if(m.t=='close')delete rooms[c];else return{err:'Not possible now.'}}
return{code:c,id}}
var k;
http.createServer((q,res)=>{const u=new URL(q.url,'http://x'),ip=String(q.headers['x-forwarded-for']||q.socket.remoteAddress).split(',').pop();
if(u.pathname=='/events'){const c=u.searchParams.get('code'),id=idOf(u.searchParams.get('token'));if(!rooms[c]?.P[id]){res.writeHead(403);return res.end()}
res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache','x-accel-buffering':'no'});const l={res,id};(live[c]=live[c]||[]).push(l);send(c);const beat=setInterval(()=>res.write(':\n\n'),20000);q.on('close',()=>{clearInterval(beat);live[c]=live[c].filter(x=>x!=l);send(c)});return}
if(q.method=='POST'){let b='';q.on('data',d=>{b+=d;if(b.length>4000)q.destroy()});q.on('end',()=>{let o;try{if(fails[ip]>30)o={err:'Too many wrong codes. Try later.'};else{const m=JSON.parse(b);o=handle(m);if(o.miss)fails[ip]=(fails[ip]||0)+1;if(!o.err){send(o.code||m.code);fs.writeFile(FILE,JSON.stringify(rooms),()=>{})}}}catch(e){console.error(e);o={err:'Bad request.'}}res.end(JSON.stringify(o))});return}
const js=u.pathname=='/online.js';res.writeHead(200,{'content-type':(js?'text/javascript':'text/html')+';charset=utf-8'});res.end(js?client:page)}).listen(process.env.PORT||3000);
setInterval(()=>{for(const i in fails)delete fails[i]},6e5);
