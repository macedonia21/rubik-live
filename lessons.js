// Every lesson and the pictures of its cases. A plain script; needs cube-formulas.js loaded first. The lesson page uses all of it,
// the race page only caseLesson().

/* ---------- Lessons ---------- */
const A="F Sexy F'",S="R U R' U R U2 R'";
const ED=S+" U",NK="U R U' L' U R' U' L";
const twistSeq=c=>c.map(n=>Array(n).fill('SexyD').join(' ')+' U').join(' ');
function twistCounts(setup){const s=apply(solved(),setup);const at=()=>s.find(t=>t.p.join()==='1,1,1'&&t.n.join()==='0,1,0').c;const out=[];
  for(let k=0;k<4;k++){let n=0;while(at()!=='Y'&&n<6){apply(s,'SexyD');n++}out.push(n);apply(s,'U')}return out}
const Y13="F R U R' U' F' U R U R' U R U2 R'",Y5="R' F R' B2 R F' R' B2 R2 U R U' R U R U R U' R' U' R2";
function buildTwist(counts,low='Hai tầng dưới',they='chúng'){
  const segs=[];let started=false;
  counts.forEach((n,i)=>{
    if(n)segs.push([Array(n).fill('SexyD').join(' '),`Góc trên-trước-phải chưa có vàng ở trên → lặp Sexy dưới cho tới khi ô vàng quay lên (lần này ${n} lần).${started?'':` ${low} trông như bị phá — cứ làm tiếp, cuối cùng ${they} tự về.`}`]);
    if(n)started=true;
    const skip=n?'':'Góc trên-trước-phải đã có vàng ở trên → bỏ qua. ';
    segs.push(["U",skip+(i<3?"Chỉ xoay mặt trên (U) để đưa góc tiếp theo vào vị trí trên-trước-phải, giữ nguyên cách cầm khối.":`Xoay U lần cuối cho khớp màu. ${low} đã tự về đúng chỗ — khối Rubik đã giải xong!`)]);
  });
  return segs;
}
const nota=[["R","Mặt phải, theo chiều kim đồng hồ (nhìn từ bên phải): mặt trước đi lên."],["R'","Mặt phải, ngược chiều: mặt trước đi xuống."],["L","Mặt trái, theo chiều kim đồng hồ (nhìn từ bên trái): mặt trước đi xuống."],["L'","Mặt trái, ngược chiều."],["U","Mặt trên, theo chiều kim đồng hồ: mặt trước chạy sang trái."],["U'","Mặt trên, ngược chiều: mặt trước chạy sang phải."],["D","Mặt dưới, theo chiều kim đồng hồ (nhìn từ dưới): mặt trước chạy sang phải."],["D'","Mặt dưới, ngược chiều."],["F","Mặt trước, theo chiều kim đồng hồ: mặt trên chạy sang phải."],["F'","Mặt trước, ngược chiều."],["B","Mặt sau, theo chiều kim đồng hồ khi nhìn từ phía sau."],["B'","Mặt sau, ngược chiều."],["U2","Số 2 nghĩa là xoay 180°."],["Sexy","R U R' U' — bốn nước liền một nhịp."],["SexyT","F' U' F U — bốn nước liền một nhịp."],["SexyD","R' D' R D — bốn nước liền một nhịp. Dùng ở Bước 7."],["y","Xoay cả khối theo chiều của U: mặt trước chạy sang trái."],["y'","Xoay cả khối ngược lại: mặt trái ra phía trước."],["z2","Lật ngược cả khối: vàng xuống dưới, trắng lên trên."],["x","Xoay cả khối theo chiều của R: mặt trước đi lên trên."],["x'","Xoay cả khối ngược lại: mặt trước đi xuống dưới."],["M","Lớp giữa, nằm giữa L và R, xoay cùng chiều với L: mặt trước đi xuống."],["M'","Lớp giữa, ngược chiều: mặt trước đi lên."],["M2","Lớp giữa xoay 180°."],["r","Chữ thường: xoay hai lớp cùng lúc. r là mặt phải và lớp giữa, cùng chiều với R."],["r'","Hai lớp bên phải, ngược chiều."],["f","Mặt trước và lớp ngay sau nó, cùng chiều với F."],["f'","Hai lớp phía trước, ngược chiều."]];
const NOTATION={id:'n',tab:'Ký hiệu',title:'Ký hiệu xoay',goal:"Mỗi chữ cái là một mặt. Chữ đứng một mình là xoay 90° theo chiều kim đồng hồ khi nhìn thẳng vào mặt đó; có dấu ' là ngược chiều; có số 2 là xoay 180°.",
 how:['Chọn một ký hiệu rồi bấm Phát để xem mặt đó xoay thế nào.','Phần lớn công thức cơ bản ghép từ hai trigger: Sexy (R U R\' U\') và Sexy trái (F\' U\' F U). Bước 3 và Bước 6 cần thêm L và L\', Bước 4 cần thêm F và F\', Bước 5 dùng Sune rồi U (R U R\' U R U2 R\' U), Bước 7 dùng Sexy dưới (R\' D\' R D).','Cách cơ bản chỉ xoay từng mặt: U, D, L, R, F, B.','Các ký hiệu còn lại không dùng trong 7 bước cơ bản: x, y, z là xoay cả khối trong tay; M là lớp giữa; r, f viết thường là xoay hai lớp cùng lúc.'],
 demo:true,Y:'',mask:0,
 cases:[...nota.map(([m,t])=>({name:TRIGGER[m]?TRIGGER[m].name:m,segs:[[m,t]]})),{name:"Sexy × 6",segs:Array.from({length:6},(_,i)=>['Sexy',i<5?`Sexy, lần ${i+1}.`:'Lần 6: khối trở lại y như lúc đầu!'])}],
 tip:'Mẹo: nhìn thẳng vào mặt cần xoay — “theo chiều kim đồng hồ” là theo chiều kim đồng hồ từ góc nhìn đó.'};
