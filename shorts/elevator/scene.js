// 시간 t(초)와 모양(smooth|voxel)만으로 장면을 그린다. 무작위는 모두 hash로 고정한다.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const V=window.STYLE==='voxel',A=window.STYLE==='anime',W=1080,H=1920,FH=3.2;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k;
const ease=x=>{x=clamp(x);return x*x*(3-2*x)},outC=x=>1-Math.pow(1-clamp(x),3);
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const ACC=V?'#7BE04B':A?'#5CE1FF':'#FFB53C';

const R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
R.setSize(W,H);R.shadowMap.enabled=true;R.shadowMap.type=V?THREE.BasicShadowMap:THREE.PCFSoftShadowMap;
R.toneMapping=A?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;R.toneMappingExposure=V?1.15:1.05;
const cam=new THREE.PerspectiveCamera(32,W/H,.05,400);
const env=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;

// ---------- 재질 ----------
function tex(size,draw,nearest=V){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  if(nearest){t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter}t.anisotropy=8;return t}
const shade=(hex,k)=>{const c=new THREE.Color(hex);c.convertLinearToSRGB();return `rgb(${[c.r,c.g,c.b].map(v=>Math.round(clamp(v*k)*255))})`};
let seed=1;
const px=(hex,kind='noise')=>{const s=seed++;return tex(16,(g)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  let k=.86+.26*hash(s*999+x*31+y*57);
  if(kind==='brick'){const o=(y>>2)%2*4;if(y%4===3||(x+o)%8===7)k*=.62}
  if(kind==='block'&&(x===0||y===15))k*=.7; if(kind==='block'&&(x===15||y===0))k*=1.15;
  if(kind==='plank'&&(y%4===3))k*=.65; if(kind==='metal'){k=.95+.08*hash(s+y);if(x===0||y===15)k*=.72;if((x===2||x===13)&&(y===2||y===13))k*=.6}
  g.fillStyle=shade(hex,k);g.fillRect(x,y,1,1)}})};
const ramp=(()=>{const t=new THREE.DataTexture(new Uint8Array([105,105,105,255,190,190,190,255,255,255,255,255]),3,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const inkM=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec4 p=projectionMatrix*m;vec2 n=(normalMatrix*normal).xy;n/=max(length(n),1e-4);float w=clamp(30./max(.5,-m.z),1.6,5.);p.xy+=n*vec2(w/540.,w/960.)*p.w;gl_Position=p;}',fragmentShader:'void main(){gl_FragColor=vec4(.018,.014,.045,1.);}'});
const ink=o=>{const h=new THREE.Mesh(o.geometry,inkM);h.isInk=true;o.add(h);return o};
const inkAll=S=>{const L=[];S.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isInk&&o.material.isMeshToonMaterial&&!o.material.userData.plain)L.push(o)});L.forEach(ink)};
function mat(hex,{rough=.6,metal=0,kind='noise',em=0,emHex}={}){
  if(V){const m=new THREE.MeshLambertMaterial({map:em?null:px(hex,kind),color:em?hex:'#fff'});if(em){m.emissive.set(emHex||hex);m.emissiveIntensity=em}return m}
  if(A){const m=new THREE.MeshToonMaterial({color:hex,gradientMap:ramp});if(em){m.emissive.set(emHex||hex);m.emissiveIntensity=Math.min(em,.9)}return m}
  const m=new THREE.MeshStandardMaterial({color:hex,roughness:rough,metalness:metal,envMap:env,envMapIntensity:metal?.38:.16});if(em){m.emissive.set(emHex||hex);m.emissiveIntensity=em}return m}
function box(w,h,d,m,r=.02){let g;
  if(V){g=new THREE.BoxGeometry(w,h,d);const u=g.attributes.uv,s=1.25,D=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;u.setXY(k,u.getX(k)*D[f][0]*s,u.getY(k)*D[f][1]*s)}}
  else g=new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.01,h/2.01,d/2.01));
  const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
const at=(o,x,y,z)=>{o.position.set(x,y,z);return o};
function limb(w,h,d,m){ // 위쪽 끝이 회전축
  const p=new THREE.Group(),o=V?box(w,h,d,m):new THREE.Mesh(new THREE.CapsuleGeometry(w/2,h-w,8,20),m);o.castShadow=true;o.position.y=-h/2+(V?0:w*.3);p.add(o);return p}
// 원판: 블록 모양은 작은 정육면체를 모아 만든다.
function disc(r,th,m,inside=()=>true,q=.09){
  if(!V){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,th,96),m);o.rotation.x=Math.PI/2;o.castShadow=o.receiveShadow=true;return o}
  const P=[],n=Math.ceil(r/q);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=i*q,y=j*q,d=Math.hypot(x,y);if(d<=r&&inside(x,y,d))P.push([x,y])}
  const I=new THREE.InstancedMesh(new THREE.BoxGeometry(q,q,th),m,P.length),M=new THREE.Matrix4();P.forEach(([x,y],i)=>I.setMatrixAt(i,M.makeTranslation(x,y,0)));I.castShadow=I.receiveShadow=true;return I}

const M={
  wall:V?mat('#7f8790',{kind:'brick'}):mat('#3a4454',{rough:.92}), slab:V?mat('#9aa0a6',{kind:'block'}):mat('#566274',{rough:.85}),
  steel:V?mat('#b9c2cc',{kind:'metal'}):mat('#8792a0',{rough:.34,metal:1}), dark:V?mat('#4b525c',{kind:'metal'}):mat('#2a313c',{rough:.45,metal:.8}),
  door:V?mat('#6f93a8',{kind:'metal'}):mat('#5d6c7e',{rough:.42,metal:.8}), cab:V?mat('#c98f52',{kind:'plank'}):mat('#a8713f',{rough:.55}),
  cabFloor:V?mat('#5a4436',{kind:'block'}):mat('#2e2a2c',{rough:.5}), lamp:mat('#fff1d0',{em:V?1.0:1.7,emHex:'#ffd79a'}), exit:mat(V?'#bdf59c':'#8fd8c4',{em:V?.9:1.6,emHex:V?'#7be04b':'#55c9ac'}),
  acc:V?mat('#e8503a',{kind:'metal'}):mat('#ff8a2a',{rough:.35,metal:.35}), skin:V?mat('#e0a47c'):mat('#e9b48f',{rough:.62}), hair:V?mat('#1d1f2b'):mat('#231b1a',{rough:.8}),
  shirt:V?mat('#e9e4d8'):mat('#d9dfe6',{rough:.85}), pants:V?mat('#5b4a63'):mat('#2c3a57',{rough:.9}), shoe:V?mat('#2b2622'):mat('#1a1717',{rough:.5}), bag:V?mat('#2f9e8f'):mat('#c5512f',{rough:.7}),
  black:new THREE.MeshBasicMaterial({color:'#17110f'}), white:new THREE.MeshBasicMaterial({color:'#f7f3ee'}),
};
if(A){for(const [k,c] of Object.entries({wall:'#5d6fae',slab:'#7d8fcb',steel:'#c9d8f2',dark:'#3a4373',door:'#86a5d8',cab:'#ffb070',cabFloor:'#7a4a55',acc:'#ff6b4a',skin:'#ffe0cc',hair:'#3a4a8c',shirt:'#ffffff',pants:'#33407a',shoe:'#4a3040',bag:'#ff5f7e'}))M[k].color.set(c);
  M.wall.userData.plain=1;M.wall.map=tex(256,(g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);for(let i=0;i<70;i++){const x=hash(i)*n,y=hash(i+99)*n,q=20+hash(i+7)*60,d=g.createRadialGradient(x,y,0,x,y,q);d.addColorStop(0,`rgba(${hash(i+3)>.5?'90,110,190':'255,235,255'},.22)`);d.addColorStop(1,'rgba(120,130,200,0)');g.fillStyle=d;g.fillRect(0,0,n,n)}});M.lamp.emissive.set('#fff0c8');M.skin.emissive.set('#5a2c1c');M.shirt.emissive.set('#1c1c28')}
// 꼬인 강선 무늬
const ropeT=tex(32,(g)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++){const k=((x+y)%16)/16;g.fillStyle=shade('#c3c9d1',.38+.75*Math.sin(k*Math.PI));g.fillRect(x,y,1,1)}},false);
const ropeM=V?mat('#c9ced6',{kind:'noise'}):A?new THREE.MeshToonMaterial({map:ropeT,gradientMap:ramp,color:'#eaf2ff'}):new THREE.MeshStandardMaterial({map:ropeT,bumpMap:ropeT,bumpScale:2,roughness:.38,metalness:.7,envMap:env,envMapIntensity:.9});
const ropeHot=ropeM.clone();ropeHot.emissive=new THREE.Color(ACC);ropeHot.emissiveIntensity=V?.7:.9;if(V)ropeHot.color.set('#7be04b');

