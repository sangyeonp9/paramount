// 새 인물 '하루'. 비스듬한 얼굴, 가는 갈색 선, 햇빛과 그늘 두 톤. 3D도 외부 그림도 쓰지 않는다.
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
let g;const setG=c=>g=c;
const P=d=>typeof d==='string'?new Path2D(d):(()=>{const p=new Path2D();d(p);return p})();
// 여러 점을 부드럽게 잇는다
function sp(pts,close=false,k=.5){const p=new Path2D(),n=pts.length,q=i=>close?pts[(i+n)%n]:pts[clamp(i,0,n-1)];p.moveTo(...pts[0]);for(let i=0;i<(close?n:n-1);i++){const a=q(i-1),b=q(i),c=q(i+1),d=q(i+2),s=k/3;p.bezierCurveTo(b[0]+(c[0]-a[0])*s,b[1]+(c[1]-a[1])*s,c[0]-(d[0]-b[0])*s,c[1]-(d[1]-b[1])*s,c[0],c[1])}if(close)p.closePath();return p}
const curve=(pts,N=30)=>{const o=[],n=pts.length;for(let i=0;i<n-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(n-1,i+2)],m=Math.ceil(N/(n-1));for(let j=0;j<m;j++){const t=j/m,t2=t*t,t3=t2*t;o.push([0,1].map(e=>.5*((2*b[e])+(c[e]-a[e])*t+(2*a[e]-5*b[e]+4*c[e]-d[e])*t2+(3*b[e]-a[e]-3*c[e]+d[e])*t3)))}}o.push(pts[n-1]);return o};
// 펜선: w0→w1→w2 굵기 변화
function ln(pts,w,col,prof=[.15,1,.1]){const c=curve(pts),L=[],R=[];c.forEach((p,i)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(c.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,t=i/(c.length-1),h=w/2*(t<.5?mix(prof[0],prof[1],ease(t*2)):mix(prof[1],prof[2],ease(t*2-1)));L.push([p[0]-dy/l*h,p[1]+dx/l*h]);R.unshift([p[0]+dy/l*h,p[1]-dx/l*h])});g.fillStyle=col;g.beginPath();[...L,...R].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.fill()}
// 머리 가닥: 뿌리 폭 w에서 끝으로 가늘어진다
function lockPath(pts,w,w2=.7){const c=curve(pts,26),L=[],R=[];c.forEach((p,i)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(c.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,t=i/(c.length-1),h=w/2*(t<.35?mix(w2,1,t/.35):Math.pow(1-(t-.35)/.65,.75));L.push([p[0]-dy/l*h,p[1]+dx/l*h]);R.unshift([p[0]+dy/l*h,p[1]-dx/l*h])});const p=new Path2D();[...L,...R].forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath();return p}
const LG=(x0,y0,x1,y1,...s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([o,c])=>q.addColorStop(o,c));return q};
const clip=(p,fn)=>{g.save();g.clip(p);fn();g.restore()};
const LIGHT={
 day:{skin:'#fbdcc0',skinS:'#c9938f',skinD:'#a8727c',hair:'#3d4a5c',hairS:'#222838',hairL:'#8fb0bd',sh:'#fbf5e8',shS:'#a9b4cc',cd:'#e2703a',cdS:'#a5454a',cdL:'#f6a261',pt:'#4c5a72',ptS:'#333d56',line:'#5b2f2b',hline:'#161a26',rim:'#fff3d2',white:'#fdf9f0',whiteS:'#c5cbdc',iris:['#38221f','#8a4d2c','#e2a058'],cheek:'rgba(232,110,90,.34)'},
 dusk:{skin:'#ffcf9f',skinS:'#b87a80',skinD:'#8c5a72',hair:'#4b4560',hairS:'#29253f',hairL:'#e8a273',sh:'#ffe9c6',shS:'#9c8fb0',cd:'#ea7138',cdS:'#8e3c4e',cdL:'#ffb062',pt:'#4a4a68',ptS:'#302f4e',line:'#5a2a30',hline:'#20172a',rim:'#ffe9a8',white:'#fff3dc',whiteS:'#bba9bc',iris:['#33201f','#9a5028','#ffb45a'],cheek:'rgba(236,96,80,.34)'},
 amber:{skin:'#f0a765',skinS:'#7a3f38',skinD:'#4d2631',hair:'#3b2b34',hairS:'#17121c',hairL:'#d98a46',sh:'#f3c78a',shS:'#6b4a4e',cd:'#d4552a',cdS:'#5e2229',cdL:'#ff9a4a',pt:'#3a3038',ptS:'#1e1a24',line:'#3a1518',hline:'#120b0f',rim:'#ffdf9a',white:'#ffe9c8',whiteS:'#a77f74',iris:['#1c100f','#7a3a1c','#ffae4a'],cheek:'rgba(200,60,40,.3)'}};
