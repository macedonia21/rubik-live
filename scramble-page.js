// The scramble page: a scramble to follow, starting from a solved cube held as in competitions (WCA 4d: white on top, green in front).
{
/* reel: how many turns to show on each side of the current one. near: how much larger the cube is drawn */
step={Y:'z2',reel:25,near:1.05,fin:'Xong! Khối của bạn phải giống khối 3D.'};
const start=()=>apply(solved(),step.Y);
restart=()=>{flush();playing=false;flat=flatten([[cas]]);state=start();idx=0;paint();update()};

/* Scrambles come from scramble-worker.js, one ahead so the button answers at once. Where a worker can't run
   (the page opened straight from disk), plain random turns are used instead */
let maker=null,ahead=null;
function makeScramble(){
  return new Promise(done=>{
    const plain=()=>{maker=null;done(randomScramble(20))};
    if(!maker)return plain();
    maker.onmessage=e=>done(e.data);maker.onerror=plain;maker.postMessage('');
  });
}
async function newScramble(){
  $('sNew').disabled=true;if(!cas)$('cur').innerHTML='<small>Đang tạo xáo trộn…</small>';
  const turns=await(ahead||makeScramble());
  ahead=makeScramble();
  cas=turns;restart();
  $('sNew').disabled=false;$('sEnd').disabled=false;
}
init3d();
state=start();paint();
try{maker=new Worker('scramble-worker.js')}catch(e){}
$('sNew').onclick=newScramble;$('sEnd').disabled=true;
$('sEnd').onclick=()=>{flush();playing=false;state=apply(start(),cas);idx=flat.length;paint();update()};
newScramble();
}