// ---------- 줄 ----------
const cubeG=new THREE.BoxGeometry(1,1,1);
function rope(parent,pts,r,m){
  if(V){const c=new THREE.CatmullRomCurve3(pts),L=c.getLength(),q=r*1.9,n=Math.max(2,Math.ceil(L/q)),I=new THREE.InstancedMesh(cubeG,m,n),X=new THREE.Matrix4(),C=new THREE.Color();
    for(let i=0;i<n;i++){const p=c.getPointAt(i/(n-1));X.makeScale(q,q*1.02,q).setPosition(p.x,p.y,p.z);I.setMatrixAt(i,X);I.setColorAt(i,C.setScalar(i%2?1:.68))}I.castShadow=true;parent.add(I);return I}
  const c=new THREE.CatmullRomCurve3(pts),L=c.getLength(),g=new THREE.TubeGeometry(c,Math.min(260,Math.ceil(L*14)+4),r,10),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*L/(r*7),u.getY(i)*1);
  const o=new THREE.Mesh(g,m);o.castShadow=true;if(A&&r>.01)ink(o);parent.add(o);return o}
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
function drawRopes(S,G,t,carY,r=.024,gap=.15){ // S.snap[i] = 끊기는 시각
  for(let i=0;i<6;i++){const x=(i-2.5)*gap,h=carY+1.62,tau=t-S.snap[i],br=(S.brk??1.0)+.45*hash(i+3),m=S.hot===i?ropeHot:ropeM;
    if(tau<0){const sh=S.tense?.006*Math.sin(t*70+i*2)*S.tense:0;rope(G,[v3(x,h,0),v3(x+sh,h+5,0),v3(x,h+(S.top||15),0)],r,m);continue}
    const b=1.62+br,up=1.1*(1-Math.exp(-7*tau))+.9*tau,P=[];
    for(let k=0;k<=34;k++){const d=k*.3,w=Math.exp(-tau*.9)*Math.min(1,tau*9)*Math.exp(-d*.16);P.push(v3(x+w*.42*Math.sin(d*1.9-tau*15+i*1.7),b+up+d,w*.3*Math.cos(d*1.6-tau*12+i)+.05*i*w))}
    rope(G,P,r,m);
    const bend=(2.6+hash(i))*outC(tau*2.4)*(1+.18*Math.sin(tau*16)*Math.exp(-tau*3)),dir=i<3?-1:1,Q=[];let a=0,X=x,Y=h;for(let k=0;k<=14;k++){Q.push(v3(X,Y,.03*k*(hash(i*7)-.3)));a+=bend/14;X+=Math.sin(a)*dir*br/14;Y+=Math.cos(a)*br/14}
    rope(G,Q,r,m);
    if(!V)for(const [e,s] of [[Q[14],-1],[P[0],-1]])for(let k=0;k<5;k++){const q=hash(i*9+k)*6.28;rope(G,[e,v3(e.x+Math.cos(q)*.035,e.y+s*.06,e.z+Math.sin(q)*.035),v3(e.x+Math.cos(q)*.09,e.y+s*(.1+.06*hash(k)),e.z+Math.sin(q)*.09)],r*.22,m)}
    if(tau<.5)sparks(G,x,b,0,tau,i*50,26,1.5);
  }}
const spkM=new THREE.MeshBasicMaterial({color:new THREE.Color(V?'#ffd23e':'#ffb45a').multiplyScalar(V?1.2:4)});
function sparks(G,x,y,z,tau,sd,n=30,sp=2,dir){const I=new THREE.InstancedMesh(cubeG,spkM,n),o=new THREE.Object3D();
  for(let i=0;i<n;i++){const life=.22+.35*hash(sd+i*3.1),k=tau/life,a=hash(sd+i)*6.283,b=hash(sd+i*2.3)*2-1,s=sp*(.4+hash(sd+i*1.7));
    const d=dir?v3(dir[0]+.7*Math.cos(a),dir[1]+.7*b,dir[2]+.4*Math.sin(a)):v3(Math.cos(a),b*.8+.2,Math.sin(a)*.7);
    o.position.set(x+d.x*s*tau,y+d.y*s*tau-4.9*tau*tau,z+d.z*s*tau);d.y-=9.8*tau/s;o.lookAt(o.position.clone().add(d));
    const w=k<1?(V?.05*(1-k*.6):.009):0;o.scale.set(w,w,V?w:.1*s*.5*(1-k)+.001);if(V)o.rotation.set(0,0,0);o.updateMatrix();I.setMatrixAt(i,o.matrix)}G.add(I)}

// ---------- 사람 ----------
function person(){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);const P={g,b};
  const torso=V?box(.42,.56,.24,M.shirt):new THREE.Mesh(new THREE.CapsuleGeometry(.2,.3,10,28),M.shirt);torso.castShadow=true;if(!V)torso.scale.set(1.02,1,.78);torso.position.y=.98;b.add(torso);
  if(!V)b.add(at(box(.07,.34,.03,mat('#b0392b',{rough:.7}),.012),0,1.02,.165));else b.add(at(box(.08,.36,.02,mat('#d8432f')),0,1.02,.13));
  P.leg=[-1,1].map(s=>{const l=limb(V?.2:.17,.72,V?.22:.17,M.pants);l.position.set(s*.11,.74,0);l.add(at(box(V?.21:.17,.1,V?.3:.28,M.shoe,.045),0,-.69,.04));b.add(l);return l});
  P.arm=[-1,1].map(s=>{const a=limb(V?.15:.12,.36,V?.18:.12,M.shirt);a.position.set(s*(V?.29:.255),1.2,0);const f=limb(V?.14:.1,.34,V?.17:.1,M.skin);f.position.y=-.31;a.add(f);a.fore=f;b.add(a);return a});
  const h=P.head=new THREE.Group();h.position.y=1.32;b.add(h);
  if(V){h.add(at(box(.46,.46,.44,M.skin),0,.24,0),at(box(.49,.16,.47,M.hair),0,.43,-.005),at(box(.49,.36,.12,M.hair),0,.3,-.18))}
  else{const s=new THREE.Mesh(new THREE.SphereGeometry(.23,48,36),M.skin);s.scale.set(1,1.06,.98);s.castShadow=true;s.position.y=.24;h.add(s);
    const c=new THREE.Mesh(new THREE.SphereGeometry(.243,48,36,0,6.29,0,1.5),M.hair);c.position.set(0,.262,-.018);c.rotation.x=-.42;c.castShadow=true;h.add(c);
    for(const s of[-1,1])h.add(at(new THREE.Mesh(new THREE.SphereGeometry(.05,16,12),M.skin),s*.228,.22,0))}
  const fz=V?.225:.215;P.eye=[-1,1].map(s=>{const e=new THREE.Group();const w=V?box(.1,.08,.01,M.white):new THREE.Mesh(new THREE.SphereGeometry(.043,20,16),M.white);if(!V)w.scale.z=.35;w.castShadow=false;
    const p=V?box(.05,.08,.012,M.black):new THREE.Mesh(new THREE.SphereGeometry(.021,16,12),M.black);p.castShadow=false;p.position.z=V?.003:.012;e.add(w,p);e.p=p;e.position.set(s*(V?.1:.082),.25,fz);h.add(e);return e});
  if(V){for(const s of[-1,1]){for(const [w,hh,x,y] of[[.17,.022,0,.065],[.17,.022,0,-.065],[.022,.15,.075,0],[.022,.15,-.075,0]]){const q=box(w,hh,.02,M.black);q.castShadow=false;h.add(at(q,s*.1+x,.25+y,fz+.016))}}h.add(at(box(.05,.022,.02,M.black),0,.26,fz+.016),at(box(.2,.09,.06,M.hair),.12,.4,.225),at(box(.3,.08,.3,M.hair),-.05,.54,0))}
  P.brow=[-1,1].map(s=>{const e=box(V?.11:.085,V?.03:.017,.02,M.hair,.008);e.castShadow=false;e.position.set(s*(V?.1:.085),.335,fz+(V?.003:-.008));h.add(e);return e});
  P.mouth=V?box(.12,.05,.012,M.black):new THREE.Mesh(new THREE.SphereGeometry(.04,20,16),M.black);P.mouth.castShadow=false;P.mouth.position.set(0,.115,fz+(V?.003:-.008));h.add(P.mouth);
  P.bag=new THREE.Group();P.bag.add(box(.36,.27,.12,M.bag,.03),at(box(.14,.03,.03,M.dark),0,.16,0));
  // mood: 0 편안 1 놀람 2 공포 / float 떠오름 0~1
  P.pose=(t,{mood=0,float=0,look=0,up=0,press=0,smile=0})=>{const w=Math.sin(t*9),w2=Math.sin(t*7+1);
    b.position.y=float*.34+float*.05*w2+.006*Math.sin(t*2.2);b.rotation.z=float*.16*Math.sin(t*2.3);b.rotation.x=float*.1;
    P.arm.forEach((a,i)=>{const s=i?1:-1;a.rotation.set(-.1-mood*.25,0,s*(.1+mood*.22+float*(1.75+.2*(i?w:w2))));a.fore.rotation.set(-.15-mood*.35,0,s*float*.35)});
    if(press){P.arm[1].rotation.set(mix(-.1,-1.25,press),0,mix(.1,.42,press));P.arm[1].fore.rotation.set(-.12,0,.12)}
    P.leg.forEach((l,i)=>{l.rotation.set(float*(i?.5:-.35)+float*.2*(i?w2:w),0,(i?1:-1)*(.03+float*.2))});
    h.rotation.set(-up*.42,look*.6,0);const o=1+mood*.22;P.eye.forEach(e=>{e.scale.set(1,o,1);e.p.position.x=look*.014;e.p.position.y=up*.014;const bl=((t+1.3)%2.7)<.1&&mood<1?.12:1;e.scale.y*=bl});
    P.brow.forEach((e,i)=>{e.position.y=(V?.36:.335)+mood*.022;e.rotation.z=(i?-1:1)*(mood*.22)});
    V?P.mouth.scale.set(smile?1.1:.8,mood?.6+mood*.9:.4,1):P.mouth.scale.set(smile?1.15:.75,mood?.35+mood*.42:.16,.3);
  };return P}

