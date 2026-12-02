// 사용법: node render.js <출력폴더> [프레임수] [html파일]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2], N = +(process.argv[3] || 16), html = process.argv[4] || 'stickers.html';
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 360 }, deviceScaleFactor: 2 });
  await page.goto('file://' + path.join(__dirname, html));
  await page.evaluate(async () => { await document.fonts.load('40px Jua', '가'); await document.fonts.ready; });
  const ids = await page.evaluate(() => window.STICKER_IDS);
  const el = await page.$('#s');
  for (const id of ids) {
    for (let i = 0; i < N; i++) {
      await page.evaluate(([id, t]) => window.render(id, t), [id, i / N]);
      await el.screenshot({ path: path.join(out, `${id}__${String(i).padStart(2, '0')}.png`), omitBackground: true });
    }
    console.log('rendered', id);
  }
  await browser.close();
})();
