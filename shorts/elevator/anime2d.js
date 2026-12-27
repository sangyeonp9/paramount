// 2D 셀 애니메이션. 3D 없이 캔버스에 선과 면으로만 그린다. 1초 24장, 인물은 1초 12장.
const W=1080,H=1920,TAU=Math.PI*2,ACC='#5CE1FF',INK='#211a44';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ease=x=>{x=clamp(x);return x*x*(3-2*x)},outC=x=>1-Math.pow(1-clamp(x),3);
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)},rad=d=>d*Math.PI/180;
const out=document.createElement('canvas');out.width=W;out.height=H;let g=out.getContext('2d');const main=g;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// ---------- 붓 ----------
const P=(fn)=>{const p=new Path2D();fn(p);return p};
function cel(p,fill,lw=5,line=INK){if(lw){g.lineJoin=g.lineCap='round';g.strokeStyle=line;g.lineWidth=lw*2;g.stroke(p)}if(fill){g.fillStyle=fill;g.fill(p)}}
function group(list,lw,line=INK){g.lineJoin=g.lineCap='round';g.strokeStyle=line;g.lineWidth=lw*2;list.forEach(([p])=>g.stroke(p));list.forEach(([p,f])=>{g.fillStyle=f;g.fill(p)})}
const clipTo=(p,fn)=>{g.save();g.clip(p);fn();g.restore()};
// 굵기가 살아 있는 펜선: 가운데가 굵고 끝이 가늘다
function pen(a,b,c,w,col=INK,bias=.5){const L=[],R=[];for(let i=0;i<=16;i++){const k=i/16,q=1-k,x=q*q*a[0]+2*q*k*b[0]+k*k*c[0],y=q*q*a[1]+2*q*k*b[1]+k*k*c[1],dx=2*q*(b[0]-a[0])+2*k*(c[0]-b[0]),dy=2*q*(b[1]-a[1])+2*k*(c[1]-b[1]),l=Math.hypot(dx,dy)||1,h=w*.5*Math.pow(Math.sin(Math.PI*Math.pow(k,Math.log(.5)/Math.log(bias))),.7);L.push([x-dy/l*h,y+dx/l*h]);R.unshift([x+dy/l*h,y-dx/l*h])}
  g.fillStyle=col;g.beginPath();[...L,...R].forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.fill()}
const grad=(x0,y0,x1,y1,...s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([o,c])=>q.addColorStop(o,c));return q};
const glow=(x,y,r,c,a=1)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.restore()};
const poly=(...a)=>P(p=>{a.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));p.closePath()});
const rr=(x,y,w,h,r)=>P(p=>p.roundRect(x,y,w,h,r));
// 수채 얼룩
const wash=mk(540,960);{const q=wash.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,540,960);for(let i=0;i<260;i++){const x=hash(i)*540,y=hash(i+500)*960,r=20+hash(i+900)*120,d=q.createRadialGradient(x,y,r*.2,x,y,r),v=hash(i+77)>.5;d.addColorStop(0,v?'rgba(120,130,190,.10)':'rgba(255,236,214,.13)');d.addColorStop(.8,v?'rgba(120,130,190,.07)':'rgba(255,236,214,.08)');d.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=d;q.fillRect(0,0,540,960)}}
const paint=(a=1)=>{g.save();g.globalCompositeOperation='multiply';g.globalAlpha=a;g.drawImage(wash,0,0,W,H);g.restore()};

// ---------- 신입사원 (머리 중심이 원점, 눈 사이) ----------
const C={skin:'#ffe3d2',skinS:'#f2b3a3',hair:'#4059b8',hairS:'#2c3c8a',hairL:'#8fabf7',shirt:'#ffffff',shirtS:'#c6cdf0',pants:'#38457f',pantsS:'#28315f',lace:'#ff4f6d',card:'#ffd24a',shoe:'#5a3a48',bag:'#ff5f7e',bagS:'#cf3d62'};
const tuftP=(x,y,a,L,w,cv=0)=>{const s=Math.sin(a),c=Math.cos(a),q=(u,v)=>[x+s*v+c*u,y+c*v-s*u];return P(p=>{p.moveTo(...q(-w/2,0));p.quadraticCurveTo(...q(-w*.62+cv*.5,L*.55),...q(cv,L));p.quadraticCurveTo(...q(w*.62+cv*.5,L*.5),...q(w/2,0));p.closePath()})};
const tuftHalf=(x,y,a,L,w,cv=0)=>{const s=Math.sin(a),c=Math.cos(a),q=(u,v)=>[x+s*v+c*u,y+c*v-s*u];return P(p=>{p.moveTo(...q(w*.12,L*.12));p.quadraticCurveTo(...q(w*.16+cv*.5,L*.6),...q(cv,L));p.quadraticCurveTo(...q(w*.62+cv*.5,L*.5),...q(w/2,0));p.closePath()})};
function hairBack(t,fl,lw){const L=[],S=[];
  for(let i=0;i<13;i++){const u=i/12*2-1,sg=Math.sign(u)||1,a0=rad(-u*9),a1=sg*rad(178-Math.abs(u)*72),a=mix(a0,a1,fl)+(.025+.1*fl)*Math.sin(t*11+i*1.3),x=u*106,y=mix(-8,-46,fl),len=mix(150-18*Math.abs(u),190-30*hash(i),fl);L.push([tuftP(x,y,a,len,mix(58,50,fl),sg*-8*(1-fl)),C.hairS]);}
  L.push([P(p=>p.ellipse(0,-40,125,124,0,0,TAU)),C.hairS]);group(L,lw,'#1a1f52')}
const BANG=[[-94,-62,-3,86,50],[-64,-88,5,84,52],[-28,-100,-5,82,52],[10,-102,6,86,54],[48,-94,-6,86,52],[82,-74,3,88,50]];
const bangs=(t,fl,dx=0,dy=0)=>BANG.map(([x,y,a,l,w],i)=>[x+dx,y+dy,rad(a)+fl*rad(x*.42)+(.012+.07*fl)*Math.sin(t*10+i),l*(1-.12*fl),w,(i%2?6:-6)]);
function hairFront(t,fl,lw){
  const cap=P(p=>{p.moveTo(-124,-16);p.bezierCurveTo(-140,-120,-72,-172,0,-172);p.bezierCurveTo(72,-172,140,-120,124,-16);p.quadraticCurveTo(108,-62,82,-84);p.quadraticCurveTo(0,-128,-82,-84);p.quadraticCurveTo(-108,-62,-124,-16);p.closePath()});
  const B=bangs(t,fl),lk=[-1,1].flatMap(s=>[0,1].map(k=>{const a=mix(rad(-s*3),s*rad(128+k*22),fl)+(.03+.12*fl)*Math.sin(t*12+s+k*2);return [s*(110-k*16),mix(-46,-52,fl)+k*8,a,mix(188-k*44,176-k*30,fl),44-k*8,-s*10*(1-fl)]}));
  const ah=[P(p=>{const k=.12*Math.sin(t*9)+fl*.3;p.moveTo(-12,-164);p.quadraticCurveTo(-26,-214,22+k*40,-236);p.quadraticCurveTo(4,-206,12,-166);p.closePath()}),C.hair];
  group([ah,[cap,C.hair],...lk.map(q=>[tuftP(...q),C.hair]),...B.map(q=>[tuftP(...q),C.hair])],lw,'#1a1f52');
  g.fillStyle=C.hair;g.beginPath();g.moveTo(-118,-40);g.quadraticCurveTo(0,-150,118,-40);g.lineTo(96,-52);g.quadraticCurveTo(0,-104,-96,-52);g.fill();for(const k of[-1,1]){g.beginPath();g.arc(k*100,-62,19,0,TAU);g.fill()}
  [...lk,...B].forEach(q=>{g.fillStyle=C.hairS;g.fill(tuftHalf(...q))});
  clipTo(cap,()=>{g.fillStyle=C.hairS;g.beginPath();g.moveTo(70,-170);g.quadraticCurveTo(108,-110,96,-40);g.lineTo(150,0);g.lineTo(150,-180);g.fill();
    g.fillStyle=C.hairL;g.beginPath();const N=15;for(let i=0;i<=N;i++){const u=i/N*2-1,x=u*104,y=-132+u*u*44;i?g.lineTo(x,y-(i%2?6:0)):g.moveTo(x,y)}for(let i=N;i>=0;i--){const u=i/N*2-1;g.lineTo(u*102,-112+u*u*44+(i%2?9*hash(i)+2:-6))}g.fill()});
  for(const [x,y,x1,y1,x2,y2] of[[-18,-168,-52,-140,-72,-92],[14,-168,34,-140,30,-104],[34,-162,76,-140,88,-86],[-40,-160,-92,-126,-104,-70]])pen([x,y],[x1,y1],[x2,y2],4.5,'#1a1f52',.4);
  g.save();g.translate(84,-78);g.rotate(rad(38));cel(rr(-26,-7,52,14,7),C.card,lw*.8);g.fillStyle='#fff6c8';g.fillRect(-16,-4,20,3);g.restore()}
