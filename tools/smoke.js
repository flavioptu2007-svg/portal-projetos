/* =============================================================================
   tools/smoke.js — abre cada página HTML num Chromium headless e falha se
   alguma der erro de JavaScript ou ficar em branco.
   =============================================================================
   Uso: cd tools && npm ci && npx playwright install chromium && npm run smoke
   Variáveis opcionais:
     CHROME_PATH  caminho de um Chrome/Chromium já instalado.
     REACT_LOCAL  pasta node_modules com react@18.3.1 e react-dom@18.3.1, para
                  servir o React localmente quando o CDN não é acessível.
   Requisições para outros domínios (fontes, APIs de IA) são bloqueadas: o teste
   verifica o código do portal, não serviços externos.
   ============================================================================= */
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json',
  '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.css': 'text/css' };
const ALLOWED_CDN = /^https:\/\/cdn\.jsdelivr\.net\/npm\/(react(?:-dom)?)@18\.3\.1\/(umd\/.*)$/;

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')).sort();
  let failed = 0;

  for (const name of pages) {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    await ctx.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(origin)) return route.continue();
      const m = url.match(ALLOWED_CDN);
      if (m && process.env.REACT_LOCAL) {
        return route.fulfill({ path: path.join(process.env.REACT_LOCAL, m[1], m[2]),
          contentType: 'application/javascript', headers: { 'Access-Control-Allow-Origin': '*' } });
      }
      if (m) return route.continue();
      return route.abort();
    });
    page.on('pageerror', (e) => errors.push('erro JS: ' + e.message.split('\n')[0]));
    page.on('console', (msg) => {
      const t = msg.text();
      if (msg.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(t)) errors.push('console: ' + t.slice(0, 200));
    });
    try {
      await page.goto(`${origin}/${name}`, { waitUntil: 'load', timeout: 30000 });
      await page.waitForTimeout(800);
      const chars = await page.evaluate(() => (document.body ? document.body.innerText.trim().length : 0));
      if (chars < 20) errors.push(`página praticamente vazia (${chars} caracteres visíveis)`);
    } catch (e) {
      errors.push('falha ao abrir: ' + e.message.split('\n')[0]);
    }
    if (errors.length) failed++;
    console.log((errors.length ? '✗ ' : '✓ ') + name + (errors.length ? '\n    ' + [...new Set(errors)].join('\n    ') : ''));
    await ctx.close();
  }

  console.log(`\n${pages.length - failed}/${pages.length} páginas sem erro`);
  await browser.close();
  server.close();
  process.exit(failed ? 1 : 0);
});
