// node still.js <스크립트,…> <식> <출력.png> [폭 높이]  한 장 그려 보기
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');let pw;try{pw=require('playwright')}catch{pw=require(path.join(execFileSync('npm',['root','-g']).toString().trim(),'playwright'))}
const [js,ex,out,w=1080,h=1920]=process.argv.slice(2);(async()=>{const b=await pw.chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.error(e.message));await p.setContent(`<canvas width=${w} height=${h}></canvas>`);for(const j of js.split(','))await p.addScriptTag({path:j});
const d=await p.evaluate(ex=>{const c=document.querySelector('canvas');setG(c.getContext('2d'));eval(ex);return c.toDataURL('image/png').split(',')[1]},ex);fs.writeFileSync(out,Buffer.from(d,'base64'));await b.close()})();
