// recorta pedacos de imagens e monta folhas webp no Chrome. uso: node recorta.mjs <pasta com puppeteer-core> <tarefas.json> <saida>
import { createRequire } from 'node:module'; import fs from 'node:fs';
const [, , pup, ent, sai] = process.argv, p = createRequire(pup + '/x.js')('puppeteer-core'), T = JSON.parse(fs.readFileSync(ent, 'utf8'));
const b = await p.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  const g = await b.newPage(); await g.evaluate(async a => { window.IM = {}; for (const k in a) { const i = new Image; i.src = a[k]; await i.decode(); IM[k] = i; } }, T.arq);
  for (const f in T.tarefas) {
    const u = await g.evaluate((l, [w, h, col], f) => {
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w * Math.min(col, l.length); c.height = h * Math.ceil(l.length / col); x.imageSmoothingQuality = 'high';
      l.forEach((t, i) => { for (const [k, sx, sy, sw, sh] of Array.isArray(t[0]) ? t : [t]) { const m = IM[k], W = sw || m.naturalWidth, H = sh || m.naturalHeight, e = Math.min(w / W, h / H), X = i % col * w, Y = (i / col | 0) * h; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.drawImage(m, sx, sy, W, H, X + (w - W * e) / 2, Y + (h - H * e) / 2, W * e, H * e); x.restore(); } });
      return c.toDataURL('image/webp', f === 'c' ? .8 : .92);
    }, T.tarefas[f], T.cel[f], f);
    fs.writeFileSync(`${sai}/${f}.webp`, Buffer.from(u.split(',')[1], 'base64'));
  }
} finally { await b.close(); }
