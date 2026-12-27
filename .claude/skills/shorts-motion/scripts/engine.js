// 시간 t(초) 하나만 받아 화면을 그린다. 이전 프레임을 기억하지 않아 언제 그려도 결과가 같다.
const TONE = { person:'#FFFFFF', amber:'#FFD79A', green:'#B5EBC0', cold:'#C9D3DC', alert:'#FF5A4F' };
const LIGHT = { breath:'255,184,92', vein:'95,191,127', grid:'150,205,235' };
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const outC=x=>1-Math.pow(1-clamp(x),3);
const back=x=>{x=clamp(x);const c=1.4;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const font=(px,w=900)=>`${w} ${px}px PT`;
let ctx,W=1080,H=1920,LIM=756;
const rgb=(it,k)=>it.color?[1,3,5].map(i=>parseInt(it.color.slice(i,i+2),16)).join(','):LIGHT[k];
const pale=c=>c.split(',').map(v=>Math.round(+v+(255-v)*.6)).join(',');
const tone=(it,d)=>it.color||TONE[it.tone||d];
const subY=()=>H>W*1.2?.66:.86; // 세로는 앱 버튼 위, 가로·정사각은 아래쪽

function text(s,x,y,px,color,{w=900,line=10,glow=true,align='center',alpha=1}={}){
  ctx.save();ctx.globalAlpha*=alpha;ctx.font=font(px,w);ctx.letterSpacing=`${-px*0.026}px`;
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.lineJoin='round';
  if(line){ if(glow){ctx.shadowColor='rgba(0,0,0,.75)';ctx.shadowBlur=20;}
    ctx.strokeStyle='#0A0A0A';ctx.lineWidth=line*2;ctx.strokeText(s,x,y);ctx.shadowBlur=0;ctx.shadowColor='transparent'; }
  ctx.fillStyle=color;ctx.fillText(s,x,y);ctx.restore();
}
function width(s,px,w=900){ctx.save();ctx.font=font(px,w);ctx.letterSpacing=`${-px*0.026}px`;const m=ctx.measureText(s).width;ctx.restore();return m}

// ---------- 글자 ----------
function titleBox(it){
  const l2=it.lines[1]||'',w1=width(it.lines[0],114),w2=width(l2,114),e=it.episode?width(it.episode,72)+26:0;
  let x=W/2; const over=x+w2/2+e-(W-50); if(over>0)x-=over;
  return {x,w2,left:Math.min(W/2-w1/2,x-w2/2),right:Math.max(W/2+w1/2,x+w2/2+e)};
}
const DRAW={
  title(it){const b=titleBox(it);text(it.lines[0],W/2,H*.15,114,'#FFF');
    if(it.lines[1])text(it.lines[1],b.x,H*.15+156,114,it.accent||'#FFC93C');
    if(it.episode)text(it.episode,b.x+b.w2/2+26,H*.15+156+14,72,'#FFF',{align:'left',line:9});},
  sub(it){const n=it.lines.length;it.lines.forEach((l,i)=>text(l,W/2,H*(it.y||subY())+(i-(n-1)/2)*104,80,tone(it,'person'),{line:7}));},
  hook(it){const n=it.lines.length,px=it.size||120;it.lines.forEach((l,i)=>text(l,W/2,H*.5+(i-(n-1)/2)*px*1.3,px,i===it.accentLine?(it.accent||'#FFC93C'):'#FFF'));},
  next(it){const n=it.lines.length;it.lines.forEach((l,i)=>text(l,W/2,H*.5+(i-(n-1)/2)*110,82,'#FFF',{line:8}));},
  ui(it,t){ // 누구의 화면인지 + 내용. 모서리 표시가 살짝 지나쳤다가 맞물린다.
    const c=tone(it,'cold'),px=52,lh=78,ls=it.lines,o=it.owner?64:0;
    const w=Math.max(...ls.map(l=>width(l,px,600)),it.owner?width(it.owner,48,600):0)+96,h=ls.length*lh+o+56,cy=H*(it.y||.24);
    const s=1+.18*(1-back((t-it.at)/.35)),x=W/2-w/2*s,y=cy-h/2*s,X=W/2+w/2*s,Y=cy+h/2*s,k=34;
    ctx.save();ctx.fillStyle='rgba(6,10,16,.42)';ctx.fillRect(W/2-w/2,cy-h/2,w,h);
    ctx.strokeStyle=c;ctx.lineWidth=5;ctx.beginPath();
    [[x,y,1,1],[X,y,-1,1],[x,Y,1,-1],[X,Y,-1,-1]].forEach(([a,b,p,q])=>{ctx.moveTo(a+p*k,b);ctx.lineTo(a,b);ctx.lineTo(a,b+q*k)});ctx.stroke();ctx.restore();
    if(it.owner)text(it.owner,W/2,cy-h/2+28+24,48,c,{w:600,line:3,glow:false,alpha:.8});
    ls.forEach((l,i)=>text(l,W/2,cy-h/2+28+o+lh*(i+.5),px,c,{w:600,line:4,glow:false,alpha:clamp((t-it.at-.12*(i+1))/.12)}));},
  card(it){const ls=it.lines,px=60,lh=88,h=ls.length*lh+(it.source?90:0)+110,cy=H*.45,w=900;
    ctx.fillStyle='rgba(6,10,16,.72)';ctx.beginPath();ctx.roundRect(W/2-w/2,cy-h/2,w,h,28);ctx.fill();
    ls.forEach((l,i)=>text(l,W/2,cy-h/2+55+lh*(i+.5),px,'#FFF',{w:600,line:0}));
    if(it.source)text(it.source,W/2,cy+h/2-74,40,'#C9D3DC',{w:600,line:0});},
  // ---------- 파동 ----------
  breath(it,t,seed=0){ // 둥글고 번진 물결. 숨쉬듯 부풀고, 박자가 조금씩 어긋난다.
    const T=(it.period||3.5)*(1+.12*(hash(seed+3)-.5)*(seed?2:1)),L=t-it.at+hash(seed)*(seed?T:0);
    const ph=L/T+.05*Math.sin(L*.83+seed),br=.5-.5*Math.cos(2*Math.PI*ph),R=(it.size||260),shake=it.mood==='afraid'?1:0;
    const cx=W*it.x,cy=H*it.y,[lx,ly]=it.lean||[0,0],N=4;
    ctx.save();ctx.lineCap='round';
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,R*(.34+.12*br));g.addColorStop(0,`rgba(${pale(rgb(it,'breath'))},${.55+.25*br})`);g.addColorStop(.45,`rgba(${rgb(it,'breath')},.28)`);g.addColorStop(1,`rgba(${rgb(it,'breath')},0)`);
    ctx.fillStyle=g;ctx.fillRect(cx-R,cy-R,2*R,2*R);
    // 번짐은 작은 화면에 모아 그린 뒤 한 번만 건다.
    const main=ctx,m=2.1*R,Q=4,oc=new OffscreenCanvas(Math.ceil(2*m/Q),Math.ceil(2*m/Q));ctx=oc.getContext('2d');ctx.lineCap='round';ctx.scale(1/Q,1/Q);ctx.translate(m-cx,m-cy);
    for(let i=0;i<N;i++){
      const lag=.5-.5*Math.cos(2*Math.PI*(ph-i*.07)),r=R*(.3+.2*i)*(.82+.24*lag)*(shake?.72:1),a=(.62-.12*i)*(.55+.45*lag);
      for(const [lw,al] of [[64,.16],[34,.24],[14,.34]]){
        ctx.beginPath();let open=false;
        for(let k=0;k<=120;k++){const th=k/120*2*Math.PI;
          const wob=1+.045*Math.sin(2*th+i*1.7+L*.5+seed)+.03*Math.sin(3*th-i-L*.37)+(shake?.022*Math.sin(17*th+L*31+i):0);
          const gap=shake&&Math.sin(3*th+i*2+Math.floor(L*5))>.72;
          const X=cx+Math.cos(th)*r*wob+lx*R*.13*i,Y=cy+Math.sin(th)*r*wob+ly*R*.13*i;
          if(gap){open=false;continue} open?ctx.lineTo(X,Y):ctx.moveTo(X,Y);open=true;}
        ctx.strokeStyle=`rgba(${rgb(it,'breath')},${a*al*1.6})`;ctx.lineWidth=lw;ctx.stroke();}
    }ctx=main;ctx.filter='blur(9px)';ctx.imageSmoothingQuality='high';ctx.drawImage(oc,cx-m,cy-m,oc.width*Q,oc.height*Q);ctx.restore();},
  ripple(it,t){(it.points||[]).forEach(([x,y],i)=>DRAW.breath({...it,x,y},t,i+1));},
  vein(it,t){ // 잎맥처럼 뻗는 곡선. 세 번 뻗고 멈춰 기다린다. 목표에 닿기 전에 선다.
    const L=t-it.at,step=.55,cyc=step*3+(it.wait||2.2),c=Math.floor(L/cyc),u=L-c*cyc;
    let g=0;for(let i=0;i<3;i++)g+=outC((u-i*step)/.42)/3; const pulse=[0,1,2].reduce((s,i)=>s+(u>i*step?Math.exp(-(u-i*step)*4):0),0);
    if(c>0)g=1; const x0=W*it.x,y0=H*it.y,tx=W*it.to_x,ty=H*it.to_y,D=Math.hypot(tx-x0,ty-y0),A=Math.atan2(ty-y0,tx-x0),reach=D*.84;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    const branch=(x,y,a,len,gr,d,s)=>{ if(gr<=0||d>2)return; const n=26,bend=(hash(s)<.5?-1:1)*(.5+.5*hash(s+.3))*(d?1.5:.8),P=[[x,y]];let ang=a-bend*.5;
      for(let i=1;i<=n;i++){ang+=bend/n;x+=Math.cos(ang)*len/n;y+=Math.sin(ang)*len/n;P.push([x+Math.sin(L*.9+i*.2+s)*d*1.2,y+Math.cos(L*.7+i*.17+s)*d*1.2]);}
      const m=gr*n,q=Math.max(1,Math.floor(Math.min(m,n)));
      for(const [lw,al] of [[22,.10],[10,.22],[3.4,.75]]){ctx.lineWidth=lw*(1-.2*d);
        for(let i=0;i<q;i++){const tip=clamp((q-i)/7,.12,1);ctx.strokeStyle=`rgba(${lw<4?pale(rgb(it,'vein')):rgb(it,'vein')},${al*tip*(.75+.25*Math.min(1,pulse))})`;ctx.beginPath();ctx.moveTo(...P[i]);ctx.lineTo(...P[i+1]);ctx.stroke();}}
      const kids=d===0?5:2;for(let k=1;k<=kids;k++){const f=k/(kids+.6),i=Math.floor(f*n),dir=(k+Math.round(hash(s)))%2?1:-1;
        branch(...P[i],Math.atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0])+dir*(.38+.22*hash(s+k)),len*(.5-.04*d)*(1.1-f*.5),(gr-f)*2.6,d+1,s*3+k);}};
    for(let k=-1;k<=1;k++)branch(x0,y0,A+k*.34,reach*(k?.74:1),g,0,(it.seed||1)*7+k+2);
    ctx.restore();},
  grid(it,t){ // 직각 격자. 정확히 1초에 한 칸, 쉬지 않고 채운다.
    const s=it.cell||108,L=Math.max(0,t-it.at)*(it.speed||1)+(it.start||0),cols=Math.ceil(W/s),rows=Math.ceil(H/s);
    const side=it.from||'top',vert=side==='top'||side==='bottom',M=vert?cols:rows,maxd=(it.cover||1)*(vert?rows:cols);
    const P=(a,b)=>vert?[a*s,side==='top'?b*s:H-b*s]:[side==='left'?b*s:W-b*s,a*s];
    const seg=(a,b,c,d,o,w=2.5)=>{ctx.strokeStyle=`rgba(${rgb(it,'grid')},${o})`;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...P(a,b));ctx.lineTo(...P(c,d));ctx.stroke()};
    ctx.save();ctx.lineCap='butt';const dep=i=>Math.min(maxd,Math.max(0,L-Math.floor(hash(i+5)*4)));
    for(let i=0;i<M;i++){const d=dep(i),f=Math.floor(d),r=d-f;
      for(let j=0;j<f;j++){const p=P(i,j),q=P(i+1,j+1);ctx.fillStyle=`rgba(${rgb(it,'grid')},${j===f-1&&f<maxd?.13:.05})`;ctx.fillRect(Math.min(p[0],q[0]),Math.min(p[1],q[1]),s,s);seg(i,j,i+1,j,.5);}
      if(f)seg(i,f,i+1,f,.95,5);
      const e=Math.max(d,i?dep(i-1):0);if(e){seg(i,0,i,Math.floor(e),.5);if(e%1)seg(i,Math.floor(e),i,e,.95,5);}
      if(r){const p=P(i+1,f),q=P(i+1,f+r);if(dep(i+1)<=d)seg(i+1,f,i+1,f+r,.95,5);}
    }ctx.restore();},
};
const WAVES=['grid','breath','ripple','vein'],MOVING=new Set(WAVES);
const FADE={title:[0,.2],sub:[0,0],hook:[0,.15],next:[.25,0],ui:[.08,.15],card:[.3,.3],breath:[.6,.6],ripple:[.6,.6],vein:[0,.5],grid:[0,.4]};
function live(spec,t){return spec.items.filter(i=>t>=i.at-1e-6&&t<i.to-1e-6).sort((a,b)=>(WAVES.includes(b.type)?1:0)-(WAVES.includes(a.type)?1:0))}
function alphaOf(it,t){const [a,b]=FADE[it.type];return Math.min(a?clamp((t-it.at)/a):1,b?clamp((it.to-t)/b):1)}
// 화면이 바뀌지 않는 구간은 같은 서명을 돌려주어 그림을 다시 만들지 않는다.
window.signature=(spec,t)=>live(spec,t).map(i=>MOVING.has(i.type)||(i.type==='ui'&&t-i.at<1)?`${i.at}${i.type}@${t}`:`${i.at}${i.type}${alphaOf(i,t).toFixed(3)}`).join('|');
window.seek=(spec,t)=>{ctx.clearRect(0,0,W,H);for(const it of live(spec,t)){ctx.save();ctx.globalAlpha=alphaOf(it,t);DRAW[it.type](it,t);ctx.restore();}};
window.start=async(w,h)=>{const c=document.querySelector('canvas');W=c.width=w;H=c.height=h;LIM=Math.round(w*.7);ctx=c.getContext('2d');await Promise.all([document.fonts.load('900 80px PT','가'),document.fonts.load('600 80px PT','가')]);};
window.png=()=>document.querySelector('canvas').toDataURL('image/png').split(',')[1];

