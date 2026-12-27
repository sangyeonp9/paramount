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
function headBack(C,t,wind,up=0){const S=(i,a)=>Math.sin(t*2.6-i*.55)*a,K=[];
  for(let i=0;i<17;i++){const u=i/16,h=hash(i*1.7+3),L=mix(118,176,h)*(1-.12*u)*(1+.25*up),x0=mix(mix(-74,56,up),mix(-26,-84,up),u),y0=mix(mix(-104,-120,up),mix(58,6,up),u),dx=mix(-L*mix(.16-.28*u,1.02,wind),L*mix(.22,-.80,u),up)+up*S(i,10),dy=mix(L*mix(mix(1.35,.55,u),mix(.02,.40,u),wind)+S(i,5+13*wind)*.6,-L*mix(.98,.62,u),up);
    K.push([[[x0+30,y0-6],[x0-26*(1-.5*u),y0+dy*.10],[x0-20+dx*.55,y0+dy*.55+S(i,8*wind)-10*wind],[x0-16+dx,y0+dy+S(i,15*wind+2)]],mix(40,30,h)*(1+.45*up)])}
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
  else if(mouth==='shout'){const m=sp([[-17,-14],[4,-22],[24,-12],[25,14],[6,33],[-17,16]],true);g.fillStyle='#641a29';g.fill(m);clip(m,()=>{g.fillStyle='#fff3e0';g.fill(sp([[-24,-28],[34,-28],[28,-8],[4,-12],[-20,-6]],true));g.fillStyle='#c65f5c';g.beginPath();g.ellipse(6,32,17,13,0,0,TAU);g.fill()});g.strokeStyle=C.line;g.lineWidth=2.6;g.stroke(m)}
  else if(mouth==='open'){const m=sp([[-9,-6],[4,-11],[14,-4],[14,9],[3,16],[-9,8]],true);g.fillStyle='#6d1f2c';g.fill(m);clip(m,()=>{g.fillStyle='#fff3e0';g.fillRect(-14,-14,40,8);g.fillStyle='#c65f5c';g.beginPath();g.ellipse(4,16,10,7,0,0,TAU);g.fill()});g.strokeStyle=C.line;g.lineWidth=2.2;g.stroke(m)}
  g.restore();
  if(sweat){const d=(t*22)%18;g.fillStyle='rgba(255,246,220,.92)';g.beginPath();g.ellipse(-34,40+d,3.2,5.4,0,0,TAU);g.fill();ln([[-34,34+d],[-33,28+d],[-32,22+d]],2.4,'rgba(255,246,220,.9)')}}
function headFront(C,t,wind,up=0){const S=(i,a)=>Math.sin(t*2.6-i*.7)*a;
  // 가르마(오른쪽)에서 갈라지는 큰 덩어리
  const cap=sp([[104,-64],[112,-104],[92,-144],[48,-172],[-10,-176],[-70,-156],[-112,-112],[-130,-52],[-129,4],[-117,46],[-98,24],[-78,-14],[-56,-56],[-14,-84],[40,-112],[70,-108],[92,-88]],true,.95);
  const w=wind,LK=[
    [[[66,-150],[96,-128],[113,-86],[114,-22+S(4,3)]],32],[[[70,-150],[110,-122],[123,-62],[110-8*w,40+S(5,6)]],22],
    [[[64,-148],[50,-116],[38,-82+S(3,2)],[14-6*w,-44+S(3,4)]],24],[[[62,-152],[34,-118],[-2,-76+S(2,2)],[-46-10*w,-34+S(2,5)]],50],
    [[[60,-154],[10,-134],[-46,-92+S(1,2)],[-88-16*w,-22+S(1,7)]],64],
    [[[-10,-154],[-72,-124],[-104,-62],[-102-10*w,6+S(6,5)],[-88-52*w,74-34*w+S(6,11)]],50]];
  if(up)LK.forEach(([p],i)=>{const e=i===0||i===1?1:-1;for(let k=2;k<p.length;k++){p[k][1]-=up*[0,0,22,62,96][k]*(i<2?1.5:1);p[k][0]+=up*e*(i<2?16:20)*k*.6+up*S(i+k,5)}});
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
function bust(o){const {x,y,s,rot=0,t=0,wind=.6,L='day',f={},breath=0,tilt=0,up=0,side=0}=o,C=LIGHT[L];g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);
  const H=fn=>{g.save();g.translate(-10,96);g.rotate(tilt);g.translate(10,-96);fn();g.restore()},b=breath*2.4*Math.sin(t*1.7);
  H(()=>headBack(C,t,wind,up));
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
  H(()=>{if(side)profile(C,t,wind,f);else{face(C,t,f);headFront(C,t,wind,up)}});g.restore()}