// 애니메이션풍 신입사원. 얼굴은 그림으로 그려 머리 앞면에 붙인다.
function drawEye(g,cx,cy,s,{open=1,iris=1,look=0,up=0,side=1,happy=0}){
  g.save();g.translate(cx,cy);g.scale(s,s);g.lineCap='round';g.lineJoin='round';
  if(happy||open<.25){g.strokeStyle='#1b1638';g.lineWidth=15;g.beginPath();happy?(g.moveTo(-68,18),g.quadraticCurveTo(0,-62,68,18)):(g.moveTo(-68,10),g.quadraticCurveTo(0,42,68,10));g.stroke();g.restore();return}
  const h=92*open;const shape=()=>{g.beginPath();g.moveTo(-70*side,-h*.35);g.bezierCurveTo(-52*side,-h*1.05,44*side,-h*1.12,72*side,-h*.3);g.bezierCurveTo(74*side,h*.45,44*side,h*.95,2,h*.95);g.bezierCurveTo(-44*side,h*.95,-66*side,h*.45,-70*side,-h*.35);g.closePath()};
  shape();g.fillStyle='#fff';g.fill();g.save();shape();g.clip();
  const x=look*24,y=6-up*20,q=g.createLinearGradient(0,y-80,0,y+78);q.addColorStop(0,'#17204f');q.addColorStop(.5,'#2f6fc9');q.addColorStop(1,'#7ff0ee');
  g.fillStyle='#141a42';g.beginPath();g.ellipse(x,y,57*iris,78*iris,0,0,7);g.fill();g.fillStyle=q;g.beginPath();g.ellipse(x,y,49*iris,70*iris,0,0,7);g.fill();
  g.fillStyle='#0c0f2c';g.beginPath();g.ellipse(x,y-4,22*iris,34*iris,0,0,7);g.fill();
  g.fillStyle='#fff';g.beginPath();g.ellipse(x-20*iris,y-34*iris,17*iris,22*iris,-.3,0,7);g.fill();g.beginPath();g.ellipse(x+22*iris,y+34*iris,9*iris,11*iris,0,0,7);g.fill();
  g.fillStyle='rgba(60,60,130,.28)';g.fillRect(-90,-h*1.2,180,h*.55);g.restore();
  g.strokeStyle='#1b1638';g.lineWidth=17;g.beginPath();g.moveTo(-72*side,-h*.3);g.bezierCurveTo(-52*side,-h*1.08,44*side,-h*1.15,74*side,-h*.3);g.lineTo(90*side,-h*.52);g.stroke();
  g.lineWidth=5;g.beginPath();g.moveTo(-30*side,h*.93);g.quadraticCurveTo(24*side,h*1.04,56*side,h*.62);g.stroke();
  g.strokeStyle='rgba(150,80,90,.7)';g.beginPath();g.moveTo(-46*side,-h*1.12);g.quadraticCurveTo(10*side,-h*1.42,60*side,-h*1.0);g.stroke();g.restore()}