function eye(x,y,s,{open=1,iris=1,lx=0,ly=0,k=1,shut=0}){ // k: 바깥쪽 방향
  g.save();g.translate(x,y);g.scale(s,s);
  if(shut||open<.3){shut===2?pen([-34*k,6],[0,-34],[38*k,8],10):pen([-34*k,2],[2*k,30],[42*k,0],10);if(shut!==2){pen([26*k,14],[34*k,18],[42*k,16],5)}g.restore();return}
  const o=open,w=P(p=>{p.moveTo(-33*k,-8*o);p.bezierCurveTo(-24*k,-42*o,16*k,-48*o,37*k,-14*o);p.bezierCurveTo(38*k,16*o,24*k,41*o,2*k,41*o);p.bezierCurveTo(-20*k,41*o,-32*k,18*o,-33*k,-8*o);p.closePath()});
  g.fillStyle='#fff';g.fill(w);clipTo(w,()=>{const X=lx*11,Y=1+ly*9,e=(a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(X,Y,a*iris,b*iris,0,0,TAU);g.fill()};
    e(27.5,37,'#131a4a');e(24.5,34,grad(0,Y-34,0,Y+34,[0,'#1b2a78'],[.45,'#2f7ad8'],[1,'#8ff7f0']));
    g.save();g.beginPath();g.ellipse(X,Y,24*iris,33*iris,0,0,TAU);g.clip();g.fillStyle='rgba(190,255,250,.55)';g.beginPath();g.ellipse(X,Y+27*iris,17*iris,13*iris,0,0,TAU);g.fill();g.strokeStyle='rgba(15,25,90,.35)';g.lineWidth=1.6;for(let i=0;i<18;i++){const a=i/18*TAU;g.beginPath();g.moveTo(X+Math.cos(a)*13*iris,Y+Math.sin(a)*18*iris);g.lineTo(X+Math.cos(a)*23*iris,Y+Math.sin(a)*32*iris);g.stroke()}g.restore();
    e(10.5,16,'#0c1033');g.fillStyle='rgba(70,70,150,.32)';g.fillRect(-60,-60,120,60-24*o);
    g.fillStyle='#fff';g.beginPath();g.ellipse(X-10*iris,Y-15*iris,8.5*iris,11*iris,-.3,0,TAU);g.fill();g.beginPath();g.ellipse(X+11*iris,Y+15*iris,4.6*iris,5.6*iris,0,0,TAU);g.fill()});
  g.fillStyle='#1b1540';g.beginPath();g.moveTo(-37*k,-5*o);g.bezierCurveTo(-28*k,-46*o,14*k,-56*o,41*k,-21*o);g.lineTo(53*k,-28*o);g.quadraticCurveTo(48*k,-8*o,38*k,-3*o);g.bezierCurveTo(22*k,-39*o,-16*k,-37*o,-37*k,-5*o);g.fill();
  pen([-10*k,43*o],[14*k,46*o],[32*k,26*o],4,'#7c3a4e');pen([-22*k,-50*o],[6*k,-66*o],[36*k,-44*o],3.6,'#b0685f');g.restore()}
const MOUTH={
  flat(){pen([-13,0],[0,5],[13,0],5,'#8a3442')},
  o(j){cel(P(p=>p.ellipse(0,4,12,16+j,0,0,TAU)),'#8f2540',3,'#5a1c30')},
  scream(j){const p=P(p=>{p.moveTo(-26,-20);p.quadraticCurveTo(0,-33,26,-20);p.bezierCurveTo(40,2,46,30+j,40,42+j);p.quadraticCurveTo(0,58+j,-40,42+j);p.bezierCurveTo(-46,30+j,-40,2,-26,-20);p.closePath()});cel(p,'#7d1c38',4,'#4b1528');clipTo(p,()=>{g.fillStyle='#fff';g.fillRect(-40,-34,80,17);g.fillStyle='#ff8794';g.beginPath();g.ellipse(0,48+j,28,21,0,0,TAU);g.fill()})},
  smile(){const p=P(p=>{p.moveTo(-27,-9);p.quadraticCurveTo(0,1,27,-9);p.quadraticCurveTo(20,25,0,26);p.quadraticCurveTo(-20,25,-27,-9);p.closePath()});cel(p,'#a02c46',3.4,'#5a1c30');clipTo(p,()=>{g.fillStyle='#fff';g.fillRect(-26,-9,52,9);g.fillStyle='#ff8794';g.beginPath();g.ellipse(0,24,15,9,0,0,TAU);g.fill()})},
  sigh(){cel(P(p=>p.ellipse(3,2,11,7,0,0,TAU)),'#9c3148',3,'#5a1c30')}};
function face(t,{ex='flat',yw=0,ly=0,lx=0,open=1,iris=1,shut=0,brow=0,sweat=0,gloom=0,blush=.8,fl=0,j=0},lw){
  const c=yw*12,f=P(p=>{p.moveTo(-101,-44);p.bezierCurveTo(-105,30,-88,74,-34+c,113);p.quadraticCurveTo(c,130,34+c,113);p.bezierCurveTo(88,74,105,30,101,-44);p.bezierCurveTo(98,-150,-98,-150,-101,-44);p.closePath()});
  cel(f,C.skin,lw,'#7a3340');clipTo(f,()=>{g.fillStyle=C.skinS;bangs(t,fl,5,15).forEach(q=>g.fill(tuftP(...q)));g.fillRect(-120,-160,240,72);g.beginPath();g.moveTo(112,-50);g.quadraticCurveTo(84,40,40+c,122);g.lineTo(130,130);g.fill();
    if(gloom){g.fillStyle=grad(0,-110,0,60,[0,`rgba(74,78,190,${.75*gloom})`],[1,'rgba(90,90,210,0)']);g.fillRect(-120,-160,240,240);g.strokeStyle=`rgba(50,46,130,${.55*gloom})`;g.lineWidth=2.6;for(let i=0;i<8;i++){g.beginPath();g.moveTo(34+i*8,-90);g.lineTo(34+i*8,-40+16*hash(i));g.stroke()}}});
  const X=yw*17,sq=1-Math.abs(yw)*.1;
  g.fillStyle=`rgba(255,112,120,${.42*blush})`;for(const s of[-1,1]){g.beginPath();g.ellipse(X+s*62,58,23,11,0,0,TAU);g.fill();for(let i=-1;i<2;i++)pen([X+s*62+i*10+4,51],[X+s*62+i*10,57],[X+s*62+i*10-5,64],2.6,'rgba(225,80,95,.75)')}
  for(const s of[-1,1]){const far=Math.sign(yw)===s?sq:1;g.save();g.translate(X+s*47*far,14);g.scale(far,1);eye(0,0,1,{open,iris,lx,ly,k:s,shut});pen([-32*s,-66-brow*(brow>0?19:-2)],[4*s,-78-Math.abs(brow)*4],[40*s,-62+brow*6],8.5,'#26317a',.42);g.restore()}
  pen([X*1.25+2,54],[X*1.25+7,61],[X*1.25-3,64],4,'#c26a62');
  g.save();g.translate(X*1.1,ex==='scream'?80:88);if(ex==='scream')g.scale(.72,.72);MOUTH[ex](j);g.restore();
  if(sweat)for(const [x,y,z] of[[-88,-20,1],[84,34,.75],[-74,60,.6]]){const Y=y-fl*((t*140+x)%60)+(1-fl)*((t*40)%22);g.save();g.translate(x,Y);g.scale(z*sweat,z*sweat*(fl>.5?-1:1));cel(P(p=>{p.moveTo(0,-20);p.quadraticCurveTo(15,8,0,13);p.quadraticCurveTo(-15,8,0,-20)}),'#c9f3ff',2.6,'#3f7fbf');g.fillStyle='#fff';g.beginPath();g.ellipse(-3,4,2.4,4,0,0,TAU);g.fill();g.restore()}}
const pt=(a,ang,l)=>[a[0]+Math.sin(ang)*l,a[1]+Math.cos(ang)*l];
const limb=(a,b,w0,w1)=>{const n=Math.atan2(b[1]-a[1],b[0]-a[0]);return P(p=>{p.arc(a[0],a[1],w0,n+Math.PI/2,n-Math.PI/2);p.arc(b[0],b[1],w1,n-Math.PI/2,n+Math.PI/2);p.closePath()})};
function hand(at,ang,s,splay,lw){g.save();g.translate(...at);g.rotate(-ang);g.scale(s,1);const L=[[P(p=>p.ellipse(0,18,18,23,0,0,TAU)),C.skin]];
  for(let i=0;i<4;i++){const a=(i-1.5)*mix(.09,.33,splay);const b=[(i-1.5)*9,30];L.push([limb(b,pt(b,a,(i===0||i===3?25:31)*mix(.8,1.08,splay)),6.6,5),C.skin])}
  L.push([limb([-14,12],pt([-14,12],-mix(.35,1.05,splay),27),7,5.4),C.skin]);group(L,lw,'#7a3340');for(let i=0;i<3;i++)pen([(i-1)*9,34],[(i-1)*9,42],[(i-1)*mix(9.5,13,splay),50],2.2,'#c97b70');g.restore()}
