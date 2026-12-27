import {Chess} from 'https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm';
import {loadEngine,parse,classify} from './engine.js';
const $=id=>document.getElementById(id),F='abcdefgh',N={w:'White',b:'Black'},opp=c=>c=='w'?'b':'w';
let G=null,view=0,sel=null,flip=false,mode='local',net=null,timer,shown='';
function show(id){document.querySelectorAll('main').forEach(m=>m.hidden=m.id!=id)}
function ask(text,btns){$('dt').textContent=text;$('db').replaceChildren(...btns.map(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{$('dlg').close();f&&f()};return b}));if(!$('dlg').open)$('dlg').showModal()}
const opt=(id,a)=>$(id).innerHTML=a.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
opt('time',[1,2,3,5,10,15,30].map(m=>[m,m+' min']).concat([['c','Custom']]));$('time').value=5;
opt('inc',[0,1,2,3,5,10].map(s=>[s,s?`+${s} sec`:'No increment']).concat([['c','Custom']]));
function cfg(){$('ct').hidden=$('time').value!='c';$('ci').hidden=$('inc').value!='c';
 const m=Math.min(180,Math.max(1,+($('time').value=='c'?$('cmin').value:$('time').value)||5)),i=Math.min(180,Math.max(0,Math.round(+($('inc').value=='c'?$('csec').value:$('inc').value)||0))),c=$('color').value;
 const who=mode=='online'?`Host’s colour: ${N[c]||'Random'}\nOpponent’s colour: ${N[c]?N[opp(c)]:'Random'}`:`White moves first\n${mode=='bot'?'You play':'Bottom of board'}: ${N[c]||'Random'}`;
 $('sum').textContent=`Game duration: ${m} min\nTime increment: +${i} sec\n${who}`;return{base:Math.round(m*60000),inc:i*1000,color:c}}
['time','inc','color','cmin','csec'].forEach(i=>$(i).oninput=cfg);
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{let g=b.dataset.go;if(g=='online'&&!window.RCA.url)return ask('Online play needs Supabase keys in config.js. See README.',[['OK']]);
 if(g=='hist')history_();if(g=='create'||g=='local'||g=='bot'){mode=g=='create'?'online':g;$('cl').textContent=mode=='local'?'Side at bottom':'Your colour';$('lv').hidden=mode!='bot';opt('color',[['w','White'],['b','Black'],['r','Random']]);$('start').textContent=mode=='online'?'Create Room':'Start Game';cfg();g='setup'}show(g)});
let look={mode:'2d',b3on:'1',theme:'#739552',grain:'0',land:'0'},pics=null,scene=null,mod=null,lookKey='';
try{Object.assign(look,JSON.parse(localStorage.getItem('rca_look'))||{})}catch(e){}
const light=()=>look.theme=='#99573a'?'#e9c99c':'#ebecd0';
async function applyLook(){const root=document.documentElement,three=look.mode=='3d';for(const k in look)$(k).value=look[k];$('b3row').hidden=!three;
 root.style.setProperty('--d',look.theme);root.style.setProperty('--l',light());root.classList.toggle('wood',look.grain=='1');
 if(three&&!mod)try{mod=await import('./board3d.js');pics=mod.sprites()}catch(e){mod=null;look.mode='2d';ask('3D could not start on this device. Showing 2D.',[['OK']]);return applyLook()}
 root.classList.toggle('v3',look.mode=='3d'&&look.b3on=='1');
 if(look.mode=='3d'&&look.b3on=='1'&&!scene)scene=mod.init($('b3'),$('board'),el=>el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})),()=>({color:look.theme,light:light(),wood:look.grain}));
 lookKey=JSON.stringify(look);if(G)render();scene?.refresh()}
