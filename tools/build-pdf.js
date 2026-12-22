// Builds docs/lob-algorithm.pdf from docs/lob-algorithm.md.
// Run it whenever the algorithm document changes, and commit the PDF with it:
//   npm install --no-save marked@12 katex@0.16   (Playwright with Chromium must also be available)
//   node tools/build-pdf.js
const fs = require('fs'), path = require('path');
const { marked } = require('marked');
const katex = require('katex');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const src = path.join(root, 'docs', 'lob-algorithm.md'), out = path.join(root, 'docs', 'lob-algorithm.pdf');

marked.use({ renderer: { code(code, lang) {
  if (lang === 'math') return `<div class="math">${katex.renderToString(code, { displayMode: true, throwOnError: false })}</div>`;
  return `<pre><code>${code.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code></pre>`;
} } });

const md = fs.readFileSync(src, 'utf8');
const title = (md.match(/^# (.+)$/m) || [, 'Line of balance algorithm'])[1];
const css = fs.readFileSync(require.resolve('katex/dist/katex.min.css'), 'utf8')
  .replace(/url\(fonts\//g, 'url(file://' + path.dirname(require.resolve('katex/dist/katex.min.css')) + '/fonts/');
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>${css}
body{font:11pt/1.5 Georgia,'Times New Roman',serif;color:#1a1a1a;margin:0}
h1{font-size:24pt;margin:0 0 4pt}h2{font-size:15pt;margin:20pt 0 6pt;break-after:avoid}h3{font-size:12.5pt;margin:14pt 0 4pt;break-after:avoid}
h1+p{color:#666;font-size:9.5pt}p,li{orphans:3;widows:3}
table{border-collapse:collapse;width:100%;font:9pt/1.4 Helvetica,Arial,sans-serif;margin:8pt 0;break-inside:auto}tr{break-inside:avoid}
th,td{border-bottom:1px solid #ccc;padding:4pt 6pt;text-align:left;vertical-align:top}th{border-bottom:1.5px solid #333}
code{font:9pt Menlo,Consolas,monospace;background:#f3f3f3;padding:0 2pt;border-radius:2pt}pre{background:#f6f6f6;padding:6pt;overflow:hidden}
.math{margin:8pt 0}a{color:#0b6b63;text-decoration:none}
</style></head><body>${marked.parse(md)}</body></html>`;

(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent(html, { waitUntil: 'load' });
  await p.pdf({ path: out, format: 'Letter', margin: { top: '0.8in', bottom: '0.8in', left: '0.85in', right: '0.85in' }, printBackground: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: `<div style="font:8pt Helvetica,Arial,sans-serif;color:#888;width:100%;padding:0 0.85in;display:flex;justify-content:space-between"><span>${title}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>` });
  await b.close();
  console.log('wrote', path.relative(root, out));
})();