function drawFace(g,w,h,{mood=0,look=0,up=0,smile=0,t=0}){
  g.clearRect(0,0,w,h);const cx=w/2+look*34,ey=h*.56-up*26,bl=((t+1.3)%2.7)<.1&&mood<1,shk=mood>1.5?3*Math.sin(t*80):0;
  if(mood>1.4){const q=g.createLinearGradient(0,0,0,h*.62);q.addColorStop(0,'rgba(70,80,190,.55)');q.addColorStop(1,'rgba(90,100,210,0)');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='rgba(50,55,140,.5)';g.lineWidth=4;for(let i=0;i<9;i++){g.beginPath();g.moveTo(cx+190+i*17,h*.2);g.lineTo(cx+190+i*17,h*(.36+.08*hash(i)));g.stroke()}}
  g.fillStyle='rgba(255,120,130,.32)';for(const s of[-1,1]){g.beginPath();g.ellipse(cx+s*235,ey+120,62,30,0,0,7);g.fill()}
  for(const s of[-1,1]){drawEye(g,cx+s*178+shk,ey,1,{side:s,open:bl?0:mood>1.4?1.16:mood>.7?1.05:.95,iris:mood>1.4?.55:mood>.7?.82:1,look,up,happy:smile>1});
    g.strokeStyle='#2a2f66';g.lineWidth=13;g.lineCap='round';const by=ey-138-mood*14;g.beginPath();g.moveTo(cx+s*105,by-(mood>.7?26:0));g.quadraticCurveTo(cx+s*180,by-22,cx+s*250,by+(mood>.7?16:10));g.stroke()}
  g.strokeStyle='#c98a7d';g.lineWidth=6;g.beginPath();g.moveTo(cx+3,ey+74);g.lineTo(cx-7,ey+90);g.stroke();
  const my=ey+150;g.strokeStyle='#4a1f33';g.lineWidth=8;g.lineJoin='round';
  if(mood>1.4){g.fillStyle='#8c2340';g.beginPath();{const j=5*Math.sin(t*60);g.moveTo(cx-34,my-34);g.quadraticCurveTo(cx,my-52,cx+34,my-34);g.quadraticCurveTo(cx+66,my+20,cx+72,my+66+j);g.quadraticCurveTo(cx+36,my+50+j,cx,my+58+j);g.quadraticCurveTo(cx-36,my+50+j,cx-72,my+66+j);g.quadraticCurveTo(cx-66,my+20,cx-34,my-34)}g.fill();g.save();g.clip();g.fillStyle='#ff8a94';g.beginPath();g.ellipse(cx,my+48,42,24,0,0,7);g.fill();g.fillStyle='#fff';g.fillRect(cx-60,my-52,120,20);g.restore();g.stroke()}
  else if(mood>.7){g.fillStyle='#8c2340';g.beginPath();g.ellipse(cx,my,22,26,0,0,7);g.fill();g.stroke()}
  else if(smile){g.fillStyle='#b5394f';g.beginPath();g.moveTo(cx-48,my-12);g.quadraticCurveTo(cx,my+4,cx+48,my-12);g.quadraticCurveTo(cx+30,my+48,cx,my+48);g.quadraticCurveTo(cx-30,my+48,cx-48,my-12);g.fill();g.stroke()}
  else{g.beginPath();g.moveTo(cx-24,my);g.quadraticCurveTo(cx,my+9,cx+24,my);g.stroke()}
  if(mood>.7){const X=cx-330,Y=ey-20+((t*60)%70);g.fillStyle='#bfeeff';g.strokeStyle='#4a86c8';g.lineWidth=5;g.beginPath();g.moveTo(X,Y-46);g.quadraticCurveTo(X+34,Y+22,X,Y+28);g.quadraticCurveTo(X-34,Y+22,X,Y-46);g.fill();g.stroke()}
}
function personAnime(){
  const g=new THREE.Group(),b=new THREE.Group(),P={g,b};g.add(b);const mesh=(G,m)=>{const o=new THREE.Mesh(G,m);o.castShadow=true;return o},v2=(x,y)=>new THREE.Vector2(x,y);
  const body=mesh(new THREE.LatheGeometry([[0,0],[.125,.0],[.118,.12],[.135,.28],[.15,.38],[.125,.45],[.055,.49],[0,.495]].map(a=>v2(...a)),36),M.shirt);body.position.y=.78;body.scale.z=.72;b.add(body);
  const hip=mesh(new THREE.LatheGeometry([[0,0],[.12,.01],[.135,.06],[.127,.13],[0,.135]].map(a=>v2(...a)),32),M.pants);hip.position.y=.7;hip.scale.z=.76;b.add(hip,at(mesh(new THREE.CylinderGeometry(.045,.05,.12,20),M.skin),0,1.29,0));
  const tie=mat('#ff4f6d'),card=mat('#ffd84a');for(const s of[-1,1]){const c=box(.085,.045,.03,M.shirt,.01);c.position.set(s*.045,1.235,.075);c.rotation.z=-s*.55;b.add(c);const l=box(.012,.24,.008,tie,.003);l.position.set(s*.035,1.1,.108);l.rotation.z=s*.24;b.add(l)}P.card=new THREE.Group();P.card.position.set(0,1.0,.118);P.card.add(at(box(.085,.11,.012,card,.01),0,-.05,0));b.add(P.card);
  const part=(r1,r2,h,m)=>{const p=new THREE.Group(),o=mesh(new THREE.CylinderGeometry(r1,r2,h,20,1),m);o.position.y=-h/2;p.add(o,mesh(new THREE.SphereGeometry(r1*.99,18,14),m));return p};
  P.leg=[-1,1].map(s=>{const l=part(.075,.052,.4,M.pants);l.position.set(s*.066,.76,0);l.low=part(.053,.047,.32,M.pants);l.low.position.y=-.4;l.low.add(at(box(.095,.075,.2,M.shoe,.035),0,-.325,.035));l.add(l.low);b.add(l);return l});
  P.arm=[-1,1].map(s=>{const a=part(.05,.042,.27,M.shirt);a.position.set(s*.16,1.19,0);a.fore=part(.036,.027,.24,M.skin);a.fore.position.y=-.27;const h=mesh(new THREE.SphereGeometry(.042,18,14),M.skin);h.scale.set(.85,1.25,.65);h.position.y=-.265;a.fore.add(h);a.add(a.fore);b.add(a);return a});
  const h=P.head=new THREE.Group(),r0=.2;h.position.y=1.33;b.add(h);const sk=new THREE.Group();sk.position.y=.185;h.add(sk);
  const chin=G=>{const p=G.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/r0,k=y<0?1-.42*Math.pow(-y,1.7):1;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*(y<0?1-.2*Math.pow(-y,2):1))}G.computeVertexNormals();return G};
  sk.add(mesh(chin(new THREE.SphereGeometry(r0,56,44)),M.skin));
  const cv=document.createElement('canvas');cv.width=1024;cv.height=756;const ft=new THREE.CanvasTexture(cv);ft.colorSpace=THREE.SRGBColorSpace;ft.anisotropy=8;
  const face=new THREE.Mesh(chin(new THREE.SphereGeometry(r0*1.006,56,44,Math.PI/2-1.15,2.3,.75,1.7)),new THREE.MeshBasicMaterial({map:ft,transparent:true,depthWrite:false}));face.renderOrder=2;sk.add(face);
  for(const s of[-1,1])sk.add(at(Object.assign(mesh(new THREE.SphereGeometry(.035,16,12),M.skin)),s*.192,-.02,-.01));
  const ringT=tex(512,(q,n)=>{q.fillStyle='#fff';q.fillRect(0,0,n,n);q.fillStyle='#b9d4ff';for(let i=0;i<40;i++){const x=i*n/40,z=n*(.4+.03*hash(i));q.beginPath();q.moveTo(x,z);q.lineTo(x+n/80,z+n*(.1+.05*hash(i+5)));q.lineTo(x+n/40,z);q.fill()}},false),hm=M.hair.clone();hm.map=ringT;hm.color.set('#4a5cae');
  const cap=mesh(new THREE.SphereGeometry(r0*1.09,56,30,0,6.2832,0,1.42),hm);cap.position.set(0,.012,-.012);cap.rotation.x=-.3;sk.add(cap);
  const bob=mesh(new THREE.SphereGeometry(r0*1.13,56,40,Math.PI-.18,Math.PI+.36,.2,2.15),M.hair);bob.material=M.hair.clone();bob.material.side=THREE.DoubleSide;bob.scale.set(1,1.12,1);bob.position.set(0,-.012,-.012);sk.add(bob);
  const tuft=(L,w,bend)=>{const G=new THREE.ConeGeometry(w,L,12,10);G.translate(0,L/2,0);G.rotateX(Math.PI);const p=G.attributes.position;for(let i=0;i<p.count;i++){const k=-p.getY(i)/L;p.setZ(i,p.getZ(i)*.42-bend*k*k*L);p.setX(i,p.getX(i)*(1+.9*Math.sin(k*Math.PI)))}G.computeVertexNormals();return mesh(G,M.hair)};
  h.scale.setScalar(1.17);P.tufts=[];[[-.98,.2,.034],[-.66,.155,.04],[-.36,.15,.04],[-.06,.135,.036],[.22,.16,.042],[.52,.15,.04],[.84,.175,.038],[-1.3,.31,.036],[1.3,.31,.036],[-1.62,.3,.04],[1.62,.3,.04]].forEach(([a,L,w],i)=>{const p=new THREE.Group(),R1=r0*1.045,lo=i>6;p.position.set(Math.sin(a)*R1*(lo?1:.97),lo?.06:.128,Math.cos(a)*R1*(lo?.92:.82));p.rotation.order='YXZ';p.rotation.y=a;const q=tuft(L,w,lo?.12:.3);p.add(q);p.base=lo?-.02:-.34;p.rotation.x=p.base;p.lo=lo;sk.add(p);P.tufts.push(p)});
  const ah=tuft(.12,.013,.9);ah.rotation.set(2.5,0,.35);ah.position.set(.01,.2,-.02);sk.add(ah);const pin=box(.075,.02,.016,mat('#ffd84a'),.006);pin.position.set(.137,.09,.158);pin.rotation.set(-.2,.72,-.45);sk.add(pin);
  P.bag=new THREE.Group();P.bag.add(box(.34,.27,.12,M.bag,.05),at(box(.13,.03,.03,M.dark),0,.155,0));
  P.pose=(T,{mood=0,float=0,look=0,up=0,press=0,smile=0})=>{const t=Math.floor(T*12+1e-6)/12,w=Math.sin(t*9),w2=Math.sin(t*7+1); // 인물은 1초에 12장
    b.position.y=float*.36+float*.05*w2+.006*Math.sin(t*2.2);b.rotation.z=float*.2*Math.sin(t*2.3);b.rotation.x=float*.12;
    P.arm.forEach((a,i)=>{const s=i?1:-1;a.rotation.set(-.08-mood*.3,0,s*(.13+mood*.2+float*(1.9+.2*(i?w:w2))));a.fore.rotation.set(-.2-mood*.7*(1-float),0,-s*.05+s*float*.5)});
    if(press){P.arm[1].rotation.set(mix(-.1,-1.2,press),0,mix(.13,.62,press));P.arm[1].fore.rotation.set(-.1,0,.1)}
    P.leg.forEach((l,i)=>{l.rotation.set(float*(i?-.75:.25)+float*.2*(i?w2:w),0,(i?1:-1)*(.02+float*.14));l.low.rotation.x=float*(i?1.25:.7)});
    h.rotation.set(-up*.34,look*.55,mood>.3&&mood<1.4?.04*Math.sin(t*5):0);P.card.rotation.set(-float*1.5,0,float*.5*w);
    P.tufts.forEach((p,i)=>{p.rotation.x=p.base-float*(p.lo?1.5:.42)+(.03+float*.12)*Math.sin(t*11+i);p.rotation.z=float*.25*Math.sin(t*9+i*2)});
    drawFace(cv.getContext('2d'),1024,756,{mood,look:look*.6,up:up*.5,smile,t});ft.needsUpdate=true};
  return P}

// ---------- 엘리베이터 통로 ----------
const shaft=new THREE.Scene();shaft.background=new THREE.Color(V?'#5d6b78':A?'#26306b':'#0a0f18');shaft.fog=new THREE.Fog(shaft.background,V?12:9,V?26:19);
shaft.add(new THREE.HemisphereLight(V?'#dfeaff':A?'#c4d0ff':'#8fb0dd',V?'#6b5a48':A?'#7a5fae':'#1a1310',V?1.5:A?1.75:.55));
const key=new THREE.DirectionalLight(V?'#fff3dc':'#bcd2ff',V?1.9:A?2.1:.5);key.castShadow=true;key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-4,right:4,top:6,bottom:-6,near:.5,far:24});key.shadow.bias=-.0006;key.shadow.normalBias=.02;shaft.add(key,key.target);
const numTex={};const numT=n=>numTex[n]??=tex(V?32:256,(g,s)=>{g.fillStyle=V?'#3a4149':'#1a2230';g.fillRect(0,0,s,s);g.fillStyle=V?'#fff':'#ffd59a';g.font=`900 ${s*.62}px PT`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,s/2,s*.54)});
const floors=[];for(let j=0;j<9;j++){const f=new THREE.Group();
  f.add(at(box(3.5,FH,.2,M.wall,.001),0,0,-1.45),at(box(.2,FH,2.7,M.wall,.001),-1.72,0,-.1),at(box(.2,FH,2.7,M.wall,.001),1.72,0,-.1));
  f.add(at(box(3.3,.3,.34,M.slab,.02),0,-FH/2,-1.25),at(box(.16,.3,2.4,M.slab,.02),-1.6,-FH/2,-.1),at(box(.16,.3,2.4,M.slab,.02),1.6,-FH/2,-.1));
  for(const s of[-1,1]){f.add(at(box(.52,2.2,.07,M.door,.01),s*.27,-.33,-1.31),at(box(.09,2.34,.14,M.dark,.01),s*.6,-.29,-1.3));f.add(at(box(.34,.09,.3,M.steel,.01),s*1.4,-.9,0),at(box(.34,.09,.3,M.steel,.01),s*1.4,.7,0));}
  f.add(at(box(1.3,.1,.14,M.dark,.01),0,.88,-1.3),at(box(.9,.05,.05,M.exit,.01),0,1.0,-1.27));
  f.num=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),new THREE.MeshBasicMaterial());f.num.position.set(.88,.62,-1.3);f.add(f.num);
  f.add(at(box(.05,FH,.05,M.dark,.01),-1.5,0,-1.2),at(box(.05,FH,.05,M.acc,.01),-1.4,0,-1.22));
  shaft.add(f);floors.push(f)}
