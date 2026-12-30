// The 3D cube with its move label and play buttons. The lesson page uses it.
// A plain script, not a module, so the pages also work when opened straight from disk. Needs three.min.js loaded first.

/* ---------- Cube model (stickers) ---------- */
const COL={U:'Y',D:'W',F:'G',B:'B',R:'O',L:'R'};
const FN={U:[0,1,0],D:[0,-1,0],F:[0,0,1],B:[0,0,-1],R:[1,0,0],L:[-1,0,0]};
const MV={M:[0,0,1],r:[0,[0,1],-1],l:[0,[-1,0],1],f:[2,[0,1],-1],U:[1,1,-1],D:[1,-1,1],R:[0,1,-1],L:[0,-1,1],F:[2,1,-1],B:[2,-1,1],y:[1,null,-1],z:[2,null,-1],x:[0,null,-1]};
const STD={Y:'#ffd500',W:'#f5f5f5',G:'#009b48',B:'#0051ba',O:'#ff5800',R:'#c41e3a'};
const NAME={Y:'Vàng',W:'Trắng',G:'Xanh lá',B:'Xanh dương',O:'Cam',R:'Đỏ'};
const GREY='#484c54';
let PAL={...STD};
try{const c=JSON.parse(localStorage.getItem('rubik3-colors')||'null');if(c)for(const k in STD)if(/^#[0-9a-f]{6}$/i.test(c[k]||''))PAL[k]=c[k]}catch(e){}
function rot(v,ax,q){let[x,y,z]=v;q=((q%4)+4)%4;for(let i=0;i<q;i++){if(ax===0)[y,z]=[-z,y];else if(ax===1)[x,z]=[z,-x];else[x,y]=[-y,x]}return[x,y,z]}
/* 3, or 2 for the 2x2: the same model with only the corners */
let cubeSize=3;
function solved(){const s=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){const p=[x,y,z];if(!x&&!y&&!z||cubeSize===2&&!(x&&y&&z))continue;for(const f in FN){const n=FN[f];if(p[0]*n[0]+p[1]*n[1]+p[2]*n[2]===1)s.push({p:[...p],n:[...n],c:COL[f],h:[...p]})}}return s}
const toks=str=>str.trim().split(/\s+/).filter(Boolean);
/* Triggers written as one token in a formula. cls: keycap colour */
const TRIGGER={Sexy:{name:'Sexy',moves:"R U R' U'",cls:'p'},SexyT:{name:'Sexy trái',moves:"F' U' F U",cls:'t'},SexyD:{name:'Sexy dưới',moves:"R' D' R D",cls:'p'}};
/* Triggers coloured inside the CFOP formulas, and the rows of the trigger table.
   wide: the same trigger turning two layers. f2l: only marked in F2L, where it really puts a pair in its slot. */
const TRIGGERS=[
 {name:'Sexy',c:'#ff7a2f',moves:["R U R' U'"],wide:["r U R' U'"],use:'Hay dùng nhất.'},
 {name:'Sexy trái',c:'#3d8bfd',moves:["F' U' F U"],use:'Sexy soi gương, làm bằng tay trái. Dùng nhiều trong cách cơ bản.'},
 {name:'Sexy ngược',c:'#ff5c93',moves:["U R U' R'"],use:'Ngược lại Sexy. Cũng đưa cặp liền vào khe (F2L 1).'},
 {name:'Sexy trái ngược',c:'#22c3dd',moves:["U' F' U F"],use:'Ngược lại Sexy trái. Cũng đưa cặp liền vào khe (F2L 2).'},
 {name:'Sledgehammer',c:'#2fbf71',moves:["R' F R F'"],wide:["r' F R F'"],use:'Cũng giải F2L 1, nhưng làm đổi các cạnh vàng ở tầng trên.'},
 {name:'Hedgeslammer',c:'#c9a800',moves:["F R' F' R"],use:'Ngược lại Sledgehammer.'},
 {name:'Đưa vào khe',c:'#94a3b8',moves:["R U R'","F' U' F"],f2l:true,use:'Đưa cặp rời vào khe (F2L 4 và F2L 3).'},
 {name:'Sune',c:'#a878ff',moves:["R U R' U R U2 R'"],wide:["r U R' U R U2 r'"],use:'Dài hơn, nhưng nên thuộc như một nước.'}];
/* Split a formula into triggers and single moves: as many moves inside triggers as possible, in as few triggers as possible */
function splitTriggers(str,f2l){
  const ts=toks(str),best=Array(ts.length+1);best[ts.length]={score:0,parts:[]};
  const options=TRIGGERS.filter(t=>f2l||!t.f2l).flatMap(t=>[...t.moves.map(m=>[t,m,false]),...(t.wide||[]).map(m=>[t,m,true])]);
  for(let i=ts.length-1;i>=0;i--){
    best[i]={score:best[i+1].score,parts:[{moves:[ts[i]]},...best[i+1].parts]};
    for(const[t,m,wide]of options){const w=toks(m),n=w.length;
      if(i+n>ts.length||w.some((x,j)=>x!==ts[i+j]))continue;
      const score=best[i+n].score+n-.1;if(score>best[i].score)best[i]={score,parts:[{moves:w,name:t.name+(wide?' (r)':''),c:t.c},...best[i+n].parts]}}
  }
  return best[0].parts;
}
const expand=t=>TRIGGER[t]?TRIGGER[t].moves.split(' '):[t];
const moves=str=>toks(str).flatMap(expand);
const qOf=m=>MV[m[0]][2]*(m.includes('2')?2:m.includes("'")?-1:1);
/* ly: one layer, two layers for a wide turn (r, l, f), or null for the whole cube */
const inLayer=(v,ly)=>ly===null||(Array.isArray(ly)?ly.includes(v):v===ly);
function turn(s,m){const[ax,ly]=MV[m[0]],q=qOf(m);for(const t of s)if(inLayer(t.p[ax],ly)){t.p=rot(t.p,ax,q);t.n=rot(t.n,ax,q)}}
const invM=m=>m.includes('2')?m:m.includes("'")?m[0]:m+"'";
const inv=seq=>moves(seq).reverse().map(invM).join(' ');
const apply=(s,seq)=>{for(const m of moves(seq))turn(s,m);return s};
const HOMEC={};{const b={};for(const t of solved())(b[t.p.join()]=b[t.p.join()]||[]).push(t.c);for(const k in b)if(b[k].length>1)HOMEC[k]=b[k].sort().join('')}
/* Plain random turns. Turning a face twice in a row, or the same face again after only its opposite (R L R), would waste turns, so neither happens */
function randomScramble(n){
  const axis={U:0,D:0,R:1,L:1,F:2,B:2},faces=[];
  while(faces.length<n){
    const f='UDRLFB'[Math.random()*6|0],[a,b]=faces.slice(-2).reverse();
    if(f===a||f===b&&axis[a]===axis[f])continue;
    faces.push(f);
  }
  return faces.map(f=>f+['',"'",'2'][Math.random()*3|0]).join(' ');
}

/* ---------- Player ---------- */
const $=id=>document.getElementById(id);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fig=$('fig');
let movingM='',moving=-1,greyOn=true,state=solved(),step={},cas=null,flat=[],idx=0,playing=false,speed=600,prepLen=0;
let renderer,scene,camera,world,pivot,cubies=[],slots=new Map(),anim=null,queue=[];
/* The page's part: restart loads the current example again, onUpdate(cur,fin) redraws what the page shows beside the cube */
let restart=()=>{},onUpdate=()=>{};
const flatten=segs=>{const out=[];let ti=0;segs.forEach(([mv],si)=>toks(mv).forEach(tok=>{expand(tok).forEach(m=>out.push({m,si,ti,tok}));ti++}));return out};

/* ---------- Mask ---------- */
function shown(t,mask){
  const [x,y,z]=t.h,zeros=(x===0)+(y===0)+(z===0);
  if(!mask||!greyOn||zeros===2)return true;
  if(mask===1)return y===-1&&zeros===1;
  if(mask===2)return y===-1;
  if(mask===3)return y<=0;
  if(mask===4)return y<=0||t.c==='Y';
  if(mask===5)return y<=0||zeros===1;
  return true;
}

/* ---------- 3D ---------- */
const HOME={x:0.38,y:-0.62};
const hexN=h=>parseInt(h.slice(1),16);
function init3d(){
  if(!window.THREE){$('load').textContent='Không tải được thư viện 3D. Kiểm tra kết nối mạng rồi tải lại trang.';return false}
  $('load').remove();
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  fig.prepend(renderer.domElement);
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(30,1,0.1,100);camera.position.set(0,0,11.5);
  scene.add(new THREE.AmbientLight(0xffffff,0.78));const dl=new THREE.DirectionalLight(0xffffff,0.5);dl.position.set(3,6,8);scene.add(dl);
  world=new THREE.Group();world.rotation.set(HOME.x,HOME.y,0);scene.add(world);
  pivot=new THREE.Group();world.add(pivot);makeArrow();
  const body=new THREE.BoxGeometry(0.97,0.97,0.97),bm=new THREE.MeshLambertMaterial({color:0x101113});
  const sh=new THREE.Shape(),h=0.42,r=0.09;
  sh.moveTo(-h+r,-h);sh.lineTo(h-r,-h);sh.quadraticCurveTo(h,-h,h,-h+r);sh.lineTo(h,h-r);sh.quadraticCurveTo(h,h,h-r,h);sh.lineTo(-h+r,h);sh.quadraticCurveTo(-h,h,-h,h-r);sh.lineTo(-h,-h+r);sh.quadraticCurveTo(-h,-h,-h+r,-h);
  const sg=new THREE.ShapeGeometry(sh);
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
    if(!x&&!y&&!z)continue;
    const g=new THREE.Group();g.position.set(x,y,z);g.userData.p=[x,y,z];g.add(new THREE.Mesh(body,bm));
    for(const f in FN){const n=FN[f];if(x*n[0]+y*n[1]+z*n[2]!==1)continue;
      const m=new THREE.Mesh(sg,new THREE.MeshLambertMaterial({color:hexN(GREY),side:THREE.DoubleSide}));
      m.position.set(n[0]*0.49,n[1]*0.49,n[2]*0.49);
      if(n[0])m.rotation.y=n[0]*Math.PI/2;else if(n[1])m.rotation.x=-n[1]*Math.PI/2;else if(n[2]<0)m.rotation.y=Math.PI;
      g.add(m);slots.set([x,y,z].join()+'|'+n.join(),m)}
    world.add(g);cubies.push(g)}
  new ResizeObserver(size).observe(fig);size();
  let drag=null;const pts=new Map();const gap=()=>{const[a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
  fig.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*(e.deltaMode?0.03:0.001)))},{passive:false});
  fig.addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});drag={x:e.clientX,y:e.clientY};fig.setPointerCapture(e.pointerId);fig.style.cursor='grabbing'});
  fig.addEventListener('pointermove',e=>{if(!drag||!pts.has(e.pointerId))return;
    if(pts.size===2){const g=gap();pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(g>0)setZoom(zoom*gap()/g);return}
    if(pts.size>2)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});world.rotation.y+=(e.clientX-drag.x)*0.01;world.rotation.x=Math.max(-1.3,Math.min(1.3,world.rotation.x+(e.clientY-drag.y)*0.01));drag={x:e.clientX,y:e.clientY};viewT=null});
  const up=e=>{pts.delete(e.pointerId);const p=[...pts.values()][0];drag=p?{...p}:null;if(!p)fig.style.cursor=''};fig.addEventListener('pointerup',up);fig.addEventListener('pointercancel',up);
  requestAnimationFrame(loop);return true;
}
let zoom=1;
function setZoom(z){zoom=Math.max(0.6,Math.min(1.8,z));size()}
function size(){const{clientWidth:w,clientHeight:h}=renderer.domElement;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=(w/h<1?11.5/Math.max(w/h,0.62):11.5)/(zoom*(step.near||1));camera.updateProjectionMatrix()}
function paint(){if(!renderer)return;for(const t of state){const m=slots.get(t.p.join()+'|'+t.n.join());if(m)m.material.color.setHex(hexN(t.c==='X'?GREY:shown(t,step.mask)?PAL[t.c]:GREY))}}
let viewT=null;
function setView(x,y){viewT={x,y}}
/* Flat white arrow with a dark border around the turning layer, counter-clockwise about local z.
   Two shapes: a band wrapped round the layer, and a flat ring for when the viewer looks straight at the turning face (the band would be edge-on). */
