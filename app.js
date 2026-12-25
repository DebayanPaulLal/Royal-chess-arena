import {Chess} from 'https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm';
const $=id=>document.getElementById(id),F='abcdefgh',N={w:'White',b:'Black'},opp=c=>c=='w'?'b':'w';
let G=null,view=0,sel=null,flip=false,mode='local',net=null,timer,shown='';
function show(id){document.querySelectorAll('main').forEach(m=>m.hidden=m.id!=id)}
function ask(text,btns){$('dt').textContent=text;$('db').replaceChildren(...btns.map(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{$('dlg').close();f&&f()};return b}));if(!$('dlg').open)$('dlg').showModal()}
const opt=(id,a)=>$(id).innerHTML=a.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
opt('time',[1,2,3,5,10,15,30].map(m=>[m,m+' min']).concat([['c','Custom']]));$('time').value=5;
opt('inc',[0,1,2,3,5,10].map(s=>[s,s?`+${s} sec`:'No increment']).concat([['c','Custom']]));
function cfg(){$('ct').hidden=$('time').value!='c';$('ci').hidden=$('inc').value!='c';
 const m=Math.min(180,Math.max(1,+($('time').value=='c'?$('cmin').value:$('time').value)||5)),i=Math.min(180,Math.max(0,Math.round(+($('inc').value=='c'?$('csec').value:$('inc').value)||0))),c=$('color').value;
 const who=mode=='online'?`Host’s colour: ${N[c]||'Random'}\nOpponent’s colour: ${N[c]?N[opp(c)]:'Random'}`:`Moves first: ${N[c]||'Random'}`;
 $('sum').textContent=`Game duration: ${m} min\nTime increment: +${i} sec\n${who}`;return{base:Math.round(m*60000),inc:i*1000,color:c}}
['time','inc','color','cmin','csec'].forEach(i=>$(i).oninput=cfg);
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{let g=b.dataset.go;if(g=='online'&&!window.RCA.url)return ask('Online play needs Supabase keys in config.js. See README.',[['OK']]);
 if(g=='create'||g=='local'){mode=g=='create'?'online':'local';$('cl').textContent=mode=='online'?'Your colour':'Moves first';opt('color',[['w','White'],['b','Black'],['r','Random']]);$('start').textContent=mode=='online'?'Create Room':'Start Game';cfg();g='setup'}show(g)});
$('theme').onchange=e=>document.documentElement.style.setProperty('--d',e.target.value);
let anim=180;$('anim').onchange=e=>anim=+e.target.value;

/* game state */
function fresh(o){const first=o.first||'w';return{...o,first,fen0:`rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR ${first} KQkq - 0 1`,moves:[],w:o.base,b:o.base,at:null,result:null}}
function replay(n){const c=new Chess(G.fen0);for(const u of G.moves.slice(0,n))c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});return c}
function left(col){const c=replay();return Math.max(0,G[col]-(!G.result&&G.at!=null&&c.turn()==col?performance.now()-G.at:0))}
function material(col){return replay().board().flat().some(p=>p&&p.color==col&&p.type!='k')}
function ending(c){if(c.isCheckmate())return opp(c.turn())+' checkmate';if(c.isStalemate())return'd stalemate';if(c.isInsufficientMaterial())return'd insufficient material';if(c.isThreefoldRepetition())return'd repetition';if(c.isDraw())return'd fifty-move rule'}
function begin(){view=G.moves.length;sel=null;shown='';show('game');render();clearInterval(timer);timer=setInterval(tick,200)}
$('start').onclick=async()=>{const s=cfg();if(mode=='online')return create(s);const first=s.color=='r'?(Math.random()<.5?'w':'b'):s.color;net=null;flip=false;G=fresh({...s,first});begin()};

function move(from,to,p){if(G.result||view!=G.moves.length)return;const c=replay(),t=c.turn();if(net&&(net.busy||t!=net.color))return;
 const ms=c.moves({square:from,verbose:true}).filter(m=>m.to==to);if(!ms.length)return;
 if(ms[0].promotion&&!p)return ask('Promote to',[['Queen','q'],['Rook','r'],['Bishop','b'],['Knight','n']].map(([n,l])=>[n,()=>move(from,to,l)]));
 const u=from+to+(p||'');sel=null;
 if(net){send('move',{uci:u,ply:G.moves.length});return}
 const now=performance.now(),l=G.at==null?G[t]:left(t);if(l<=0)return tick();G[t]=l+G.inc;G.at=now;G.moves.push(u);view++;G.result=ending(replay())||null;render()}