// 전신. arms/legs: [위 각도, 아래 각도] (아래쪽이 0, 오른쪽이 +)
function girl(o){const {x,y,s=1,rot=0,t=0,fl=0,tilt=0,arms=[[-.1,-.04],[.1,.04]],legs=[[-.03,-.02],[.03,.02]],splay=0,f={},bust=0}=o,lw=4.6/Math.pow(s,.5);
  g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);
  const head=fn=>{g.save();g.translate(0,108);g.rotate(tilt);g.translate(0,-108);fn();g.restore()};
  head(()=>hairBack(t,fl,lw));
  if(!bust){[0,1].forEach(i=>{const k=i?1:-1,h=[k*42,520],a=pt(h,legs[i][0],330),b=pt(a,legs[i][1],320),sh=()=>{g.save();g.translate(...b);g.rotate(-legs[i][1]*.8);cel(P(p=>{p.moveTo(-26,-12);p.lineTo(24,-12);p.quadraticCurveTo(32+k*12,20,24+k*18,34);p.quadraticCurveTo(k*4,44,-28+k*12,34);p.closePath()}),C.shoe,lw);g.fillStyle='#8a5c6a';g.fillRect(-14,-4,18,6);g.restore()};sh();
      const A=limb(h,a,45,32),B=limb(a,b,32,25);group([[A,C.pants],[B,C.pants]],lw);for(const q of[[A,h,a,45],[B,a,b,32]])clipTo(q[0],()=>{g.strokeStyle=C.pantsS;g.lineWidth=q[3]*.9;g.beginPath();g.moveTo(q[1][0]+q[3]*.85,q[1][1]);g.lineTo(q[2][0]+q[3]*.72,q[2][1]);g.stroke()});
      pen([a[0]-24,a[1]-10],[a[0]-4,a[1]+6],[a[0]+14,a[1]-4],4,'#1c2350')});
    cel(P(p=>{p.moveTo(-70,440);p.lineTo(70,440);p.quadraticCurveTo(92,500,86,560);p.quadraticCurveTo(0,590,-86,560);p.quadraticCurveTo(-92,500,-70,440)}),C.pants,lw);g.fillStyle=C.pants;g.beginPath();g.ellipse(-42,556,40,26,0,0,TAU);g.ellipse(42,556,40,26,0,0,TAU);g.fill();pen([0,470],[4,530],[0,600],4.5,'#1c2350')}
  // 목과 셔츠
  const nk=P(p=>{p.moveTo(-28,80);p.lineTo(28,80);p.quadraticCurveTo(26,150,46,186);p.lineTo(-46,186);p.quadraticCurveTo(-26,150,-28,80)});cel(nk,C.skin,lw,'#7a3340');clipTo(nk,()=>{g.fillStyle=C.skinS;g.beginPath();g.moveTo(-40,80);g.lineTo(40,80);g.lineTo(40,160);g.quadraticCurveTo(0,150,-34,122);g.fill()});
  const to=P(p=>{p.moveTo(-34,160);p.quadraticCurveTo(-70,172,-104,190);p.quadraticCurveTo(-112,230,-88,290);p.quadraticCurveTo(-66,370,-72,456);p.lineTo(72,456);p.quadraticCurveTo(66,370,88,290);p.quadraticCurveTo(112,230,104,190);p.quadraticCurveTo(70,172,34,160);p.quadraticCurveTo(0,216,-34,160);p.closePath()});
  cel(to,C.shirt,lw);clipTo(to,()=>{g.fillStyle=C.shirtS;g.beginPath();g.moveTo(58,150);g.quadraticCurveTo(40,300,30,470);g.lineTo(130,470);g.lineTo(130,150);g.fill();g.beginPath();g.moveTo(-60,168);g.quadraticCurveTo(0,250,62,166);g.lineTo(40,140);g.lineTo(-40,140);g.fill()});
  pen([-84,300],[-50,330],[-22,322],4,'#8d95cc');pen([-70,430],[-40,404],[-30,372],4,'#8d95cc');pen([66,400],[40,420],[10,412],4,'#7b84c0');pen([0,232],[3,340],[0,452],3,'#a3abda');
  const cx=fl*26*Math.sin(t*7),cy=mix(352,250,fl);pen([-36,176],[-26,270],[cx,cy],9,C.lace,.6);pen([36,176],[28,270],[cx,cy],9,C.lace,.6);g.save();g.translate(cx,cy);g.rotate(fl*(.6+.4*Math.sin(t*8)));cel(rr(-25,0,50,66,6),C.card,lw*.8);g.fillStyle='#fff';g.fillRect(-17,10,34,30);g.fillStyle=C.hair;g.beginPath();g.arc(0,22,8,0,TAU);g.fill();g.fillRect(-11,31,22,9);g.fillStyle='#b98a1e';g.fillRect(-17,46,34,4);g.fillRect(-17,54,22,4);g.restore();
  for(const k of[-1,1]){cel(poly([k*30,146],[k*58,170],[k*40,214],[k*4,196]),C.shirt,lw);g.fillStyle=k>0?C.shirtS:'#eceffc';g.fill(poly([k*34,176],[k*54,172],[k*40,208],[k*16,196]))}
  [0,1].forEach(i=>{const k=i?1:-1,sh=[k*90,214],e=pt(sh,arms[i][0],165),w=pt(e,arms[i][1],150);hand(w,arms[i][1],i?-1:1,splay,lw);
    group([[limb(sh,e,26,20),C.skin],[limb(e,w,20,14),C.skin]],lw,'#7a3340');const fa=limb(e,w,20,14);clipTo(fa,()=>{g.strokeStyle=C.skinS;g.lineWidth=12;g.beginPath();g.moveTo(e[0]+16,e[1]);g.lineTo(w[0]+12,w[1]);g.stroke()});
    const m=pt(sh,arms[i][0],104),sl=limb(sh,m,35,31);cel(sl,C.shirt,lw);clipTo(sl,()=>{g.strokeStyle=C.shirtS;g.lineWidth=24;g.beginPath();g.moveTo(sh[0]+30,sh[1]);g.lineTo(m[0]+26,m[1]+10);g.stroke()});g.fillStyle=C.shirt;g.beginPath();g.arc(sh[0]-k*14,sh[1]+4,27,0,TAU);g.fill();pen([sh[0]-k*4,sh[1]+30],[sh[0]+k*6,sh[1]+48],[sh[0]+k*18,sh[1]+52],3.5,'#8d95cc')});
  head(()=>{face(t,{...f,fl},lw);hairFront(t,fl,lw)});g.restore()}
function bag(x,y,s,r){g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);cel(P(p=>{p.roundRect(-34,-96,68,40,14)}),null,9,INK);g.strokeStyle='#8a3350';g.lineWidth=9;g.stroke(rr(-34,-96,68,40,14));const b=rr(-100,-70,200,140,24);cel(b,C.bag,5.5);clipTo(b,()=>{g.fillStyle=C.bagS;g.fillRect(-100,24,200,60);g.fillRect(60,-80,60,160);g.fillStyle='#ffb0c0';g.fillRect(-82,-56,70,9)});cel(rr(-16,-14,32,26,6),C.card,4);g.restore()}

// ---------- 배경 ----------
function shaftBG(scroll){g.fillStyle=grad(0,0,W,H,[0,'#3c56b8'],[.5,'#2b3b92'],[1,'#1a2160']);g.fillRect(0,0,W,H);const FHp=980,o=((scroll%FHp)+FHp)%FHp;
  for(let k=-1;k<3;k++){const y=k*FHp+o-200;const n=31-Math.floor(scroll/FHp)*-1-k;
    g.fillStyle=grad(0,y,0,y+90,[0,'#7f9ae6'],[1,'#4a62bd']);g.fillRect(0,y,W,84);g.fillStyle='#1a2160';g.fillRect(0,y+84,W,14);
    g.fillStyle='#18205c';g.fillRect(346,y+250,388,740);g.fillStyle=grad(360,0,720,0,[0,'#8fb8f2'],[.49,'#5c84d4'],[.5,'#1a2160'],[.51,'#7ba4ea'],[1,'#4569bd']);g.fillRect(364,y+268,352,720);g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(390,y+268);g.lineTo(470,y+268);g.lineTo(400,y+700);g.lineTo(364,y+700);g.fill();
    g.fillStyle='#8ff5dd';g.fillRect(420,y+205,240,18);glow(540,y+214,220,'rgba(90,255,215,.35)');
    cel(rr(772,y+300,96,74,8),'#141a4c',3);g.fillStyle='#ffd98a';g.font='900 52px PT';g.textAlign='center';g.textBaseline='middle';g.fillText(((n%60)+60)%60||60,820,y+340);
    for(const x of[60,985]){g.fillStyle='#24307e';g.fillRect(x-24,y+98,60,FHp-98)}}
  for(const x of[112,968]){g.fillStyle=INK;g.fillRect(x-25,0,50,H);g.fillStyle=grad(x-20,0,x+20,0,[0,'#eef4ff'],[.35,'#eef4ff'],[.36,'#a9bdea'],[.7,'#a9bdea'],[.71,'#6b80bf'],[1,'#6b80bf']);g.fillRect(x-20,0,40,H);for(let k=-1;k<6;k++){const y=k*490+(o%490);cel(rr(x-40,y,80,34,5),'#8ea4dc',4)}}}