let arrow=null;
const ARROW={r:2.36,ringR:2.42,arc:Math.PI*1.5,lead:0.6,head:0.34,half:0.17,headHalf:0.38,border:0.075};
/* b: how far the shape is grown on every side (0 = the white arrow, more = the border behind it) */
function arrowShape(at,b,color){
  const{r,arc,head,headHalf}=ARROW,slope=headHalf/(head*r),tip=arc+b*Math.hypot(1,1/slope)/r,neck=arc-head-b/r;
  const half=ARROW.half+b,wide=(tip-neck)*r*slope,pos=[],idx=[];
  const strip=(from,to,n,w)=>{for(let k=0;k<=n;k++){const b=pos.length/3,a=from+(to-from)*k/n,v=w(k/n);pos.push(...at(a,-v),...at(a,v));if(k<n)idx.push(b,b+2,b+1,b+1,b+2,b+3)}};
  strip(-b/r,neck,72,()=>half);strip(neck,tip,12,t=>wide*(1-t));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  // both shapes lie in the same surface: the offset keeps the border behind the white
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,polygonOffset:b>0,polygonOffsetFactor:1,polygonOffsetUnits:4}));
}
function flatArrow(at){const g=new THREE.Group();g.add(arrowShape(at,ARROW.border,0x0b0c0e),arrowShape(at,0,0xffffff));return g}
function makeArrow(){
  const{r,ringR}=ARROW;
  arrow=new THREE.Group();
  arrow.add(flatArrow((a,w)=>[r*Math.cos(a),r*Math.sin(a),w]),flatArrow((a,w)=>[(ringR+w)*Math.cos(a),(ringR+w)*Math.sin(a),0]));
  arrow.visible=false;world.add(arrow);
}
function aimArrow(ax,ly,q){
  const z=new THREE.Vector3().setComponent(ax,Math.sign(q));
  // band: head on the side facing the viewer; ring: head at the right of the screen, clear of the buttons
  const eye=world.worldToLocal(camera.position.clone()).normalize(),faceOn=Math.abs(eye.dot(z))>0.7;
  arrow.children[0].visible=!faceOn;arrow.children[1].visible=faceOn;
  const x=(faceOn?new THREE.Vector3(1,0,0).applyQuaternion(world.quaternion.clone().invert()):eye).projectOnPlane(z).normalize();
  x.applyAxisAngle(z,(faceOn?0.25:ARROW.lead)-ARROW.arc);
  arrow.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,new THREE.Vector3().crossVectors(z,x),z));
  arrow.position.set(0,0,0).setComponent(ax,(Array.isArray(ly)?(ly[0]+ly[1])/2:ly||0)*(cubeSize===2?0.75:1));
}
function loop(now){
  if(viewT){world.rotation.x+=(viewT.x-world.rotation.x)*0.15;world.rotation.y+=(viewT.y-world.rotation.y)*0.15;if(Math.abs(viewT.x-world.rotation.x)+Math.abs(viewT.y-world.rotation.y)<0.002)viewT=null}
  if(anim){const k=Math.min(1,(now-anim.t0)/anim.dur);const e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;pivot.rotation[anim.axis]=anim.ang*e;if(k>=1)endAnim()}
  else if(queue.length)startAnim(queue.shift());
  arrow.visible=!!(anim||queue.length);
  if(!document.documentElement.classList.contains('covered'))renderer.render(scene,camera); // the race page lies on top (keep-cube.js)
  requestAnimationFrame(loop);
}
function startAnim(job){
  const m=job.m,[ax,ly]=MV[m[0]],q=qOf(m);
  pivot.rotation.set(0,0,0);
  for(const c of cubies)if(inLayer(c.userData.p[ax],ly))pivot.attach(c);
  aimArrow(ax,ly,q);
  const dur=(m.includes('2')?1.45:1)*(ly===null?1.3:1)*(job.live||(job.fast?120:speed*0.75));
  anim={m,axis:'xyz'[ax],ang:q*Math.PI/2,t0:performance.now(),dur,done:job.done};
}
/* On the 2x2 the corners are drawn half as big again and moved in, so they fill the same space */
function placeCubie(c){
  const p=c.userData.p,two=cubeSize===2;
  c.position.set(...p).multiplyScalar(two?0.75:1);c.rotation.set(0,0,0);c.scale.setScalar(two?1.5:1);c.visible=!two||p.every(v=>v);
}
function endAnim(){
  const a=anim;anim=null;
  for(const c of [...pivot.children]){world.attach(c);placeCubie(c)}
  pivot.rotation.set(0,0,0);turn(state,a.m);paint();a.done&&a.done();
}
function flush(){moving=-1;const late=queue.filter(j=>j.live||!step.free);queue=[];if(anim){pivot.rotation[anim.axis]=anim.ang;anim.done=null;endAnim()}if(late.length){for(const j of late)turn(state,j.m);paint()}}
function animMove(m,done,fast){if(!renderer){turn(state,m);done&&done();return}queue.push({m,done,fast})}