/* Beginner method: 7 steps, layer by layer */
const BEGINNER=[
{id:'1',num:1,tab:'Dấu cộng trắng',title:'Bước 1 · Dấu cộng trắng',goal:'Đưa 4 cạnh trắng xuống mặt dưới, màu bên hông của mỗi cạnh trùng với ô giữa mặt bên cạnh nó.',
 how:['Đưa 4 cạnh trắng lên quanh tâm vàng, thành “bông hoa”. Trước khi xoay một mặt, xoay U để chỗ trống của bông hoa nằm trên mặt đó, kẻo làm rơi cánh đã có.','Xoay U cho tới khi màu hông của một cánh hoa trùng với tâm ngay dưới nó.','Xoay mặt đó 180° (ví dụ F2) để đưa cánh xuống đáy. Lặp lại với 3 cánh còn lại.','Kiểm tra: màu hông của mỗi cạnh trắng phải trùng tâm. Nếu lệch, xoay D cho tới khi có ít nhất 2 cạnh khớp; nếu còn 2 cạnh đổi chỗ thì sửa theo các tình huống “Lệch”.'],
 Y:Y13,mask:1,cases:[
 {name:'Bông hoa đã có',segs:[["U","Có đủ 4 cánh trắng quanh tâm vàng. Xoay U để cánh có hông xanh lá nằm ngay trên tâm xanh lá."],["F2","Khớp rồi → F2 đưa cạnh trắng–xanh lá xuống đáy."],["U","Xoay U để cánh hông cam nằm trên tâm cam (bên phải)."],["R2","R2 đưa nó xuống đáy."],["U2","Cánh hông xanh dương: xoay U2 để nó nằm trên tâm xanh dương (mặt sau)."],["B2","B2 đưa xuống."],["U","Cánh cuối: xoay U để nó nằm trên tâm đỏ (bên trái)."],["L2","L2 — xong dấu cộng trắng ở đáy!"]]},
 {name:'Một cạnh trắng ở tầng giữa',segs:[["R","Mới có 3 cánh. Cạnh trắng thứ 4 nằm ở cạnh trước-phải, màu trắng quay ra trước. Chỗ trên mặt phải đang trống nên xoay R để kéo nó lên thành cánh hoa."],["F2","Đủ bông hoa, cánh hông xanh lá đã nằm trên tâm xanh lá → F2."],["U","Xoay U để cánh hông cam nằm trên tâm cam."],["R2","R2."],["U2","Đưa cánh hông xanh dương ra phía sau."],["B2","B2."],["U","Cánh cuối lên trên tâm đỏ."],["L2","L2 — xong!"]]},
 {name:'Một cạnh trắng ở đáy, trắng quay xuống',segs:[["F2","Cạnh trắng thứ 4 nằm ở đáy, phía trước, màu trắng quay xuống đất. Chỗ trên mặt trước đang trống → F2 đưa nó lên thành cánh hoa."],["U","Đủ bông hoa. Xoay U để cánh hông xanh lá nằm trên tâm xanh lá."],["F2","F2 đưa cánh xanh lá xuống đáy."],["U","Xoay U để cánh hông cam nằm trên tâm cam."],["R2","R2."],["U2","Đưa cánh hông xanh dương ra phía sau."],["B2","B2."],["U","Cánh cuối lên trên tâm đỏ."],["L2","L2 — xong!"]]},
 {name:'Một cạnh trắng ở đáy, trắng quay ra trước',segs:[["F","Cạnh trắng thứ 4 nằm ở đáy, màu trắng quay ra trước. Xoay F để đưa nó lên tầng giữa, bên trái."],["U","Xoay U để chỗ trống của bông hoa nằm trên mặt trái."],["L'","L' kéo cạnh trắng lên chỗ trống."],["U2","Xoay U để cánh hông xanh lá nằm trên tâm xanh lá."],["F2","F2 đưa cánh xanh lá xuống đáy."],["U","Xoay U để cánh hông cam nằm trên tâm cam."],["R2","R2."],["U2","Đưa cánh hông xanh dương ra phía sau."],["B2","B2."],["U","Cánh cuối lên trên tâm đỏ."],["L2","L2 — xong!"]]},
 {name:'Một cạnh trắng ở trên nhưng bị lật',segs:[["F","Cạnh trắng thứ 4 đã ở tầng trên nhưng màu trắng quay ra trước. Xoay F để đưa nó xuống tầng giữa, bên phải."],["U'","Xoay U' để chỗ trống của bông hoa nằm trên mặt phải."],["R","R kéo cạnh trắng lên, giờ trắng quay lên trên."],["U2","Xoay U để cánh hông xanh lá nằm trên tâm xanh lá."],["F2","F2 đưa cánh xanh lá xuống đáy."],["U","Xoay U để cánh hông cam nằm trên tâm cam."],["R2","R2."],["U2","Đưa cánh hông xanh dương ra phía sau."],["B2","B2."],["U","Cánh cuối lên trên tâm đỏ."],["L2","L2 — xong!"]]},
 {name:'Lệch: cả dấu cộng bị xoay',segs:[["D","4 cạnh trắng đã ở đáy nhưng không cạnh nào khớp tâm. Thứ tự màu vẫn đúng, chỉ bị xoay lệch → xoay mặt dưới (D, D' hoặc D2) là khớp cả 4."]]},
 {name:'Lệch: 2 cạnh kề nhau đổi chỗ',segs:[["F2","Cạnh trước (hông cam) và cạnh phải (hông xanh lá) bị đổi chỗ. F2 đưa cạnh trắng–cam lên mặt trên."],["U'","Xoay U' để nó nằm trên tâm cam."],["R2","R2: cạnh trắng–cam xuống đúng chỗ, đồng thời đẩy cạnh trắng–xanh lá lên trên."],["U","Xoay U để cạnh trắng–xanh lá nằm trên tâm xanh lá."],["F2","F2 — cả 4 cạnh đã khớp màu."]]},
 {name:'Lệch: 2 cạnh đối diện đổi chỗ',segs:[["F2","Cạnh trước (hông xanh dương) và cạnh sau (hông xanh lá) bị đổi chỗ. F2 đưa cạnh trắng–xanh dương lên."],["U2","U2 đưa nó ra phía sau, nằm trên tâm xanh dương."],["B2","B2: nó xuống đúng chỗ, cạnh trắng–xanh lá bị đẩy lên."],["U2","U2 đưa cạnh trắng–xanh lá ra phía trước."],["F2","F2 — xong."]]},
 {name:'Lệch: chỉ 1 cạnh khớp',segs:[["D","Chỉ cạnh trước khớp màu. Xoay D cho tới khi có 2 cạnh khớp: giờ mặt sau và mặt trái đã khớp, còn mặt trước và mặt phải đổi chỗ (kề nhau)."],["F2 U' R2 U F2","Sửa 2 cạnh kề nhau: đưa từng cạnh lên, xoay U về đúng tâm, rồi đưa xuống."]]}],
 tip:'Bước này làm bằng mắt, không cần công thức. Cách sửa lệch chỉ là: đưa cạnh sai lên mặt trên (X2), xoay U tới đúng tâm, rồi đưa xuống lại (X2). Mảnh xám là mảnh chưa cần để ý.'},
{id:'2',num:2,tab:'Góc trắng',title:'Bước 2 · Hoàn thành mặt trắng',goal:'Đưa 4 góc trắng vào đúng chỗ ở tầng dưới. Xong bước này tầng 1 hoàn chỉnh.',
 how:['Mặt trắng nằm dưới. Tìm một góc có màu trắng ở tầng trên.','Xoay U để góc đó nằm ngay trên vị trí đúng của nó, và đặt vị trí đó ở góc trước-phải.','Nhìn màu trắng của góc: quay sang phải → 1 lần Sexy; quay ra trước → 1 lần Sexy trái; quay lên trên → 3 lần Sexy.'],
 Y:Y13,mask:2,cases:[
 {name:'Trắng quay sang phải',segs:[["Sexy","Góc trắng–xanh lá–cam ở trên khe trước-phải, màu trắng quay sang phải → chỉ 1 lần Sexy."]]},
 {name:'Trắng quay lên trên',segs:[["Sexy","Màu trắng quay lên trên → 3 lần. Lần 1."],["Sexy","Lần 2."],["Sexy","Lần 3 — góc vào chỗ."]]},
 {name:'Trắng quay ra trước',segs:[["SexyT","Màu trắng quay ra trước → chỉ 1 lần Sexy trái."]]}],
 tip:'Góc trắng nằm sai ở tầng dưới: làm Sexy một lần để đẩy nó lên tầng trên, rồi giải như bình thường.'},
{id:'3',num:3,tab:'Tầng giữa',title:'Bước 3 · Tầng giữa',goal:'Đưa 4 cạnh không có màu vàng vào tầng giữa.',
 how:['Tìm một cạnh ở tầng trên không có màu vàng. Xoay U để màu mặt trước của cạnh trùng tâm mặt trước (chữ T ngược).','Màu ở trên của cạnh trùng tâm bên phải → U · Sexy · Sexy trái.','Màu ở trên của cạnh trùng tâm bên trái → làm soi gương: U\' · L\' U\' L U · F U F\' U\'.','Trên tầng trên cạnh nào cũng có vàng mà tầng giữa chưa xong → có cạnh kẹt sai khe. Đặt khe đó ở trước-phải, làm U · Sexy · Sexy trái một lần để đẩy nó lên.'],
 Y:Y13,mask:3,cases:[
 {name:'Sang phải',segs:[["U","Cạnh xanh lá–cam: mặt trước khớp tâm xanh lá, màu cam ở trên → vào khe phải. Xoay U trước."],["Sexy","Sexy: kéo khe trước-phải lên."],["SexyT","Sexy trái: ghép cạnh với góc và đưa cả cặp vào khe. Xong!"]]},
 {name:'Sang trái',segs:[["U'","Cạnh xanh lá–đỏ: mặt trước khớp tâm xanh lá, màu đỏ ở trên → vào khe trái. Xoay U' trước."],["L' U' L U","Giống Sexy trái nhưng làm ở mặt trái: kéo khe trước-trái lên."],["F U F' U'","Giống Sexy nhưng làm ở mặt trước: ghép cạnh với góc và đưa cả cặp vào khe. Xong!"]]},
 {name:'Cạnh vào khe nhưng bị ngược',segs:[["U Sexy SexyT","Cạnh xanh lá–cam nằm trong khe nhưng bị lật ngược. Làm U · Sexy · Sexy trái một lần để đẩy nó lên tầng trên."],["U","Xoay U để nó thành chữ T ngược ở mặt trước."],["U Sexy SexyT","Màu cam ở trên → U · Sexy · Sexy trái. Lần này vào đúng."]]},
 {name:'Cạnh kẹt sai khe',segs:[["U Sexy SexyT","Cạnh nào ở tầng trên cũng có vàng, còn cạnh xanh lá–đỏ kẹt ở khe trước-phải (sai chỗ). Làm U · Sexy · Sexy trái một lần để đẩy nó lên."],["U","Xoay U để cạnh xanh lá–đỏ thành chữ T ngược ở mặt trước."],["U' L' U' L U F U F' U'","Màu đỏ ở trên → vào khe trái. Nó đẩy cạnh xanh lá–cam lên tầng trên."],["U'","Xoay U để cạnh xanh lá–cam thành chữ T ngược."],["U Sexy SexyT","Màu cam ở trên → vào khe phải. Cả hai cạnh đã đúng chỗ."]]}],
 tip:'Đừng lấy cạnh có màu vàng — cạnh đó thuộc về tầng trên.'},
{id:'4',num:4,tab:'Dấu cộng vàng',title:'Bước 4 · Dấu cộng vàng',goal:'Tạo dấu cộng vàng ở mặt trên. Chỉ cần để ý các ô vàng.',
 how:["Công thức: F · Sexy · F' (Sexy kẹp giữa F và F').",'Chỉ có chấm → làm 1 lần, ra chữ L.','Chữ L → xoay U để L nằm ở góc sau-trái, làm 1 lần, ra đường ngang.','Đường ngang → để nằm ngang, làm 1 lần, ra dấu cộng.'],
 Y:S,mask:4,cases:[
 {name:'Chỉ có chấm',segs:[[A,"Không có cạnh vàng nào ở trên → F · Sexy · F'."],["U2","Ra chữ L. Xoay U để L nằm ở góc sau-trái."],[A,"Chữ L → F · Sexy · F', ra đường ngang."],[A,"Đường ngang → F · Sexy · F' lần cuối, ra dấu cộng."]]},
 {name:'Chữ L',segs:[[A,"Chữ L ở góc sau-trái → F · Sexy · F', ra đường ngang."],[A,"Đường ngang → làm lần nữa, ra dấu cộng."]]},
 {name:'Đường ngang',segs:[[A,"Đường vàng nằm ngang → F · Sexy · F' một lần là có dấu cộng."]]}],
 tip:'Chỉ dùng Sexy và Sexy trái cũng làm được bước này, nhưng chuỗi dài 10 nhịp; F · Sexy · F\' gọn hơn nhiều.'},
{id:'5',num:5,tab:'Cạnh vàng',title:'Bước 5 · Đặt 4 cạnh vàng',goal:'Đưa 4 cạnh của dấu cộng vàng về đúng chỗ: màu bên hông của mỗi cạnh trùng tâm mặt bên. Chưa cần để ý các góc.',
 how:['Xoay U cho tới khi có ít nhất 2 cạnh khớp màu với tâm mặt bên. Cả 4 cạnh khớp thì xong bước này.','2 cạnh khớp nằm kề nhau → xoay U để đưa chúng ra phía sau và bên phải, rồi làm: R · U · R\' · U · R · U2 · R\' · U (Sune, thêm U).','2 cạnh khớp nằm đối diện → làm công thức 1 lần từ đâu cũng được, rồi tìm lại 2 cạnh kề nhau.','Cuối cùng xoay U cho cả 4 cạnh khớp tâm.'],
 Y:inv(NK+' '+twistSeq([2,4,0,0])),mask:5,cases:[
 {name:'2 cạnh khớp ở sau và phải',segs:[[ED,"Cạnh sau và cạnh phải đã khớp màu, cạnh trước và cạnh trái bị đổi chỗ → làm công thức 1 lần."]]},
 {name:'Phải xoay U trước',segs:[["U","Mới có 1 cạnh khớp. Xoay U: giờ cạnh sau và cạnh phải đều khớp."],[ED,"Làm công thức — cả 4 cạnh đã khớp."]]},
 {name:'2 cạnh kề nhau ở chỗ khác',segs:[["U2","Cạnh trước và cạnh trái đã khớp. Xoay U2 để đưa hai cạnh đó ra phía sau và bên phải. Màu tạm lệch tâm, lát nữa sẽ xoay lại."],[ED,"Làm công thức."],["U2","Xoay U2 cho khớp tâm — cả 4 cạnh đã đúng chỗ."]]},
 {name:'2 cạnh đối diện',segs:[[ED,"Cạnh trước và cạnh sau khớp, hai cạnh kia bị đổi chỗ → làm công thức 1 lần để có 2 cạnh kề nhau."],["U'","Xoay U để tìm lại: giờ cạnh trước và cạnh phải khớp."],["U'","Xoay U' để đưa hai cạnh đó ra bên phải và phía sau."],[ED,"Làm công thức lần nữa."],["U","Xoay U cho khớp tâm — cả 4 cạnh đã đúng chỗ."]]}],
 tip:'Công thức này là Sune, thêm một nước U ở cuối. Các góc vàng chạy lung tung là bình thường: hai bước sau mới xử lý góc.'},
{id:'6',num:6,tab:'Góc đúng chỗ',title:'Bước 6 · Đặt góc đúng chỗ',goal:'Đưa 4 góc tầng trên về đúng vị trí. Chưa cần vàng quay lên — chỉ cần đúng chỗ.',
 how:['“Góc đúng chỗ” = 3 màu của góc trùng với 3 tâm xung quanh nó (góc có thể đang bị xoay lệch, không sao). Tìm góc đó khi 4 cạnh vàng đang khớp tâm.','Góc đúng chỗ ở trên-trước-phải → làm: U · R · U\' · L\' · U · R\' · U\' · L. Chưa xong thì làm thêm 1 lần.','Góc đúng chỗ ở vị trí khác → xoay U đưa nó tới trên-trước-phải, làm công thức 1 hoặc 2 lần, rồi xoay U ngược lại.','Không có góc nào đúng chỗ: làm công thức 1 lần từ đâu cũng được, rồi tìm lại.'],
 Y:inv(twistSeq([2,4,0,0])),mask:0,cases:[
 {name:'1 góc đúng chỗ · làm 1 lần',segs:[[NK,"Góc trên-trước-phải đã đúng chỗ (màu trùng 3 tâm quanh nó). Giữ nó ở đó, làm công thức: U – phải lên – U ngược – trái lên – U – phải xuống – U ngược – trái xuống. Góc này đứng yên, 3 góc kia xoay vòng."]]},
 {name:'1 góc đúng chỗ · làm 2 lần',segs:[[NK,"Góc trên-trước-phải đúng chỗ → làm công thức."],[NK,"3 góc kia xoay vòng nhưng chưa tới chỗ → làm thêm 1 lần, giữ nguyên cách cầm."]]},
 {name:'Góc đúng chỗ ở vị trí khác',segs:[["U","Góc sau-phải đã đúng chỗ. Xoay U để đưa nó tới trên-trước-phải. Màu tạm lệch tâm, lát nữa sẽ xoay lại."],[NK,"Làm công thức."],["U'","Xoay U' trở lại — 4 góc đúng chỗ."]]},
 {name:'Không có góc nào đúng chỗ',segs:[[NK,"Không góc nào đúng chỗ → làm công thức 1 lần từ đâu cũng được."],["U2","Giờ góc sau-trái đã đúng chỗ. Xoay U2 để đưa nó tới trên-trước-phải. Màu tạm lệch tâm, lát nữa sẽ xoay lại."],[NK,"Làm công thức."],[NK,"Làm thêm 1 lần."],["U2","Xoay U2 trở lại — 4 góc đúng chỗ."]]}],
 tip:'Cách nhớ công thức: U – phải lên – U ngược – trái lên – U – phải xuống – U ngược – trái xuống. Bấm “Nhìn mặt sau” để kiểm tra các góc phía sau.'},
{id:'7',num:7,last:true,tab:'Xoay góc vàng',title:'Bước 7 · Xoay góc vàng (bước cuối)',goal:'Các góc đã đúng chỗ, giờ xoay chúng cho ô vàng quay lên — chỉ bằng Sexy dưới và U. Xong là giải được cả khối.',
 how:['Giữ vàng ở trên. Nhìn góc trên-trước-phải: ô vàng chưa quay lên thì lặp Sexy dưới (R\' D\' R D) cho tới khi quay lên (2 hoặc 4 lần).','Chỉ xoay mặt trên U để đưa góc tiếp theo vào chỗ đó, không đổi cách cầm. Lặp lại cho đủ 4 góc.','Giữa chừng hai tầng dưới trông như bị phá — xong góc cuối là tự về. Luôn làm trọn cả 4 nước của Sexy dưới, đừng dừng giữa chừng.','Xoay U lần cuối cho khớp màu.'],
 Y:'',mask:0,cases:[[0,2,2,2],[2,4,2,4],[2,4,0,0],[2,0,4,0]].map((c,i)=>{const setup=inv(twistSeq(c));return{name:['Có 1 góc vàng ở trên','Không góc nào vàng ở trên','2 góc vàng cạnh nhau','2 góc vàng chéo nhau'][i],setup,segs:buildTwist(twistCounts(setup))}}),
 tip:'Không cần đếm mấy góc vàng — các tình huống chỉ là ví dụ. Cách làm luôn giống nhau: lặp Sexy dưới tới khi góc trên-trước-phải có vàng quay lên, rồi xoay U. Xong rồi thì vào “Khối của bạn” để tô màu đúng khối thật và tự giải lại.'}
];
/* CFOP method: 4 steps. To add a formula, add {name,segs:[[moves,note]]} to that step's cases; set setup when the start position is not simply the formula undone from solved.
   The first example of each step continues from the previous step, making one full solve. */