const shafts=(a=.16)=>{g.save();g.globalCompositeOperation='screen';[[620,90],[800,150],[1010,60],[1140,120]].forEach(([x,w])=>{g.fillStyle=grad(x,0,x-600,H*.85,[0,`rgba(200,222,255,${a})`],[1,'rgba(200,222,255,0)']);g.beginPath();g.moveTo(x,-10);g.lineTo(x+w,-10);g.lineTo(x+w-760,H*.9);g.lineTo(x-760,H*.9);g.fill()});g.restore()};
// 꼬인 강철 줄
function rope(pts,w,hot=0){g.lineCap='butt';g.lineJoin='round';const p=P(q=>{q.moveTo(...pts[0]);for(let i=1;i<pts.length-1;i++)q.quadraticCurveTo(...pts[i],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);q.lineTo(...pts.at(-1))});
  g.strokeStyle=INK;g.lineWidth=w+Math.max(5,w*.16);g.stroke(p);g.strokeStyle=hot?'#bff6ff':'#d5def6';g.lineWidth=w;g.stroke(p);
  let acc=0;const st=w*.62;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[0]-a[0])/d,(b[1]-a[1])/d];for(;acc<d;acc+=st){const c=[a[0]+n[0]*acc,a[1]+n[1]*acc],u=[-n[1],n[0]],q=(s,v)=>[c[0]+u[0]*s*w+n[0]*v*w,c[1]+u[1]*s*w+n[1]*v*w];g.fillStyle=hot?'#3aa9d8':'#7587bd';g.beginPath();g.moveTo(...q(-.5,-.34));g.quadraticCurveTo(...q(0,.06),...q(.5,.3));g.lineTo(...q(.5,.46));g.quadraticCurveTo(...q(0,.26),...q(-.5,-.24));g.fill();if(w>40)pen(q(-.44,-.42),q(0,-.08),q(.46,.16),w*.05,INK)}acc-=d}
  if(w>16){g.save();g.globalAlpha=.4;g.strokeStyle='#26337c';g.lineWidth=w*.26;g.translate(w*.34,0);g.stroke(p);g.restore()}}
function fray(x,y,w,dir,sd){for(let i=0;i<9;i++){const u=(i/8-.5),a=u*2.1;pen([x+u*w*.8,y],[x+u*w*1.2,y+dir*w*.7],[x+Math.sin(a)*w*1.5+hash(sd+i)*w*.3,y+dir*(w*(.9+hash(sd+i*3)*.8))],w*.13,INK,.35);pen([x+u*w*.8,y],[x+u*w*1.2,y+dir*w*.7],[x+Math.sin(a)*w*1.5+hash(sd+i)*w*.3,y+dir*(w*(.9+hash(sd+i*3)*.8))],w*.075,'#dfe7fb',.35)}}
function spark(x,y,u,sd,n=22,sp=900,dir=null,sp2=1.5){if(u<0)return;for(let i=0;i<n;i++){const L=.22+.36*hash(sd+i*3.3),k=u/L;if(k>=1)continue;const a=dir===null?hash(sd+i)*TAU:dir+(hash(sd+i)-.5)*sp2,v=sp*(.35+.75*hash(sd+i*1.9)),px=x+Math.cos(a)*v*u,py=y+Math.sin(a)*v*u+900*u*u,q=Math.max(0,u-.045),qx=x+Math.cos(a)*v*q,qy=y+Math.sin(a)*v*q+900*q*q,w=11*(1-k)+2;pen([qx,qy],[(px+qx)/2,(py+qy)/2],[px,py],w*1.9,'rgba(255,120,40,.75)',.7);pen([qx,qy],[(px+qx)/2,(py+qy)/2],[px,py],w,'#fff3b8',.7)}
  if(u<.12&&n>12){const r=170*(1-u/.12)+30;g.save();g.translate(x,y);g.fillStyle='#fffbe0';g.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU+sd,q=r*(i%2?.28:.7+.5*hash(sd+i));g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();g.restore();glow(x,y,r*3,'rgba(255,190,90,.8)')}}
// 승강기 칸 (단면)
const CW=640,CH=880;
function cabin(cx,top,t,lamp=1){const x=cx-CW/2,y=top,ix=74,iy=66;
  cel(rr(x-26,y-26,CW+52,CH+56,10),'#3a4690',6);cel(rr(cx-150,y-66,300,40,8),'#aebfee',5);
  g.fillStyle=lamp>.5?'#f7bd83':'#9a6f74';g.fillRect(x,y,CW,CH);
  g.fillStyle=lamp>.5?'#d98b5c':'#7a5264';g.fill(poly([x,y],[x+ix,y+iy],[x+ix,y+CH-iy],[x,y+CH]));g.fillStyle=lamp>.5?'#c67850':'#6a4659';g.fill(poly([x+CW,y],[x+CW-ix,y+iy],[x+CW-ix,y+CH-iy],[x+CW,y+CH]));
  g.fillStyle='#8f5561';g.fill(poly([x,y],[x+CW,y],[x+CW-ix,y+iy],[x+ix,y+iy]));g.fillStyle=grad(0,y+CH-iy,0,y+CH,[0,'#7a4458'],[1,'#935468']);g.fill(poly([x,y+CH],[x+CW,y+CH],[x+CW-ix,y+CH-iy],[x+ix,y+CH-iy]));
  g.fillStyle=lamp>.5?'rgba(255,240,205,.5)':'rgba(0,0,0,0)';g.fill(poly([x+ix+60,y+iy],[x+CW-ix-60,y+iy],[x+CW-ix,y+CH*.62],[x+ix,y+CH*.62]));
  for(let i=0;i<5;i++){const X=x+ix+i*(CW-2*ix)/4;pen([X,y+iy],[X,y+CH/2],[X,y+CH-iy],4,'#8a4b45')}
  pen([x+ix,y+iy],[cx,y+iy],[x+CW-ix,y+iy],5);pen([x+ix,y+CH-iy],[cx,y+CH-iy],[x+CW-ix,y+CH-iy],5);for(const k of[0,1]){const X=k?x+CW:x,Z=k?x+CW-ix:x+ix;pen([X,y],[(X+Z)/2,y+iy/2],[Z,y+iy],5);pen([X,y+CH],[(X+Z)/2,y+CH-iy/2],[Z,y+CH-iy],5)}
  cel(poly([x+130,y+14],[x+CW-130,y+14],[x+CW-160,y+44],[x+160,y+44]),lamp>.5?'#fffbe6':'#8f8796',4);if(lamp>.5)glow(cx,y+40,430,'rgba(255,214,140,.55)');
  cel(rr(x+ix+8,y+CH*.52,CW-2*ix-16,20,10),'#c9d6f6',4);
  cel(poly([x+CW-54,y+330],[x+CW-20,y+322],[x+CW-20,y+560],[x+CW-54,y+540]),'#b9c7ee',4);for(let i=0;i<4;i++){g.fillStyle=i===3?'#ffcf3a':'#fff';g.beginPath();g.ellipse(x+CW-37,y+368+i*46,8,11,0,0,TAU);g.fill()}
  for(const k of[-1,1])cel(rr(cx+k*(CW/2+34)-30,y+CH+4,60,50,8),'#ff7048',5)}