const rails=[-1,1].map(s=>{const r=new THREE.Group();r.add(at(box(.05,30,.16,M.steel,.005),s*1.24,0,0),at(box(.12,30,.04,M.steel,.005),s*1.2,0,-.0));shaft.add(r);return r});
const fl=[0,1,2].map(()=>{const l=new THREE.PointLight(V?'#d9ffe0':'#66d6bd',V?2:A?0:3.2,5,1.8);shaft.add(l);return l});
// 승강기 칸
const car=new THREE.Group();shaft.add(car);
car.add(at(box(2.0,.12,1.5,M.dark),0,-1.24,0),at(box(1.9,.04,1.42,M.cabFloor),0,-1.17,0),at(box(2.0,.12,1.5,M.dark),0,1.24,0),at(box(1.86,2.36,.06,M.cab),0,0,-.7),at(box(.06,2.36,1.4,M.cab),-.95,0,0),at(box(.06,2.36,1.4,M.cab),.95,0,0));
for(const s of[-1,1]){car.add(at(box(.09,2.5,.09,M.steel),s*.96,0,.73),at(box(.1,3.0,.2,M.dark),s*1.06,.1,0),at(box(.24,.2,.3,M.acc),s*1.1,-1.42,0),at(box(.24,.16,.26,M.steel),s*1.1,1.5,0))}
car.add(at(box(2.2,.16,.24,M.dark),0,1.52,0),at(box(1.0,.1,.32,M.steel),0,1.62,0),at(box(1.5,.045,.8,M.lamp),0,1.165,0),at(box(1.6,.05,.05,M.steel),0,-.2,-.62));
for(let i=0;i<4;i++)if(!V)car.add(at(box(.012,2.2,.012,M.dark,.003),-.6+i*.4,0,-.665));
const panel=new THREE.Group();panel.add(box(.05,.62,.26,M.steel,.01));const bell=box(.04,.12,.12,mat('#ffcf4a',{em:.6,emHex:'#ff9d00'}),.03);bell.position.set(-.03,-.16,0);panel.add(bell);for(let i=0;i<6;i++)panel.add(at(box(.03,.06,.06,M.lamp,.02),-.03,.22-.11*(i>>1),(i%2-.5)*.12));panel.position.set(.9,-.05,.3);car.add(panel);
const carL=new THREE.PointLight('#ffd3a0',3,6,1.5);carL.position.set(.25,.95,.72);carL.castShadow=!V;carL.shadow.mapSize.set(512,512);carL.shadow.bias=-.004;car.add(carL);const fill=new THREE.PointLight('#ffe6cc',V?3:A?.45:5,7,1.4);fill.position.set(-.6,.1,2.6);car.add(fill);
const man=A?personAnime():person();man.g.position.set(-.1,-1.15,.12);car.add(man.g);car.add(man.bag);
const tmp=new THREE.Group();shaft.add(tmp);
const dustM=new THREE.MeshBasicMaterial({color:V?'#dfe8ee':'#9db7d8',transparent:true,opacity:.5});

// ---------- 과속조절기 ----------
function studio(bg){const s=new THREE.Scene();s.background=new THREE.Color(bg);s.add(new THREE.HemisphereLight(V?'#e8f0ff':A?'#c4d0ff':'#8fb0dd',V?'#6b5a48':A?'#7a5fae':'#20140c',V?1.5:A?1.4:.6));
  const k=new THREE.DirectionalLight('#ffe7c4',V?1.9:A?2.5:1.5);k.position.set(3,5,6);k.castShadow=true;k.shadow.mapSize.set(1536,1536);Object.assign(k.shadow.camera,{left:-3,right:3,top:4,bottom:-4});k.shadow.normalBias=.02;s.add(k);const r=new THREE.PointLight(V?'#9fd0ff':'#4f8dff',V?4:A?3:14,12);r.position.set(-3,1.5,2);s.add(r);return s}
const gov=studio(V?'#56636f':A?'#26306b':'#0b111b'),wheel=new THREE.Group(),fly=[];
gov.add(at(box(6,9,.2,M.wall,.001),0,0,-1));gov.add(at(box(.34,2.6,.3,M.dark),0,-1.5,-.45),at(box(2.4,.24,.9,M.dark),0,-2.7,-.2));
{ if(V){wheel.add(disc(1.25,.3,M.steel,(x,y,d)=>d>.98||d<.32||Math.abs(x)<.1||Math.abs(y)<.1))}
  else{const ring=new THREE.Mesh(new THREE.TorusGeometry(1.12,.13,24,120),M.steel);ring.castShadow=true;wheel.add(ring,disc(1.02,.1,M.dark),disc(.24,.36,M.steel));const rim=new THREE.Mesh(new THREE.TorusGeometry(1.0,.05,16,120),M.steel);rim.position.z=.08;wheel.add(rim);for(let i=0;i<12;i++){const b=disc(.035,.08,M.steel);b.position.set(Math.cos(i*Math.PI/6)*.9,Math.sin(i*Math.PI/6)*.9,.07);wheel.add(b)}}
  for(const s of[0,1]){const p=new THREE.Group();p.position.set(s?.34:-.34,s?.3:-.3,.22);const w=box(.3,.78,.2,M.acc,.07);w.position.set(0,s?-.32:.32,0);p.add(w);p.add(Object.assign(V?box(.14,.14,.26,M.steel):disc(.07,.26,M.steel)));p.s=s;wheel.add(p);fly.push(p)}
  gov.add(wheel)}
const pawl=new THREE.Group();pawl.position.set(1.62,1.35,.1);pawl.add(at(box(.7,.2,.24,M.acc,.05),-.26,0,0),V?box(.26,.26,.3,M.steel):disc(.13,.3,M.steel));gov.add(pawl);
const gt=new THREE.Group();gov.add(gt);
// ---------- 추락방지안전장치 ----------
const gear=studio(V?'#56636f':A?'#26306b':'#0b111b');gear.add(at(box(8,9,.2,M.wall,.001),0,0,-1.2));
const railT=tex(V?16:256,(g,s)=>{g.fillStyle=V?'#c3ccd6':'#c9d1da';g.fillRect(0,0,s,s);for(let i=0;i<s;i++){g.fillStyle=`rgba(20,30,45,${.22*hash(i*3)})`;V?g.fillRect(0,i,s,1):g.fillRect(i,0,1,s)}g.fillStyle='rgba(25,35,50,.55)';g.fillRect(0,0,s,s*(V?.13:.04))});
const railM=A?new THREE.MeshToonMaterial({map:railT,gradientMap:ramp,color:'#dfeaff'}):V?new THREE.MeshLambertMaterial({map:railT}):new THREE.MeshStandardMaterial({map:railT,color:'#8d97a3',roughness:.42,metalness:.8,envMap:env,envMapIntensity:.9});railT.repeat.set(1,V?5:4);
const rl=new THREE.Mesh(new THREE.BoxGeometry(.44,9,.6),railM);rl.receiveShadow=rl.castShadow=true;gear.add(rl);
const wedge=[-1,1].map(s=>{const g=new THREE.Group();
  if(V){for(let i=0;i<6;i++){const w=.2+.09*i;g.add(at(box(w,.24,.62,M.acc),s*(w/2),.6-i*.24,0))}}
  else{const sh=new THREE.Shape();sh.moveTo(0,.75);sh.lineTo(s*.2,.75);sh.lineTo(s*.62,-.75);sh.lineTo(0,-.75);const e=new THREE.ExtrudeGeometry(sh,{depth:.56,bevelEnabled:true,bevelSize:.02,bevelThickness:.03,bevelSegments:3});e.translate(0,0,-.28);const m=new THREE.Mesh(e,M.acc);m.castShadow=m.receiveShadow=true;g.add(m);for(let i=0;i<9;i++)g.add(at(box(.05,.06,.6,M.dark,.01),s*.0,.6-i*.15,0))}
  gear.add(g);
  const hs=new THREE.Group();if(V){for(let i=0;i<8;i++){const w=.95-.09*i+.05;hs.add(at(box(w,.24,.9,M.dark),s*(1.52-w/2),.9-i*.24,0))}}
  else{const h=new THREE.Shape();h.moveTo(s*.42,1.05);h.lineTo(s*1.45,1.05);h.lineTo(s*1.45,-1.05);h.lineTo(s*1.0,-1.05);h.closePath();const e=new THREE.ExtrudeGeometry(h,{depth:.8,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:3});e.translate(0,0,-.4);const m=new THREE.Mesh(e,M.dark);m.castShadow=m.receiveShadow=true;hs.add(m);for(const y of[.7,-.6]){const b=disc(.09,.12,M.steel);b.position.set(s*1.22,y,.45);hs.add(b)}}
  gear.add(hs);return g});
gear.add(at(box(3.1,.3,.5,M.steel),0,1.5,-.55));
const hotL=new THREE.PointLight('#ff9a3c',0,6);hotL.position.set(0,0,1);gear.add(hotL);const gt2=new THREE.Group();gear.add(gt2);