const C1="R' F L D2",C2=["U R U' R'","U' L' U L","U' R' U R","U L U' L'"],C3="R U R' U R U2 R'",C4="R U R' U' R' F R2 U' R' U' R U R' F'";
/* All 21 PLL cases. f: formula (a last U move lines the layer up). as: the same case solved with two fundamental formulas and U moves;
   prep: how to make this case on a solved cube, to practise it on a real one: a PLL formula (without its last U) plus U moves;
   a case without "as" is fundamental. To move a case between groups, add or remove its "as". */
const PLL=[{n:'T',f:"R U R' U' R' F R2 U' R' U' R U R' F'",prep:"T"},
 {n:'Y',f:"F R U' R' U' R U R' F' R U R' U' R' F R F'",prep:"Y"},
 {n:'Ua',f:"R U' R U R U R U' R' U' R2",prep:"Ub"},
 {n:'Ub',f:"R2 U R U R' U' R' U' R' U R'",prep:"Ua"},
 {n:'H',f:"M2 U M2 U2 M2 U M2",prep:"H"},
 {n:'Z',f:"M' U M2 U M2 U M' U2 M2 U'",prep:"Z U'"},
 {n:'Aa',f:"x R' U R' D2 R U' R' D2 R2 x'",prep:"Ab",as:"U' T U Z U"},
 {n:'Ab',f:"x R2 D2 R U R' D2 R U' R x'",prep:"Aa",as:"U2 T Z U"},
 {n:'E',f:"x' R U' R' D R U R' D' R U R' D R U' R' D' x",prep:"E",as:"Y U Ua"},
 {n:'F',f:"R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R",prep:"F",as:"T H"},
 {n:'Ga',f:"R2 U R' U R' U' R U' R2 U' D R' U R D' U",prep:"U' Gb",as:"T U Ua"},
 {n:'Gb',f:"R' U' R U D' R2 U R' U R U' R U' R2 D U",prep:"U' Ga",as:"T U' Ua U2"},
 {n:'Gc',f:"R2 U' R U' R U R' U R2 U D' R U' R' D U",prep:"U' Gd",as:"T U Ub"},
 {n:'Gd',f:"R U R' U' D R2 U' R U' R' U R' U R2 D' U",prep:"U' Gc",as:"T U' Ub U2"},
 {n:'Ja',f:"R' U L' U2 R U' R' U2 R L U'",prep:"Ja U'",as:"U T U2 Ub U"},
 {n:'Jb',f:"R U R' F' R U R' U' R' F R2 U' R' U'",prep:"Jb U'",as:"T Ua"},
 {n:'Na',f:"R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'",prep:"Na",as:"Y U' Ua U'"},
 {n:'Nb',f:"R' U R U' R' F' U' F R U R' F R' F' R U' R",prep:"Nb",as:"Y U2 Ub U2"},
 {n:'Ra',f:"R U' R' U' R U R D R' U' R D' R' U2 R' U'",prep:"Ra U'",as:"T U2 Ua U2"},
 {n:'Rb',f:"R2 F R U R U' R' F' R U2 R' U2 R U",prep:"Rb U",as:"T Ub"},
 {n:'V',f:"R' U R' U' R D' R' D R' U D' R2 U' R2 D R2",prep:"V",as:"Y U2 Ua U2"}];