const cabinFront=(cx,top)=>{for(const k of[-1,1]){const X=cx+k*(CW/2+8);cel(rr(X-15,top-10,30,CH+26,5),'#b5c5f0',5);g.fillStyle='#f3f7ff';g.fillRect(X-10,top,8,CH)}};
// 칸 안쪽 (클로즈업 뒤)
function inside(t,{fall=0,lamp=1,z=1,blur=5}={}){g.save();g.filter=blur?`blur(${blur}px)`:'none';g.translate(W/2,H/2);g.scale(z,z);g.translate(-W/2,-H/2);g.fillStyle=grad(0,0,0,H,[0,lamp>.5?'#ffd9a0':'#7a5c78'],[.45,lamp>.5?'#eea06c':'#684a69'],[1,lamp>.5?'#a85c58':'#4a3355']);g.fillRect(-200,-200,W+400,H+400);
  for(let i=-1;i<7;i++){const X=i*216+60;g.fillStyle='rgba(130,60,60,.35)';g.fillRect(X,-200,9,H+400);g.fillStyle='rgba(255,240,210,.25)';g.fillRect(X+9,-200,7,H+400)}
  // 창문: 바깥 불빛이 지나간다
  g.fillStyle='#3b3f7c';g.fillRect(170,330,740,820);g.fillStyle=grad(0,350,0,1130,[0,'#2f49ad'],[1,'#1c2768']);g.fillRect(196,356,688,768);g.save();g.beginPath();g.rect(196,356,688,768);g.clip();
  if(fall){for(let i=0;i<30;i++){const X=196+hash(i)*688,L=180+hash(i+9)*420,Y=1500-((t*(2600+1700*hash(i+4))*fall+hash(i+30)*2200)%2200);g.fillStyle=grad(0,Y,0,Y+L,[0,'rgba(170,240,255,.95)'],[1,'rgba(120,180,255,0)']);g.fillRect(X,Y,5+hash(i+2)*16,L)}for(let k=0;k<2;k++){const Y=1500-((t*3100*fall+k*900)%1800);g.fillStyle='rgba(150,250,225,.9)';g.fillRect(196,Y,688,34)}}
  else{g.fillStyle='#6f8fdf';g.fillRect(196,700,688,60);g.fillStyle='#7ff0d6';g.fillRect(420,470,240,16)}
  g.fillStyle='rgba(255,255,255,.14)';g.fill(poly([260,356],[420,356],[240,1124],[196,1124],[196,620]));g.restore();
  g.fillStyle='#cfdcfb';g.fillRect(-200,1250,W+400,44);g.fillStyle='#8ba0d8';g.fillRect(-200,1282,W+400,14);g.restore();if(lamp>.5){glow(540,-60,900,'rgba(255,220,150,.55)')}else{g.fillStyle='rgba(30,25,90,.35)';g.fillRect(0,0,W,H)}}

// ---------- 만화 효과 ----------
function focus(cx,cy,k,sd,col='255,255,255',inner=.42,n=84){for(let i=0;i<n;i++){const a=(i+hash(sd+i))/n*TAU,r=H*(inner+.17*hash(sd+i*3)),w=.004+.014*hash(sd+i*5);g.fillStyle=`rgba(${col},${k*(.45+.55*hash(sd+i*7))})`;g.beginPath();g.moveTo(cx+Math.cos(a)*r*.6,cy+Math.sin(a)*r);g.lineTo(cx+Math.cos(a-w)*H*1.2,cy+Math.sin(a-w)*H*1.2);g.lineTo(cx+Math.cos(a+w)*H*1.2,cy+Math.sin(a+w)*H*1.2);g.fill()}}
function rush(t,k,col='255,255,255'){for(let i=0;i<40;i++){const L=hash(i)>.5,x=L?hash(i+3)*190:W-hash(i+3)*190,l=260+hash(i+6)*620,y=H+400-((t*(3600+2400*hash(i+8))+hash(i+1)*3400)%3400);g.fillStyle=grad(0,y,0,y+l,[0,`rgba(${col},${k})`],[1,`rgba(${col},0)`]);g.fillRect(x,y,3+hash(i+5)*9,l)}}
function cutin(u,d,y){if(u<0||u>d)return;const k=outC(u*9)*(1-ease((u-d+.12)/.12)),h=430*k;if(h<4)return;const b=poly([-30,y-h/2+66],[W+30,y-h/2-66],[W+30,y+h/2-66],[-30,y+h/2+66]);
  clipTo(b,()=>{const t=Math.floor(u*12)/12,sh=9*Math.sin(t*80);g.fillStyle=C.skin;g.fillRect(0,y-300,W,600);g.fillStyle=grad(0,y-220,0,y+90,[0,'rgba(78,82,195,.7)'],[1,'rgba(78,82,195,0)']);g.fillRect(0,y-300,W,420);
    for(const s of[-1,1]){eye(W/2+s*236+sh,y+36,3.5,{open:1.12+.05*Math.sin(t*40),iris:.6,lx:.25*Math.sin(t*30),k:s});pen([W/2+s*110+sh,y-196],[W/2+s*250,y-216],[W/2+s*420+sh,y-128],30,'#26317a',.42);for(let q=0;q<4;q++)pen([W/2+s*(352+q*26)+12,y+118],[W/2+s*(352+q*26),y+140],[W/2+s*(352+q*26)-14,y+164],7,'rgba(225,80,95,.8)')}
    const L=[];for(let i=0;i<9;i++)L.push([tuftP(i*142-24+sh*.6,y-330,rad((i-4)*2.4),190+90*hash(i+4),170,i%2?14:-14),i]);group(L.map(([p])=>[p,C.hair]),8,'#1a1f52');for(let i=0;i<9;i++){g.fillStyle=C.hairS;g.fill(tuftHalf(i*142-24+sh*.6,y-330,rad((i-4)*2.4),190+90*hash(i+4),170,i%2?14:-14))}});
  g.lineJoin='miter';g.lineWidth=30;g.strokeStyle='#14102b';g.stroke(b);g.lineWidth=14;g.strokeStyle='#fff';g.stroke(b)}

// ---------- 컷 ----------
const SNAP1=[.95,.3,2.1,2.75,1.75,1.4],SNAP4=[12.36,12.42,-9,12.3,12.4,12.48],TRIP=15.7,BITE=17.2,STOP=19.1,HIT=[2.75,12.48,15.7],END=25.1;
const pct=t=>t<13.8?100:t<TRIP?100+15*Math.pow((t-13.8)/(TRIP-13.8),1.6):t<BITE?115+8*ease((t-TRIP)/(BITE-TRIP)):t<STOP?123*(1-Math.pow((t-BITE)/(STOP-BITE),1.4)):0;
const jolt=(t,T)=>T.reduce((s,a)=>t>a?s+26*Math.exp(-(t-a)*7)*Math.sin((t-a)*34):s,0);
function wide(t,{snap,dy=0,top=770,g1,lamp=1,scroll=0,bagUp=0}){const y=top+dy;shaftBG(scroll);paint(.7);shafts(.13);
  for(let i=0;i<6;i++){const x=540+(i-2.5)*40,u=t-snap[i],by=y-230-90*hash(i+3);if(u<0){rope([[x,-40],[x+(u>-1?3*Math.sin(t*70+i*2):0),y/2],[x,y-60]],17);continue}
    const up=by-150*(1-Math.exp(-7*u))-900*u*u-120*u;if(up>-300){const p=[];for(let k=0;k<=14;k++){const d=k/14,w=130*Math.min(1,u*8)*Math.exp(-u*1.5)*(1-d);p.push([x+w*Math.sin(d*9+u*16+i),mix(up,-400,d)])}rope(p,17);fray(p[0][0],p[0][1],17,1,i*20)}
    const s=i<3?-1:1,L=by-y+60,q=[];let a=0,X=x,Y=y-60;const bend=(2.5+hash(i))*outC(u*2.4)*(1+.2*Math.sin(u*16)*Math.exp(-u*3));for(let k=0;k<=14;k++){q.push([X,Y]);a+=bend/14;X+=Math.sin(a)*s*-L/11;Y+=Math.cos(a)*L/11}rope(q,17);fray(q[14][0],q[14][1],17,Math.cos(a)>0?-1:1,i*31);spark(x,by,u,i*50,18,700)}
  cabin(540,y,t,lamp);bag(735,y+CH-104-bagUp*180,.62,bagUp*(.5+.4*Math.sin(t*3)));girl({x:510,y:y+248,s:.5,...g1});cabinFront(540,y)}
function s1(t,tw){const sh=SNAP1.reduce((s,a)=>s+(t>a?Math.exp(-(t-a)*9):0),0),n=SNAP1.filter(a=>a<t).length,fk=n&&hash(Math.floor(t*20))>.72?0:1;
  if(t<1.55){g.save();const z=mix(1,1.07,t/1.55);g.translate(540+sh*8*Math.sin(t*90),1150+sh*8*Math.sin(t*77));g.scale(z,z);g.translate(-540,-1150);wide(t,{snap:SNAP1,dy:jolt(t,SNAP1),lamp:fk,g1:{t:tw,tilt:.03*Math.sin(tw*5),arms:n?[[-.45,-.1],[.45,.1]]:[[-.12,-.05],[.12,.05]],splay:n?.8:0,f:{ex:'o',ly:-.8,open:n>1?1.12:1,iris:n>1?.82:1,brow:.8,sweat:n?1:0}}});g.restore()}
  else if(t<2.45){const u=t-1.55;inside(t,{lamp:fk,z:1.15,blur:7});const z=mix(1,1.09,ease(u));girl({x:540+sh*9*Math.sin(t*95),y:1130+sh*10*Math.sin(t*80),s:2.75*z,bust:1,t:tw,tilt:-.05,arms:[[-.3,2.6],[.3,-2.6]],splay:.6,f:{ex:'o',ly:-.9,lx:.15,open:1.05,iris:.82,brow:1,sweat:1.1,gloom:.55,j:2*Math.sin(tw*60)}});if(!fk){g.fillStyle='rgba(22,20,80,.38)';g.fillRect(0,0,W,H)}focus(540,1090,.35,Math.floor(t*12),'255,255,255',.46)}
  else lastRope(t)}