async function turnScreen(){try{if(look.land!='1'){screen.orientation?.unlock?.();return}if(!document.fullscreenElement)await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch(e){if(look.land=='1')ask('This browser cannot rotate by itself. Turn your phone sideways.',[['OK']])}}
for(const k in look)$(k).onchange=e=>{look[k]=e.target.value;try{localStorage.setItem('rca_look',JSON.stringify(look))}catch(x){}k=='land'?turnScreen():applyLook()};
let anim=260,dropped=false;$('anim').onchange=e=>anim=+e.target.value;

/* sound: generated in the browser, no audio files */
let ac;const unlock=()=>{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac??=new A();if(ac.state!='running')ac.resume()};
['pointerdown','touchend','click'].forEach(e=>addEventListener(e,unlock,true));
try{$('sound').value=localStorage.getItem('rca_sound')||'1'}catch(e){}
$('sound').onchange=e=>{try{localStorage.setItem('rca_sound',e.target.value)}catch(x){}};
function play(src,vol,at,dur){const g=ac.createGain(),t=ac.currentTime+at;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);src.connect(g).connect(ac.destination);src.start(t);src.stop(t+dur)}
function knock(freq,vol,at=0){const n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*.08,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(d.length/8));n.buffer=b;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=2;n.connect(f);const g=ac.createGain();g.gain.value=vol;f.connect(g);const t=ac.currentTime+at;g.connect(ac.destination);n.start(t)}
function tone(freq,at,dur){const o=ac.createOscillator();o.type='triangle';o.frequency.value=freq;play(o,.2,at,dur)}
function body(f,vol,at=0){const o=ac.createOscillator();o.frequency.setValueAtTime(f,ac.currentTime+at);o.frequency.exponentialRampToValueAtTime(f*.6,ac.currentTime+at+.06);play(o,vol,at,.07)}
const own={move:new Audio('sounds/move.mp3'),capture:new Audio('sounds/capture.mp3')};
function sfx(k){if(!ac||$('sound').value!='1')return;const a=own[k];if(a&&!a.error){a.currentTime=0;a.play().catch(()=>synth(k))}else synth(k)}
function synth(k){
 if(k=='click')body(520,.12);
 else if(k=='move'){knock(1700,1.1);body(420,.5);body(230,.6)}
 else if(k=='capture'){knock(2900,2.8);knock(1600,2,.022);body(520,.45);body(260,.7,.022)}
 else if(k=='check'){knock(1100,1.4);body(190,.55);tone(740,.05,.12)}
 else if(k=='end'){tone(392,0,.3);tone(523,.16,.5)}}
document.addEventListener('click',e=>{if(e.target.closest('button'))sfx('click')});

/* game state */
function fresh(o){const first=o.first||'w';return{...o,first,fen0:`rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR ${first} KQkq - 0 1`,moves:[],w:o.base,b:o.base,at:null,result:null,used:'',saved:false}}
function replay(n){const c=new Chess(G.fen0);for(const u of G.moves.slice(0,n))c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});return c}
function left(col){const c=replay();return Math.max(0,G[col]-(!G.result&&G.at!=null&&c.turn()==col?performance.now()-G.at:0))}
function material(col){return replay().board().flat().some(p=>p&&p.color==col&&p.type!='k')}
function ending(c){if(c.isCheckmate())return opp(c.turn())+' checkmate';if(c.isStalemate())return'd stalemate';if(c.isInsufficientMaterial())return'd insufficient material';if(c.isThreefoldRepetition())return'd repetition';if(c.isDraw())return'd fifty-move rule'}
function begin(){if(look.land=='1'&&!G.review)turnScreen();view=G.moves.length;sel=null;shown='';show('game');render();clearInterval(timer);timer=setInterval(tick,200)}
$('start').onclick=async()=>{const s=cfg();if(mode=='online')return create(s);const side=s.color=='r'?(Math.random()<.5?'w':'b'):s.color;net=null;flip=side=='b';G=fresh({...s,bot:mode=='bot'?opp(side):null,level:$('level').value});begin()};

