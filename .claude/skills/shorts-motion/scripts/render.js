#!/usr/bin/env node
// 사용법: node render.js 표.json --check | --still 1.2,3 | --video 원본.mp4 | (없으면 투명 영상)   [--out 파일] 
const fs=require('fs'),path=require('path'),{spawn,execFileSync}=require('child_process');
let pw;try{pw=require('playwright')}catch{pw=require(path.join(execFileSync('npm',['root','-g']).toString().trim(),'playwright'))}
const a=process.argv.slice(2),opt=k=>{const i=a.indexOf('--'+k);return i<0?null:(a[i+1]&&!a[i+1].startsWith('--')?a[i+1]:true)};
(async()=>{
  const file=a[0];if(!file||file.startsWith('--')){console.error('글자표 JSON을 첫 번째로 적으세요.');process.exit(2)}
  const spec=JSON.parse(fs.readFileSync(file,'utf8')),base=opt('video'),name=path.basename(file,'.json'),dir=path.dirname(path.resolve(file));
  let size=null;
  if(typeof base==='string'){const p=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate:format=duration','-of','json',base]));
    const s=p.streams[0];size=[s.width,s.height];spec.fps=s.r_frame_rate;spec.duration=+p.format.duration;}
  spec.fps=String(spec.fps||24);const [fn,fd=1]=spec.fps.split('/').map(Number),fps=fn/fd;
  // 짧은 변을 1080으로 두고 그린 뒤 원본 크기에 맞춘다.
  const [sw,sh]=size||[spec.width||1080,spec.height||1920],z=1080/Math.min(sw,sh),CW=Math.round(sw*z/2)*2,CH=Math.round(sh*z/2)*2;
  const f=w=>fs.readFileSync(path.join(__dirname,'../assets',w)).toString('base64');
  const open=async()=>{const b=await pw.chromium.launch(),p=await b.newPage();
  await p.setContent(`<style>@font-face{font-family:PT;font-weight:900;src:url(data:font/otf;base64,${f('Pretendard-Black.otf')})}@font-face{font-family:PT;font-weight:600;src:url(data:font/otf;base64,${f('Pretendard-SemiBold.otf')})}</style><canvas width=1080 height=1920></canvas>`);
  await p.addScriptTag({path:path.join(__dirname,'engine.js')});await p.evaluate(([w,h])=>start(w,h),[CW,CH]);return {b,p}};
  const {b,p}=await open();
  const bad=await p.evaluate(s=>check(s),spec);console.log(bad.length?'확인할 것:\n- '+bad.join('\n- '):'점검: 규격에 어긋난 것 없음');
  if(opt('check')){await b.close();process.exit(bad.length?1:0)}
  const shot=(t,q=p)=>q.evaluate(([s,t])=>{seek(s,t);return png()},[spec,t]).then(x=>Buffer.from(x,'base64'));
  if(opt('still')){for(const t of String(opt('still')).split(',').map(Number)){const o=path.join(dir,`${name}_${t}s.png`);fs.writeFileSync(o,await shot(t));console.log(o)}await b.close();return}
  const out=typeof opt('out')==='string'?opt('out'):path.join(dir,name+(size?'_완성.mp4':'_투명.mov'));
  if(typeof base==='string'&&path.resolve(out)===path.resolve(base)){console.error('원본과 같은 이름으로는 저장하지 않습니다.');process.exit(1)}
  const N=Math.round(spec.duration*fps),pipe=['-f','image2pipe','-c:v','png','-framerate',spec.fps,'-i','-'];
  const args=size?['-y','-v','error','-i',base,...pipe,'-filter_complex',`[1:v]scale=${size[0]}:${size[1]}:flags=lanczos,format=yuva444p[o];[0:v][o]overlay=eof_action=pass,format=yuv420p[v]`,'-map','[v]','-map','0:a?','-c:v','libx264','-crf','16','-preset','medium','-c:a','copy','-movflags','+faststart',out]
    :['-y','-v','error',...pipe,'-c:v','prores_ks','-profile:v','4444','-pix_fmt','yuva444p10le',out];
  const ff=spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']}),done=new Promise((r,j)=>ff.on('close',c=>c?j(new Error('ffmpeg 실패 '+c)):r()));ff.stdin.on('error',()=>{});
  // 바뀐 프레임만, 브라우저 여러 개로 나누어 그리고 순서대로 넘긴다.
  const keys=await p.evaluate(([s,N,fps])=>Array.from({length:N},(_,i)=>signature(s,i/fps)),[spec,N,fps]);
  const K=Math.max(1,Math.min(4,require('os').cpus().length)),crew=[{b,p}];while(crew.length<K)crew.push(await open());
  let buf=null,drawn=0;
  for(let i=0;i<N;){const batch=[];let j=i;for(;j<N&&batch.length<K;j++)if(j===0||keys[j]!==keys[j-1])batch.push(j);
    const pics=await Promise.all(batch.map((f,k)=>shot(f/fps,crew[k].p)));drawn+=batch.length;
    for(;i<j;i++){const k=batch.indexOf(i);if(k>=0)buf=pics[k];if(!ff.stdin.write(buf))await Promise.race([new Promise(r=>ff.stdin.once('drain',r)),done])}}
  ff.stdin.end();await done;await Promise.all(crew.map(c=>c.b.close()));console.log(`${out}  (${N}프레임, 새로 그린 것 ${drawn})`);
})().catch(e=>{console.error(e.message);process.exit(1)});