// ---------- 1945년 빌딩 ----------
const city=new THREE.Scene(),fogC=V?'#b9cfe0':A?'#a9d3f5':'#8d98a5';city.background=new THREE.Color(fogC);city.fog=new THREE.Fog(fogC,V?60:38,V?190:125);
city.add(new THREE.HemisphereLight('#eef4ff','#6d6a66',V?1.9:1.5));const sun=new THREE.DirectionalLight('#ffe9cd',V?1.8:1.5);sun.position.set(-30,60,50);city.add(sun);
const winT=(hex,n)=>tex(V?32:128,(g,s)=>{const u=s/8;g.fillStyle=hex;g.fillRect(0,0,s,s);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const l=hash(n+x*7+y*13);g.fillStyle=l>.93?'#ffd98f':shade(A?'#5d83bd':'#46505c',.7+.5*l);g.fillRect(x*u+u*.25,y*u+u*.2,u*.5,u*.62)}});
const bM=['#a69c8d','#8f8a86','#9d8f80','#7f858c'].map((c,i)=>new THREE.MeshLambertMaterial({map:winT(c,i*50)}));
function bld(x,z,w,h,d,m,y0=0){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv;for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i,top=f===2||f===3;u.setXY(k,top?.01:u.getX(k)*(f<2?d:w)/7,top?.01:u.getY(k)*h/7)}const o=new THREE.Mesh(g,m);o.position.set(x,y0+h/2,z);city.add(o);return o}
const tM=new THREE.MeshLambertMaterial({map:winT(V?'#d2c4a4':A?'#f6e6cf':'#bfb3a0',7)});
bld(0,0,17,10,13,tM);bld(0,0,13,20,10,tM);bld(0,0,9.4,46,8,tM);bld(0,0,7.6,52,6.8,tM);bld(0,0,5,56,5,tM);bld(0,0,2.4,61,2.4,tM);bld(0,0,.5,68,.5,tM);
for(let i=0;i<90;i++){const a=hash(i)*6.28,r=17+hash(i+200)*75,w=6+hash(i+9)*7;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(z>12&&Math.abs(x)<15)continue;bld(x,z,w,7+hash(i+77)*(z>0?9:24),w,bM[i%4])}
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshLambertMaterial({color:'#5d6166'}));gnd.rotation.x=-Math.PI/2;city.add(gnd);
const Y75=36.5,glow=new THREE.Mesh(V?new THREE.BoxGeometry(1,1,1):new THREE.SphereGeometry(.5,20,16),new THREE.MeshBasicMaterial({color:new THREE.Color(V?'#ff7a1f':'#ff8b3a').multiplyScalar(V?1.2:3.4)}));city.add(glow);
const line=new THREE.Mesh(new THREE.BoxGeometry(.32,1,.1),new THREE.MeshBasicMaterial({color:new THREE.Color(V?'#ffe14a':'#ffb53c').multiplyScalar(V?1:1.3)}));city.add(line);
const plane=new THREE.Group();{const m=new THREE.MeshLambertMaterial({color:V?'#5f6b4e':'#59634d'}),B=(w,h,d,x,y,z)=>plane.add(at(box(w,h,d,m,.2),x,y,z));
  if(V){B(1.2,1.2,8,0,0,0);B(12,.4,2,0,0,-.4);B(4.6,.35,1.2,0,.3,3.6);B(.35,1.6,1.2,-2.2,.9,3.6);B(.35,1.6,1.2,2.2,.9,3.6);B(1,1,2.6,-2.6,0,-1);B(1,1,2.6,2.6,0,-1)}
  else{const c=(r,l,x,y,z)=>{const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,l,8,20),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);plane.add(o)};c(.62,7,0,0,0);c(.5,2,-2.6,0,-1);c(.5,2,2.6,0,-1);B(12,.18,1.7,0,0,-.4);B(4.4,.14,1,0,.3,3.7);B(.14,1.5,1.1,-2.1,.8,3.7);B(.14,1.5,1.1,2.1,.8,3.7)}
  plane.prop=[-2.6,2.6].map(x=>{const o=new THREE.Mesh(V?new THREE.BoxGeometry(2.4,.2,.1):new THREE.CylinderGeometry(1.15,1.15,.03,32),new THREE.MeshBasicMaterial({color:'#33383c',transparent:true,opacity:V?1:.35}));if(!V)o.rotation.x=Math.PI/2;o.position.set(x,0,-2.6);plane.add(o);return o});plane.scale.setScalar(.62);city.add(plane)}
const smoke=[];for(let i=0;i<(V?26:34);i++){const o=new THREE.Mesh(V?cubeG:new THREE.IcosahedronGeometry(.5,3),new THREE.MeshLambertMaterial({color:V?'#6d7278':'#5c6168',transparent:true}));city.add(o);smoke.push(o)}
if(V)for(let i=0;i<9;i++){const c=new THREE.Mesh(cubeG,new THREE.MeshBasicMaterial({color:'#f3f8fc',fog:false}));c.scale.set(9+hash(i)*9,1.6,5);c.position.set((hash(i+4)-.5)*90,50+hash(i+8)*18,-40);city.add(c)}

if(A){const sk=document.createElement('canvas');sk.width=1400;sk.height=1680;const g=sk.getContext('2d'),q=g.createLinearGradient(0,0,0,1680);q.addColorStop(0,'#1b5fc4');q.addColorStop(.45,'#4ea3ec');q.addColorStop(.8,'#b9e4fb');q.addColorStop(1,'#fdeedd');g.fillStyle=q;g.fillRect(0,0,1400,1680);
  const cloud=(x,y,w,h,sd)=>{for(const [dx,dy,c,k] of[[0,0,'#8fb6e6',1],[-w*.02,-h*.06,'#cfe4fa',.95],[-w*.05,-h*.14,'#ffffff',.86]]){g.fillStyle=c;g.beginPath();for(let i=0;i<46;i++){const a=hash(sd+i),b=hash(sd+i+100),X=(a-.5)*w,top=h*(1-Math.pow(Math.abs(a-.5)*2,1.8)),r=(24+hash(sd+i+200)*h*.17)*k;g.moveTo(x+dx+X*k+r,y+dy-b*top*k);g.arc(x+dx+X*k,y+dy-b*top*k,r,0,7)}g.fill()}};
  cloud(330,1010,760,520,1);cloud(1130,1090,780,640,300);cloud(700,1300,1500,330,600);cloud(980,420,360,90,900);cloud(260,300,300,70,1200);
  const T=new THREE.CanvasTexture(sk);T.colorSpace=THREE.SRGBColorSpace;const p=new THREE.Mesh(new THREE.PlaneGeometry(230,276),new THREE.MeshBasicMaterial({map:T,fog:false}));p.position.set(28,62,-150);p.rotation.y=-.2;city.add(p);
  city.traverse(o=>{if(o.isMesh&&o.geometry.type==='BoxGeometry'&&o.material.isMeshLambertMaterial&&o.parent===city)o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry),new THREE.LineBasicMaterial({color:'#2a2f66'})))});
  const tm=new THREE.MeshToonMaterial({gradientMap:ramp,color:'#8d93b5'});smoke.forEach(o=>{o.material=tm;ink(o)});plane.traverse(o=>{if(o.isMesh&&o.material.isMeshLambertMaterial){o.material=new THREE.MeshToonMaterial({gradientMap:ramp,color:'#6f8a5c'})}});inkAll(plane);sun.color.set('#fff2d8');sun.intensity=2;
  [shaft,gov,gear].forEach(inkAll)}
// 집중선, 눈 컷인
function focus(cx,cy,k,sd,col='255,255,255',inner=.42){const n=74;c2.save();for(let i=0;i<n;i++){const a=(i+hash(sd+i))/n*6.2832,r=H*(inner+.16*hash(sd+i*3)),w=.004+.012*hash(sd+i*5);c2.fillStyle=`rgba(${col},${k*(.45+.55*hash(sd+i*7))})`;c2.beginPath();c2.moveTo(cx+Math.cos(a)*r*.62,cy+Math.sin(a)*r);c2.lineTo(cx+Math.cos(a-w)*H*1.2,cy+Math.sin(a-w)*H*1.2);c2.lineTo(cx+Math.cos(a+w)*H*1.2,cy+Math.sin(a+w)*H*1.2);c2.fill()}c2.restore()}
function cutin(u,d,y){if(u<0||u>d)return;const k=outC(u*9)*(1-ease((u-d+.12)/.12)),h=400*k,t=Math.floor(u*12)/12;if(h<4)return;const band=new Path2D();band.moveTo(-20,y-h/2+60);band.lineTo(W+20,y-h/2-60);band.lineTo(W+20,y+h/2-60);band.lineTo(-20,y+h/2+60);band.closePath();c2.save();c2.save();c2.clip(band);
  const sh=8*Math.sin(u*90);c2.fillStyle='#ffd9c6';c2.fillRect(0,y-300,W,600);c2.fillStyle='rgba(80,90,200,.28)';c2.fillRect(0,y-300,W,190);
  for(const s of[-1,1]){drawEye(c2,W/2+s*245+sh,y+22,1.75,{side:s,open:1.1+.05*Math.sin(u*40),iris:.6,look:.1*Math.sin(u*30)});c2.strokeStyle='#2a2f66';c2.lineWidth=24;c2.lineCap='round';c2.beginPath();c2.moveTo(W/2+s*105+sh,y-186);c2.quadraticCurveTo(W/2+s*240,y-196,W/2+s*400+sh,y-118);c2.stroke();c2.beginPath();c2.lineWidth=5;c2.strokeStyle='rgba(190,80,90,.75)';for(let q=0;q<4;q++){c2.moveTo(W/2+s*(330+q*26),y+118);c2.lineTo(W/2+s*(330+q*26)-22,y+162)};c2.stroke()}
  c2.fillStyle='#4a5cae';c2.strokeStyle='#14102b';c2.lineWidth=7;for(let i=0;i<8;i++){const x=i*150-20+sh*.6,l=95+75*hash(i+4);c2.beginPath();c2.moveTo(x-80,y-330);c2.quadraticCurveTo(x-30,y-330+l*.9,x+22,y-300+l);c2.quadraticCurveTo(x+70,y-330+l*.6,x+100,y-330);c2.fill();c2.stroke()}
  c2.restore();c2.lineWidth=26;c2.strokeStyle='#14102b';c2.stroke(band);c2.lineWidth=12;c2.strokeStyle='#fff';c2.stroke(band);c2.restore()}