const RING=[[1,1,1],[1,1,0],[1,1,-1],[0,1,-1],[-1,1,-1],[-1,1,0],[-1,1,1],[0,1,1]];
/* For each top-layer place, the place its piece belongs to */
const topMap=s=>RING.map(p=>{const t=s.find(t=>t.p.join()===p.join());return RING.findIndex(r=>r.join()===t.h.join())});
function pllEffect(s){
  const m=topMap(s),say=[];
  for(const [odd,one,many] of [[0,'góc','góc'],[1,'cạnh','cạnh']]){
    const cyc=[],seen=new Set();
    for(let i=odd;i<8;i+=2){if(seen.has(i)||m[i]===i)continue;const c=[];for(let j=i;!seen.has(j);j=m[j]){seen.add(j);c.push(j)}cyc.push(c)}
    if(!cyc.length)continue;
    if(cyc[0].length===3){const turn=cyc[0].reduce((a,i)=>a+(m[i]-i+8)%8,0);say.push(`3 ${many} xoay vòng ${turn===8?'ngược':'cùng'} chiều kim đồng hồ`)}
    else{const far=(cyc[0][1]-cyc[0][0]+8)%8===4,rel=odd?(far?'đối diện':'kề nhau'):(far?'chéo nhau':'kề nhau');say.push(cyc.length===2?`2 cặp ${one} ${rel} đổi chỗ`:`2 ${one} ${rel} đổi chỗ`)}
  }
  return say.join(', ');
}
function pllLook(s){
  const at=(p,n)=>s.find(t=>t.p.join()===p&&t.n.join()===n).c;
  const word=([a,b,c])=>a===b&&b===c?'cả 3 ô cùng màu':a===c?'hai góc cùng màu':a===b||b===c?'2 ô liền nhau cùng màu':'3 màu khác nhau';
  return `Hàng trên của mặt trước: ${word(['-1,1,1','0,1,1','1,1,1'].map(p=>at(p,'0,0,1')))}; mặt phải: ${word(['1,1,1','1,1,0','1,1,-1'].map(p=>at(p,'1,0,0')))}.`;
}
/* prep (F2L and OLL): the shortest turns that make the case from a solved cube, found by a full search. Only what the step looks at
   has to match (the pair, or the yellow stickers), so after the formula the top layer may still be mixed.
   All 57 OLL cases, standard numbering. as: the same case solved with the fundamental formulas (by number) and U moves; a case without "as" is fundamental. */
const OLL=[{n:45,f:"F R U R' U' F'",prep:"F U R U' R' F'"},
 {n:44,f:"f R U R' U' f'",prep:"f U R U' R' f'"},
 {n:27,f:"R U R' U R U2 R'",prep:"R U2 R' U' R U' R'"},
 {n:26,f:"R U2 R' U' R U' R'",prep:"R U R' U R U2 R'"},
 {n:21,f:"R U2 R' U' R U R' U' R U' R'",prep:"R U R' U R U' R' U R U2 R'"},
 {n:22,f:"R U2 R2 U' R2 U' R2 U2 R",prep:"R' U2 R2 U R2 U R2 U2 R'"},
 {n:23,f:"R2 D' R U2 R' D R U2 R",prep:"R' U2 R' D' R U2 R' D R2"},
 {n:24,f:"r U R' U' r' F R F'",prep:"r U R U' r' F R' F'"},
 {n:25,f:"F' r U R' U' r' F R",prep:"R' F' r U R U' r' F"},
 {n:1,f:"R U2 R2 F R F' U2 R' F R F'",prep:"F R' F' U2 r U R' U R2 U2 r'",as:'45 44 U2 24'},
 {n:2,f:"F R U R' U' F' f R U R' U' f'",prep:"F U R2 r' U' R' U r U' R' F'",as:'45 44'},
 {n:3,f:"U r' R2 U R' U r U2 r' U M'",prep:"R f2 R2 U2 r U' r' U2 R2 f2 R'",as:'45 44 U2 26'},
 {n:4,f:"U M U' r U2 r' U' R U' R' M'",prep:"R' F2 R2 U2 R' F R U2 R2 F2 R",as:'45 44 U\' 27'},
 {n:5,f:"r' U2 R U R' U r",prep:"r' U' R U' R' U2 r",as:'44 23'},
 {n:6,f:"r U2 R' U' R U' r'",prep:"r U R' U R U2 r'",as:'U 44 25'},
 {n:7,f:"r U R' U R U2 r'",prep:"r U2 R' U' R U' r'",as:'U2 44 U\' 25'},
 {n:8,f:"r' U' R U' R' U2 r",prep:"r' U2 R U R' U r",as:'U\' 44 26'},
 {n:9,f:"R U R' U' R' F R2 U R' U' F'",prep:"F R' F' U' F R F' R' U R",as:'U2 44 U 22'},
 {n:10,f:"R U R' U R' F R F' R U2 R'",prep:"F U R U' f R' f' U R' F'",as:'U\' 44 U 27'},
 {n:11,f:"r U R' U R' F R F' R U2 r'",prep:"r U2 R' F R' F' R U' R U' r'",as:'U2 44 U\' 22'},
 {n:12,f:"U' M' R' U' R U' R' U2 R U' R r'",prep:"F' r' U' F U r F U R U2 R'",as:'44 U2 23'},
 {n:13,f:"F U R U' R2 F' R U R U' R'",prep:"F R U' R' U R U2 R' U' F'",as:'45 U\' 22'},
 {n:14,f:"R' F R U R' F' R F U' F'",prep:"F U F' R' F R U' R' F' R",as:'45 25'},
 {n:15,f:"r' U' r R' U' R U r' U r",prep:"r' U' r U' R' U r' R U r",as:'45 23'},
 {n:16,f:"r U r' R U R' U' r U' r'",prep:"r U r' U R U' r R' U' r'",as:'45 U2 23'},
 {n:17,f:"U2 F R' F' R2 r' U R U' R' U' M'",prep:"r' U' F' U F' r U2 r U' r' F",as:'45 44 U2 25'},
 {n:18,f:"r U R' U R U2 r2 U' R U' R' U2 r",prep:"f U R' F R' F' U' f' R' U2 R",as:'45 44 U 27'},
 {n:19,f:"r' R U R U R' U' M' R' F R F'",prep:"R' F' U2 F2 U R U' R' F' U2 R",as:'45 44 27'},
 {n:20,f:"r U R' U' M2 U R U' R' U' M'",prep:"M U R U R' U' M2 U R U' r'",as:'45 44 U2 22'},
 {n:28,f:"r U R' U' r' R U R U' R'",prep:"R' F R' F2 r U' r' F2 R2",as:'U2 44 U\' 23'},
 {n:29,f:"R U R' U' R U' R' F' U' F R U R'",prep:"F' r' D R' D' r U' F U R",as:'U2 44 U 21'},
 {n:30,f:"F R' F R2 U' R' U' R U R' F2",prep:"r U2 R' U' R2 U' r' F R' F'",as:'U2 44 U 25'},
 {n:31,f:"R' U' F U R U' R' F' R",prep:"R' F R U R' U' F' U R",as:'U 44 U2 25'},
 {n:32,f:"L U F' U' L' U L F L'",prep:"r U' r' U' r f R f' r'",as:'U2 44 U2 24'},
 {n:33,f:"R U R' U' R' F R F'",prep:"F R' F' R U R U' R'",as:'45 U2 24'},
 {n:34,f:"R U R2 U' R' F R U R U' F'",prep:"f2 R2 F' U R U' R' F R2 f2",as:'45 U2 25'},
 {n:35,f:"R U2 R2 F R F' R U2 R'",prep:"R U2 R' F R' F' R2 U2 R'",as:'44 27'},
 {n:36,f:"L' U' L U' L' U L U L F' L' F",prep:"R' F R U R' U' F2 U F R",as:'U 44 U 26'},
 {n:37,f:"F R' F' R U R U' R'",prep:"R U R' U' R' F R F'",as:'U2 44 U\' 24'},
 {n:38,f:"R U R' U R U' R' U' R' F R F'",prep:"r U' r' U' r f R2 f' U' r'",as:'U2 44 U 24'},
 {n:39,f:"L F' L' U' L U F U' L'",prep:"r f R' f' r' U r U r'",as:'45 U 26'},
 {n:40,f:"R' F R U R' U' F' U R",prep:"R' U' F U R U' R' F' R",as:'45 U\' 24'},
 {n:41,f:"R U R' U R U2 R' F R U R' U' F'",prep:"F R2 D R' U R D' R2 U' F'",as:'U2 44 U\' 27'},
 {n:42,f:"R' U' R U' R' U2 R F R U R' U' F'",prep:"f' U2 R' U r' F' R F2 r f",as:'U\' 44 U2 22'},
 {n:43,f:"F' U' L' U L F",prep:"F' r' F' r U F",as:'U 44 U2 26'},
 {n:46,f:"R' U' R' F R F' U R",prep:"R' U' F R' F' R U R",as:'U 45 U\' 27'},
 {n:47,f:"F' L' U' L U L' U' L U F",prep:"F' U' r' F r U' r' F r F",as:'U 44 U2 27'},
 {n:48,f:"F R U R' U' R U R' U' F'",prep:"F U R U' R' U R U' R' F'",as:'U2 44 21'},
 {n:49,f:"r U' r2 U r2 U r2 U' r",prep:"r' U r2 U' r2 U' r2 U r'",as:'U 44 U\' 26'},
 {n:50,f:"r' U r2 U' r2 U' r2 U r'",prep:"r U' r2 U r2 U r2 U' r",as:'44 U 23'},
 {n:51,f:"F U R U' R' U R U' R' F'",prep:"F R U R' U' R U R' U' F'",as:'45 21'},
 {n:52,f:"R U R' U R U' B U' B' R'",prep:"R' F' U' F U' R U R' U R",as:'U\' 45 U\' 26'},
 {n:53,f:"r' U' R U' R' U R U' R' U2 r",prep:"F R' F R F2 U2 r U' r' F",as:'44 24'},
 {n:54,f:"r U R' U R U' R' U R U2 r'",prep:"f' U f' r' U2 f2 r' f U f'",as:'U 44 22'},
 {n:55,f:"R' F R U R U' R2 F' R2 U' R' U R U R'",prep:"r' U r F' r' U2 F U F' r F",as:'45 22'},
 {n:56,f:"r U r' U R U' R' U R U' R' r U' r'",prep:"R' f R U R' f' R2 f U' f' R'",as:'45 24'},
 {n:57,f:"R U R' U' M' U R U' r'",prep:"r U R' U' M U R U' R'",as:'45 U\' 23'}];
