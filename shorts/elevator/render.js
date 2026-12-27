// node render.js <smooth|voxel|anime|anime2d> <저장폴더> [--still 1,2,3] [--from 0 --to 1005]
const fs=require('fs'),path=require('path'),{spawn,execFileSync}=require('child_process');
let pw;try{pw=require('playwright')}catch{pw=require(path.join(execFileSync('npm',['root','-g']).toString().trim(),'playwright'))}
const [style,dir]=process.argv.slice(2),o=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]};
const D2=style==='anime2d',FPS=D2?24:30,N=D2?602:1005,F=w=>fs.readFileSync(path.join(__dirname,'../../.claude/skills/shorts-motion/assets',w)).toString('base64');
(async()=>{const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.on('console',m=>{if(m.type()==='error')console.error(m.text())});p.on('pageerror',e=>console.error(e.message));
  await p.setContent(`<style>@font-face{font-family:PT;font-weight:900;src:url(data:font/otf;base64,${F('Pretendard-Black.otf')})}@font-face{font-family:PT;font-weight:600;src:url(data:font/otf;base64,${F('Pretendard-SemiBold.otf')})}</style><script>window.STYLE='${style}'</script>`);
  await p.addScriptTag({path:D2?path.join(__dirname,'anime2d.js'):path.join(process.env.BUNDLE||dir,'bundle.js')});await p.waitForFunction('window.ready',null,{timeout:60000});fs.mkdirSync(dir,{recursive:true});
  const shot=t=>p.evaluate(t=>renderAt(t),t).then(x=>Buffer.from(x,'base64'));
  if(o('still')){for(const t of o('still').split(',')){const s=Date.now();fs.writeFileSync(path.join(dir,`${style}_${t.padStart(5,'0')}.jpg`),await shot(+t));console.log(t,Date.now()-s,'ms')}return b.close()}
  const a=+(o('from')||0),z=+(o('to')||N),out=path.join(dir,`${style}_${String(a).padStart(4,'0')}.mp4`);
  const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-framerate',FPS,'-i','-','-c:v','libx264','-crf','14','-preset','fast','-pix_fmt','yuv420p',out],{stdio:['pipe','inherit','inherit']}),done=new Promise(r=>ff.on('close',r));
  for(let i=a;i<z;i++)if(!ff.stdin.write(await shot(i/FPS)))await new Promise(r=>ff.stdin.once('drain',r));
  ff.stdin.end();await done;await b.close();console.log('끝',out)})().catch(e=>{console.error(e);process.exit(1)});
