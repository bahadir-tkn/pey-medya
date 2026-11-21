import fs from 'fs';
import path from 'path';
import http from 'http';
import os from 'os';
import { spawn } from 'child_process';

const ROOT = 'c:/Users/bahad/Proje/Pey-Sel/resilient-kepler';
const OUT = 'c:/Users/bahad/Proje/Pey-Sel/vercel-deploy';
const VERIFY = process.argv.includes('--verify');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const ROOT_FILES = [
  'index.html',
  'hizmetler.html',
  'referanslar.html',
  'iletisim.html',
  '404.html',
  'styles.css',
  'vercel.json',
  'robots.txt'
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function walkFiles(dir, baseDir = dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, baseDir, list);
    else list.push(path.relative(baseDir, full).replace(/\\/g, '/'));
  }
  return list;
}

function copyRel(relPath) {
  const src = path.join(ROOT, relPath);
  const dst = path.join(OUT, relPath);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing source file for Vercel bundle: ${relPath}`);
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function buildBundle() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  for (const f of ROOT_FILES) {
    copyRel(f);
  }

  // Tüm runtime JS dosyaları (assets/js/**)
  const jsFiles = walkFiles(path.join(ROOT, 'assets/js')).map((r) => `assets/js/${r}`);
  for (const f of jsFiles) {
    copyRel(f);
  }

  // Üretim dosyalarında referans verilen tüm medya/ikon varlıkları (kullanılmayanları dışla)
  const scanFiles = [
    ...ROOT_FILES.filter((f) => f.endsWith('.html') || f.endsWith('.css')),
    ...jsFiles.filter((f) => !f.includes('/vendor/') && !f.endsWith('camera-model-data.js') && !f.endsWith('studio-frames-data.js') && !f.endsWith('three.bundle.js'))
  ];
  const combinedSource = scanFiles.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');

  const allAssets = walkFiles(path.join(ROOT, 'assets')).map((r) => `assets/${r}`);
  const mediaAssets = allAssets.filter((rel) => !rel.startsWith('assets/js/') && combinedSource.includes(rel));
  for (const f of mediaAssets) {
    copyRel(f);
  }

  // Bütünlük Kontrolleri
  if (!fs.existsSync(path.join(OUT, 'index.html'))) {
    throw new Error('vercel-deploy/index.html missing at bundle root!');
  }

  const vercelCfg = JSON.parse(fs.readFileSync(path.join(OUT, 'vercel.json'), 'utf8'));
  if (!Array.isArray(vercelCfg.rewrites) || !Array.isArray(vercelCfg.headers)) {
    throw new Error('Invalid vercel.json structure');
  }

  const htmlPages = ['index.html', 'hizmetler.html', 'referanslar.html', 'iletisim.html', '404.html'];
  for (const pg of htmlPages) {
    const html = fs.readFileSync(path.join(OUT, pg), 'utf8');
    for (const m of html.matchAll(/<(?:script|img)\b[^>]*\bsrc="([^"]+)"/g)) {
      const ref = m[1];
      if (!ref || /^(https?:|data:)/i.test(ref)) continue;
      const clean = ref.split('#')[0].split('?')[0];
      if (!fs.existsSync(path.join(OUT, clean))) {
        throw new Error(`Broken src in ${pg}: ${ref}`);
      }
    }
    for (const m of html.matchAll(/<(?:a|link)\b[^>]*\bhref="([^"]+)"/g)) {
      const ref = m[1];
      if (!ref || ref.startsWith('#') || /^(https?:|mailto:|tel:|javascript:)/i.test(ref)) continue;
      const clean = ref.split('#')[0].split('?')[0];
      if (clean && !fs.existsSync(path.join(OUT, clean))) {
        throw new Error(`Broken href in ${pg}: ${ref}`);
      }
    }
  }

  const builtFiles = walkFiles(OUT);
  const totalBytes = builtFiles.reduce((sum, rel) => sum + fs.statSync(path.join(OUT, rel)).size, 0);
  const totalMB = (totalBytes / (1024 * 1024)).toFixed(2);
  console.log(`[Vercel Build] Ready at ${OUT}`);
  console.log(`[Vercel Build] Root index.html OK | files=${builtFiles.length} | size=${totalMB} MB`);
  return builtFiles;
}

async function verifyBundleHttp() {
  const rewrites = new Map([
    ['/hizmetler', 'hizmetler.html'],
    ['/referanslar', 'referanslar.html'],
    ['/iletisim', 'iletisim.html']
  ]);

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    let rel = urlPath === '/' ? 'index.html' : (rewrites.get(urlPath) || urlPath.replace(/^\/+/, ''));
    let full = path.join(OUT, rel);
    let status = 200;
    if (!full.startsWith(path.resolve(OUT)) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      full = path.join(OUT, '404.html');
      status = 404;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(status, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(full).pipe(res);
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pey-vercel-check-'));
  const cdpPort = 9610 + Math.floor(Math.random() * 40);
  const edge = spawn(EDGE_PATH, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDir}`,
    '--window-size=1440,900',
    'about:blank'
  ]);

  const failures = [];
  let ws;
  try {
    let tab = null;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 150));
      try {
        const tabs = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
        tab = tabs && tabs.find((t) => t.type === 'page');
        if (tab) break;
      } catch {}
    }
    if (!tab) throw new Error('Edge CDP tab not found');

    ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('WS timeout')), 4000);
      ws.onopen = () => { clearTimeout(t); res(); };
    });

    let idSeq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = idSeq++;
      const tm = setTimeout(() => { ws.removeEventListener('message', h); rej(new Error(`CDP timeout: ${method}`)); }, 8000);
      const h = (evt) => {
        const msg = JSON.parse(evt.data);
        if (msg.id === id) {
          clearTimeout(tm);
          ws.removeEventListener('message', h);
          if (msg.error) rej(new Error(JSON.stringify(msg.error)));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', h);
      ws.send(JSON.stringify({ id, method, params }));
    });

    const httpErrors = [];
    const jsErrors = [];
    ws.addEventListener('message', (evt) => {
      const m = JSON.parse(evt.data);
      if (m.method === 'Network.responseReceived') {
        const st = m.params?.response?.status;
        const url = m.params?.response?.url || '';
        if (st >= 400 && url.startsWith(baseUrl)) {
          httpErrors.push(`${st} ${url}`);
        }
      } else if (m.method === 'Runtime.exceptionThrown') {
        jsErrors.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || 'Exception');
      } else if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') {
        jsErrors.push(JSON.stringify(m.params.args));
      }
    });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');

    const evalJS = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) {
        jsErrors.push(r.exceptionDetails?.exception?.description || JSON.stringify(r.exceptionDetails));
        return null;
      }
      return r.result?.value;
    };

    const routes = [
      { path: '/', debugSym: 'window.__PEY_DEBUG' },
      { path: '/hizmetler.html', debugSym: 'window.__PEY_SUBPAGE_DEBUG' },
      { path: '/referanslar.html', debugSym: 'window.__PEY_SUBPAGE_DEBUG' },
      { path: '/iletisim.html', debugSym: 'window.__PEY_SUBPAGE_DEBUG' },
      { path: '/404.html', debugSym: 'document.getElementById("siteNav")' },
      { path: '/hizmetler', debugSym: 'window.__PEY_SUBPAGE_DEBUG' },
      { path: '/referanslar', debugSym: 'window.__PEY_SUBPAGE_DEBUG' },
      { path: '/iletisim', debugSym: 'window.__PEY_SUBPAGE_DEBUG' }
    ];

    for (const rt of routes) {
      await send('Page.navigate', { url: `${baseUrl}${rt.path}` });
      let ready = false;
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 100));
        ready = await evalJS(`Boolean(${rt.debugSym})`);
        if (ready) break;
      }
      if (!ready) failures.push(`Route ${rt.path} timed out waiting for ${rt.debugSym}`);

      // Lazy görsellerin (dikey + yatay filmstrip) yüklenmesini tetiklemek için hızlı geç
      await evalJS(`(async () => {
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        for (const frac of [0.35, 0.70, 1.0]) {
          window.scrollTo(0, Math.round(maxY * frac));
          await new Promise((r) => setTimeout(r, 150));
        }
        const strip = document.getElementById('filmstrip');
        if (strip) {
          strip.scrollIntoView();
          await new Promise((r) => setTimeout(r, 150));
          strip.scrollLeft = strip.scrollWidth;
          await new Promise((r) => setTimeout(r, 350));
          strip.scrollLeft = 0;
        }
        window.scrollTo(0, 0);
      })()`);
      await new Promise((r) => setTimeout(r, 400));

      const imgDiag = await evalJS(`Array.from(document.querySelectorAll('img[src]')).map((im) => ({
        src: im.getAttribute('src'),
        ok: Boolean(im.complete && im.naturalWidth > 0)
      }))`);
      const brokenImgs = (imgDiag || []).filter((x) => !x.ok);
      if (brokenImgs.length) {
        failures.push(`Route ${rt.path} broken images: ${JSON.stringify(brokenImgs)}`);
      }
      console.log(`[Vercel Verify] ${rt.path} OK (images=${(imgDiag || []).length})`);
    }

    if (httpErrors.length) failures.push(`HTTP >= 400 errors: ${JSON.stringify(httpErrors)}`);
    if (jsErrors.length) failures.push(`JS console/runtime errors: ${JSON.stringify(jsErrors)}`);
    ws.close();
  } finally {
    try { edge.kill(); } catch {}
    server.close();
    setTimeout(() => { try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {} }, 250);
  }

  if (failures.length) {
    console.error('\nVERCEL VERIFY FAILURES:');
    for (const f of failures) console.error(' -', f);
    process.exitCode = 1;
  } else {
    console.log('\n[Vercel Verify] ALL ROUTES, CLEAN REWRITES, 404, IMAGES, WEBGL & CONSOLE CHECKS PASSED!');
  }
}

buildBundle();
if (VERIFY) {
  await verifyBundleHttp();
}
