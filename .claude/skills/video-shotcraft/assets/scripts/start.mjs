#!/usr/bin/env node
// 새 작업 폴더를 만든다 (이 설치본에서 추가한 파일).
//   node start.mjs <새 폴더>                                 → Ink Press 템플릿
//   node start.mjs <새 폴더> effects/fui-hud-moves/ReticleLockOn …  → 고른 장면 효과만
import fs from 'node:fs';import path from 'node:path';import {execFileSync as run} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),[out,...cards]=process.argv.slice(2);
if(!out){console.error('새 폴더 이름을 적으세요.');process.exit(2)}
const dir=path.resolve(out);if(fs.existsSync(dir)&&fs.readdirSync(dir).length){console.error('이미 파일이 있는 폴더입니다: '+dir);process.exit(1)}
if(dir.startsWith(root)){console.error('스킬 폴더 안에는 만들지 않습니다.');process.exit(1)}
for(const c of cards)if(!fs.existsSync(path.join(root,'demos',c+'.tsx'))){console.error('없는 장면 효과: '+c);process.exit(1)}
const T=path.join(root,'template');fs.mkdirSync(dir,{recursive:true});
if(!cards.length){fs.cpSync(T,dir,{recursive:true});
  // 원래 효과음은 재배포 권한이 불분명해 뺐다. 같은 이름의 무음 파일로 채운다.
  for(const m of 'click-camera impact-cine keyboard pop riser-cine sparkle swoosh-quick transition-snap transition-soft whoosh-big whoosh-fast'.split(' '))run('ffmpeg',['-v','error','-y','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','3','-b:a','64k',path.join(dir,'public/audio',m+'.mp3')]);
}else{
  for(const f of ['package.json','package-lock.json','tsconfig.json'])if(fs.existsSync(path.join(T,f)))fs.copyFileSync(path.join(T,f),path.join(dir,f));
  fs.cpSync(path.join(root,'demos/_fixtures'),path.join(dir,'src/_fixtures'),{recursive:true});
  fs.cpSync(path.join(root,'demos/_textures'),path.join(dir,'public/textures/live'),{recursive:true});fs.cpSync(path.join(root,'demos/_textures'),path.join(dir,'src/_textures'),{recursive:true});
  fs.cpSync(path.join(root,'assets/lib'),path.join(dir,'assets/lib'),{recursive:true});
  for(const c of cards)fs.cpSync(path.join(root,'demos',path.dirname(c)),path.join(dir,'src',path.dirname(c)),{recursive:true});
  fs.writeFileSync(path.join(dir,'src/index.tsx'),`import React from 'react';\nimport {registerRoot,Composition} from 'remotion';\n${cards.map((c,i)=>`import * as M${i} from './${c}';`).join('\n')}\nconst list:[string,any][]=[${cards.map((c,i)=>`['${path.basename(c)}',M${i}]`)}];\nregisterRoot(()=><>{list.map(([id,m])=><Composition key={id} id={id} component={m[id]} durationInFrames={Object.entries(m).find(([k])=>k.endsWith('_DURATION'))![1] as number} fps={30} width={1920} height={1080}/>)}</>);\n`);
}
const motion=cards.some(c=>fs.readFileSync(path.join(root,'demos',c+'.tsx'),'utf8').includes('@remotion/motion-blur'));
run('npm',['ci','--ignore-scripts','--no-audit','--no-fund'],{cwd:dir,stdio:'inherit'});
if(motion)run('npm',['i','--ignore-scripts','--no-audit','--no-fund','@remotion/motion-blur@4.0.484'],{cwd:dir,stdio:'inherit'});
const base='/opt/pw-browsers';let hs='';if(fs.existsSync(base))for(const d of fs.readdirSync(base)){const p=path.join(base,d,'chrome-headless-shell-linux64/chrome-headless-shell');if(fs.existsSync(p))hs=p}
const b=hs?` --browser-executable=${hs}`:'',e=cards.length?'src/index.tsx':'src/index.ts',id=cards.length?path.basename(cards[0]):'AiflPromo';
console.log(`\n정지 화면: npx remotion still ${e} ${id} out/still.png --frame=60${b}\n영상:     npx remotion render ${e} ${id} out/video.mp4${b}`);