function render(){const c=replay(view),h=replay().history(),last=G.moves[view-1],b=$('board'),legal=sel?c.moves({square:sel,verbose:true}):[];b.innerHTML='';
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){const s=F[flip?7-f:f]+(flip?r+1:8-r),p=c.get(s),d=document.createElement('div');d.className='sq';d.dataset.s=s;
  if((F.indexOf(s[0])+ +s[1])%2)d.classList.add('k');
  if(last&&(last.slice(0,2)==s||last.slice(2,4)==s))d.classList.add('last');if(sel==s)d.classList.add('sel');
  if(legal.some(m=>m.to==s))d.classList.add('dot',...(p?['cap']:[]));
  if(p&&p.type=='k'&&p.color==c.turn()&&c.inCheck())d.classList.add('chk');
  if(p)d.innerHTML=`<img alt="${N[p.color]} ${p.type}" src="https://chessboardjs.com/img/chesspieces/wikipedia/${p.color}${p.type.toUpperCase()}.png">`;
  if(f==0)d.innerHTML+=`<b>${s[1]}</b>`;if(r==7)d.innerHTML+=`<i>${s[0]}</i>`;b.append(d)}
 const key=view+last;if(last&&key!=shown&&anim){const q=s=>b.querySelector(`[data-s=${s}]`),a=q(last.slice(0,2)).getBoundingClientRect(),z=q(last.slice(2,4)),y=z.getBoundingClientRect();z.querySelector('img')?.animate([{transform:`translate(${a.x-y.x}px,${a.y-y.y}px)`},{transform:'none'}],anim)}shown=key;
 const off=G.first=='b'?1:0,M=$('moves');M.innerHTML='';h.forEach((san,i)=>{if((i+off)%2==0||i==0){M.insertAdjacentHTML('beforeend',`<span>${Math.floor((i+off)/2)+1}.</span>`);if(i==0&&off)M.insertAdjacentHTML('beforeend','<span>…</span>')}
  const x=document.createElement('button'),k=label(i);x.textContent=san+' '+(k?k[0]:'');x.style.color=k?k[1]:'';x.title=k?k[2]:'Analysing';if(view==i+1)x.className='cur';x.onclick=()=>{view=i+1;sel=null;render()};M.append(x)});
 if(view==h.length)M.scrollTop=M.scrollHeight;
 const top=flip?'w':'b';[top,opp(top)].forEach((col,i)=>$(i?'pb':'pt').textContent=N[col]+(net?(col==net.color?' (You)':' (Opponent)'):' player'));
 $('ev').classList.toggle('flip',flip);$('again').hidden=!G.result;$('resign').hidden=$('draw').hidden=!!G.result;evalBar();tick();pump()}

function resultText(){let[r,...why]=G.result.split(' ');why=why.join(' ');if(why=='timeout'&&!material(r)){r='d';why='timeout, no mating material'}return(r=='d'?'Draw':N[r]+' wins')+' by '+why}
let announced=false;
function tick(){if(!G)return;const t=replay().turn(),top=flip?'w':'b';
 if(!net&&!G.result&&G.at!=null&&left(t)<=0){G[t]=0;G.result=opp(t)+' timeout';return render()}
 [top,opp(top)].forEach((col,i)=>{const ms=left(col),e=$('ct'+i),s=Math.ceil(ms/1000);e.textContent=ms<10000?(ms/1000).toFixed(1):Math.floor(s/60)+':'+String(s%60).padStart(2,'0');e.classList.toggle('on',!G.result&&t==col)});
 $('status').textContent=G.result?resultText():net&&net.away?'Opponent disconnected. Waiting for them to rejoin…':N[t]+' to move';
 if(!G.result)announced=false;else if(!announced){announced=true;$('again').hidden=false;$('resign').hidden=$('draw').hidden=true;ask(resultText(),[['Play Again',again],['Return to Main Menu',leave],['View board']])}}