function move(from,to,p,auto){if(!auto&&G.bot&&replay().turn()==G.bot)return;if(G.result||view!=G.moves.length)return;const c=replay(),t=c.turn();if(net&&(net.busy||t!=net.color))return;
 const ms=c.moves({square:from,verbose:true}).filter(m=>m.to==to);if(!ms.length)return;
 if(ms[0].promotion&&!p)return ask('Promote to',[['Queen','q'],['Rook','r'],['Bishop','b'],['Knight','n']].map(([n,l])=>[n,()=>move(from,to,l)]));
 const u=from+to+(p||'');sel=null;
 if(net){send('move',{uci:u,ply:G.moves.length});return}
 const now=performance.now(),l=G.at==null?G[t]:left(t);if(l<=0)return tick();G[t]=l+G.inc;G.at=now;G.moves.push(u);view++;G.result=ending(replay())||null;render()}

function render(){const c=replay(view),h=replay().history(),last=G.moves[view-1],b=$('board'),legal=sel?c.moves({square:sel,verbose:true}):[];
 const bs=[c.fen(),sel,flip,last,lookKey].join();if(bs!==b.dataset.bs||!b.firstChild){b.dataset.bs=bs;const taken=last&&b.querySelector(`[data-s=${last.slice(2,4)}] img`);b.innerHTML='';
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){const s=F[flip?7-f:f]+(flip?r+1:8-r),p=c.get(s),d=document.createElement('div');d.className='sq';d.dataset.s=s;
  if((F.indexOf(s[0])+ +s[1])%2)d.classList.add('k');
  if(last&&(last.slice(0,2)==s||last.slice(2,4)==s))d.classList.add('last');if(sel==s)d.classList.add('sel');
  if(legal.some(m=>m.to==s))d.classList.add('dot',...(p?['cap']:[]));
  if(p&&p.type=='k'&&p.color==c.turn()&&c.inCheck())d.classList.add('chk');
  if(p)d.innerHTML=`<img alt="${N[p.color]} ${p.type}" src="${(look.mode=='3d'&&pics?.[p.color+p.type])||`https://chessboardjs.com/img/chesspieces/wikipedia/${p.color}${p.type.toUpperCase()}.png`}">`;
  if(f==0)d.innerHTML+=`<b>${s[1]}</b>`;if(r==7)d.innerHTML+=`<i>${s[0]}</i>`;b.append(d)}
 const key=view+last;if(last&&key!=shown)sfx(c.inCheck()?'check':c.history({verbose:true}).at(-1)?.captured?'capture':'move');
 if(last&&key!=shown&&anim){const q=x=>b.querySelector(`[data-s=${x}]`),a=q(last.slice(0,2)).getBoundingClientRect(),z=q(last.slice(2,4)),y=z.getBoundingClientRect(),img=z.querySelector('img');
  if(taken){const g=taken.cloneNode();g.style.zIndex=0;z.append(g);g.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.4) rotate(25deg)'}],{duration:anim+100,fill:'forwards'}).onfinish=()=>g.remove()}
  if(img&&!dropped){img.style.zIndex=3;img.animate([{transform:`translate(${a.x-y.x}px,${a.y-y.y}px)`},{transform:`translate(${(a.x-y.x)/2}px,${(a.y-y.y)/2}px) scale(1.18)`},{transform:'none'}],{duration:anim,easing:'cubic-bezier(.3,.7,.3,1)'})}dropped=false}shown=key}

 const off=G.first=='b'?1:0,M=$('moves');M.innerHTML='';h.forEach((san,i)=>{if((i+off)%2==0||i==0){M.insertAdjacentHTML('beforeend',`<span>${Math.floor((i+off)/2)+1}.</span>`);if(i==0&&off)M.insertAdjacentHTML('beforeend','<span>…</span>')}
  const x=document.createElement('button'),k=label(i);x.textContent=san+' '+(k?k[0]:'');x.style.color=k?k[1]:'';x.title=k?k[2]:'Analysing';if(view==i+1)x.className='cur';x.onclick=()=>{view=i+1;sel=null;render()};M.append(x)});
 if(view==h.length)M.scrollTop=M.scrollHeight;
 const top=flip?'w':'b';const V={p:1,n:3,b:3,r:5,q:9,k:0},taken=c.history({verbose:true}).filter(m=>m.captured),lead=c.board().flat().reduce((t,p)=>p?t+(p.color=='w'?1:-1)*V[p.type]:t,0);
 [top,opp(top)].forEach((col,i)=>{const got=taken.filter(m=>m.color==col).map(m=>m.captured).sort((x,y)=>V[x]-V[y]),up=col=='w'?lead:-lead;
  $(i?'pb':'pt').innerHTML=N[col]+(net?(col==net.color?' (You)':' (Opponent)'):G.review?(col==G.you?' (You)':''):G.bot?(col==G.bot?' · Bot':' (You)'):'')+`<span class="cap">${got.map(t=>`<img alt="captured ${t}" src="https://chessboardjs.com/img/chesspieces/wikipedia/${opp(col)}${t.toUpperCase()}.png">`).join('')}${up>0?`<em>+${up}</em>`:''}</span>`});
 $('undo').hidden=!!G.result;$('undo').disabled=!G.moves.length||(net?(net.undo||'').includes(net.color)||replay().turn()==net.color:!G.bot&&G.used.includes(opp(replay().turn())));
 $('ev').classList.toggle('flip',flip);$('again').hidden=!G.result;$('latest').disabled=view==G.moves.length;$('resign').hidden=$('draw').hidden=!!G.result;if(G.bot)$('draw').hidden=true;if(G.review)$('again').hidden=true;evalBar();tick();pump();coach();botThink()}