function lastRope(t){const u=t-2.75;g.fillStyle=grad(0,0,W,H,[0,'#4b68cf'],[.5,'#2b3b92'],[1,'#141a52']);g.fillRect(0,0,W,H);paint(.8);g.save();g.filter='blur(10px)';g.fillStyle='rgba(140,170,240,.5)';g.fillRect(40,0,120,H);g.fillRect(930,0,90,H);g.restore();const s=(5+9*clamp((t-2.45)*3.4))*Math.sin(t*140),x=540+s;
  if(u<0){rope([[x,-60],[x+s*.6,700],[x,1300],[x,2000]],210);const k=clamp((t-2.45)/.3);for(let i=0;i<4;i++){const q=outC(k*1.4-i*.22);if(q<=0)continue;const d=i%2?1:-1,y=1050+i*46;pen([x+d*95,y],[x+d*(95+150*q),y-50*q],[x+d*(95+190*q),y-(210+60*i)*q],40,INK,.3);pen([x+d*95,y],[x+d*(95+150*q),y-50*q],[x+d*(95+190*q),y-(210+60*i)*q],26,'#dfe7fb',.3)}}
  else{const a=1090-1900*u-140*outC(u*10),b=1130+1500*u+120*outC(u*10);rope([[x,-200],[x+50*Math.sin(u*40),a*.6],[x+80*Math.sin(u*46),a]],210);fray(x+80*Math.sin(u*46),a,210,1,4);rope([[x,b],[x-20,b+500],[x,2700]],210);fray(x,b,210,-1,40);spark(x,1110,u,77,46,2300)}
  focus(540,1100,.75,Math.floor(t*12),'255,255,255',.34)}
function s2(t,tw){const f=Math.min(t,5.6),ft=Math.min(tw,5.58),u=f-3,fz=t>5.6;
  if(t<4.35){const r=.07*Math.sin(f*3.1)-.05;g.save();g.translate(540,960);g.rotate(r);g.scale(1.16,1.16);g.translate(-540,-960);inside(f,{fall:1,blur:2.5});g.restore();rush(f,.75);
    bag(860+30*Math.sin(ft*3),1130-u*90,1.25,.5+u*.7);girl({x:520+14*Math.sin(ft*5),y:640-24*u+12*Math.sin(ft*7),s:.96+.05*u,rot:.12+.1*Math.sin(ft*2.6),t:ft,fl:ease(u*3+.2),tilt:-.08,splay:1,arms:[[-2.35+.16*Math.sin(ft*9),-2.75+.2*Math.sin(ft*8)],[2.2+.16*Math.sin(ft*8+1),2.8+.2*Math.sin(ft*9)]],legs:[[-.2+.08*Math.sin(ft*7),-.42],[.34,-.75+.14*Math.sin(ft*8)]],f:{ex:'scream',open:1.04,iris:.68,brow:1,sweat:1,gloom:.6,j:4*Math.sin(ft*50)}});focus(540,900,.7,Math.floor(f*12))}
  else{const v=f-4.35,z=1+.1*ease(v);inside(f,{fall:1.1,blur:8,z:1.25});rush(f,.85);const s=fz?0:1;girl({x:540+s*9*Math.sin(f*97),y:810+s*11*Math.sin(f*83),s:2.85*z,rot:-.1+.03*Math.sin(ft*4),bust:1,t:ft,fl:1,splay:1,arms:[[-2.0,-3.0],[2.0,3.0]],f:{ex:'scream',open:1.06,iris:.66,brow:1.1,sweat:1.3,gloom:.9,yw:-.1,j:5*Math.sin(ft*55)}});focus(540,980,.75,Math.floor(f*12),'255,255,255',.44)}
  if(fz){g.save();g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='multiply';g.fillStyle='#8c90b8';g.fillRect(0,0,W,H);g.restore();focus(540,980,.55,7,'16,12,40',.45);const k=Math.exp(-(t-5.6)*9)*.85;g.fillStyle=`rgba(255,255,255,${k})`;g.fillRect(0,0,W,H)}}