// ---------- 눈 ----------
function eye(cx,cy,w,h,{open=1,lx=0,ly=0,far=0,iris=1},C){g.save();g.translate(cx,cy);
  const o=open,top=-h*.52*o,L=-w/2,R=w/2;
  if(o<.16){ln([[L,h*.12],[0,h*.30],[R,h*.10]],4.6,C.hline,[.3,1,.45]);ln([[L+4,-h*.36],[0,-h*.2],[R-2,-h*.34]],1.5,C.line);g.restore();return}
  const shape=sp(far?[[L,h*.02],[L+w*.24,top*.92],[w*.12,top],[R-1,top*.38],[R-3,h*.26],[w*.06,h*.46],[L+w*.2,h*.34]]:[[L,h*.10],[L+w*.18,top*.72],[-w*.02,top],[w*.3,top*.82],[R,h*.02],[w*.32,h*.38],[0,h*.48],[L+w*.18,h*.36]],true,.9);
  g.fillStyle=C.white;g.fill(shape);clip(shape,()=>{const iw=w*(far?.36:.31)*iris,ih=h*.50*iris,x=lx*w*.17+(far?-w*.02:w*.03),y=-h*.02+ly*h*.14;
    g.fillStyle=C.iris[0];g.beginPath();g.ellipse(x,y,iw,ih,0,0,TAU);g.fill();g.fillStyle=LG(0,y-ih,0,y+ih,[0,C.iris[0]],[.42,C.iris[1]],[1,C.iris[2]]);g.beginPath();g.ellipse(x,y+ih*.04,iw*.84,ih*.88,0,0,TAU);g.fill();
    g.fillStyle=C.iris[0];g.beginPath();g.ellipse(x,y-ih*.02,iw*.40,ih*.46,0,0,TAU);g.fill();
    g.fillStyle='rgba(60,40,80,.30)';g.fillRect(-w,-h,2*w,h*(1-.36*o));
    g.fillStyle='#fffdf4';g.beginPath();g.ellipse(x+iw*.34,y-ih*.40,iw*.27,ih*.22,-.4,0,TAU);g.fill();g.globalAlpha=.75;g.beginPath();g.ellipse(x-iw*.36,y+ih*.50,iw*.15,ih*.11,0,0,TAU);g.fill();g.globalAlpha=1});
  // 윗속눈썹은 굵고, 아래는 짧게
  far?ln([[L-1,h*.06],[L+w*.22,top*.95],[w*.14,top*1.04],[R+2,top*.30]],5,C.hline,[.35,1,.5]):ln([[L-2,h*.12],[L+w*.18,top*.78],[0,top*1.05],[w*.3,top*.86],[R+1,h*.02]],5.4,C.hline,[.7,1,.35]);
  if(!far){ln([[L+5,-h*.02],[L-4,-h*.02],[L-11,-h*.14]],4,C.hline,[1,.7,.05])}
  ln([[L+w*.26,h*.42],[w*.02,h*.52],[w*.28,h*.42]],1.6,C.line);ln([[L+w*.12,top*1.18],[w*.02,top*1.5],[w*.38,top*1.16]],1.5,C.line);g.restore()}
