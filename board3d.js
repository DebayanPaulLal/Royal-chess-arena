import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const cache={};
function tex(col,grain){const key=col+grain;if(cache[key])return cache[key];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,128,128);
 if(grain)for(let i=0;i<40;i++){g.strokeStyle=`rgba(60,30,10,${Math.random()*.09})`;g.lineWidth=1+Math.random();const x=Math.random()*128;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+6,40,x-6,90,x+2,128);g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return cache[key]=t}
const ball=r=>new T.SphereGeometry(r,20,14),cube=(x,y,z)=>new T.BoxGeometry(x,y,z),lathe=a=>new T.LatheGeometry(a.map(p=>new T.Vector2(...p)),28);
const base=[[0,0],[.36,0],[.36,.1],[.26,.17]],body=h=>lathe([...base,[.14,h*.55],[.11,h],[.23,h+.04],[.11,h+.1],[0,h+.1]]);
const horse=new T.Shape([[-.22,0],[.2,0],[.13,.25],[.32,.32],[.3,.45],[.06,.55],[0,.72],[-.08,.6],[-.22,.42]].map(p=>new T.Vector2(...p)));
const G={p:body(.42),r:lathe([...base,[.19,.25],[.19,.62],[.28,.66],[.28,.82],[0,.82]]),n:lathe([...base,[.26,.24],[0,.24]]),b:body(.62),q:body(.85),k:body(.95),head:new T.ExtrudeGeometry(horse,{depth:.14,bevelSize:.03,bevelThickness:.03})};
const M={};for(const[c,col]of[['w','#ecd2a0'],['b','#4b3628']])M[c]=new T.MeshStandardMaterial({map:tex(col,true),roughness:.4});
function piece(t,c,turn){const g=new T.Group(),add=(geo,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,M[c]);o.position.set(x,y,z);g.add(o);return o};add(G[t]);
 if(t=='p')add(ball(.17),0,.65);if(t=='b'){add(ball(.18),0,.87).scale.y=1.4;add(ball(.05),0,1.14)}
 if(t=='n'){const h=add(G.head,0,.22,-.07);h.rotation.y=turn;h.position.set(-.07*Math.cos(turn),.22,.07*Math.sin(turn))}
 if(t=='r')for(let a=0;a<6;a++)add(cube(.11,.12,.11),Math.cos(a*1.047)*.21,.86,Math.sin(a*1.047)*.21);
 if(t=='q'){for(let a=0;a<8;a++)add(ball(.055),Math.cos(a*.785)*.18,1.02,Math.sin(a*.785)*.18);add(ball(.1),0,1.06)}
 if(t=='k'){add(cube(.09,.36,.09),0,1.22);add(cube(.28,.09,.09),0,1.26)}return g}
function lights(S){S.add(new T.HemisphereLight(0xffffff,0x665544,1.8));const s=new T.DirectionalLight(0xffffff,1.5);s.position.set(-4,9,5);S.add(s)}
/* 3D-looking pictures of each piece for the flat board */
export function sprites(){const R=new T.WebGLRenderer({antialias:true,alpha:true});R.setSize(192,192);const cam=new T.OrthographicCamera(-.75,.75,1.15,-.35,.1,30);cam.position.set(0,5,4);cam.lookAt(0,0,0);const out={};
 for(const c of'wb')for(const t of'pnbrqk'){const S=new T.Scene();lights(S);S.add(piece(t,c,0));R.render(S,cam);out[c+t]=R.domElement.toDataURL()}R.dispose();R.forceContextLoss();return out}
export function init(box,board,tap,opts){
 const R=new T.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));box.append(R.domElement);
 const S=new T.Scene(),cam=new T.PerspectiveCamera(39,1/.86,.1,60);cam.position.set(0,11,6.8);cam.lookAt(0,0,.35);lights(S);
 const frame=new T.Mesh(cube(8.8,.3,8.8),new T.MeshStandardMaterial({map:tex('#6e3a24',true)}));frame.position.y=-.2;S.add(frame);
 const sq=cube(1,.1,1),squares=[],pos=i=>new T.Vector3(i%8-3.5,0,(i>>3)-3.5);
 for(let i=0;i<64;i++){const m=new T.Mesh(sq,new T.MeshStandardMaterial({roughness:.7}));m.position.copy(pos(i)).y=-.05;squares.push(m);S.add(m)}
 const glow=c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.5}),H={last:glow(0xffee33),sel:glow(0x44dd66),chk:glow(0xff2222),dot:glow(0x2288ff)},flat=new T.PlaneGeometry(.96,.96),dot=new T.CircleGeometry(.18,20),lp=new T.PlaneGeometry(.36,.36),labels={};
 const label=ch=>labels[ch]??=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#f6e3bd';g.font='bold 52px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,32,34);return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true})})();
 let items=new T.Group(),prev='';S.add(items);const draw=()=>R.render(S,cam);
 const lay=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);items.add(o)};
 function sync(){const els=[...board.children];if(!box.clientWidth||els.length<64)return;const o=opts(),from=[],to=[],at=[];S.remove(items);items=new T.Group();S.add(items);
  els.forEach((el,i)=>{const s=el.dataset.s,p=pos(i),dark=('abcdefgh'.indexOf(s[0])+ +s[1])%2,m=squares[i].material,t=tex(dark?o.color:o.light,o.wood=='1');if(m.map!==t){m.map=t;m.needsUpdate=true}
   const img=el.querySelector('img');if(img){const c=img.alt[0]=='W'?'w':'b',g=at[i]=piece(img.alt.slice(-1),c,c=='w'?.5:2.6);g.position.copy(p);items.add(g)}
   for(const k of['last','sel','chk','dot'])if(el.classList.contains(k))lay(k=='dot'?dot:flat,H[k],p.x,.011,p.z);
   if(el.classList.contains('last'))(img?to:from).push(i);
   if(i>=56)lay(lp,label(s[0]),p.x,-.04,4.2);if(i%8==0)lay(lp,label(s[1]),-4.2,-.04,p.z)});
  const key=[from,to].join();if(key!=prev&&from.length&&to.length&&document.getElementById('anim').value!='0'){const g=at[to[0]],a=pos(from[0]),z=pos(to[0]),t0=performance.now();g.position.copy(a);
   const step=n=>{const k=Math.max(0,Math.min(1,(n-t0)/300));g.position.lerpVectors(a,z,k*k*(3-2*k));g.position.y=Math.sin(k*Math.PI)*.6;draw();if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
  prev=key;draw()}
 function size(){const w=box.clientWidth;if(w){R.setSize(w,Math.round(w*.86));sync()}}
 new MutationObserver(sync).observe(board,{childList:true});new ResizeObserver(size).observe(box);
 const ray=new T.Raycaster();R.domElement.onpointerdown=e=>{e.preventDefault();const r=R.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.x)/r.width*2-1,1-(e.clientY-r.y)/r.height*2),cam);
  const hit=ray.intersectObjects([...items.children,...squares])[0];if(!hit)return;let o=hit.object;while(o.parent!==S&&o.parent!==items)o=o.parent;
  const i=Math.round(o.position.x+3.5)+8*Math.round(o.position.z+3.5);board.children[i]&&tap(board.children[i])};
 size();return{refresh:sync}}