function s3(t){const u=t-7.2,h=t<9.2?Math.floor((t-7.75)/.2):-1,z=mix(1.12,1,ease(u/4)),j=jolt(t,[9.4]);g.save();g.translate(540,1100);g.scale(z,z);g.rotate(mix(-.04,.0,ease(u/4)));g.translate(-540,-1100+j);
  g.save();g.filter='blur(6px)';g.translate(-324,-560);g.scale(1.6,1.6);shaftBG(180);g.restore();paint(.8);
  const q=t-9.4;for(let i=0;i<6;i++){const x=540+(i-2.5)*158;if(i===2&&q>0){const up=760-160*outC(q*8)-900*q*q-200*q;if(up>-400){const p=[];for(let k=0;k<=10;k++){const d=k/10;p.push([x+150*Math.exp(-q*2)*(1-d)*Math.sin(d*7+q*18),mix(up,-500,d)])}rope(p,80);fray(p[0][0],p[0][1],80,1,9)}
      const L=[];let a=0,X=x,Y=1490;const bd=2.9*outC(q*2.6)*(1+.2*Math.sin(q*16)*Math.exp(-q*3));for(let k=0;k<=16;k++){L.push([X,Y]);a+=bd/16;X-=Math.sin(a)*43;Y-=Math.cos(a)*43}rope(L,80);fray(X,Y,80,Math.cos(a)<0?1:-1,60);spark(x,760,q,120,34,1300);continue}
    const hot=t>7.75&&h===i&&h<6;rope([[x,-300],[x+(q>0?4*Math.sin(t*60+i)*Math.exp(-q*2):0),600],[x,1500]],80,hot);if(hot){glow(x,900,420,'rgba(70,210,255,.55)');g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(90,220,255,.22)';g.fillRect(x-60,-300,120,1800);g.restore()}
    cel(rr(x-56,1440,112,90,14),'#8fa3dd',6);g.fillStyle='#d9e4ff';g.fillRect(x-44,1450,18,68)}
  cel(rr(-60,1520,1200,150,16),grad(0,1520,0,1670,[0,'#cfdcff'],[.3,'#cfdcff'],[.31,'#93a7df'],[1,'#6f84c6']),8);for(let i=0;i<7;i++){cel(P(p=>p.arc(66+i*158,1600,22,0,TAU)),'#5a6db3',5);pen([54+i*158,1592],[66+i*158,1598],[78+i*158,1608],6)}g.fillStyle='#232c74';g.fillRect(-60,1678,1200,600);g.restore();shafts(.16)}
function s4(t,tw){const T=12.48,d=Math.max(0,t-T),n=SNAP4.filter(a=>a<t).length,sh=d>0?1:.25;g.save();g.translate(sh*8*Math.sin(t*90),sh*8*Math.sin(t*77));wide(t,{snap:SNAP4,top:d?640+Math.min(150,900*d*d):640,dy:jolt(t,[12.3,12.4]),scroll:-1500*d*d-300*d,bagUp:ease(d*2),g1:{t:tw,fl:ease(d*2.2),splay:d>0?1:.5,rot:d?.08*Math.sin(tw*4):0,arms:d>.1?[[-1.9+.2*Math.sin(tw*9),-2.5],[1.9+.2*Math.sin(tw*8),2.5]]:[[-.4,-.1],[.4,.1]],...(d>.2?{legs:[[-.18,-.4],[.3,-.6]]}:{}),f:{ex:d>0?'scream':'o',ly:d>0?0:-.9,open:1.05,iris:d>0?.68:.85,brow:1,sweat:1,gloom:d>0?.6:.2,j:4*Math.sin(tw*50)}}});g.restore();if(d>.05){rush(t,.7);focus(540,980,.55,Math.floor(t*12))}cutin(t-12.62,1.05,560)}
const steel=(cx,cy,a=0)=>{const q=g.createConicGradient(a,cx,cy);[[0,'#a9bbea'],[.1,'#a9bbea'],[.101,'#f6f9ff'],[.17,'#f6f9ff'],[.171,'#c5d3f7'],[.36,'#c5d3f7'],[.361,'#7488c6'],[.52,'#7488c6'],[.521,'#dfe8ff'],[.6,'#dfe8ff'],[.601,'#9db0e4'],[.84,'#9db0e4'],[.841,'#6478b8'],[1,'#6478b8']].forEach(s=>q.addColorStop(...s));return q};
function s5(t){const u=t-13.8,lock=t>TRIP,e=Math.min(u,TRIP-13.8);let a=4*e+1.6*e*e;if(lock)a+=.07*Math.exp(-(t-TRIP)*10)*Math.sin((t-TRIP)*50);const o=clamp((pct(Math.min(t,TRIP))-100)/15)*.75,k=lock?18*Math.exp(-(t-TRIP)*8):1.5,cx=540,cy=1090,R=390;
  g.fillStyle=grad(0,0,W,H,[0,'#4a61c0'],[.55,'#2a3688'],[1,'#151a50']);g.fillRect(0,0,W,H);for(let i=0;i<4;i++){g.fillStyle='rgba(20,24,80,.4)';g.fillRect(0,300+i*470,W,10);g.fillStyle='rgba(160,190,255,.2)';g.fillRect(0,310+i*470,W,6)}paint(.9);
  g.save();g.translate(cx,cy);g.rotate(-.03);const z=mix(.94,1.03,ease(u/3));g.scale(z,z);g.translate(-cx+k*Math.sin(t*90),-cy+k*Math.sin(t*75));
  g.save();g.globalAlpha=.4;g.fillStyle='#0d1140';g.beginPath();g.arc(cx-50,cy+60,R+30,0,TAU);g.fill();g.restore();cel(poly([cx-80,cy],[cx+80,cy],[cx+150,2100],[cx-150,2100]),grad(cx-120,0,cx+120,0,[0,'#6a7dc2'],[.4,'#6a7dc2'],[.41,'#3b4a96'],[1,'#2a3578']),8);
  for(const s of[-1,1])rope([[cx+s*R,cy],[cx+s*R,cy+500],[cx+s*R,2200]],44);
  cel(P(p=>p.arc(cx,cy,R+30,0,TAU)),steel(cx,cy,.4),9);cel(P(p=>p.arc(cx,cy,R-26,0,TAU)),steel(cx,cy,2.4),6);cel(P(p=>p.arc(cx,cy,R-62,0,TAU)),'#27317c',6);
  const holes=P(p=>p.arc(cx,cy,R-66,0,TAU));clipTo(holes,()=>{g.fillStyle='#1a2060';g.beginPath();g.moveTo(cx-R,cy-R);g.lineTo(cx+R,cy-R);g.lineTo(cx-R,cy+R*.5);g.fill();g.save();g.translate(cx,cy);g.rotate(a);for(let i=0;i<5;i++){g.rotate(TAU/5);cel(P(p=>{p.moveTo(-34,-40);p.lineTo(-24,-R);p.lineTo(24,-R);p.lineTo(34,-40);p.closePath()}),'#8397d6',6);g.fillStyle='#c3d1fa';g.fillRect(-22,-R,10,R-50)}g.restore();
    if(!lock&&u>.4){g.strokeStyle=`rgba(220,235,255,${.28*u/1.9})`;for(let i=0;i<9;i++){g.lineWidth=4+8*hash(i);g.beginPath();const r=120+i*24,b=a*1.0+i*1.7;g.arc(cx,cy,r,b,b+1.1);g.stroke()}}});
  g.save();g.translate(cx,cy);g.rotate(a);for(const s of[0,1]){g.save();g.rotate(s*Math.PI);g.translate(128,-20);g.rotate(o);const b=P(p=>{p.moveTo(-38,-24);p.quadraticCurveTo(0,-50,40,-22);p.quadraticCurveTo(82,110,48,216);p.quadraticCurveTo(0,246,-46,206);p.quadraticCurveTo(-6,100,-38,-24)});cel(b,'#ff7a48',8);clipTo(b,()=>{g.fillStyle='#d84a34';g.beginPath();g.moveTo(30,-60);g.quadraticCurveTo(52,100,10,240);g.lineTo(100,250);g.lineTo(100,-60);g.fill();g.fillStyle='#ffc29a';g.fill(P(p=>p.ellipse(-4,40,9,52,-.1,0,TAU)))});cel(P(p=>p.arc(0,0,20,0,TAU)),'#dbe5ff',5);g.restore()}g.restore();
  cel(P(p=>p.arc(cx,cy,74,0,TAU)),steel(cx,cy,.8),8);cel(P(p=>p.arc(cx,cy,28,0,TAU)),'#4a5aa6',5);
  g.save();g.translate(1040,560);g.rotate(lock?mix(-.1,-.62,outC((t-TRIP)*12)):-.1);cel(P(p=>{p.moveTo(30,-50);p.lineTo(-250,-20);p.lineTo(-300,60);p.lineTo(-220,50);p.lineTo(30,50);p.closePath()}),'#ff7a48',8);g.fillStyle='#d84a34';g.fill(poly([26,14],[-232,24],[-286,52],[-220,46],[26,46]));cel(P(p=>p.arc(0,0,44,0,TAU)),'#dbe5ff',7);g.restore();
  if(lock)spark(cx+250,cy-330,t-TRIP,900,60,1500);g.restore();if(lock)focus(cx+200,cy-250,.85*(1-clamp((t-TRIP)/.8)),Math.floor(t*12),'255,240,190',.3)}
function s6(t){const u=t-16.8,b=ease((t-16.9)/(BITE-16.9)),v=pct(t)/123,bite=t>BITE&&t<STOP,k=bite?16*v+3:1;let tr=0;for(let s=16.8;s<Math.min(t,STOP);s+=1/120)tr+=pct(s)/123/120;
  g.fillStyle=grad(0,0,W,H,[0,'#34429a'],[1,'#141848']);g.fillRect(0,0,W,H);paint(.9);g.save();g.translate(540,960);const z=mix(1.0,1.14,ease(u/2.6));g.scale(z,z);g.rotate(-.1);g.translate(-540+k*Math.sin(t*93),-960+k*Math.sin(t*71));
  for(const s of[-1,1]){const h=poly([540+s*130+s*70,380],[540+s*640,380],[540+s*640,1560],[540+s*470,1560]);cel(h,'#4a5aa8',9);clipTo(h,()=>{g.fillStyle='#35418a';g.fillRect(s>0?860:-160,380,360,1200);g.fillStyle='#7f94da';g.fill(poly([540+s*200,380],[540+s*230,380],[540+s*500,1560],[540+s*470,1560]))});for(const y of[500,1440]){cel(P(p=>p.arc(540+s*560,y,36,0,TAU)),'#c9d6fb',7);pen([540+s*560-18,y-10],[540+s*560,y],[540+s*560+18,y+10],8)}}
  g.fillStyle=INK;g.fillRect(418,-300,244,2600);g.fillStyle=grad(428,0,652,0,[0,'#f4f8ff'],[.2,'#f4f8ff'],[.201,'#c3d1f6'],[.66,'#c3d1f6'],[.661,'#8296d2'],[1,'#8296d2']);g.fillRect(428,-300,224,2600);
  const off=(tr*3400)%520;for(let i=-1;i<6;i++){const y=i*520-off;g.fillStyle='rgba(38,46,120,.75)';g.fillRect(428,y,224,18);for(let q=0;q<5;q++){const X=440+hash(q+i+9)*190,l=(80+260*v)*(.4+hash(q+3));pen([X,y+60+q*70],[X,y+60+q*70+l/2],[X,y+60+q*70+l],5,'rgba(60,72,150,.5)')}}
  for(const s of[-1,1]){const dx=s*46*(1-b),dy=130*(1-b),X=540+s*112+dx,w=poly([X,470+dy],[X+s*66,470+dy],[X+s*322,1480+dy],[X,1480+dy]);cel(w,'#ff7a48',10);clipTo(w,()=>{g.fillStyle='#d84a34';g.fill(poly([X+s*66,470+dy],[X+s*322,1480+dy],[X+s*220,1480+dy],[X+s*30,470+dy]));g.fillStyle='#ffc29a';g.fillRect(s>0?X+12:X-26,500+dy,14,900);if(bite){g.fillStyle=(s>0?grad(X,0,X+130,0,[0,`rgba(255,240,150,${v*.8})`],[1,'rgba(255,220,120,0)']):grad(X,0,X-130,0,[0,`rgba(255,250,190,${v})`],[1,'rgba(255,220,120,0)']));g.fillRect(X-200,400,400,1200)}});for(let i=0;i<12;i++)pen([X,540+i*76+dy],[X+s*16,548+i*76+dy],[X+s*34,540+i*76+dy],9)}
  if(bite){for(const s of[-1,1]){glow(540+s*112,560,360+60*hash(Math.floor(t*24)),'rgba(255,150,50,.6)',.25+.35*v);const c=.3;for(let q=0;q<6;q++){const ph=(t+q*c/6)%c;if(t-ph>BITE)spark(540+s*112,560+260*hash(q+Math.floor((t-ph)*20)),ph+.02,Math.floor((t-ph)*50)*7+q+s*400,Math.ceil(9*v)+3,1700*v+300,s>0?-1.0:-2.14,1.3)}}}
  if(t>STOP){const q=t-STOP;for(let i=0;i<14;i++){const s=i%2?1:-1,r=(40+90*hash(i))*outC(q*5+.2)*clamp(1.15-q*3.4);g.fillStyle=i%3?'#c9d3f5':'#eef2ff';g.beginPath();g.arc(540+s*(130+q*420*hash(i+5)),620+i*46-q*160,r,0,TAU);g.fill()}g.globalAlpha=1}
  g.restore();if(bite)focus(540,900,.7*v,Math.floor(t*12),'255,232,180',.4)}
function s7(t,tw){const u=t-19.4;inside(t,{blur:7,z:1.15});const calm=ease((u-.75)/.4),blow=u>1.35;
  girl({x:540,y:850+30*Math.exp(-u*5)*Math.cos(u*20)+7*Math.sin(tw*3.2),s:mix(2.5,2.62,ease(u/2.4)),bust:1,t:tw,fl:1-outC(u*3.2),tilt:calm*.07,arms:[[-.25,mix(2.3,.0,0)],[.3,.05]],f:calm<.5?{ex:'o',open:1.04,iris:.84,brow:1,sweat:1,gloom:.3*(1-calm),lx:Math.sin(tw*4)*.5}:{ex:'sigh',shut:1,brow:.6,sweat:.7,blush:1}});
  if(blow){const q=u-1.35;for(let i=0;i<4;i++){g.globalAlpha=.85*clamp(1-q*1.05);g.fillStyle='#fff';g.beginPath();g.ellipse(660+q*170+i*36,1100+q*20-i*10,(26+12*i)*outC(q*3),(18+8*i)*outC(q*3),0,0,TAU);g.fill()}g.globalAlpha=1}shafts(.18)}
function s8(t,tw){if(t<23.05){const u=t-21.8,pr=ease((u-.35)/.3),on=u>.72;g.fillStyle=grad(0,0,W,H,[0,'#dbe5ff'],[.5,'#a9bcec'],[1,'#6f83c4']);g.fillRect(0,0,W,H);for(let i=0;i<30;i++){g.fillStyle=`rgba(255,255,255,${.06+.1*hash(i)})`;g.fillRect(0,hash(i+3)*H,W,3+hash(i)*9)}paint(.6);
    const B=(x,y,r,c,c2)=>{g.fillStyle='rgba(40,50,120,.35)';g.beginPath();g.arc(x+10,y+18,r+22,0,TAU);g.fill();cel(P(p=>p.arc(x,y,r+20,0,TAU)),steel(x,y,.5),7);const b=P(p=>p.arc(x,y,r,0,TAU));cel(b,c,6);clipTo(b,()=>{g.fillStyle=c2;g.beginPath();g.arc(x+r*.25,y+r*.3,r*1.02,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.arc(x-r*.06,y-r*.08,r*.86,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.ellipse(x-r*.4,y-r*.52,r*.26,r*.13,-.6,0,TAU);g.fill()})};
    g.save();g.translate(540,900);const z=mix(1,1.12,ease(u/1.2));g.scale(z,z);g.translate(-540,-900);[[300,360,'3'],[780,360,'4']].forEach(([x,y,n])=>{B(x,y,120,'#fffdf4','#d8dcf0');g.fillStyle='#46539c';g.font='900 130px PT';g.textAlign='center';g.textBaseline='middle';g.fillText(n,x,y+6)});
    const c=on?'#ffe14a':'#ffc22e';if(on)glow(540,860,760+60*Math.sin(t*26),'rgba(255,190,50,.85)');B(540,860,205,c,'#f09a1a');g.save();g.translate(540,850);g.scale(1.5,1.5);g.rotate(on?.12*Math.sin(t*50):0);g.fillStyle='#7a3b10';g.beginPath();g.moveTo(-62,40);g.quadraticCurveTo(-44,20,-42,-12);g.bezierCurveTo(-42,-62,42,-62,42,-12);g.quadraticCurveTo(44,20,62,40);g.closePath();g.fill();g.beginPath();g.arc(0,54,14,0,TAU);g.arc(0,-56,10,0,TAU);g.fill();g.restore();
    if(on)for(let i=0;i<3;i++){const q=((t-22.52)*1.6+i/3)%1;g.strokeStyle=`rgba(255,250,210,${1-q})`;g.lineWidth=18*(1-q)+3;g.beginPath();g.arc(540,860,250+q*420,0,TAU);g.stroke()}
    // 손가락
    g.save();g.translate(mix(1050,598,pr)+(on?5*Math.sin(t*50):0),mix(1700,1010,pr));g.rotate(-.5);const L=[[P(p=>{p.moveTo(-78,330);p.bezierCurveTo(-120,470,-110,640,-70,760);p.lineTo(-90,1500);p.lineTo(330,1500);p.lineTo(300,720);p.bezierCurveTo(360,560,330,360,250,300);p.closePath()}),C.skin],[P(p=>{p.moveTo(-66,40);p.bezierCurveTo(-60,-52,60,-52,66,40);p.lineTo(82,400);p.lineTo(-84,420);p.closePath()}),C.skin]];for(let i=0;i<3;i++)L.push([P(p=>p.roundRect(76+i*74,262+i*34,92,250,46)),C.skin]);L.push([P(p=>{p.moveTo(-90,560);p.bezierCurveTo(-60,430,60,430,190,500);p.bezierCurveTo(240,540,210,610,150,600);p.bezierCurveTo(60,580,-10,620,-60,720);p.closePath()}),C.skin]);
    group(L,9,'#7a3340');g.fillStyle=C.skinS;g.fill(P(p=>{p.moveTo(34,-10);p.quadraticCurveTo(66,100,60,400);p.lineTo(82,400);p.lineTo(66,40);p.closePath()}));for(let i=0;i<3;i++)g.fill(P(p=>p.roundRect(128+i*74,290+i*34,36,200,18)));pen([-90,560],[40,420],[190,500],12,'#a85a55');pen([190,500],[250,590],[150,602],10,'#a85a55');cel(P(p=>{p.moveTo(-36,20);p.bezierCurveTo(-34,-34,34,-34,36,20);p.quadraticCurveTo(0,44,-36,20)}),'#ffc6c0',4,'#c4736c');pen([-46,190],[0,204],[46,188],6,'#c4736c');pen([-40,206],[0,218],[38,206],4,'#c4736c');g.restore();g.restore();if(on)focus(540,860,.55,Math.floor(t*12),'255,250,210',.4)}
  else if(t<24.1){const u=t-23.05;inside(t,{blur:7,z:1.1});girl({x:540,y:850+8*Math.abs(Math.sin(tw*6))*(u<.4),s:mix(2.45,2.55,ease(u)),bust:1,t:tw,tilt:-.07,arms:[[-.2,0],[.8,3.42+.2*Math.sin(tw*13)]],splay:.75,f:{ex:'smile',shut:u<.35?0:2,brow:.4,blush:1.2,yw:.08}});shafts(.2);for(let i=0;i<7;i++){const q=(u*1.2+hash(i))%1,x=130+hash(i+4)*820,y=520+hash(i+7)*620-q*80,r=26*Math.sin(q*Math.PI);g.fillStyle='#fff8d2';g.beginPath();for(let k=0;k<8;k++){const a=k/8*TAU,R=k%2?r*.22:r;g.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)}g.fill()}}
  else wide(t,{snap:Array(6).fill(99),lamp:1,g1:{t:tw,f:{ex:'flat',ly:-.6*ease((t-24.4)*3),brow:.3},arms:[[-.12,-.05],[.12,.05]]}})}
// ---------- 마무리 ----------
const small=mk(270,480),sc=small.getContext('2d'),grain=mk(256,256);{const q=grain.getContext('2d'),d=q.createImageData(256,256);for(let i=0;i<65536;i++){const v=hash(i*.37)*255;d.data.set([v,v,v,255],i*4)}q.putImageData(d,0,0)}
function txt(s,x,y,px,col,w=900,line=9){g.font=`${w} ${px}px PT`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#0A0A0A';g.lineWidth=line*2;g.strokeText(s,x,y);g.fillStyle=col;g.fillText(s,x,y)}
window.renderAt=t=>{const tw=Math.floor(t*12+1e-6)/12;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  if(t<3)s1(t,tw);else if(t<7.2)s2(t,tw);else if(t<11.4)s3(t);else if(t<13.8)s4(t,tw);else if(t<16.8)s5(t);else if(t<19.4)s6(t);else if(t<21.8)s7(t,tw);else s8(t,tw);
  // 옅은 빛 번짐, 필름 입자
  sc.filter='blur(5px)';sc.drawImage(out,0,0,270,480);g.save();g.globalCompositeOperation='screen';g.globalAlpha=.2;g.drawImage(small,0,0,W,H);g.restore();
  g.save();g.globalAlpha=.055;g.globalCompositeOperation='overlay';const f=Math.floor(t*12);g.translate(-hash(f)*256,-hash(f+.5)*256);g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,W+256,H+256);g.restore();
  if(HIT.some(a=>t>=a-1e-6&&t<a+.08)){g.save();g.globalCompositeOperation='saturation';g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='color-dodge';g.fillStyle='#888';g.fillRect(0,0,W,H);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,W,H);g.restore()}
  if(t>13.95&&t<19.4){const p=pct(t),hot=t>TRIP&&t<STOP;txt('정격속도 대비',W/2,H*.125,50,'#E6EEFF',600,6);txt(`${Math.round(p)}%`,W/2,H*.18,136,hot?'#FF5A4F':'#FFF',900,12);g.fillStyle='rgba(12,12,40,.75)';g.fillRect(224,H*.228-6,632,30);g.fillStyle=hot?'#FF5A4F':ACC;g.fillRect(230,H*.228,620*clamp(p/125),18);g.fillStyle='#fff';g.fillRect(230+620*115/125-3,H*.228-14,6,46)}
  return out.toDataURL('image/jpeg',.95).split(',')[1]};
Promise.all([document.fonts.load('900 40px PT'),document.fonts.load('600 40px PT')]).then(()=>{window.ready=true});