function resultText(){let[r,...why]=G.result.split(' ');why=why.join(' ');if(why=='timeout'&&!material(r)){r='d';why='timeout, no mating material'}return(r=='d'?'Draw':N[r]+' wins')+' by '+why}
let announced=false;
function tick(){if(!G)return;$('ct0').hidden=$('ct1').hidden=!!G.review;if(G.review){$('status').textContent=G.review;return}const t=replay().turn(),top=flip?'w':'b';
 if(!net&&!G.result&&G.at!=null&&left(t)<=0){G[t]=0;G.result=opp(t)+' timeout';return render()}
 [top,opp(top)].forEach((col,i)=>{const ms=left(col),e=$('ct'+i),s=Math.ceil(ms/1000);e.textContent=ms<10000?(ms/1000).toFixed(1):Math.floor(s/60)+':'+String(s%60).padStart(2,'0');e.classList.toggle('on',!G.result&&t==col)});
 $('status').textContent=G.result?resultText():net&&net.away?'Opponent disconnected. Waiting for them to rejoin…':N[t]+' to move';
 if(!G.result)announced=false;else if(!announced){announced=true;sfx('end');if(!net)store();$('again').hidden=false;$('resign').hidden=$('draw').hidden=true;ask(resultText(),[['Play Again',again],['Return to Main Menu',leave],['Review game',()=>{const m=[...G.moves],r=resultText(),y=net?net.color:G.bot?opp(G.bot):null;leave();review(m,r,y)}],['View board']])}}

/* input: tap and drag */
let drag=null;
const sqAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.sq')?.dataset.s;
$('board').onpointerdown=e=>{const q=e.target.closest('.sq'),s=q?.dataset.s;if(!s||!G)return;e.preventDefault();try{e.target.releasePointerCapture(e.pointerId)}catch(x){}const c=replay(view),p=c.get(s);
 if(sel&&sel!=s&&c.moves({square:sel,verbose:true}).some(m=>m.to==s))return move(sel,s);
 sel=p&&p.color==c.turn()&&(!net||p.color==net.color)&&p.color!=G.bot&&view==G.moves.length?s:null;drag=sel?{s,x:e.clientX,y:e.clientY}:null;if(sel)sfx('click');render()};