const HOLD='Cầm khối đã giải: vàng ở trên, xanh lá ở trước. ';
const OLL_NAME={45:'Ngang',44:'Chữ L',27:'Sune',26:'Antisune',21:'H',22:'Pi',23:'Headlights',24:'Chameleon',25:'Bowtie'};
const OLL_EDGE=[45,44];
function ollShape(s){
  const e=[1,3,5,7].map(i=>s.some(t=>t.p.join()===RING[i].join()&&t.n[1]===1&&t.c==='Y')),n=e.filter(Boolean).length;
  return n===4?'cross':n===0?'dot':e[0]===e[2]?'line':'l';
}
const ollCase=c=>{
  // T-perm is left over on purpose: after OLL a real cube still needs PLL
  const setup=inv(c.f+' '+C4),s=apply(solved(),setup),shape=ollShape(s),edge=OLL_EDGE.includes(c.n);
  const corners=s.filter(t=>t.n[1]===1&&t.c==='Y'&&t.p[0]&&t.p[2]).length;
  const look={dot:'chỉ có chấm giữa',l:'chữ L',line:'đường ngang',cross:'dấu cộng'}[shape];
  const out={prep:[c.prep,HOLD+'Đây là cách ngắn nhất để ra đúng hình vàng này.'],name:c.as?'OLL '+c.n:OLL_NAME[c.n]+' (OLL '+c.n+')',setup,look:edge?'edges':'oll',
    group:edge?0:!c.as?1:{dot:2,l:3,line:4}[shape],
    segs:[[c.f,edge?`Chỉ nhìn 4 cạnh: ${look} → làm công thức này để ra dấu cộng vàng. Trong ví dụ này các góc cũng vàng luôn; bình thường còn phải làm tiếp phần góc.`:`Hình các cạnh vàng: ${look}. Số góc vàng ở mặt trên: ${corners}.`]]};
  if(c.as){
    const parts=c.as.split(' ');out.as=parts.map(k=>OLL_NAME[k]||k).join(' · ');
    out.alt=parts.map(k=>{const p=OLL.find(x=>x.n===+k);
      return p?[p.f,OLL_NAME[k]+(OLL_EDGE.includes(p.n)?': công thức cho các cạnh vàng.':': làm vàng các góc còn lại.')]:[k,'Xoay U để hình nằm đúng hướng.']});
  }
  return out;
};
/* All 41 F2L cases for the front-right slot. as: the same case solved with the four basic inserts (cases 1-4) and U moves; no "as" = fundamental. */
const F2L=[{n:1,f:"U R U' R'",prep:"R U R' U'"},
 {n:2,f:"U' F' U F",prep:"R' F R F'"},
 {n:3,f:"F' U' F",prep:"F' U F"},
 {n:4,f:"R U R'",prep:"R U' R'"},
 {n:5,f:"U' R U R' U2 R U' R'",prep:"F2 U' r' F r F2",as:"U' 4 U 1"},
 {n:6,f:"U' r U' R' U R U r'",prep:"R2 U f R' f' R2",as:"U 3 U' 2"},
 {n:7,f:"U' R U2 R' U2 R U' R'",prep:"R U' f R2 f' U' R'",as:"4 1 1"},
 {n:8,f:"r' U2 R2 U R2 U r",prep:"r' U' R2 U' R2 U2 r",as:"3 2 2"},
 {n:9,f:"U' R U' R' U F' U' F",prep:"R2 f R f' U' R2",as:"U 3 U' 3"},
 {n:10,f:"U' R U R' U R U R'",prep:"F2 r' F' r U F2",as:"U 1 U' 4"},
 {n:11,f:"U' R U2 R' U F' U' F",prep:"F' U2 r' F2 r U' F",as:"2 U2 1 3"},
 {n:12,f:"R U' R' U R U' R' U2 R U' R'",prep:"R' U' R2 U' R2 U2 R",as:"1 U2 2 4"},
 {n:13,f:"U F' U F U' F' U' F",prep:"F' U F U F' U' F U'",as:"U2 2 U' 3"},
 {n:14,f:"U' R U' R' U R U R'",prep:"R U' R' U' R U R' U",as:"U2 1 U 4"},
 {n:15,f:"F' U F U2 R U R'",prep:"R U' R' U2 F' U' F",as:"U 2 U2 4"},
 {n:16,f:"R U' R' U2 F' U' F",prep:"F' U F U2 R U R'",as:"U' 1 U2 3"},
 {n:17,f:"R U2 R' U' R U R'",prep:"R U' R' U R U2 R'",as:"3 1 1"},
 {n:18,f:"F' U2 F U F' U' F",prep:"F' U F U' F' U2 F",as:"4 2 2"},
 {n:19,f:"U R U2 R' U R U' R'",prep:"F R' F' R2 U2 R' U'",as:"2 2 4"},
 {n:20,f:"U' F' U2 F U' F' U F",prep:"F2 r U r' U F U",as:"1 1 3"},
 {n:21,f:"R U' R' U2 R U R'",prep:"R f R2 f' R'",as:"U2 3 4"},
 {n:22,f:"r U' r' U2 r U r'",prep:"F' r' F2 r F",as:"U2 3 2"},
 {n:23,f:"U2 R2 U2 R' U' R U' R2",prep:"R2 U R' U R U2 R2 U2",as:"4 U 2 4"},
 {n:24,f:"F U R U' R' F' R U' R'",prep:"F' U2 r U' r' F U F",as:"3 U' 1 3"},
 {n:25,f:"U' F' U F U R U' R'",prep:"R' U2 f' U f U2 R",as:"2 1"},
 {n:26,f:"U R U' R' U' F' U F",prep:"R' U2 f' U' f U2 R",as:"1 2"},
 {n:27,f:"R U' R' U R U' R'",prep:"F R' F' R2 U R'",as:"3 U 1"},
 {n:28,f:"F' U F U' F' U F",prep:"F' U2 F R U2 R'",as:"4 U' 2"},
 {n:29,f:"F' U' F U F' U' F",prep:"F' U F R U R' U2",as:"3 U 3"},
 {n:30,f:"R U R' U' R U R'",prep:"R U' R' U R U' R'",as:"4 U' 4"},
 {n:31,f:"U' R' F R F' R U' R'",prep:"F' U2 F R U R'",as:"U 2 U2 1"},
 {n:32,f:"R2 U R2 U R2 U2 R2",prep:"R2 U2 R2 U' R2 U' R2",as:"1 1 1"},
 {n:33,f:"U' R U' R' U2 R U' R'",prep:"R U2 f R2 f' R' U2",as:"U2 1 U 1"},
 {n:34,f:"U R U R' U2 R U R'",prep:"r F' r' U' r F r'",as:"U 4 U2 4"},
 {n:35,f:"U' R U R' U F' U' F",prep:"F' U F U' R U' R' U",as:"U2 4 2"},
 {n:36,f:"U F' U' F U' R U R'",prep:"R U' R' U F' U F U'",as:"U2 3 1"},
 {n:37,f:"R2 U2 F R2 F' U2 R' U R'",prep:"R U' R U2 F R2 F' U2 R2",as:"1 3 2 2"},
 {n:38,f:"R U' R' U' R U R' U2 R U' R'",prep:"R U2 R U R' U R U2 R2",as:"1 U' 4 U 1"},
 {n:39,f:"R U' R' U R U2 R' U R U' R'",prep:"R2 U2 R' U' R U' R' U2 R'",as:"2 U 3 U' 2"},
 {n:40,f:"r U' r' U2 r U r' R U R'",prep:"R2 f R f' U' R' U R'",as:"2 U2 3 4"},
 {n:41,f:"R U' R' r U' r' U2 r U r'",prep:"R U' R U f R' f' R2",as:"1 U2 3 2"}];