/* input: tap and drag */
let drag=null;
$('board').onpointerdown=e=>{const s=e.target.closest('.sq')?.dataset.s;if(!s||!G)return;e.preventDefault();const c=replay(view),p=c.get(s);
 if(sel&&sel!=s&&c.moves({square:sel,verbose:true}).some(m=>m.to==s))return move(sel,s);
 sel=p&&p.color==c.turn()&&(!net||p.color==net.color)&&view==G.moves.length?s:null;drag=sel;render()};
addEventListener('pointerup',e=>{const s=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sq')?.dataset.s;if(drag&&s&&s!=drag)move(drag,s);drag=null});
$('flip').onclick=()=>{flip=!flip;shown=view+G.moves[view-1];render()};$('latest').onclick=()=>{view=G.moves.length;render()};
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()??ask('On iPhone, use Share > Add to Home Screen.',[['OK']]);
$('resign').onclick=()=>ask('Resign this game?',[['Resign',()=>{if(net)return send('resign');G.result=opp(replay().turn())+' resignation';render()}],['Cancel']]);
$('draw').onclick=()=>{if(net)return send('offer');ask('Draw offered. Does the other player accept?',[['Accept',()=>{G.result='d agreement';render()}],['Decline']])};
function again(){if(net)return send('rematch');G=fresh(G);begin()}$('again').onclick=again;
function leave(){clearInterval(timer);clearInterval(net?.poll);net?.ch&&net.sb.removeChannel(net.ch);net=null;G=null;localStorage.removeItem('rca_room');show('menu')}
document.querySelectorAll('[data-leave]').forEach(b=>b.onclick=()=>!G||G.result?leave():ask(net?'Leaving resigns this game.':'Leave this game?',[['Leave',async()=>{if(net)await send('resign');leave()}],['Stay']]));

/* online */
let token=localStorage.getItem('rca_token');if(!token){token=crypto.randomUUID();localStorage.setItem('rca_token',token)}
let sb;async function client(){if(!sb){const{createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');sb=createClient(window.RCA.url,window.RCA.key)}return sb}
async function rpc(code,kind,a={}){const{data,error}=await(await client()).rpc('rca',{c:code,t:token,k:kind,a});if(error)throw error;return data}
async function create(s){try{const d=await rpc('','create',s);enter(d)}catch(e){ask(e.message,[['OK']])}}
$('join').onclick=async()=>{try{enter(await rpc($('code').value.trim().toUpperCase(),'join'))}catch(e){ask(e.message,[['OK']])}};
function enter(d){localStorage.setItem('rca_room',d.code);net={sb,code:d.code,ply:-1,sig:''};G=null;
 net.ch=sb.channel('rca'+d.code).on('broadcast',{event:'x'},()=>send('get')).subscribe();net.poll=setInterval(()=>send('get'),1500);apply(d)}
async function send(kind,a){const n=net;if(!n)return;if(kind!='get')n.busy=true;try{const d=await rpc(n.code,kind,a);if(n!==net)return;apply(d);if(kind!='get')n.ch.send({type:'broadcast',event:'x',payload:{}})}catch(e){if(n===net)$('status').textContent='Connection problem: '+e.message}finally{if(kind!='get')n.busy=false}}
function apply(d){if(d.ver<net.ver)return;net.ver=d.ver;net.color=d.you;net.away=d.away;
 if(!d.ready){$('rc').textContent=d.code;$('wi').textContent=`${d.base/60000} min +${d.inc/1000} sec. You: ${N[d.you]||'random'}. Waiting for opponent…`;return show('wait')}
 const isNew=!G,follow=!G||view==G.moves.length;if(isNew){G=fresh(d);flip=d.you=='b'}
 Object.assign(G,{moves:d.moves,w:d.w,b:d.b,result:d.result,at:d.moves.length?performance.now():null});if(follow||view>d.moves.length)view=d.moves.length;
 if(isNew){begin();ask(`You are ${N[d.you]}. ${d.base/60000} min +${d.inc/1000} sec`,[['OK']])}
 const sig=[d.moves.length,d.result,d.offer,d.rematch].join();if(sig!=net.sig){net.sig=sig;sel=null;if(!d.result&&$('dlg').open&&!isNew)$('dlg').close();render();
  if(!d.result){const e=ending(replay());if(e)send('end',{result:e})}
  if(d.offer&&d.offer!=d.you&&!d.result)ask('Your opponent offers a draw.',[['Accept',()=>send('accept')],['Decline',()=>send('decline')]]);
  if(d.result&&d.rematch&&d.rematch!=d.you)ask('Your opponent wants a rematch.',[['Accept',()=>send('rematch')],['Main Menu',leave]])}else tick()}
$('copy').onclick=()=>navigator.clipboard.writeText(net.code);
const saved=localStorage.getItem('rca_room');if(saved&&window.RCA.url)rpc(saved,'join').then(enter).catch(()=>localStorage.removeItem('rca_room'));

/* Stockfish: evaluations cached by FEN */
const cache={};let sf,job=null;
try{sf=new Worker(URL.createObjectURL(new Blob(['importScripts("https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js")'],{type:'text/javascript'})));
 sf.onmessage=e=>{const s=e.data;if(!job)return;const m=s.match(/multipv (\d) score (cp|mate) (-?\d+).* pv (\S+)/);
  if(m&&!/bound/.test(s)){const sg=job.fen.split(' ')[1]=='w'?1:-1,x=sg*m[3],v=m[2]=='cp'?1/(1+Math.exp(-.00368*x)):x>0?1:0;
   if(m[1]=='1')Object.assign(job,{v,best:m[4],t:m[2]=='cp'?(x>0?'+':'')+(x/100).toFixed(1):(x>0?'+':'-')+'M'+Math.abs(x)});else job.v2=v}
  if(s.startsWith('bestmove')){cache[job.fen]=job;job=null;if(G){render()}}};
 sf.postMessage('setoption name MultiPV value 2');sf.onerror=()=>$('num').textContent='n/a'}catch(e){$('num').textContent='n/a'}
function fens(){const c=new Chess(G.fen0),a=[c.fen()];for(const u of G.moves){c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});a.push(c.fen())}return a}
function pump(){if(!sf||job||!G)return;for(const fen of fens()){if(cache[fen])continue;const c=new Chess(fen);
 if(c.isGameOver()){const m=c.isCheckmate(),w=c.turn()=='b';cache[fen]={v:m?+w:.5,t:m?(w?'1-0':'0-1'):'0.0'};continue}
 job={fen};sf.postMessage('position fen '+fen);sf.postMessage('go depth 12');return}}
function evalBar(){const e=cache[fens()[view]];if(e){$('fill').style.height=e.v*100+'%';$('num').textContent=e.t}}
const BOOK=['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6','e4 c5 Nf3 Nc6','e4 e6 d4 d5','e4 c6 d4 d5','d4 d5 c4 e6 Nc3 Nf6','d4 d5 c4 c6','d4 Nf6 c4 g6 Nc3 Bg7','d4 Nf6 c4 e6','c4 e5','Nf3 d5 g3'];
function label(i){const f=fens(),a=cache[f[i]],z=cache[f[i+1]],c=new Chess(f[i]),san=replay().history().slice(0,i+1).join(' ');
 if(G.first=='w'&&BOOK.some(l=>(l+' ').startsWith(san+' ')))return['📖','#c8a27a','Book'];
 if(c.moves().length==1)return['□ Forced','#aaa','Forced'];if(!a||!z)return;
 const me=c.turn(),val=e=>me=='w'?e:1-e,before=val(a.v),after=val(z.v),loss=before-after,best=a.best==G.moves[i];
 if(best||loss<.02){const u=G.moves[i],V={p:1,n:3,b:3,r:5,q:9,k:99},p=c.get(u.slice(0,2)),cap=c.get(u.slice(2,4));c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
  const to=u.slice(2,4),att=c.attackers(to,opp(me)),sac=V[p.type]>=3&&V[p.type]>(cap?V[cap.type]:0)+1&&att.length&&(!c.attackers(to,me).length||att.some(s=>V[c.get(s).type]<V[p.type]));
  if(sac&&after>=.45&&before<.9)return['!!','#1bd1c4','Brilliant'];
  if(best&&a.v2!=null&&before-val(a.v2)>.15)return['!','#5c9bd6','Great'];
  return best?['★ Best','#81b64c','Best']:['👍 Excellent','#96bc4b','Excellent']}
 if(before>.85&&after<.65)return['✖ Miss','#ff7769','Missed win'];
 return loss<.05?['✓ Good','#95b776','Good']:loss<.1?['?!','#f7c631','Inaccuracy']:loss<.2?['?','#ffa459','Mistake']:['⛔??','#fa412d','Blunder']}