const HIT=[2.75,12.48,15.7,23.6];
// ---------- 후처리 ----------
const comp=new EffectComposer(R,new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4})),rp=new RenderPass(shaft,cam);
comp.addPass(rp);if(!V)comp.addPass(new UnrealBloomPass(new THREE.Vector2(W/2,H/2),.17,.45,A?1.25:1.6));comp.addPass(new OutputPass());
const out=document.createElement('canvas');out.width=W;out.height=H;const c2=out.getContext('2d');
const grain=document.createElement('canvas');grain.width=grain.height=256;{const g=grain.getContext('2d'),d=g.createImageData(256,256);for(let i=0;i<65536;i++){const v=hash(i*.37)*255;d.data.set([v,v,v,255],i*4)}g.putImageData(d,0,0)}
const clear=G=>{while(G.children.length){const o=G.children.pop();o.clear();if(o.geometry!==cubeG)o.geometry?.dispose();o.dispose?.()}};

// ---------- 시간표 ----------
export const SNAP1=[.95,.3,2.1,2.75,1.75,1.4],SNAP3=[99,99,9.4,99,99,99],SNAP4=[12.36,12.42,0,12.3,12.4,12.48],TRIP=15.7,BITE=17.2,STOP=19.1;
const pct=t=>t<13.8?100:t<TRIP?100+15*Math.pow((t-13.8)/(TRIP-13.8),1.6):t<BITE?115+8*ease((t-TRIP)/(BITE-TRIP)):t<STOP?123*(1-Math.pow((t-BITE)/(STOP-BITE),1.4)):0;
function look(px,py,pz,tx,ty,tz,fov,roll=0){cam.fov=fov;cam.position.set(px,py,pz);cam.up.set(Math.sin(roll),Math.cos(roll),0);cam.lookAt(tx,ty,tz);cam.updateProjectionMatrix()}
const jolt=(t,T)=>T.reduce((s,a)=>t>a?s-.075*Math.exp(-(t-a)*7)*Math.sin((t-a)*34):s,0);
const shake=(t,a)=>[a*(Math.sin(t*61)+.6*Math.sin(t*97+1)),a*(Math.sin(t*73+2)+.6*Math.sin(t*113))];

