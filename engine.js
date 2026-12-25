const B='https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/';
function start(file){return new Promise((ok,no)=>{
 const src=`const W="${B}stockfish.wasm",fix=u=>String(u).endsWith('.wasm')?W:u,f=self.fetch;self.fetch=(u,o)=>f(fix(u),o);const x=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u,...r){return x.call(this,m,fix(u),...r)};importScripts("${B+file}")`;
 const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));let name='';
 const fail=()=>{clearTimeout(t);w.terminate();no(new Error(file+' failed'))},t=setTimeout(fail,15000);w.onerror=fail;
 w.onmessage=e=>{const s=String(e.data);if(s.startsWith('id name'))name=s.slice(8);
  if(s=='uciok'){w.postMessage('setoption name MultiPV value 2');w.postMessage('isready')}
  if(s=='readyok'){clearTimeout(t);ok({w,name,file})}};
 w.postMessage('uci')})}
export const loadEngine=()=>typeof WebAssembly=='object'?start('stockfish.wasm.js').catch(()=>start('stockfish.js')):start('stockfish.js');
export function parse(s,job){const m=s.match(/depth (\d+).*multipv (\d) score (cp|mate) (-?\d+).* pv (\S+)/);if(!m||/bound/.test(s))return;
 const x=(job.fen.split(' ')[1]=='w'?1:-1)*m[4],cp=m[3]=='cp',v=cp?1/(1+Math.exp(-.00368*x)):x>0?1:0;
 if(m[2]!='1'){job.v2=v;return}
 Object.assign(job,{v,depth:+m[1],best:m[5],mate:cp?null:x,line:s,t:cp?(x>0?'+':'')+(x/100).toFixed(1):(x>0?'+':'-')+'M'+Math.abs(x)})}
export function classify(Chess,fen,u,a,z,book){const c=new Chess(fen);
 if(book)return['📖','#c8a27a','Book'];if(c.moves().length==1)return['□ Forced','#aaa','Forced'];if(!a||!z)return;
 const me=c.turn(),sg=me=='w'?1:-1,val=e=>me=='w'?e:1-e,before=val(a.v),after=val(z.v),loss=before-after,best=a.best==u;
 const lostMate=!best&&a.mate*sg>0&&!(z.mate*sg>0)&&!(z.mate==null&&z.v==(me=='w'?1:0));
 if(lostMate)return['✖ Miss','#ff7769','Missed win'];
 if(best||loss<.02){const from=u.slice(0,2),to=u.slice(2,4),V={p:1,n:3,b:3,r:5,q:9,k:99},p=c.get(from),cap=c.get(to);c.move({from,to,promotion:u[4]});
  const att=c.attackers(to,me=='w'?'b':'w'),sac=V[p.type]>=3&&V[p.type]>(cap?V[cap.type]:0)+1&&att.length&&(!c.attackers(to,me).length||att.some(s=>V[c.get(s).type]<V[p.type]));
  if(sac&&after>=.45&&(before<.9||(a.v2!=null&&val(a.v2)<.9)))return['!!','#1bd1c4','Brilliant'];
  if(best&&a.v2!=null&&before-val(a.v2)>.15)return['!','#5c9bd6','Great'];
  return best?['★ Best','#81b64c','Best']:['👍 Excellent','#96bc4b','Excellent']}
 if(before>.85&&after<.65)return['✖ Miss','#ff7769','Missed win'];
 return loss<.05?['✓ Good','#95b776','Good']:loss<.1?['?!','#f7c631','Inaccuracy']:loss<.2?['?','#ffa459','Mistake']:['⛔??','#fa412d','Blunder']}