// ---------- 옆모습 ----------
function profile(C,t,wind,f){const {open=0,breath=0}=f,S=(i,a)=>Math.sin(t*2.6-i*.7)*a,j=breath*2.2,mixc=breath;
  const PR=[[30,-140],[70,-108],[86,-62],[88,-26],[80,-6],[86,18],[100,43],[102,51],[90,59],[88,67],[95,76+j*.2],[94,83],[87,87],[92,95+j],[89,102+j],[83,107+j],[89,121+j],[74,138+j],[40,132+j*.6],[0,108],[-36,74],[-52,34]],F=sp([...PR,[-70,-40],[-50,-120]],true,.72);
  g.fillStyle=C.skin;g.fill(F);clip(F,()=>{g.fillStyle=C.skinS;g.fill(sp([[-90,-160],[100,-160],[92,-70],[58,-50],[30,-20],[16,20],[24,60],[34,96],[44,150],[-90,150]],true));g.globalAlpha=.45;g.fillStyle=C.skinD;g.fill(sp([[-90,-160],[84,-160],[80,-92],[30,-66],[-10,-20],[-20,40],[-90,80]],true));g.globalAlpha=1;const q=g.createRadialGradient(58,58,0,58,58,34);q.addColorStop(0,C.cheek);q.addColorStop(1,'rgba(230,100,80,0)');g.fillStyle=q;g.fillRect(20,20,80,80)});
  ln(PR.slice(1,9),3.2,C.line,[.4,.9,.9]);ln(PR.slice(8,13),2.8,C.line,[.8,.9,.7]);ln(PR.slice(12,18),3,C.line,[.7,.9,1]);ln(PR.slice(17),3.6,C.line,[1,.9,.3]);
  // 입: 벌어진 만큼 어둡게
  g.fillStyle=mixc>.3?'#8c4244':C.skinS;g.fill(sp([[89,87],[79,87],[76,89],[80,91+j*.5],[90,92+j*.8]],true,.6));ln([[92,87],[78,87],[70,91]],2.6,C.line,[.8,1,.2]);
  // 귀와 귀걸이
  const E=sp([[-34,2],[-52,-10],[-64,6],[-60,32],[-46,48],[-34,42]],true);g.lineJoin='round';g.strokeStyle=C.line;g.lineWidth=4;g.stroke(E);g.fillStyle=C.skinS;g.fill(E);ln([[-40,10],[-54,6],[-52,26],[-44,32]],2,C.line);g.fillStyle=C.cd;g.beginPath();g.arc(-45,53,4.6,0,TAU);g.fill();
  if(open<.3){ln([[44,20],[58,29],[78,19]],5.4,C.hline,[.3,1,.8]);ln([[76,20],[84,22],[90,18]],3,C.hline,[1,.7,.05]);ln([[70,24],[78,28],[84,27]],2.4,C.hline,[1,.7,.05]);ln([[46,6],[60,8],[78,4]],1.6,C.line)}
  else{const e=sp([[50,12],[66,2],[80,4],[80,20],[72,30],[58,26]],true,.8);g.fillStyle=C.white;g.fill(e);clip(e,()=>{g.fillStyle=C.iris[0];g.beginPath();g.ellipse(74,15,8,14,0,0,TAU);g.fill();g.fillStyle=C.iris[1];g.beginPath();g.ellipse(74,18,6,10,0,0,TAU);g.fill();g.fillStyle='#fffdf4';g.beginPath();g.arc(76,9,3.4,0,TAU);g.fill()});ln([[46,14],[62,0],[84,3]],5.4,C.hline,[.4,1,.7]);ln([[82,4],[90,1],[95,-5]],3,C.hline,[1,.7,.05])}
  ln([[44,-22],[62,-31],[82,-25]],5,C.hairS,[.25,1,.5]);
  // 앞머리와 옆머리
  const cap=sp([[84,-82],[78,-128],[40,-166],[-20,-176],[-78,-154],[-116,-106],[-128,-44],[-124,14],[-104,50],[-80,30],[-68,-10],[-46,-34],[-10,-60],[30,-86],[60,-84]],true,.95),w=wind,LK=[[[[44,-150],[72,-122],[88,-88],[92-6*w,-44+S(1,4)]],36],[[[40,-152],[54,-116],[58,-78],[46-8*w,-38+S(2,5)]],40],[[[30,-152],[18,-112],[8,-68],[-14-10*w,-26+S(3,6)]],48],[[[-10,-150],[-34,-104],[-34,-50],[-40-16*w,4+S(4,7)]],46],[[[-40,-150],[-86,-108],[-98,-40],[-90-12*w,24+S(5,6)],[-76-30*w,86-20*w+S(5,10)]],52]];
  g.lineJoin='round';g.strokeStyle=C.hline;g.lineWidth=4;const Q=LK.map(([p,z])=>lockPath(p,z,.6));g.stroke(cap);Q.forEach(p=>g.stroke(p));g.fillStyle=C.hair;g.fill(cap);Q.forEach(p=>g.fill(p));clip(cap,()=>{g.fillStyle=C.hairS;g.fill(sp([[-150,-190],[-50,-190],[-64,-130],[-40,-80],[-80,-20],[-70,70],[-150,70]],true))});
  LK.forEach(([p,z])=>{g.fillStyle=C.hairS;g.fill(lockPath(p.map(([x,y],k)=>[x-z*.2*(k/3+.3),y+z*.05]),z*.44,.5));ln(p.map(([x,y],k)=>[x+z*.12*(1-k/3),y]),1.7,C.hline,[.1,1,.1])});
  clip(cap,()=>{g.globalAlpha=.8;for(const [a,b,w] of[[-2.5,-2.1,6],[-2.02,-1.74,7],[-1.66,-1.5,4]]){const q=k=>[-14+Math.cos(k)*108,-40+Math.sin(k)*112];ln([q(a),q((a+b)/2),q(b)],w,C.hairL,[.1,1,.1])}g.globalAlpha=1});
  ln([[-30,-176],[24,-172],[62,-148],[82,-108]],4.4,C.rim,[.05,1,.3]);ln([[10,-172],[-14,-192],[-44,-190+S(3,4)]],2,C.hline,[1,.8,.05])}