const dragImg=()=>$('board').querySelector(`[data-s=${drag.s}] img`);
addEventListener('pointermove',e=>{if(!drag)return;const img=dragImg();if(!img)return;img.parentNode.classList.add('drag');img.style.transform=`translate(${e.clientX-drag.x}px,${e.clientY-drag.y}px) scale(1.3)`});
function drop(e){if(!drag)return;const img=dragImg(),from=drag.s,to=sqAt(e);if(img){img.style.transform='';img.parentNode.classList.remove('drag')}drag=null;
 if(to&&to!=from&&replay(view).moves({square:from,verbose:true}).some(m=>m.to==to)){dropped=true;move(from,to)}}
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
$('flip').onclick=()=>{flip=!flip;shown=view+G.moves[view-1];render()};$('latest').onclick=()=>{view=G.moves.length;render()};
function fsIcon(){const on=!!document.fullscreenElement;$('full').innerHTML=`<svg viewBox="0 0 24 24"><path d="${on?'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5':'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'}"/></svg>`;$('full').setAttribute('aria-label',on?'Exit full screen':'Enter full screen')}
document.addEventListener('fullscreenchange',fsIcon);fsIcon();
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?document.documentElement.requestFullscreen():ask('This browser has no full screen. On iPhone, use Share > Add to Home Screen.',[['OK']]);
$('resign').onclick=()=>ask('Resign this game?',[['Resign',()=>{if(net)return send('resign');G.result=(G.bot||opp(replay().turn()))+' resignation';render()}],['Cancel']]);
$('undo').onclick=()=>{if(net?(net.undo||'').includes(net.color):!G.bot&&G.used.includes(opp(replay().turn())))return;if(net)return send('undo',{ply:G.moves.length});if(G.bot){if(!G.moves.length||G.result)return;G[replay().turn()]=left(replay().turn());G.moves.pop();if(replay().turn()==G.bot&&G.moves.length)G.moves.pop();G.at=G.moves.length?performance.now():null;view=G.moves.length;sel=null;return render()}(()=>{if(G.result||!G.moves.length)return;const t=replay().turn(),m=opp(t);G[m]=Math.max(1000,G[m]-G.inc);G.moves.pop();G.used+=m;G.at=G.moves.length?performance.now():null;view=G.moves.length;sel=null;shown=view+G.moves[view-1];render()})()};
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
 const back=d.moves.length<G.moves.length;
 if(back)shown=d.moves.length+d.moves.at(-1);
 net.undo=d.undo;
 Object.assign(G,{moves:d.moves,w:d.w,b:d.b,result:d.result,at:d.moves.length?performance.now():null});if(follow||view>d.moves.length)view=d.moves.length;
 if(isNew){begin();ask(`You are ${N[d.you]}. ${d.base/60000} min +${d.inc/1000} sec`,[['OK']])}
 const sig=[d.moves.length,d.result,d.offer,d.rematch,d.undo].join();if(sig!=net.sig){net.sig=sig;sel=null;if(!d.result&&$('dlg').open&&!isNew)$('dlg').close();render();
  if(!d.result){const e=ending(replay());if(e)send('end',{result:e})}
  if(back)ask('A move was undone.',[['OK']]);
  if(d.offer&&d.offer!=d.you&&!d.result)ask('Your opponent offers a draw.',[['Accept',()=>send('accept')],['Decline',()=>send('decline')]]);
  if(d.result&&d.rematch&&d.rematch!=d.you)ask('Your opponent wants a rematch.',[['Accept',()=>send('rematch')],['Main Menu',leave]])}else tick()}
$('copy').onclick=()=>navigator.clipboard.writeText(net.code);
const saved=localStorage.getItem('rca_room');if(saved&&window.RCA.url)rpc(saved,'join').then(enter).catch(()=>localStorage.removeItem('rca_room'));

/* Stockfish: evaluations cached by FEN */
const cache={};let sf=null,job=null,memo={};
loadEngine().then(e=>{sf=e.w;sf.onmessage=m=>{const s=String(m.data);if(!job)return;parse(s,job);
 if(s.startsWith('bestmove')){if(!job.drop)cache[job.fen]=job;job=null;if(G)render()}};pump()}).catch(()=>$('num').textContent='n/a');