function shaftFrame(t,{y=0,snap=Array(6).fill(99),pose,base=30,roll=0,brk,tense=0,hot=-1,bagUp=0,fast=0,top}){
  clear(tmp);car.position.y=y;car.rotation.z=roll;man.pose(t,pose);
  man.bag.position.set(.52,-1.0+bagUp*(.75+.12*Math.sin(t*3)),.35);man.bag.rotation.set(bagUp*.5*Math.sin(t*2),0,bagUp*(.5+.3*Math.sin(t*2.6)));
  drawRopes({snap,brk,tense,hot,top},tmp,t,y);
  const c=Math.round(y/FH);floors.forEach((f,j)=>{const k=c+j-4;f.position.y=k*FH+.3;const n=((base+k-1)%80+80)%80+1;f.num.material.map=numT(n);f.num.material.needsUpdate=true});rails.forEach(r=>r.position.y=y);
  fl.forEach((l,i)=>l.position.set(0,(c+i-1)*FH+1.2,-.9));key.position.set(2.5,y+5,8);key.target.position.set(0,y,0);
  if(fast){const n=60,I=new THREE.InstancedMesh(cubeG,dustM,n),o=new THREE.Object3D();for(let i=0;i<n;i++){const x=(i%2?1:-1)*(1.15+hash(i)*1.1),z=1+hash(i+50)*3.2,yy=((hash(i+90)*12+t*fast*(.8+.5*hash(i)))%12)-6;o.position.set(x,y+yy,z);const s=V?.035:.006;o.scale.set(s,V?.3:.35+.5*hash(i+7),s);o.updateMatrix();I.setMatrixAt(i,o.matrix)}tmp.add(I)}
}
window.renderAt=(t)=>{
  let scene=shaft,sat=1,flash=0,zoom=1;carL.intensity=V?2.6:A?.42:3.4;
  if(t<3){const T=2.75,y=(t>T?-4.2*(t-T)**2*3:0)+jolt(t,SNAP1),n=SNAP1.filter(s=>s<t).length;
    shaftFrame(t,{y,snap:SNAP1,tense:n/4,roll:.02*Math.sin(t*13)*Math.exp(-((t*2.2)%1)*3)*(n>0),pose:{mood:clamp(.6+n*.25,0,2),up:1-ease((t-2.5)*3),look:.25*Math.sin(t*3)}});
    if(n&&hash(Math.floor(t*22))>.72){carL.intensity*=.3;fill.intensity=1.2}else fill.intensity=V?3:A?.45:5;const [a,b]=shake(t,.004+.012*SNAP1.reduce((s,q)=>s+(t>q?Math.exp(-(t-q)*9):0),0)),z=mix(9.6,8.8,ease(t/3));
    look(1.1+a,.1+b,z,.0+a,.95+b,0,34)}
  else if(t<7.2){const f=Math.min(t,5.6),u=f-3,y=-(7*u+4.6*u*u);const [a,b]=shake(f,.022);
    shaftFrame(f,{y,snap:Array(6).fill(-9),base:34,roll:.03*Math.sin(f*8),bagUp:ease(u*3),fast:16,pose:{mood:2,float:ease(u*2.5),look:.4*Math.sin(f*4)}});
    const p=t>5.6?ease((t-5.6)/1.6)*.5:0;look(-1.3+a+u*.5,y+.35+b,7.3-p,a,y-.25+b,0,34,.05*Math.sin(f*2.2));
    if(t>5.6){sat=.18;flash=Math.exp(-(t-5.6)*9)*.8}}
  else if(t<11.4){const u=t-7.2,h=t<9.2?Math.floor((t-7.75)/.2):-1;
    shaftFrame(t,{y:jolt(t,[9.4])*.6,snap:SNAP3,brk:.75,hot:t>7.75&&h<6?h:-1,pose:{mood:t>9.4?1:0,up:.9}});
    const [a,b]=shake(t,t>9.4?.012*Math.exp(-(t-9.4)*8):0),k=ease(u/4.2);look(mix(.75,.35,k)+a,mix(1.75,2.05,k)+b,mix(2.9,3.5,k),a,2.35+b,0,34)}
  else if(t<13.8){const T=12.48,d=Math.max(0,t-T),y=-(3.2*d*d)+jolt(t,[12.3,12.4]);
    shaftFrame(t,{y,snap:SNAP4.map(s=>s||-9),tense:clamp((t-11.4)*1.2),bagUp:ease(d*2),fast:d>.1?6:0,pose:{mood:d>0?2:1,up:1-ease(d*4),float:ease((d-.2)*2)}});
    const [a,b]=shake(t,d>0?.012:.003);const cy=Math.max(y,-(3.2*d*d))*.82;look(-1.2+a,cy+.5+b,9.2,a,cy+.35+b,0,34)}
  else if(t<16.8){scene=gov;clear(gt);const p=pct(Math.min(t,TRIP)),u=t-13.8,lock=t>TRIP;let ang=-(3.2*Math.min(u,TRIP-13.8)+1.1*Math.min(u,TRIP-13.8)**2);if(lock)ang-=.06*Math.exp(-(t-TRIP)*10)*Math.sin((t-TRIP)*50);
    wheel.rotation.z=ang;const o=clamp((p-100)/15)*.72;fly.forEach(f=>f.rotation.z=(f.s?1:1)*o);pawl.rotation.z=lock?.5*outC((t-TRIP)*12):0;pawl.position.y=1.35;
    for(const s of[-1,1])rope(gt,[v3(s*1.2,0,.0),v3(s*1.2,-3,.0),v3(s*1.2,-6,0)],V?.05:.045,ropeM);
    if(lock&&t<TRIP+.6)sparks(gt,1.05,1.0,.2,t-TRIP,900,46,2.6);
    const [a,b]=shake(t,lock?.03*Math.exp(-(t-TRIP)*8):.002),k=ease(u/3);look(mix(-1.6,-.5,k)+a,mix(.2,.45,k)+b,mix(9.2,8.2,k),a,.42+b,0,34);if(lock)flash=.3*Math.exp(-(t-TRIP)*14)}
  else if(t<19.4){scene=gear;clear(gt2);const u=t-16.8,b0=ease((t-16.9)/(BITE-16.9)),v=pct(t)/123;
    let trav=0;for(let s=16.8;s<Math.min(t,STOP);s+=1/60)trav+=pct(s)/123/60*5.2;railT.offset.y=-(trav%1);
    wedge.forEach((g,i)=>{const s=i?1:-1;g.position.set(s*(.22+.13*(1-b0)),-.05-.42*(1-b0),0)});const bite=t>BITE&&t<STOP;hotL.intensity=bite?(V||A?5:2.6)*v*(.7+.3*hash(Math.floor(t*40))):0;
    if(bite)for(const s of[-1,1])for(let k=0;k<5;k++){const c=.32,ph=((t+k*c/5)%c);if(t-ph>BITE)sparks(gt2,s*.23,.65,.32,ph,Math.floor((t-ph)*50)*7+k+s*400,Math.ceil(16*v)+3,3.6*v+.6,[s*.35,1.0,.5])}
    const [a,b]=shake(t,bite?.022*v+.004:0),k=ease(u/2.6);look(mix(1.9,.7,k)+a,mix(-.5,.15,k)+b,mix(6.4,5.7,k),a,.32+b,0,38)}
  else if(t<21.8){const u=t-19.4;shaftFrame(t,{y:-.05*Math.exp(-u*5)*Math.cos(u*22),snap:Array(6).fill(-9),base:21,pose:{mood:mix(2,.2,ease((u-.7)/1)),float:.5*(1-ease(u*4)),look:.7*Math.sin(u*2.6)*(u>.6),smile:u>1.6}});
    look(mix(.9,.3,ease(u/2.4)),.05,mix(7.9,6.6,ease(u/2.4)),0,-.25,0,34)}
  else if(t<30.2){scene=city;const u=t-21.8,g=t>23.6?t-23.6:0,p=ease((t-27.2)/1.5),yb=mix(Y75,.6,p*p*.4+p*.6),k=ease(u/8.4);
    glow.visible=g>0;const gs=(1.1+.5*Math.sin(t*17)*.3+2.6*Math.exp(-g*5))*Math.min(1,g*14);glow.position.set(.4,38.4,4.1);glow.scale.set(gs*1.4,gs,.6);
    plane.visible=t<23.6;{const q=clamp(u/1.8);plane.position.set(mix(13,.6,q),mix(43,38.6,q),mix(37,6.5,q));plane.rotation.set(0,Math.atan2(12.4,30.5),.12*Math.sin(u*3));if(V)plane.prop.forEach(o=>o.rotation.z=u*40)}
    line.visible=t>27.1;line.scale.y=Math.max(.01,Y75-yb);line.position.set(-.8,(Y75+yb)/2,4.12);if(yb<20)line.position.z=6.6;
    smoke.forEach((o,i)=>{const L=3.6,ph=(g+i*L/smoke.length)%L,on=g>ph;o.visible=on&&g>0;const q=ph/L;o.position.set(.4+q*6+Math.sin(i*5+q*4)*.5,38.8+q*8.5,4+q*1.5+hash(i)*.8);o.scale.setScalar((.8+q*(V?1.9:4))*(.7+.5*hash(i+3)));o.material.opacity=.62*(1-q)*Math.min(1,q*8);if(A)o.scale.multiplyScalar(q>.75?Math.max(.01,(1-q)*4):1);if(V)o.material.opacity=q>.85?0:1});
    const [a,b]=shake(t,g>0?.35*Math.exp(-g*5):0),d=ease((t-26.9)/1.6);look(mix(-16,-9,k)+a,mix(mix(24,34,ease(u/2)),16,d)+b,mix(46,mix(40,66,d),k),a,mix(mix(34,39,ease(u/2)),29,d)+b,0,38);if(g>0)flash=.55*Math.exp(-g*7)}
  else{const u=t-30.2,B=t>32.5;shaftFrame(t,{y:0,pose:{mood:.25,press:B?0:ease((u-.25)/.5),look:B?0:.45,smile:1,up:B?ease((t-32.7)*3):0}});
    bell.material.emissiveIntensity=!B&&u>.75?(V?1.2:3)*(.6+.4*Math.sin(u*16)):.5;
    if(B){look(1.1,.1,9.6,0,.95,0,34)}else look(mix(-.6,-.3,ease(u/2.3)),.2,mix(5.7,5.0,ease(u/2.3)),.18,-.12,0,34)}
  man.g.position.x=t>30.2&&t<=32.5?.27:-.1;
  rp.scene=scene;comp.render();
  c2.save();if(sat<1)c2.filter=`saturate(${sat}) contrast(1.08) brightness(.8)`;c2.drawImage(R.domElement,0,0);c2.restore();
  if(A){const tw=Math.floor(t*12+1e-6);
    if(t<21.8||t>=30.2){c2.save();c2.globalCompositeOperation='screen';for(let i=0;i<4;i++){const x=W*(.55+i*.17),g=c2.createLinearGradient(x,0,x-620,H*.8);g.addColorStop(0,'rgba(190,215,255,.20)');g.addColorStop(1,'rgba(190,215,255,0)');c2.fillStyle=g;c2.beginPath();c2.moveTo(x,-10);c2.lineTo(x+90,-10);c2.lineTo(x-560,H*.85);c2.lineTo(x-760,H*.85);c2.fill()}c2.restore()}
    if(t>3&&t<5.6)focus(W/2,H*.42,.8*ease((t-3)*3),tw);if(t>=5.6&&t<7.2)focus(W/2,H*.42,.4,7,'20,18,50');if(t>12.5&&t<13.8)focus(W/2,H*.42,.65,tw);
    if(t>TRIP&&t<TRIP+.7)focus(W/2,H*.56,.8*(1-(t-TRIP)/.7),tw,'255,240,190',.36);if(t>BITE&&t<STOP)focus(W/2,H*.5,.75*pct(t)/123,tw,'255,225,170',.4);if(t>27.2&&t<28.7)focus(W/2,H*.5,.55,tw);
    cutin(t-12.62,1.05,H*.3);
    if(HIT.some(a=>t>=a&&t<a+.067)){c2.save();c2.globalCompositeOperation='saturation';c2.fillStyle='#000';c2.fillRect(0,0,W,H);c2.globalCompositeOperation='color-dodge';c2.fillStyle='#777';c2.fillRect(0,0,W,H);c2.globalCompositeOperation='difference';c2.fillStyle='#fff';c2.fillRect(0,0,W,H);c2.restore()}}
  else if(!V){const g=c2.createRadialGradient(W/2,H*.48,H*.3,W/2,H*.48,H*.68);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(2,4,10,.55)');c2.fillStyle=g;c2.fillRect(0,0,W,H);
    c2.save();c2.globalAlpha=.05;c2.globalCompositeOperation='overlay';const f=Math.round(t*30);c2.translate(-hash(f)*256,-hash(f+.5)*256);c2.fillStyle=c2.createPattern(grain,'repeat');c2.fillRect(0,0,W+256,H+256);c2.restore()}
  if(flash>.01){c2.fillStyle=`rgba(255,240,215,${flash})`;c2.fillRect(0,0,W,H)}
  hud(t);return out.toDataURL('image/jpeg',.95).split(',')[1]};

// 화면 위 숫자(속도, 층수)
function txt(s,x,y,px,col,w=900,line=9){c2.font=`${w} ${px}px PT`;c2.textAlign='center';c2.textBaseline='middle';c2.lineJoin='round';c2.strokeStyle='#0A0A0A';c2.lineWidth=line*2;c2.strokeText(s,x,y);c2.fillStyle=col;c2.fillText(s,x,y)}
function hud(t){
  if(t>13.95&&t<19.4){const p=pct(t),hot=t>TRIP&&t<STOP,c=hot?'#FF5A4F':'#FFFFFF';txt('정격속도 대비',W/2,H*.125,50,'#D5DEE8',600,5);txt(`${Math.round(p)}%`,W/2,H*.18,132,c);
    const x=230,w=620,y=H*.228;c2.fillStyle='rgba(5,9,15,.65)';c2.fillRect(x-6,y-6,w+12,30);c2.fillStyle=hot?'#FF5A4F':ACC;const n=V?31:0,ww=w*clamp(p/125);if(V){for(let i=0;i<n;i++)if((i+.5)/n*w<ww)c2.fillRect(x+i*20,y,17,18)}else c2.fillRect(x,y,ww,18);c2.fillStyle='#fff';c2.fillRect(x+w*115/125-3,y-14,6,46)}
  if(t>27.1&&t<30.2){const p=ease((t-27.2)/1.5);const n=Math.round(75*(1-(p*p*.4+p*.6)));txt(n?`${n}층`:'바닥',W/2,H*.17,170,ACC,900,12)}
}
document.fonts.load('900 40px PT').then(()=>document.fonts.load('600 40px PT')).then(()=>{window.ready=true});