/* ---------- Move label and playing ---------- */
/* The move label on the 3D view: the current move with the one before and the one after. The labels stay in the page between moves, so CSS slides them */
let reelFlat=null;
function showReel(at,main,caption){
  const box=$('cur');let reel=box.querySelector('.reel');
  if(!reel||reelFlat!==flat){box.innerHTML='<div class="reel"></div><small></small>';reel=box.firstChild;reelFlat=flat}
  reel.style.setProperty('--slide',Math.min(260,speed*.4)+'ms');
  const have=new Map([...reel.children].map(e=>[+e.dataset.i,e]));
  // two on each side in the lessons: the outer ones are invisible, ready to slide in
  const side=step.reel||2;
  for(let i=at-side;i<=at+side;i++){
    if(!flat[i])continue;
    let e=have.get(i);have.delete(i);
    if(!e){e=document.createElement('span');e.dataset.i=i;reel.append(e)}
    const o=i-at;e.textContent=o?flat[i].m:main;e.style.setProperty('--o',o);e.style.setProperty('--d',Math.abs(o));
    e.className=o?Math.abs(o)===1?'near':'':'main';e.setAttribute('aria-hidden',!!o);
  }
  for(const e of have.values())e.remove();
  box.lastChild.textContent=caption;
}
function update(){
  if(!cas)return;
  const at=moving>=0?moving:idx,cur=flat[at],fin=idx>=flat.length&&moving<0;
  onUpdate(cur,fin);
  if(fin&&step.reel)showReel(at,'',step.fin);
  else if(fin||!cur)$('cur').innerHTML='';
  else showReel(at,moving>=0?movingM:cur.m,`${TRIGGER[cur.tok]?TRIGGER[cur.tok].name+' · ':''}nước ${at+1}/${flat.length}`);
  $('bPlay').textContent=playing?'❚❚ Dừng':fin?'↻ Xem lại':'▶ Phát';
  $('bPrev').disabled=idx===0;$('bNext').disabled=idx>=flat.length;
}
function next(cb){if(idx>=flat.length){playing=false;update();return}const m=flat[idx].m;movingM=m;moving=idx;idx++;update();animMove(m,()=>{moving=-1;update();cb&&cb()})}
function prev(){if(idx<=0)return;idx--;moving=idx;movingM=invM(flat[idx].m);update();animMove(movingM,()=>{moving=-1;update()})}
function playLoop(){if(!playing)return;if(idx>=flat.length){playing=false;update();return}next(()=>{if(prepLen&&idx===prepLen){playing=false;update();return}setTimeout(playLoop,speed*0.35)})}
function togglePlay(){
  if(!cas)return;
  if(playing){playing=false;update();return}
  if(idx>=flat.length)restart();
  playing=true;update();playLoop();
}

$('bPlay').onclick=togglePlay;
$('bNext').onclick=()=>{playing=false;flush();next()};
$('bPrev').onclick=()=>{playing=false;flush();prev()};
$('bStart').onclick=()=>{if(cas)restart()};
$('home').onclick=()=>{setView(HOME.x,HOME.y);setZoom(1)};
$('zoomIn').onclick=()=>setZoom(zoom*1.2);$('zoomOut').onclick=()=>setZoom(zoom/1.2);
$('back').onclick=()=>setView(HOME.x,HOME.y+Math.PI);
document.querySelectorAll('.speed button').forEach(b=>b.onclick=()=>{speed=+b.dataset.s;document.querySelectorAll('.speed button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select')||step.free)return;
  if(e.key===' '){e.preventDefault();togglePlay()}
  else if(e.key==='ArrowRight'){playing=false;flush();next()}
  else if(e.key==='ArrowLeft'){playing=false;flush();prev()}
  else if(e.key==='Home'){$('bStart').click()}
});