function hist(){const k=G.fen0+G.moves.join();if(memo.k!==k){const c=new Chess(G.fen0),f=[c.fen()],san=[];for(const u of G.moves){san.push(c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san);f.push(c.fen())}memo={k,f,san}}return memo}
const fens=()=>hist().f;
function pump(){if(!sf||!G)return;const f=fens(),list=[f[view],f[view-1],...f].filter(Boolean);
 for(const fen of list){if(cache[fen])continue;const c=new Chess(fen);if(c.isGameOver()){const m=c.isCheckmate(),w=c.turn()=='b';cache[fen]={v:m?+w:.5,t:m?(w?'1-0':'0-1'):'0.0'}}}
 const want=list.find(x=>!cache[x]);
 if(job){if(!cache[f[view]]&&job.fen!=f[view]&&!job.drop){job.drop=true;sf.postMessage('stop')}return}
 if(want){job={fen:want};sf.postMessage('position fen '+want);sf.postMessage('go depth 12')}}
function evalBar(){const e=cache[fens()[view]];$('num').textContent=e?e.t:'…';if(e)$('fill').style.height=e.v*100+'%'}
const BOOK=['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6','e4 c5 Nf3 Nc6','e4 e6 d4 d5','e4 c6 d4 d5','d4 d5 c4 e6 Nc3 Nf6','d4 d5 c4 c6','d4 Nf6 c4 g6 Nc3 Bg7','d4 Nf6 c4 e6','c4 e5','Nf3 d5 g3'];
function label(i){const h=hist(),san=h.san.slice(0,i+1).join(' ');
 return classify(Chess,h.f[i],G.moves[i],cache[h.f[i]],cache[h.f[i+1]],G.first=='w'&&BOOK.some(l=>(l+' ').startsWith(san+' ')))}

/* computer opponent */
let botW,botBusy=false;
async function botThink(){if(!G||!G.bot||G.result||botBusy||replay().turn()!=G.bot)return;botBusy=true;
 try{botW??=(await loadEngine()).w}catch(e){botBusy=false;return ask('The computer could not load. Check your connection.',[['OK']])}
 const key=G.moves.join(),g=G,fen=replay().fen(),L={Easy:[0,'depth 1'],Medium:[6,'depth 6'],Hard:[20,'movetime 1000']}[G.level];
 botW.onmessage=e=>{const m=String(e.data).match(/^bestmove (\S+)/);if(!m)return;setTimeout(()=>{botBusy=false;if(G!==g||G.result||G.moves.join()!=key)return botThink();
  let u=m[1];if(g.level=='Easy'&&Math.random()<.35){const a=new Chess(fen).moves({verbose:true}),r=a[Math.random()*a.length|0];u=r.from+r.to+(r.promotion||'')}
  view=G.moves.length;move(u.slice(0,2),u.slice(2,4),u[4],true)},500)};
 botW.postMessage('setoption name MultiPV value 1');botW.postMessage('setoption name Skill Level value '+L[0]);botW.postMessage('position fen '+fen);botW.postMessage('go '+L[1])}
/* saved games and review */
const local=()=>{try{return JSON.parse(localStorage.getItem('rca_games'))||[]}catch(e){return[]}};
function store(){if(G.saved||!G.moves.length)return;G.saved=true;try{localStorage.setItem('rca_games',JSON.stringify([{moves:G.moves,result:resultText(),you:G.bot?opp(G.bot):null,at:Date.now(),kind:G.bot?'Computer':'Same device'},...local()].slice(0,20)))}catch(e){}}
function review(moves,result,you){net=null;G={...fresh({base:0,inc:0}),moves,result:'d review',review:result,you};flip=you=='b';announced=true;begin();view=0;render()}
async function history_(){const L=$('list');L.textContent='Loading…';let games=local(),note='';
 if(window.RCA.url)try{const{data,error}=await(await client()).rpc('rca_history',{t:token});if(error)throw error;games=games.concat(data.map(g=>({...g,kind:'Online',result:g.result.replace(/^w /,'White wins: ').replace(/^b /,'Black wins: ').replace(/^d /,'Draw: ')})))}catch(e){note='Online games unavailable. Run the new supabase.sql.'}
 L.textContent=note;games.sort((a,b)=>new Date(b.at)-new Date(a.at)).forEach(g=>{const b=document.createElement('button');b.textContent=`${g.kind} · ${g.result} · ${Math.ceil(g.moves.length/2)} moves · ${new Date(g.at).toLocaleDateString()}`;b.onclick=()=>review(g.moves,g.result,g.you);L.append(b)});
 if(!games.length)L.append('No saved games yet.')}