window.check=spec=>{ // 규격에 어긋난 것을 한국어로 알려 준다.
  const out=[],n=s=>s.replace(/[\s\p{P}\p{S}]/gu,'').length,name={title:'제목',sub:'자막',hook:'훅',ui:'AR/AI 화면',card:'연구 카드',next:'예고'};
  const px={sub:80,hook:120,next:82,ui:52,card:60},lim={sub:LIM,hook:LIM,next:LIM,ui:LIM,card:840},perLine=H>W*1.2?8:16,maxl={title:2,sub:2,hook:2,next:2,ui:3,card:3};
  const all=[...spec.items].sort((a,b)=>a.at-b.at);
  for(const it of all){ if(!DRAW[it.type]){out.push(`모르는 종류: ${it.type}`);continue}
    if(it.color&&!/^#[0-9a-f]{6}$/i.test(it.color))out.push(`${it.type}(${it.at}초): color는 #RRGGBB로 적기`);
    if(!(it.to>it.at))out.push(`${it.type}: 끝 시각이 시작보다 빠름 (${it.at})`);
    if(it.to>spec.duration+1e-6)out.push(`${it.type}(${it.at}초): 영상 길이를 넘음`);
    if(WAVES.includes(it.type))continue; const tag=`${name[it.type]} "${it.lines.join(' / ')}" (${it.at}초)`;
    if(it.lines.length>maxl[it.type])out.push(`${tag}: ${maxl[it.type]}줄을 넘음`);
    if(it.type==='title'){const b=titleBox(it);if(b.left<50||b.right>W-45)out.push(`${tag}: 화면 폭을 넘음`);if(it.at>0)out.push(`${tag}: 첫 프레임부터 떠 있어야 함`)}
    else it.lines.forEach(l=>{const w=width(l,it.size||px[it.type],it.type==='ui'||it.type==='card'?600:900);if(w>lim[it.type])out.push(`${tag}: "${l}" 줄이 너무 김 (${Math.round(w)}px, 한도 ${lim[it.type]}px)`)});
    if(it.type==='sub')it.lines.forEach(l=>{if(n(l)>perLine)out.push(`${tag}: 한 줄 ${perLine}자를 넘음`)});
    const need=Math.max(.8,n(it.lines.join(''))/7);if(it.to-it.at<need-.02)out.push(`${tag}: 읽기에 짧음 (${(it.to-it.at).toFixed(1)}초, 최소 ${need.toFixed(1)}초)`);
  }
  const T=all.filter(i=>name[i.type]);for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];if(b.at<a.to-1e-6&&a.at<b.to-1e-6){
    const s=[a.type,b.type].sort().join('+');if(s!=='sub+title'&&s!=='sub+ui')out.push(`겹침: ${name[a.type]}(${a.at}초)과 ${name[b.type]}(${b.at}초)`)}}
  return out;};