// ---------- 떨어지는 전신 ----------
const limbP=(pts,w0,w1)=>{const c=curve(pts,26),L=[],R=[];c.forEach((p,i)=>{const a=c[Math.max(0,i-1)],b=c[Math.min(c.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,h=mix(w0,w1,i/(c.length-1))/2;L.push([p[0]-dy/l*h,p[1]+dx/l*h]);R.unshift([p[0]+dy/l*h,p[1]-dx/l*h])});const p=new Path2D();[...L,...R].forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath();return p};
function openHand(x,y,a,s,C,flip=1){g.save();g.translate(x,y);g.rotate(a);g.scale(s*flip,s);const F=[[[-20,-34],[-34,-62],[-40,-92]],[[-7,-42],[-12,-76],[-13,-108]],[[8,-42],[12,-74],[16,-104]],[[21,-34],[32,-60],[42,-84]],[[-24,-8],[-50,-20],[-66,-42]]],Q=F.map((p,i)=>limbP(p,i===4?19:16,i===4?12:10)),pm=sp([[-24,6],[-30,-20],[-20,-42],[4,-48],[26,-38],[28,-10],[20,10]],true);g.lineJoin='round';g.strokeStyle=C.line;g.lineWidth=6;Q.forEach(p=>g.stroke(p));g.stroke(pm);g.fillStyle=C.skin;Q.forEach(p=>g.fill(p));g.fill(pm);F.forEach(p=>{g.fillStyle=C.skin;g.beginPath();g.arc(...p[2],5.6,0,TAU);g.fill()});clip(pm,()=>{g.fillStyle=C.skinS;g.fill(sp([[-40,20],[-34,-30],[-14,-20],[-6,4],[10,20]],true))});ln([[-14,-22],[0,-14],[16,-20]],2.2,C.skinD);g.restore()}
function falling(o){const {x,y,s,rot=0,t=0,L='dusk',f={},tilt=0,lift=1}=o,C=LIGHT[L],W=(i,a)=>Math.sin(t*8-i)*a,k=lift,cel=(p,c,lw=5)=>{g.lineJoin='round';g.strokeStyle=C.line;g.lineWidth=lw;g.stroke(p);g.fillStyle=c;g.fill(p)};
  g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);g.translate(0,-420);const H=fn=>{g.save();g.translate(-10,96);g.rotate(tilt);g.translate(10,-96);fn();g.restore()};
  H(()=>headBack(C,t,.3,k));
  const arm=(sh,el,wr,ha,near,fl)=>{openHand(wr[0],wr[1],ha,.92,C,fl);const p=limbP([sh,[(sh[0]+el[0])/2,(sh[1]+el[1])/2+6],el,[(el[0]+wr[0])/2,(el[1]+wr[1])/2],wr],104,52);cel(p,C.cd);clip(p,()=>{g.fillStyle=C.cdS;g.fill(limbP([[sh[0]-20,sh[1]+30],[el[0]-16,el[1]+26],[wr[0]-22,wr[1]+10]],60,26))});ln([[el[0]-34,el[1]-6],[el[0]-8,el[1]+8],[el[0]+16,el[1]-4]],4,C.line,[.1,1,.1]);cel(limbP([[wr[0]-(wr[0]-el[0])*.10,wr[1]-(wr[1]-el[1])*.10],wr],60,58),C.cdL,4)};
  // 먼 팔과 먼 다리
  const e2=[mix(196,226,k)+W(1,6),mix(330,120,k)+W(2,8)],w2=[mix(214,286,k)+W(1.4,12),mix(470,-46,k)+W(2.4,14)];arm([104,226],e2,w2,.25+W(2,.12),0,1);
  const leg=(h,kn,an,sd)=>{const sh=sp([[-40,-20],[30,-24],[52,0],[98,14],[106,38],[-44,42]],true,.5);g.save();g.translate(...an);g.rotate(sd?.75+W(3,.08):.35+W(4,.08));cel(sh,'#efe0cf');clip(sh,()=>{g.fillStyle=C.shS;g.fillRect(-60,-30,60,90);g.fillStyle=C.cd;g.fillRect(-60,26,200,20)});g.restore();const p=limbP([h,[(h[0]+kn[0])/2+8,(h[1]+kn[1])/2],kn,[(kn[0]+an[0])/2,(kn[1]+an[1])/2],an],134,104);cel(p,C.pt);clip(p,()=>{g.fillStyle=C.ptS;g.fill(limbP([[h[0]-44,h[1]],[kn[0]-42,kn[1]+14],[an[0]-34,an[1]]],66,60))});ln([[kn[0]-50,kn[1]-8],[kn[0]-14,kn[1]+16],[kn[0]+26,kn[1]+4]],4.4,C.line,[.1,1,.1])};
  leg([52,690],[168+W(2,8),930],[120+W(3,16),1190],0);leg([-40,690],[-78+W(1,8),950],[-250+W(2,16),1120],1);
  // 셔츠
  const N=sp([[-52,60],[-50,110],[-58,160],[-76,186],[62,236],[44,172],[36,140],[34,116]],true,.7);cel(N,C.skin,4);clip(N,()=>{g.fillStyle=C.skinS;g.fill(sp([[-90,40],[60,100],[40,132],[20,150],[-14,152],[-26,200],[-90,210]],true))});
  const T=sp([[-78,168],[-40,196],[14,226],[54,176],[78,196],[98,300],[96,500],[112+W(2,8),690-30*k],[30,704-10*k],[-104+W(2,8),676-30*k],[-98,460]],true,.6);cel(T,C.sh);clip(T,()=>{g.fillStyle=C.shS;g.fill(sp([[-150,150],[-60,170],[-20,214],[6,240],[-10,330],[8,480],[-14,740],[-150,740]],true));g.fill(sp([[50,420],[74,520],[64,740],[40,740],[36,560]],true))});ln([[16,232],[22,420],[18,690]],3,C.line,[.6,1,.6]);cel(sp([[-62,146],[-92,172],[-44,236],[14,230],[-20,196]],true,.35),C.shS,4);cel(sp([[46,150],[74,178],[66,232],[16,230],[34,196]],true,.35),C.sh,4);
  // 떠오른 사원증
  const cx=mix(6,96,k)+W(1,14),cy=mix(452,262,k)+W(2,12);ln([[-40,234],[mix(-14,30,k),mix(340,330,k)],[cx,cy]],6,'#2f6f73',[1,1,1]);ln([[56,226],[mix(34,86,k),mix(340,290,k)],[cx,cy]],6,'#2f6f73',[1,1,1]);
  // 카디건 자락은 위로 뒤집힌다
  const h1=W(1,18),A=sp([[-88,176],[-146,204],[-178,280],[-182,430],[mix(-190,-236,k)+h1*.4,mix(610,560,k)],[mix(-206,-330,k)+h1,mix(812,520,k)+h1],[mix(-150,-290,k)+h1,mix(850,600,k)],[mix(-76,-120,k),mix(806,690,k)],[-66,600],[-58,400],[-70,290],[-66,226]],true,.8),B=sp([[74,184],[112,204],[138,270],[136,430],[mix(138,176,k)+h1*.4,mix(600,560,k)],[mix(126,262,k)+h1,mix(800,530,k)-h1],[mix(60,210,k)+h1,mix(812,640,k)],[72,620],[72,400],[72,236]],true,.8);
  for(const [p,q] of[[B,1],[A,0]]){cel(p,C.cd);clip(p,()=>{g.fillStyle=C.cdS;q?g.fill(sp([[60,180],[92,236],[94,420],[108,560],[220+h1,600],[200,700],[30,700]],true)):(g.fill(sp([[-400,470],[-240,560],[-150,560],[-120,700],[-300,700]],true)),g.fill(sp([[-92,300],[-58,280],[-60,620],[-110,700],[-120,600],[-92,480]],true)))})}ln([[106,206],[128,270],[128,420]],4,C.rim,[.1,1,.1]);
  arm([-122,228],[mix(-206,-258,k)+W(3,6),mix(420,170,k)+W(1,8)],[mix(-224,-338,k)+W(3.4,12),mix(560,10,k)+W(1.4,14)],-.35+W(1,.12),1,-1);
  g.fillStyle=C.cd;g.beginPath();g.ellipse(-104,240,40,36,.3,0,TAU);g.fill();ln([[-92,186],[-80,232],[-84,290]],4,C.line,[.1,1,.4]);
  H(()=>{face(C,t,f);headFront(C,t,.2,k)});g.restore()}
