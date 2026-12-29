// Renders the App Store icon and screenshots. Usage: node render.cjs  (needs playwright)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const here = __dirname, rel = path.join(here, '..'), root = path.join(here, '../../../..');
const names = ['01-make', '02-import', '03-starter-tones', '04-fades', '05-library', '06-install'];
(async () => {
  const b = await chromium.launch();
  const shot = async (url, w, h, out, vw = w, vh = h) => {
    const c = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
    const p = await c.newPage(); await p.goto(url); await p.evaluate(() => document.fonts.ready);
    if (w !== vw) await p.addStyleTag({ content: `html{zoom:${w / vw}}` });
    if (w !== vw) await p.setViewportSize({ width: w, height: h });
    await p.screenshot({ path: out }); await c.close();
  };
  const svg = fs.readFileSync(path.join(here, 'icon.svg'), 'utf8');
  const set = path.join(root, 'ios/RingToneCreatorPro/RingToneCreatorPro/Assets.xcassets/AppIcon.appiconset');
  const icon = async (n, out) => {
    const p = await b.newPage({ viewport: { width: n, height: n } });
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`);
    await p.screenshot({ path: out }); await p.close();
  };
  await icon(1024, path.join(rel, 'app-icon-1024.png'));
  for (const i of JSON.parse(fs.readFileSync(path.join(set, 'Contents.json'))).images)
    await icon(Math.round(parseFloat(i.size) * parseFloat(i.scale)), path.join(set, i.filename));
  for (let i = 0; i < names.length; i++) {
    const u = 'file://' + path.join(here, 'screenshots.html') + '?s=' + (i + 1);
    await shot(u, 1290, 2796, path.join(rel, 'screenshots/iphone-69', names[i] + '.png'));
    await shot(u, 1284, 2778, path.join(rel, 'screenshots/iphone-65', names[i] + '.png'), 1290, 2796);
  }
  await b.close();
})();