// ---------- 머리와 얼굴 (원점: 두 눈 사이 높이의 머리 중심, 보는 사람 기준 오른쪽을 향함) ----------
const CONT=[[70,-120],[104,-74],[111,-34],[104,-6],[110,22],[107,52],[95,84],[74,113],[51,126],[28,122],[-8,102],[-42,72],[-60,38]];
function headBack(C,t,wind){const S=(i,a)=>Math.sin(t*2.6-i*.55)*a,K=[];
  for(let i=0;i<17;i++){const u=i/16,h=hash(i*1.7+3),L=mix(118,176,h)*(1-.12*u),x0=mix(-74,-26,u),y0=mix(-104,58,u),dx=-L*mix(.16-.28*u,1.02,wind),dy=L*mix(mix(1.35,.55,u),mix(.02,.40,u),wind)+S(i,5+13*wind)*.6;
    K.push([[[x0+30,y0-6],[x0-26*(1-.5*u),y0+dy*.10],[x0-20+dx*.55,y0+dy*.55+S(i,8*wind)-10*wind],[x0-16+dx,y0+dy+S(i,15*wind+2)]],mix(40,30,h)])}
  g.save();g.lineJoin='round';g.strokeStyle=C.hline;g.lineWidth=4;const Q=K.map(([p,w])=>lockPath(p,w,.9)),sk=sp([[-40,-140],[-100,-108],[-126,-44],[-116,24],[-84,72],[-34,84],[20,40],[20,-100]],true);
  Q.forEach(p=>g.stroke(p));g.stroke(sk);g.fillStyle=C.hairS;Q.forEach(p=>g.fill(p));g.fill(sk);
  K.forEach(([p,w],i)=>{if(i%3!==1){g.fillStyle=C.hair;g.globalAlpha=.8;g.fill(lockPath(p.map(([x,y],k)=>[x,y-w*.14*(1-k/4)]),w*.42,.5));g.globalAlpha=1}if(i%2)ln(p.map(([x,y])=>[x,y+w*.12]),1.6,C.hline,[.1,1,.1])});
  for(const i of[2,7,12]){const p=K[i][0];ln([p[1],[p[2][0],p[2][1]-12],[p[3][0]-26,p[3][1]-20+S(i+3,10)]],1.6,C.hline,[.8,1,.05])}g.restore()}
