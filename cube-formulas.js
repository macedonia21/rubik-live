// The cube as stickers, its turns and the triggers in formulas. A plain script, used by cube-player.js and lessons.js.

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
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* The normal view of the 3D cube */
const HOME={x:0.38,y:-0.62};
