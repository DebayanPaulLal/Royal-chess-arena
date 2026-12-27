import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
function wood(base){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);
 for(let i=0;i<90;i++){g.strokeStyle=`rgba(60,30,10,${Math.random()*.18})`;g.lineWidth=Math.random()*2;const x=Math.random()*128;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+8,40,x-8,90,x+3,128);g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
export function init(box,board,tap){
 const R=new T.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;box.append(R.domElement);
 const S=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,60);cam.position.set(0,10,9);cam.lookAt(0,0,.5);
 S.add(new T.HemisphereLight(0xffffff,0x554433,1.6));const sun=new T.DirectionalLight(0xffffff,1.6);sun.position.set(-4,9,5);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6});S.add(sun);
 const mat=(col,o)=>new T.MeshStandardMaterial({map:wood(col),roughness:.45,...o});
 const M={w:mat('#e3c694'),b:mat('#4a3527'),l:mat('#dcbd8b'),d:mat('#5a4636'),f:mat('#8a5a3c')};
 const mesh=(g,m,x=0,y=0,z=0,p=S)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
 mesh(new T.BoxGeometry(8.8,.4,8.8),M.f,0,-.25);
 const sq=new T.BoxGeometry(1,.1,1),squares=[];for(let i=0;i<64;i++)squares.push(mesh(sq,(i+(i>>3))%2?M.d:M.l,i%8-3.5,-.05,(i>>3)-3.5));
 const lathe=a=>new T.LatheGeometry(a.map(([x,y])=>new T.Vector2(x,y)),24),ball=r=>new T.SphereGeometry(r,16,12),cube=(x,y,z)=>new T.BoxGeometry(x,y,z);
 const base=[[0,0],[.34,0],[.34,.1],[.25,.16]],body=h=>lathe([...base,[.13,h*.55],[.11,h],[.22,h+.04],[.11,h+.1],[0,h+.1]]);
 const horse=new T.Shape([[-.22,0],[.2,0],[.13,.25],[.32,.32],[.3,.45],[.06,.55],[0,.72],[-.08,.6],[-.22,.42]].map(p=>new T.Vector2(...p)));
 const G={p:body(.42),r:lathe([...base,[.18,.25],[.18,.62],[.27,.66],[.27,.82],[0,.82]]),n:lathe([...base,[.25,.24],[0,.24]]),b:body(.62),q:body(.85),k:body(.95),
  head:new T.ExtrudeGeometry(horse,{depth:.14,bevelSize:.03,bevelThickness:.03})};
 function piece(t,c){const g=new T.Group(),m=M[c],add=(geo,x=0,y=0,z=0)=>mesh(geo,m,x,y,z,g);add(G[t]);
  if(t=='p')add(ball(.16),0,.64);
  if(t=='b'){add(ball(.17),0,.86).scale.y=1.4;add(ball(.05),0,1.12)}
  if(t=='n'){const h=add(G.head,0,.22,-.07);h.rotation.y=c=='w'?Math.PI/2:-Math.PI/2;h.position.set(c=='w'?-.07:.07,.22,0)}
  if(t=='r')for(let a=0;a<6;a++)add(cube(.11,.12,.11),Math.cos(a*1.047)*.2,.86,Math.sin(a*1.047)*.2);
  if(t=='q'){for(let a=0;a<8;a++)add(ball(.055),Math.cos(a*.785)*.17,1.02,Math.sin(a*.785)*.17);add(ball(.1),0,1.05)}
  if(t=='k'){add(cube(.09,.36,.09),0,1.22);add(cube(.27,.09,.09),0,1.26)}
  return g}
 const glow=c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.5}),H={last:glow(0xffee33),sel:glow(0x44dd66),chk:glow(0xff2222),dot:glow(0x2288ff)},flat=new T.PlaneGeometry(.96,.96),dot=new T.CircleGeometry(.18,20);
 let items=new T.Group(),prev='';S.add(items);
 const draw=()=>R.render(S,cam),pos=i=>new T.Vector3(i%8-3.5,0,(i>>3)-3.5);
 function sync(){const els=[...board.children],from=[],to=[];if(els.length<64)return;S.remove(items);items=new T.Group();S.add(items);const at=[];
  els.forEach((el,i)=>{const img=el.querySelector('img'),p=pos(i);
   if(img){const g=at[i]=piece(img.alt.slice(-1),img.alt[0]=='W'?'w':'b');g.position.copy(p);items.add(g)}
   for(const k of['last','sel','chk','dot'])if(el.classList.contains(k)){const h=new T.Mesh(k=='dot'?dot:flat,H[k]);h.rotation.x=-Math.PI/2;h.position.set(p.x,.011,p.z);items.add(h)}
   if(el.classList.contains('last'))(img?to:from).push(i)});
  const key=[from,to].join();if(key!=prev&&from.length&&to.length&&document.getElementById('anim').value!='0'){const g=at[to[0]],a=pos(from[0]),z=pos(to[0]),t0=performance.now();
   const step=n=>{const k=Math.max(0,Math.min(1,(n-t0)/300));g.position.lerpVectors(a,z,k*k*(3-2*k));g.position.y=Math.sin(k*Math.PI)*.6;draw();if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step);g.position.copy(a)}
  prev=key;draw()}
 function size(){const w=box.clientWidth;if(w){R.setSize(w,w);draw()}}
 new MutationObserver(sync).observe(board,{childList:true});new ResizeObserver(size).observe(box);
 const ray=new T.Raycaster();R.domElement.onpointerdown=e=>{e.preventDefault();const r=box.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.x)/r.width*2-1,1-(e.clientY-r.y)/r.width*2),cam);
  const hit=ray.intersectObjects([...items.children,...squares])[0];if(!hit)return;let o=hit.object;while(o.parent!==S&&o.parent!==items)o=o.parent;
  const i=Math.round(o.position.x+3.5)+8*Math.round(o.position.z+3.5);board.children[i]&&tap(board.children[i])};
 sync();size()}