const F2L_NAME={1:'Cặp liền · R',2:'Cặp liền · F',3:'Cặp rời · F',4:'Cặp rời · R'};
const inPair=t=>t.h[0]===1&&t.h[2]===1&&t.h[1]<1; // the green/orange corner and edge
const f2lCase=c=>{
  // Sune and T-perm are left over on purpose: after F2L a real cube still needs OLL and PLL
  const setup=inv([c.f,C3,C4].join(' ')),s=apply(solved(),setup),own=s.filter(inPair);
  const dir=t=>t.n[1]>0?'lên trên':t.n[1]<0?'xuống dưới':t.n[2]>0?'ra trước':t.n[2]<0?'ra sau':t.n[0]>0?'sang phải':'sang trái';
  const white=own.find(t=>t.c==='W'),green=own.find(t=>t.h[1]===0&&t.c==='G'),[x,ey,z]=green.p,cornerUp=white.p[1]===1,edgeUp=ey===1;
  const note=`Góc ${cornerUp?'ở tầng trên, ngay trên khe':'đang nằm trong khe'}, trắng quay ${dir(white)}. Cạnh ${edgeUp?'ở tầng trên, phía '+(z>0?'trước':z<0?'sau':x>0?'phải':'trái'):'đang nằm trong khe'}, xanh lá quay ${dir(green)}.`;
  const out={prep:[c.prep,HOLD+'Đây là cách ngắn nhất để đưa cặp xanh lá–cam ra đúng thế này.'],name:c.as?'F2L '+c.n:F2L_NAME[c.n]+' (F2L '+c.n+')',setup,look:'f2l',group:!c.as?0:cornerUp?(edgeUp?1:2):edgeUp?3:4,segs:[[c.f,note]]};
  if(c.as){
    const parts=c.as.split(' ');out.as=parts.map(k=>F2L_NAME[k]||k).join(' + ');
    out.alt=parts.map((k,i)=>{const p=F2L.find(x=>x.n===+k);
      return p?[p.f,F2L_NAME[k]+(i===parts.length-1?': đưa cặp vào đúng khe.':': chưa xong ngay, chỉ để đổi thế góc và cạnh.')]:[k,'Xoay U để tình huống cơ bản nằm đúng hướng.']});
  }
  return out;
};
const pllCase=c=>{
  const setup=inv(c.f),s=apply(solved(),setup),effect=pllEffect(s);
  const out={name:c.n+'-perm',group:c.as?1:0,setup,effect,segs:[[c.f,effect[0].toUpperCase()+effect.slice(1)+'. '+pllLook(s)]]};
  if(c.prep){
    const parts=c.prep.split(' '),name=parts.find(k=>!/^U['2]?$/.test(k)),core=PLL.find(p=>p.n===name).f.replace(/ U['2]?$/,'');
    const extra=parts[0]!==name?` (xoay ${parts[0]} trước)`:parts.length>1?` (xoay thêm ${parts[1]} ở cuối)`:'';
    out.prep=[parts.map(k=>k===name?core:k).join(' '),HOLD+(name===c.n?`${c.n}-perm tự đảo ngược chính nó, nên làm một lần${extra} là ra đúng tình huống này.`:`${name}-perm là chiều ngược lại của ${c.n}-perm, nên làm nó${extra} là ra đúng tình huống này.`)];
  }
  if(c.as){
    out.as=c.as.split(' ').map(k=>/^U['2]?$/.test(k)?k:k+'-perm').join(' · ');
    let first=true;out.alt=c.as.split(' ').map((k,i,all)=>{const p=PLL.find(x=>x.n===k);if(p){const note=first?k+'-perm: đưa các góc về đúng chỗ.':k+'-perm: đưa các cạnh về đúng chỗ.';first=false;return[p.f,note]}return[k,i===all.length-1?'Xoay U cho khớp màu.':'Xoay U để tình huống cơ bản nằm đúng hướng.']});
  }
  return out;
};
const CFOP=[
{id:'c1',num:1,tab:'Cross',title:'CFOP 1 · Cross (dấu cộng trắng)',goal:'Làm dấu cộng trắng thẳng ở mặt dưới. Kết quả giống Bước 1 của cách cơ bản, nhưng không qua “bông hoa”.',
 how:['Tìm 4 cạnh trắng và nghĩ trước đường đi của chúng.','Đưa từng cạnh thẳng xuống đáy, màu bên hông trùng với tâm mặt bên.','Giữ mặt trắng ở dưới, để sang bước F2L không phải lật khối.'],
 Y:'',mask:1,cases:[
 {name:'Ví dụ: 4 nước',setup:inv([C1,...C2,C3,C4].join(' ')),segs:[[C1,"Bốn nước là xong dấu cộng trắng ở đáy. Mỗi khối một khác, nên phần này tự nhìn mà tìm, không có công thức cố định."]]}],
 tip:'Mới tập thì cứ làm chậm và nghĩ trước 1–2 cạnh. Mọi dấu cộng đều làm được trong nhiều nhất 8 nước.'},
{id:'c2',ready:'Cặp xanh lá–cam trên khối của bạn phải nằm giống khối 3D (không cần để ý ô xám).',back:'Hai tầng dưới của bạn phải hoàn chỉnh lại; tầng trên lộn xộn là bình thường. Tập tiếp được luôn từ bước chuẩn bị, không cần giải lại cả khối.',num:2,tab:'F2L',title:'CFOP 2 · F2L (hai tầng dưới)',goal:'Ghép từng góc trắng với cạnh của nó rồi đưa cả cặp vào khe. Gộp Bước 2 và Bước 3 của cách cơ bản.',
 how:['Tìm một góc trắng và cạnh có cùng hai màu còn lại.','Đưa cả hai lên tầng trên rồi ghép thành một cặp.','Đưa cặp đó vào đúng khe. Lặp lại cho đủ 4 khe.'],
 Y:'',mask:3,cases:[...F2L.map(f2lCase),
 {name:'Ví dụ: đủ 4 cặp',look:'f2l',group:5,setup:inv([...C2,C3,C4].join(' ')),segs:[[C2[0],"Cặp 1: ghép góc với cạnh rồi đưa vào khe trước-phải."],[C2[1],"Cặp 2: khe trước-trái."],[C2[2],"Cặp 3: khe sau-phải."],[C2[3],"Cặp 4: khe sau-trái. Hai tầng dưới đã xong."]]}],
 groups:[{name:'Cơ bản',text:'Nên học trước. 4 công thức này cộng với xoay U là giải được cả 41 trường hợp.'},
  {name:'Nâng cao · Góc và cạnh đều ở tầng trên',text:'Mỗi hình thay được bằng các công thức cơ bản (dòng màu cam).'},
  {name:'Nâng cao · Góc ở trên, cạnh trong khe',text:'Cạnh đã nằm trong khe nhưng góc còn ở tầng trên.'},
  {name:'Nâng cao · Góc trong khe, cạnh ở trên',text:'Góc đã nằm trong khe nhưng cạnh còn ở tầng trên.'},
  {name:'Nâng cao · Cả hai trong khe',text:'Đúng khe nhưng sai hướng: phải lấy ra rồi đưa vào lại.'},
  {name:'Luyện tập',text:'Bốn cặp liên tiếp, từ dấu cộng trắng đến hết hai tầng dưới.'}],
 tip:'Ảnh vẽ khe trước-phải: các mảnh có màu ở tầng trên và trong khe đó là cặp cần ghép. Cạnh nằm phía sau chỉ thấy một màu, màu kia ở mặt khuất. Với khe khác, xoay cả khối (y) để khe đó về trước-phải: màu sẽ khác nhưng công thức vẫn vậy.'},
{id:'c3',ready:'Các ô vàng trên khối của bạn phải giống khối 3D (không cần để ý ô xám).',back:'Mặt trên phải vàng hết; màu bên hông chưa khớp là bình thường. Tập tiếp được luôn từ bước chuẩn bị, không cần giải lại cả khối.',num:3,tab:'OLL',title:'CFOP 3 · OLL (vàng cả mặt trên)',goal:'Làm vàng cả mặt trên. Thay cho Bước 4 và Bước 7 của cách cơ bản.',
 how:['Chỉ nhìn các ô vàng ở tầng trên để nhận ra hình.','Xoay U cho hình nằm đúng hướng.','Làm công thức của hình đó. Các mảnh chưa cần đúng chỗ.'],
 Y:'',mask:4,cases:OLL.map(ollCase),
 groups:[{name:'Cơ bản · Dấu cộng vàng',text:'Bước một: chỉ nhìn 4 cạnh, góc thế nào cũng được. Chỉ có chấm thì làm Ngang trước, rồi Chữ L.'},
  {name:'Cơ bản · Góc vàng',text:'Bước hai: đã có dấu cộng vàng, làm vàng nốt các góc.'},
  {name:'Nâng cao · Chỉ có chấm',text:'Mỗi hình dưới đây thay được bằng các công thức cơ bản (dòng màu cam).'},
  {name:'Nâng cao · Chữ L',text:'Thay được bằng Chữ L, rồi một công thức góc nếu cần.'},
  {name:'Nâng cao · Đường ngang',text:'Thay được bằng Ngang, rồi một công thức góc nếu cần.'}],
 tip:'Ảnh là tầng trên nhìn từ trên xuống, cạnh dưới của ảnh là mặt trước. Vạch vàng bên ngoài là ô vàng đang quay sang bên. 9 công thức cơ bản đủ cho cả 57 trường hợp.'},
{id:'c4',ready:'Khối của bạn phải giống khối 3D.',back:'Khối của bạn phải trở về đã giải. Bấm “Xem lại” để tập thêm lần nữa.',num:4,last:true,tab:'PLL',title:'CFOP 4 · PLL (xếp đúng tầng trên)',goal:'Đưa các mảnh tầng trên về đúng chỗ, giữ nguyên mặt vàng. Thay cho Bước 5 và Bước 6 của cách cơ bản.',
 how:['Mặt trên đã vàng hết. Nhìn màu bên hông của tầng trên để biết mảnh nào cần đổi chỗ.','Xoay U hoặc cả khối cho đúng hướng rồi làm công thức.','Xoay U lần cuối nếu tầng trên còn lệch.'],
 Y:'',mask:0,cases:PLL.map(pllCase),
 groups:[{name:'Cơ bản',text:'Nên học trước. Chỉ với 6 công thức này là giải được mọi trường hợp PLL: T và Y cho góc; Ua, Ub, H, Z cho cạnh.'},
  {name:'Nâng cao',text:'Có thể thay bằng 2 công thức cơ bản và vài nước U (dòng màu cam). Học thêm để giải nhanh hơn.'}],
 tip:'Ảnh là tầng trên nhìn từ trên xuống, cạnh dưới của ảnh là mặt trước. Mũi tên cho biết mỗi mảnh cần đi tới đâu: đen là góc, xanh dương là cạnh.'}
];
const MINE={id:'m',tab:'Khối của bạn',title:'Khối của bạn',goal:'Tô màu từng ô cho giống khối Rubik bạn đang cầm, rồi xoay khối ảo theo các bước để làm theo dễ hơn.',
 how:['Chọn màu ở bảng bên dưới, rồi bấm vào ô trên sơ đồ để tô.','Bấm “Kiểm tra khối” để biết khối tô có hợp lệ không.','Dùng các nút dưới khối 3D (có cả Sexy, Sexy trái, Sexy dưới, y, z2) để xoay theo. “Hoàn tác” lùi nước vừa xoay.'],free:true,Y:'',mask:0,cases:[],tip:''};
/* Notation and "Khối của bạn" are shared, so they appear under every method */
const METHODS=[{id:'beginner',name:'Cách cơ bản',sub:'Beginner · 7 bước',steps:BEGINNER},{id:'cfop',name:'CFOP',sub:'Nâng cao · 4 bước',steps:CFOP}];
/* 2x2, a first sample: corners only, solved with formulas the 3x3 beginner method already teaches */
const NOTATION2={...NOTATION,id:'2n',
 how:['Chọn một ký hiệu rồi bấm Phát để xem mặt đó xoay thế nào.','Khối 2x2 chỉ có 8 góc, không có cạnh và ô giữa. Mỗi lần xoay một mặt là xoay nửa khối.','Cách giải 2x2 chỉ xoay từng mặt, và dùng lại ba trigger của khối 3x3: Sexy (R U R\' U\'), Sexy trái (F\' U\' F U) và Sexy dưới (R\' D\' R D).'],
 cases:NOTATION.cases.filter(c=>/^([UDLRFB]['2]?|Sexy.*)$/.test(c.name)).map(c=>c.segs[0][0]==='SexyD'?{...c,segs:[['SexyD',"R' D' R D — bốn nước liền một nhịp. Dùng ở Bước 3."]]}:c)};
const TWO=[
{id:'2-1',num:1,tab:'Tầng trắng',title:'2x2 · Bước 1 · Tầng trắng',goal:'Đưa 4 góc trắng xuống tầng dưới, hai góc cạnh nhau phải trùng màu bên hông.',
 how:['Khối 2x2 không có ô giữa, nên hãy chọn một góc trắng bất kỳ làm mốc. Cầm khối sao cho góc đó nằm ở tầng dưới, màu trắng quay xuống.','Tìm góc trắng nằm cạnh nó: hai góc phải có chung một màu bên hông. Xoay D để đưa chỗ trống tới trước-phải, rồi xoay U để góc cần đưa vào nằm ngay trên chỗ trống.','Nhìn màu trắng của góc: quay sang phải → 1 lần Sexy; quay ra trước → 1 lần Sexy trái; quay lên trên → 3 lần Sexy.','Lặp lại cho đủ 4 góc.'],
 Y:Y13,mask:2,cases:[
 {name:'Trắng quay sang phải',segs:[["Sexy","Góc trắng–xanh lá–cam ở ngay trên chỗ trống trước-phải, màu trắng quay sang phải → 1 lần Sexy."]]},
 {name:'Trắng quay ra trước',segs:[["SexyT","Màu trắng quay ra trước → 1 lần Sexy trái."]]},
 {name:'Trắng quay lên trên',segs:[["Sexy","Màu trắng quay lên trên → 3 lần Sexy. Lần 1."],["Sexy","Lần 2."],["Sexy","Lần 3 — góc vào chỗ."]]},
 {name:'Góc đúng chỗ nhưng xoay sai',segs:[["Sexy","Góc đã nằm ở trước-phải nhưng màu trắng chưa quay xuống → lặp Sexy. Lần 1 đẩy góc lên tầng trên."],["Sexy","Lần 2 đưa góc xuống lại, giờ màu trắng đã quay xuống."]]},
 {name:'Đủ trắng nhưng lệch màu bên hông',segs:[["Sexy","Mặt dưới đã trắng hết, nhưng hai góc dưới ở mặt trước bị đổi chỗ nên màu bên hông không khớp. Làm Sexy để đẩy góc trước-phải lên tầng trên."],["D","Xoay D để đưa chỗ đúng của góc đó tới trước-phải, ngay dưới nó."],["SexyT","Màu trắng quay ra trước → 1 lần Sexy trái. Góc này vào đúng chỗ và đẩy góc kia lên tầng trên."],["D'","Xoay D' để đưa chỗ của góc còn lại về trước-phải."],["Sexy","Màu trắng quay sang phải → 1 lần Sexy. Cả tầng đã khớp màu."]]},
 {name:'Ví dụ: đủ cả tầng',segs:[["Sexy","Mới có 1 góc làm mốc, ở dưới, phía sau bên phải. Góc cạnh nó đang ở ngay trên chỗ trống trước-phải, trắng quay sang phải → 1 lần Sexy."],["D U2","Xoay D để đưa chỗ trống tiếp theo tới trước-phải, rồi xoay U2 để góc hợp màu nằm ngay trên nó."],["SexyT","Màu trắng quay ra trước → 1 lần Sexy trái."],["D U2","Đưa chỗ trống cuối cùng tới trước-phải, rồi xoay U2 để góc trắng cuối nằm ngay trên nó."],["Sexy Sexy Sexy","Màu trắng quay lên trên → 3 lần Sexy. Xong tầng trắng!"]]}],
 tip:'Góc trắng nằm sai chỗ ở tầng dưới: đưa nó tới trước-phải rồi làm Sexy một lần để đẩy nó lên tầng trên, sau đó giải như bình thường. Xong bước này không cần xoay thêm U hay U\' ở cuối, vì tầng trên chưa cần khớp.'},
{id:'2-2',num:2,tab:'Góc đúng chỗ',title:'2x2 · Bước 2 · Đặt góc vàng đúng chỗ',goal:'Đưa 4 góc vàng về đúng vị trí. Chưa cần vàng quay lên — chỉ cần đúng chỗ.',
 how:['“Góc đúng chỗ” = hai màu không phải vàng của nó giống hai màu bên hông của góc trắng ngay dưới nó (góc có thể đang bị xoay lệch, không sao).','Xoay U cho tới khi có đúng 1 góc đúng chỗ. Nếu cả 4 góc đúng chỗ thì xong bước này.','Góc đó ở trên-trước-phải → làm: U · R · U\' · L\' · U · R\' · U\' · L. Chưa xong thì làm thêm 1 lần.','Góc đó ở vị trí khác → xoay U đưa nó tới trên-trước-phải, làm công thức 1 hoặc 2 lần, rồi xoay U ngược lại.','Xoay U kiểu nào cũng không có đúng 1 góc → làm công thức 1 lần từ đâu cũng được, rồi tìm lại.'],
 Y:inv(twistSeq([2,4,0,0])),mask:0,cases:[
 {name:'1 góc đúng chỗ · làm 1 lần',segs:[[NK,"Chỉ góc trên-trước-phải đúng chỗ. Giữ nó ở đó, làm công thức: góc này đứng yên, 3 góc kia xoay vòng."]]},
 {name:'1 góc đúng chỗ · làm 2 lần',segs:[[NK,"Chỉ góc trên-trước-phải đúng chỗ → làm công thức."],[NK,"3 góc kia xoay vòng nhưng chưa tới chỗ → làm thêm 1 lần, giữ nguyên cách cầm."]]},
 {name:'Phải xoay U trước',segs:[["U","Đang có 2 góc đúng chỗ. Xoay U: giờ chỉ còn góc trên-trước-phải đúng chỗ."],[NK,"Làm công thức — cả 4 góc đúng chỗ."]]},
 {name:'Góc đúng chỗ ở vị trí khác',segs:[["U","Chỉ góc sau-phải đúng chỗ. Xoay U để đưa nó tới trên-trước-phải. Màu tạm lệch, lát nữa sẽ xoay lại."],[NK,"Làm công thức."],["U'","Xoay U' trở lại — 4 góc đúng chỗ."]]},
 {name:'Không lúc nào có đúng 1 góc',segs:[[NK,"Xoay U thử cả 4 hướng: lúc thì 2 góc chéo nhau đúng chỗ, lúc thì không góc nào → làm công thức 1 lần từ đâu cũng được."],["U'","Xoay U để tìm lại: giờ chỉ góc trên-trước-phải đúng chỗ."],[NK,"Làm công thức — cả 4 góc đúng chỗ."]]}],
 tip:'Xoay U hay U\' ở cuối chỉ để dễ thấy 4 góc đã đúng chỗ. Bỏ qua cũng được, vì Bước 3 luôn kết thúc bằng xoay U cho khớp màu. Công thức này giống Bước 6 của khối 3x3. Cách nhớ: U – phải lên – U ngược – trái lên – U – phải xuống – U ngược – trái xuống.'},
{id:'2-3',num:3,last:true,tab:'Xoay góc vàng',title:'2x2 · Bước 3 · Xoay góc vàng (bước cuối)',goal:'Các góc đã đúng chỗ, giờ xoay chúng cho ô vàng quay lên — chỉ bằng Sexy dưới và U. Xong là giải được cả khối.',
 how:['Giữ vàng ở trên. Nhìn góc trên-trước-phải: ô vàng chưa quay lên thì lặp Sexy dưới (R\' D\' R D) cho tới khi quay lên (2 hoặc 4 lần).','Chỉ xoay mặt trên U để đưa góc tiếp theo vào chỗ đó, không đổi cách cầm. Lặp lại cho đủ 4 góc.','Giữa chừng tầng dưới trông như bị phá — xong góc cuối là tự về. Luôn làm trọn cả 4 nước của Sexy dưới, đừng dừng giữa chừng.','Xoay U lần cuối cho khớp màu.'],
 Y:'',mask:0,cases:BEGINNER[6].cases.map(c=>({...c,segs:buildTwist(twistCounts(c.setup),'Tầng dưới','nó')})),
 tip:'Bước này giống hệt Bước 7 của khối 3x3. Các tình huống chỉ là ví dụ, cách làm luôn giống nhau.'}
];
/* Cube types in the title's dropdown. To add one, add it here (sizes other than 2 and 3 also need their own 3D layout) */
const CUBES=[
 {name:'3x3',size:3,methods:METHODS,notation:NOTATION,mine:MINE,hold:'Cầm khối: <strong>vàng ở trên, trắng ở dưới, xanh lá hướng về phía bạn</strong>. Kéo trên khối để xoay xem các mặt.'},
 {name:'2x2',size:2,methods:[{id:'two',name:'Cách cơ bản',sub:'Bản mẫu · 3 bước',steps:TWO}],notation:NOTATION2,hold:'Cầm khối: <strong>vàng ở trên, trắng ở dưới</strong>. Kéo trên khối để xoay xem các mặt.'}];
const cubeSteps=c=>[c.notation,...c.methods.flatMap(m=>m.steps),c.mine].filter(Boolean);
const STEPS=CUBES.flatMap(cubeSteps);

/* ---------- Case pictures: the top layer seen from above (front at the bottom), side colours as strips, arrows show where pieces go ---------- */
function cubePicture(s){
  const f=v=>+v.toFixed(3),pt=a=>f(a[0])+','+f(a[1]);
  const box=(x,y,w,h,r,c)=>`<rect x="${f(x-w/2)}" y="${f(y-h/2)}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  let o=box(0,0,3.1,3.1,.14,'#101113');
  for(const t of s){
    if(t.p[1]!==1)continue;
    const [x,,z]=t.p,[nx,ny,nz]=t.n;
    o+=ny?box(x,z,.92,.92,.1,PAL[t.c]):box(x+nx*.76,z+nz*.76,nx?.28:.86,nz?.28:.86,.07,PAL[t.c]);
  }
  const m=topMap(s),W=.085,HL=.42,HW=.25,arrows=[];
  m.forEach((to,i)=>{if(to===i||m[to]===i&&to<i)return;
    const a=[RING[i][0],RING[i][2]],b=[RING[to][0],RING[to][2]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),e=[(b[0]-a[0])/L,(b[1]-a[1])/L];
    const at=(k,w)=>pt([a[0]+e[0]*k-e[1]*w,a[1]+e[1]*k+e[0]*w]),both=m[to]===i,s0=both?-.12:.36,s1=both?L+.12:L+.04;
    const tail=both?[at(s0+HL,W),at(s0+HL,HW),at(s0,0),at(s0+HL,-HW),at(s0+HL,-W)]:[at(s0,W),at(s0,-W)];
    arrows.push([i%2,`<polygon points="${[...tail,at(s1-HL,-W),at(s1-HL,-HW),at(s1,0),at(s1-HL,HW),at(s1-HL,W)].join(' ')}" fill="${i%2?'#0a3fd0':'#17191d'}" stroke="#fff" stroke-width=".07" stroke-linejoin="round" paint-order="stroke"/>`]);
  });
  return `<svg viewBox="-1.95 -1.95 3.9 3.9" aria-hidden="true">${o}${arrows.sort((p,q)=>p[0]-q[0]).map(x=>x[1]).join('')}</svg>`;
}
/* OLL: only yellow matters. edgesOnly marks the corners as "any" */
function ollPicture(s,edgesOnly){
  const box=(x,y,w,h,r,c)=>`<rect x="${+(x-w/2).toFixed(3)}" y="${+(y-h/2).toFixed(3)}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  let o=box(0,0,3.1,3.1,.14,'#101113');
  for(const t of s){
    if(t.p[1]!==1)continue;
    const [x,,z]=t.p,[nx,ny,nz]=t.n,any=edgesOnly&&x&&z,on=t.c==='Y';
    if(ny)o+=box(x,z,.92,.92,.1,on&&!any?PAL.Y:GREY)+(any?`<text x="${x}" y="${z+.2}" text-anchor="middle" font-size=".58" font-weight="700" fill="#c3c8d0">?</text>`:'');
    else if(on&&!any)o+=box(x+nx*.76,z+nz*.76,nx?.28:.86,nz?.28:.86,.07,PAL.Y);
  }
  return `<svg viewBox="-1.95 -1.95 3.9 3.9" aria-hidden="true">${o}</svg>`;
}
/* F2L: drawn like the 3D cube (same sticker shape and light) but seen from higher up, so the back of the top layer is easy to read. Top-layer pieces that are not part of the pair are grey. */
const F2L_VIEW={x:0.68,y:-0.7};
function f2lPicture(s){
  const spin=([x,y,z],w=F2L_VIEW)=>{const sy=Math.sin(w.y),cy=Math.cos(w.y),sx=Math.sin(w.x),cx=Math.cos(w.x),a=x*cy+z*sy,b=z*cy-x*sy;return[a,y*cx-b*sx,y*sx+b*cx]};
  const at=v=>{const[x,y,z]=spin(v),k=11.5/(11.5-z);return(x*k).toFixed(3)+' '+(-y*k).toFixed(3)};
  // a square on the face with axis k, centre p, half size h, corner radius r
  const tile=(p,k,h,r)=>{
    const q=(u,v)=>at(k===0?[p[0],p[1]+u,p[2]+v]:k===1?[p[0]+u,p[1],p[2]+v]:[p[0]+u,p[1]+v,p[2]]),i=h-r;
    return `M${q(-i,-h)}L${q(i,-h)}Q${q(h,-h)} ${q(h,-i)}L${q(h,i)}Q${q(h,h)} ${q(i,h)}L${q(-i,h)}Q${q(-h,h)} ${q(-h,i)}L${q(-h,-i)}Q${q(-h,-h)} ${q(-i,-h)}Z`;
  };
  // lit as the 3D cube is in its normal position, so the colours match
  const light=[0,1,2].map(k=>{const n=spin([0,1,2].map(i=>+(i===k)),HOME);return .78+.5*Math.max(0,(n[0]*3+n[1]*6+n[2]*8)/Math.hypot(3,6,8))});
  const lit=(c,k)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*light[k])).toString(16).padStart(2,'0')).join('');
  let o='';
  for(const k of [0,1,2])o+=`<path d="${tile([0,1,2].map(i=>i===k?1.485:0),k,1.485,.03)}" fill="#0b0c0e"/>`;
  for(const t of s){
    const k=t.n.findIndex(v=>v);if(t.n[k]<0)continue;
    const known=t.h[1]<1||!t.h[0]&&!t.h[2];
    o+=`<path d="${tile(t.p.map((v,i)=>i===k?1.49:v),k,.42,.09)}" fill="${lit(known?PAL[t.c]:GREY,k)}"/>`;
  }
  return `<svg viewBox="-2.6 -2.5 5.2 5.3" aria-hidden="true">${o}</svg>`;
}
const picture=c=>{
  const s=apply(solved(),c.setup),k=c.look||'';
  return k==='f2l'?f2lPicture(s):k?ollPicture(s,k==='edges'):cubePicture(s);
};
const card=(c,i)=>`<button data-i="${i}" class="card">${picture(c)}<b>${esc(c.name)}</b><span>${splitTriggers(c.segs[0][0],c.look==='f2l').map(g=>g.name?`<em class="tg" style="--c:${g.c}" title="${g.name}">${esc(g.moves.join(' '))}</em>`:esc(g.moves[0])).join(' ')}</span>${c.as?`<i>= ${esc(c.as)}</i>`:''}</button>`;

/* ---------- One CFOP case, for the review of a solve ---------- */
function caseLesson(name){
  const step=CFOP.find(s=>s.cases.some(c=>c.name===name)),c=step.cases.find(c=>c.name===name),f2l=c.look==='f2l';
  const keys=mv=>splitTriggers(mv,f2l).map(g=>{const own=g.moves.map(m=>`<span class="k">${esc(m)}</span>`).join('');return g.name?`<span class="tgroup" style="--c:${g.c}"><small>${g.name}</small><div>${own}</div></span>`:own}).join('');
  const list=segs=>segs.map(([mv,note])=>`<div class="keys">${keys(mv)}</div><p class="note">${esc(note)}</p>`).join('');
  return `<h3>${esc(c.name)}</h3><div class="pic">${picture(c)}</div>${list(c.segs)}`
    +(c.alt?`<h4>Cách cơ bản: ${esc(c.as)}</h4>${list(c.alt)}`:'')
    +`<p class="sub">${f2l?'Ảnh vẽ cặp xanh lá–cam ở khe trước-phải, vàng ở trên. Cặp của bạn có thể khác màu, nhưng công thức vẫn vậy.':'Ảnh là tầng trên nhìn từ trên xuống, cạnh dưới của ảnh là mặt trước.'}</p>`;
}