const PIECE={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen'},BAD=/Miss|Mistake|Blunder|Inaccuracy/;
const sanOf=(fen,m)=>{try{return new Chess(fen).move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]}).san}catch(e){}};
const mover=i=>i%2?'b':'w';
/* feedback on one of YOUR moves */
function advice(i){const f=fens(),a=cache[f[i]],z=cache[f[i+1]],u=G.moves[i],k=label(i),san=hist().san[i];
 let t=`Your move ${san}: ${k?k[2]:'played'}.`;const best=a.best&&sanOf(f[i],a.best);
 if(!BAD.test(k?.[2]))return t+(best&&a.best!=u?` ${best} was also a good idea.`:' Well played.');
 const c=new Chess(f[i+1]),r=z.best&&c.moves({verbose:true}).find(m=>m.from+m.to+(m.promotion||'')==z.best);
 if(r)t+=`\nWhat went wrong: it allows ${r.san}${r.captured?', taking your '+PIECE[r.captured]:''}.`;
 if(best&&a.best!=u)t+=`\nYou should have played ${best}.`;
 return t+'\nNext time: '+(r?.captured?'before moving, check which of your pieces can be captured.':z.mate!=null?'check your king’s safety before anything else.':'look at your opponent’s checks, captures and threats first.')}
function button(el,text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;el.append(b)}
function live(el){const f=fens(),me=opp(G.bot);let i=G.moves.length-1;while(i>=0&&mover(i)!=me)i--;
 const now=cache[f[f.length-1]],turn=replay().turn()==me&&!G.result,tip=turn&&now?.best?`\n\nNow try: ${sanOf(f[f.length-1],now.best)}`:'';
 if(i<0){el.textContent='Coach: I will judge your moves only.'+tip;return}
 if(!cache[f[i]]||!cache[f[i+1]]){el.textContent='Coach: Let me look at your move…';return}
 el.textContent='Coach: '+advice(i)+tip}
function coach(){const el=$('coach');el.hidden=!G.review&&!G.bot;if(G.bot)return live(el);if(!G.review)return;
 const f=fens(),done=f.filter(x=>cache[x]).length;if(done<f.length){el.textContent=`Coach is studying the game… ${done}/${f.length}`;return}
 const me=G.you||G.side||'w',bad=[],acc=[];G.moves.forEach((u,i)=>{if(mover(i)!=me)return;const v=x=>me=='w'?x:1-x,loss=Math.max(0,v(cache[f[i]].v)-v(cache[f[i+1]].v))*100;acc.push(Math.min(100,103.17*Math.exp(-.0435*loss)-3.17));if(BAD.test(label(i)?.[2]))bad.push(i+1)});
 let t=`Coaching you as ${N[me]}. Accuracy about ${acc.length?Math.round(acc.reduce((x,y)=>x+y,0)/acc.length):'-'}%.`;
 if(!view)t+=`\n\nYou have ${bad.length} moves to learn from.`;
 else if(mover(view-1)==me)t+='\n\n'+advice(view-1);
 else{const b=cache[f[view]].best;t+=`\n\nYour opponent played ${hist().san[view-1]}.`+(b?` Your best answer: ${sanOf(f[view],b)}.`:'')}
 el.textContent='Coach: '+t;el.append(document.createElement('br'));const go=n=>()=>{view=n;sel=null;render()};
 if(view)button(el,'◀',go(view-1));if(view<G.moves.length)button(el,'▶',go(view+1));
 const n=bad.find(x=>x>view);if(n)button(el,'My next mistake',go(n));
 if(!G.you)button(el,'I played '+N[opp(me)],()=>{G.side=opp(me);flip=G.side=='b';render()})}

applyLook();