function face(C,t,f){const {open=1,lx=0,ly=0,mouth='soft',brow=0,iris=1,shade=1,sweat=0}=f;
  const F=sp([...CONT,[-74,-30],[-60,-110],[0,-146]],true,.95);
  g.fillStyle=C.skin;g.fill(F);
  clip(F,()=>{// 햇빛은 오른쪽 위. 얼굴 왼쪽과 앞머리 아래가 그늘
    g.fillStyle=C.skinS;g.fill(sp([[-100,-160],[120,-160],[116,-62],[84,-40],[58,-56],[36,-46],[6,-34],[-22,-10],[-34,24],[-32,56],[-14,86],[16,112],[42,140],[-100,140]],true,.8));
    g.globalAlpha=.5*shade;g.fillStyle=C.skinD;g.fill(sp([[-100,-160],[90,-160],[104,-92],[60,-84],[20,-70],[-30,-40],[-50,10],[-46,60],[-100,80]],true));g.globalAlpha=1;
    g.fillStyle=LG(0,10,0,140,[0,'rgba(255,170,130,0)'],[1,'rgba(255,170,130,.28)']);g.fillRect(-100,0,240,140);
    const ck=(x,y,r)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,C.cheek);q.addColorStop(1,'rgba(230,100,80,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};ck(0,56,34);ck(92,54,24)});
  // 윤곽선: 빛 받는 쪽은 가늘고 턱 아래가 굵다
  ln([[104,-74],[111,-34],[104,-6],[110,22],[107,52],[95,84],[74,113],[51,126]],3.0,C.line,[.4,.8,1]);ln([[51,126],[28,122],[-8,102],[-42,72],[-60,38]],3.4,C.line,[1,.9,.3]);
  // 귀
  const E=sp([[-62,2],[-78,-8],[-88,6],[-84,30],[-72,46],[-60,42]],true);g.lineJoin='round';g.strokeStyle=C.line;g.lineWidth=4;g.stroke(E);g.fillStyle=C.skinS;g.fill(E);ln([[-66,8],[-78,6],[-76,24],[-68,30]],2,C.line);g.fillStyle=C.cd;g.beginPath();g.arc(-71,50,4.4,0,TAU);g.fill();
  eye(6,17,45,36,{open,lx,ly,iris},C);eye(81,14,31,35,{open,lx,ly,far:1,iris},C);
  ln([[-20,-20-brow*7],[4,-31-brow*9],[30,-25-brow*13]],5,C.hairS,[.25,1,.55]);ln([[62,-26-brow*13],[82,-33-brow*9],[99,-22-brow*6]],4.4,C.hairS,[.6,1,.2]);
  // 코: 선 하나와 그늘 하나
  g.fillStyle=C.skinS;g.fill(sp([[60,40],[73,56],[62,63],[54,58]],true));ln([[64,34],[73,54],[64,61]],2.2,C.line,[.05,.9,.7]);g.fillStyle='rgba(255,250,230,.8)';g.beginPath();g.ellipse(70,45,1.9,4.6,.35,0,TAU);g.fill();
  g.save();g.translate(57,89);
  if(mouth==='soft'){ln([[-14,-1],[0,3],[15,-2]],2.8,C.line,[.6,1,.5]);ln([[-17,-4],[-15,-1],[-14,1]],2,C.line);ln([[-5,12],[1,14],[7,12]],1.7,C.skinD)}
  else if(mouth==='smile'){const m=sp([[-20,-6],[0,1],[20,-8],[13,11],[0,16],[-12,9]],true);g.fillStyle='#8f2f3a';g.fill(m);clip(m,()=>{g.fillStyle='#fff7ea';g.fill(sp([[-22,-12],[22,-14],[18,-1],[0,6],[-18,0]],true));g.fillStyle='#e07a72';g.beginPath();g.ellipse(2,16,11,6,0,0,TAU);g.fill()});ln([[-22,-8],[0,1],[22,-10]],2.8,C.line,[.8,1,.8]);ln([[-18,-3],[0,16],[17,-4]],2,C.line)}
  else if(mouth==='open'){const m=sp([[-9,-6],[4,-11],[14,-4],[14,9],[3,16],[-9,8]],true);g.fillStyle='#6d1f2c';g.fill(m);clip(m,()=>{g.fillStyle='#fff3e0';g.fillRect(-14,-14,40,8);g.fillStyle='#c65f5c';g.beginPath();g.ellipse(4,16,10,7,0,0,TAU);g.fill()});g.strokeStyle=C.line;g.lineWidth=2.2;g.stroke(m)}
  g.restore();
  if(sweat){const d=(t*22)%18;g.fillStyle='rgba(255,246,220,.92)';g.beginPath();g.ellipse(-34,40+d,3.2,5.4,0,0,TAU);g.fill();ln([[-34,34+d],[-33,28+d],[-32,22+d]],2.4,'rgba(255,246,220,.9)')}}
function headFront(C,t,wind){const S=(i,a)=>Math.sin(t*2.6-i*.7)*a;
  // 가르마(오른쪽)에서 갈라지는 큰 덩어리
  const cap=sp([[104,-64],[112,-104],[92,-144],[48,-172],[-10,-176],[-70,-156],[-112,-112],[-130,-52],[-129,4],[-117,46],[-98,24],[-78,-14],[-56,-56],[-14,-84],[40,-112],[70,-108],[92,-88]],true,.95);
  const w=wind,LK=[
    [[[66,-150],[96,-128],[113,-86],[114,-22+S(4,3)]],32],[[[70,-150],[110,-122],[123,-62],[110-8*w,40+S(5,6)]],22],
    [[[64,-148],[50,-116],[38,-82+S(3,2)],[14-6*w,-44+S(3,4)]],24],[[[62,-152],[34,-118],[-2,-76+S(2,2)],[-46-10*w,-34+S(2,5)]],50],
    [[[60,-154],[10,-134],[-46,-92+S(1,2)],[-88-16*w,-22+S(1,7)]],64],
    [[[-10,-154],[-72,-124],[-104,-62],[-102-10*w,6+S(6,5)],[-88-52*w,74-34*w+S(6,11)]],50]];
  g.lineJoin='round';g.strokeStyle=C.hline;g.lineWidth=4;const Q=LK.map(([p,z])=>lockPath(p,z,.55));g.stroke(cap);Q.forEach(p=>g.stroke(p));g.fillStyle=C.hair;g.fill(cap);Q.forEach(p=>g.fill(p));
  // 그늘 덩어리
  clip(cap,()=>{g.fillStyle=C.hairS;g.fill(sp([[-150,-190],[-60,-190],[-70,-140],[-44,-104],[-70,-60],[-60,20],[-150,20]],true));g.fill(sp([[30,-186],[52,-150],[20,-116],[-20,-78],[0,-120],[24,-152]],true))});
  LK.forEach(([p,z],i)=>{g.fillStyle=C.hairS;g.fill(lockPath(p.map(([x,y],k)=>[x-z*.20*(k/3+.3),y+z*.05]),z*.44,.5))});
  // 윤기: 끊어진 가는 줄
  clip(cap,()=>{g.globalAlpha=.8;for(const [a,b,w] of[[-2.62,-2.18,6],[-2.10,-1.80,7.5],[-1.73,-1.62,4],[-1.36,-1.14,5]]){const q=k=>[2+Math.cos(k)*113,-38+Math.sin(k)*116];ln([q(a),q((a+b)/2),q(b)],w,C.hairL,[.1,1,.1])}g.globalAlpha=1});
  LK.forEach(([p,z],i)=>{ln(p.map(([x,y],k)=>[x+z*.12*(1-k/3),y]),1.7,C.hline,[.1,1,.1]);if(i%2)ln(p.map(([x,y],k)=>[x-z*.24*(1-k/3),y+3]),1.4,C.hline,[.1,.9,.1])});
  for(const [a,b,c] of[[[50,-166],[0,-160],[-52,-126]],[[44,-168],[-30,-168],[-92,-116]],[[58,-164],[84,-146],[102,-112]]])ln([a,b,c],1.8,C.hline,[.1,1,.1]);
  // 삐져나온 잔머리, 햇빛 테두리
  ln([[36,-172],[14,-192],[-14-12*w,-192+S(3,4)]],2,C.hline,[1,.8,.05]);ln([[-60,-160],[-92,-178],[-122-14*w,-172+S(5,5)]],2,C.hline,[1,.8,.05]);
  g.save();g.globalAlpha=.95;ln([[-2,-174],[50,-170],[92,-142],[111,-104]],4.4,C.rim,[.05,1,.3]);ln([[107,-96],[117,-60],[115,0]],2.6,C.rim,[.2,1,.05]);g.restore()}
// ---------- 상반신 ----------
function bust(o){const {x,y,s,rot=0,t=0,wind=.6,L='day',f={},breath=0,tilt=0}=o,C=LIGHT[L];g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);
  const H=fn=>{g.save();g.translate(-10,96);g.rotate(tilt);g.translate(10,-96);fn();g.restore()},b=breath*2.4*Math.sin(t*1.7);
  H(()=>headBack(C,t,wind));
  g.save();g.translate(0,b);g.lineJoin='round';
  // 목
  const N=sp([[-52,60],[-50,110],[-58,160],[-76,186],[62,236],[44,172],[36,140],[34,116]],true,.7);g.strokeStyle=C.line;g.lineWidth=4;g.stroke(N);g.fillStyle=C.skin;g.fill(N);clip(N,()=>{g.fillStyle=C.skinS;g.fill(sp([[-90,40],[60,100],[40,132],[20,150],[-14,152],[-26,200],[-90,210]],true));g.fillStyle=C.skinD;g.globalAlpha=.5;g.fill(sp([[-70,60],[40,112],[26,130],[-20,128],[-60,110]],true));g.globalAlpha=1});ln([[-20,196],[10,204],[30,198]],2,C.skinD);
  // 셔츠
  const T=sp([[-78,168],[-40,196],[14,226],[54,176],[78,196],[104,300],[96,520],[-120,520],[-130,260]],true,.6);g.strokeStyle=C.line;g.lineWidth=4;g.stroke(T);g.fillStyle=C.sh;g.fill(T);clip(T,()=>{g.fillStyle=C.shS;g.fill(sp([[-150,150],[-60,170],[-20,214],[6,240],[-10,330],[8,420],[-14,540],[-150,540]],true));g.fill(sp([[40,300],[70,330],[52,420],[60,540],[34,540],[36,400]],true))});
  ln([[16,232],[20,360],[14,520]],2.2,C.line,[.6,1,.6]);for(const q of[276,344,412])(g.fillStyle=C.shS,g.beginPath(),g.arc(26,q,3.6,0,TAU),g.fill());
  const col=(pts,fl)=>{const p=sp(pts,true,.35);g.strokeStyle=C.line;g.lineWidth=3.6;g.stroke(p);g.fillStyle=fl;g.fill(p)};col([[-62,146],[-92,172],[-44,236],[14,230],[-20,196]],C.shS);col([[46,150],[74,178],[66,232],[16,230],[34,196]],C.sh);
  // 감빛 카디건: 햇빛 면, 그늘 면, 주름
  const flap=Math.sin(t*2.4)*8*wind,A=sp([[-88,176],[-150,206],[-196,262],[-224,370],[-238,540],[-64,540],[-58,400],[-70,290],[-66,226]],true,.8),Bk=sp([[74,184],[112,204],[140,262],[150,370],[156,540],[74+flap,540],[70+flap*.5,400],[76,300],[72,236]],true,.8);
  for(const [p,sd] of[[A,0],[Bk,1]]){g.strokeStyle=C.line;g.lineWidth=4.4;g.stroke(p);g.fillStyle=C.cd;g.fill(p);clip(p,()=>{g.fillStyle=C.cdS;if(!sd){g.fill(sp([[-260,190],[-180,226],[-164,290],[-184,360],[-160,420],[-176,560],[-260,560]],true));g.fill(sp([[-96,250],[-60,230],[-50,560],[-104,560],[-88,420],[-104,330]],true));g.fill(sp([[-150,330],[-116,360],[-128,440],[-146,400]],true))}else{g.fill(sp([[66,190],[92,236],[88,320],[104,420],[92,560],[50,560]],true))}g.fillStyle=C.cdL;g.globalAlpha=.8;sd?g.fill(sp([[108,204],[140,258],[152,370],[142,372],[128,270]],true)):g.fill(sp([[-140,206],[-104,190],[-86,200],[-124,226]],true));g.globalAlpha=1})}
  for(const q of[[[-150,262],[-128,320],[-138,390]],[[-196,330],[-170,372],[-172,430]],[[-112,214],[-92,262],[-96,330]],[[112,262],[122,330],[116,400]]])ln(q,2.2,C.line,[.1,1,.1]);
  ln([[-88,178],[-66,228],[-70,292],[-58,402],[-64,540]],3.2,C.line,[.5,1,1]);for(let i=0;i<7;i++){const y=250+i*42;ln([[-68,y],[-60,y+3],[-52,y+1]],1.6,C.cdS)}
  g.globalAlpha=.95;ln([[104,199],[138,254],[151,372]],3.6,C.rim,[.1,1,.1]);g.globalAlpha=1;
  // 사원증 줄
  ln([[-40,234],[-22,320],[2,430]],4.6,'#2f6f73',[1,1,1]);ln([[56,226],[36,320],[6,430]],4.6,'#2f6f73',[1,1,1]);g.restore();
  H(()=>{face(C,t,f);headFront(C,t,wind)});g.restore()}
