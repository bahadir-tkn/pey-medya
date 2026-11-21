import fs from 'fs';
import path from 'path';
import http from 'http';
import os from 'os';
import { spawn } from 'child_process';

const ROOT = 'c:/Users/bahad/Proje/Pey-Sel/resilient-kepler';
const OUT_DIR = path.join(ROOT, 'screenshots_verify');
fs.mkdirSync(OUT_DIR, { recursive: true });
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function rectsOverlap(a, b, pad = 2) {
  if (!a || !b) return false;
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  );
}

async function run() {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
    const full = path.join(ROOT, rel);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const httpPort = server.address().port;
  const baseUrl = `http://127.0.0.1:${httpPort}`;

  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pey-verify-'));
  const cdpPort = 9540 + Math.floor(Math.random() * 40);
  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDir}`,
    '--window-size=1440,900',
    'about:blank'
  ]);

  const watchdog = setTimeout(() => {
    console.error('WATCHDOG TIMEOUT (35s)');
    try { edge.kill(); } catch {}
    server.close();
    process.exit(1);
  }, 35000);
  watchdog.unref();

  const errors = [];
  let ws;
  try {
    let pageTab = null;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 150));
      try {
        const tabs = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
        pageTab = tabs && tabs.find((t) => t.type === 'page');
        if (pageTab) break;
      } catch {}
    }
    if (!pageTab) throw new Error('Edge page tab not found');

    ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('WS timeout')), 3000);
      ws.onopen = () => { clearTimeout(t); res(); };
    });

    let msgId = 1;
    const send = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = msgId++;
        const timer = setTimeout(() => {
          ws.removeEventListener('message', handler);
          rej(new Error(`CDP timeout on ${method}`));
        }, 4000);
        const handler = (evt) => {
          const msg = JSON.parse(evt.data);
          if (msg.id === id) {
            clearTimeout(timer);
            ws.removeEventListener('message', handler);
            if (msg.error) rej(new Error(JSON.stringify(msg.error)));
            else res(msg.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });

    ws.addEventListener('message', (evt) => {
      const m = JSON.parse(evt.data);
      if (m.method === 'Runtime.exceptionThrown') {
        errors.push(`Exception: ${m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text}`);
      } else if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') {
        errors.push(`Console error: ${JSON.stringify(m.params.args)}`);
      }
    });

    await send('Page.enable');
    await send('Runtime.enable');

    const evalJS = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) {
        errors.push(`Eval error: ${r.exceptionDetails?.exception?.description || JSON.stringify(r.exceptionDetails)}`);
        return null;
      }
      return r.result?.value;
    };

    const navPage = async (urlOrRel, waitSymbol) => {
      const targetUrl = /^(https?:|file:)/i.test(urlOrRel) ? urlOrRel : `${baseUrl}/${urlOrRel}`;
      await send('Page.navigate', { url: targetUrl });
      for (let i = 0; i < 35; i++) {
        await new Promise((r) => setTimeout(r, 100));
        const ready = await evalJS(`Boolean(${waitSymbol})`);
        if (ready) {
          await new Promise((r) => setTimeout(r, 140));
          return;
        }
      }
      const diag = await evalJS(`({
        readyState: document.readyState,
        scripts: Array.from(document.scripts).map(s => s.src),
        hasThree: Boolean(window.PEY_THREE),
        hasAsset: Boolean(window.PEY_CAMERA_ASSET),
        hasBuilder: Boolean(window.PEY_BUILD_CAMERA_RIG),
        hasDebug: Boolean(window.__PEY_DEBUG)
      })`);
      console.log('DIAG for', urlOrRel, JSON.stringify(diag));
      errors.push(`Timed out waiting for ${waitSymbol} on ${urlOrRel}`);
    };

    const saveDataUrlPng = (dataUrl, filename) => {
      if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) {
        errors.push(`Invalid PNG dataUrl for ${filename}`);
        return;
      }
      const b64 = dataUrl.slice('data:image/png;base64,'.length);
      fs.writeFileSync(path.join(OUT_DIR, filename), Buffer.from(b64, 'base64'));
      console.log('Saved', filename);
    };

    const settleFrames = async () => {
      await evalJS('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
    };

    const captureFullScreenshot = async (outFile, fallbackPng) => {
      try {
        await settleFrames();
        const realShot = await Promise.race([
          send('Page.captureScreenshot', { format: 'png' }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('fast-skip')), 2500))
        ]);
        if (realShot && realShot.data) {
          fs.writeFileSync(path.join(OUT_DIR, outFile), Buffer.from(realShot.data, 'base64'));
          console.log('Saved (FULL DOM)', outFile);
          return true;
        }
      } catch {}
      if (fallbackPng) {
        saveDataUrlPng(fallbackPng, outFile);
      } else {
        errors.push(`Screenshot failed for ${outFile}`);
      }
      return false;
    };

    const setAndVerify = async (label, pVal, elapsedMs, outFile, expectPlateauPanel) => {
      const res = await evalJS(`(() => {
        if (!window.__PEY_DEBUG) return null;
        window.__PEY_DEBUG.forceSettle(${pVal}, ${elapsedMs});
        const png = window.__PEY_DEBUG.captureCompositePng();
        const st = window.__PEY_DEBUG.getState();
        const hudTop = document.querySelector('.chapter-hud-top')?.getBoundingClientRect();
        const hudBot = document.querySelector('.chapter-hud-bottom')?.getBoundingClientRect();
        const nextBtn = document.getElementById('nextChapterBtn')?.getBoundingClientRect();
        const prevBtn = document.getElementById('prevChapterBtn')?.getBoundingClientRect();
        const navMenu = document.querySelector('.nav-menu');
        const navMenuVis = navMenu ? getComputedStyle(navMenu).visibility : null;
        const boxes = Array.from(document.querySelectorAll('[data-ch-panel]')).map((el, i) => {
          const box = el.querySelector('.chapter-box')?.getBoundingClientRect();
          const op = parseFloat(getComputedStyle(el).opacity || '0');
          return { i, op, box: box ? { left: box.left, right: box.right, top: box.top, bottom: box.bottom } : null };
        });
        return {
          png, st, boxes, navMenuVis,
          hudTop: hudTop ? { left: hudTop.left, right: hudTop.right, top: hudTop.top, bottom: hudTop.bottom } : null,
          hudBot: hudBot ? { left: hudBot.left, right: hudBot.right, top: hudBot.top, bottom: hudBot.bottom } : null,
          nextBtn: nextBtn ? { left: nextBtn.left, right: nextBtn.right, top: nextBtn.top, bottom: nextBtn.bottom } : null,
          prevBtn: prevBtn ? { left: prevBtn.left, right: prevBtn.right, top: prevBtn.top, bottom: prevBtn.bottom } : null
        };
      })()`);

      if (!res || !res.st) {
        errors.push(`[${label}] Failed to inspect stage`);
        return null;
      }

      await captureFullScreenshot(outFile, res.png);
      const st = res.st;
      const maxOp = Math.max(...res.boxes.map((b) => b.op));
      const visBoxes = res.boxes.filter((b) => b.op > 0.05);
      console.log(`[${label}] p=${st.smoothScrollP.toFixed(3)} explode=${st.explodeT.toFixed(2)} cam=${JSON.stringify({ l: Math.round(st.cameraBounds.left), r: Math.round(st.cameraBounds.right), t: Math.round(st.cameraBounds.top), b: Math.round(st.cameraBounds.bottom) })} panels=${visBoxes.map((v) => `${v.i}:${v.op.toFixed(2)}`).join(',') || 'none'}`);

      if (expectPlateauPanel >= 0) {
        if (visBoxes.length !== 1 || visBoxes[0].i !== expectPlateauPanel || visBoxes[0].op < 0.85) {
          errors.push(`[${label}] Expected only panel ${expectPlateauPanel} visible (>=0.85), got ${JSON.stringify(visBoxes.map(x=>({i:x.i,op:x.op})))}`);
        }
        const vb = visBoxes[0];
        if (vb && rectsOverlap(st.cameraBounds, vb.box, 4)) {
          errors.push(`[${label}] OVERLAP camera=${JSON.stringify(st.cameraBounds)} panel=${JSON.stringify(vb.box)}`);
        }
        if (rectsOverlap(st.cameraBounds, res.hudTop, 0)) {
          errors.push(`[${label}] OVERLAP camera=${JSON.stringify(st.cameraBounds)} hudTop=${JSON.stringify(res.hudTop)}`);
        }
        if (rectsOverlap(st.cameraBounds, res.hudBot, 0)) {
          errors.push(`[${label}] OVERLAP camera=${JSON.stringify(st.cameraBounds)} hudBot=${JSON.stringify(res.hudBot)}`);
        }
        if (st.viewport.isMobile) {
          if (res.nextBtn && (res.nextBtn.left < 0 || res.nextBtn.right > st.viewport.w)) {
            errors.push(`[${label}] MOBILE nextBtn overflow: ${JSON.stringify(res.nextBtn)} > ${st.viewport.w}`);
          }
          if (res.prevBtn && (res.prevBtn.left < 0 || res.prevBtn.right > st.viewport.w)) {
            errors.push(`[${label}] MOBILE prevBtn overflow: ${JSON.stringify(res.prevBtn)} > ${st.viewport.w}`);
          }
          if (res.navMenuVis && res.navMenuVis !== 'hidden') {
            errors.push(`[${label}] MOBILE closed navMenu visibility expected hidden, got ${res.navMenuVis}`);
          }
        }
      } else if (expectPlateauPanel === -2) {
        if (maxOp > 0.05) {
          errors.push(`[${label}] Corridor/Intro expected all panels hidden, got maxOp=${maxOp}`);
        }
      }
      return res;
    };

    // ==================== 1. DESKTOP (1440x900) ====================
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await navPage('index.html', 'window.__PEY_DEBUG');

    await setAndVerify('Desktop Beat1 Intro', 0.00, 350, '01-beat1-intro.png', -2);
    await setAndVerify('Desktop Ch1 Settled', 0.02, 2300, '02-beat2-ch1.png', 0);
    await setAndVerify('Desktop Corridor 0->1', 0.185, 2300, '03-corridor-0to1.png', -2);
    const ch2 = await setAndVerify('Desktop Ch2 Optics', 0.30, 2300, '04-ch2-optics.png', 1);
    if (ch2 && ch2.st.explodeT < 0.7) errors.push(`Expected Ch2 explodeT > 0.7, got ${ch2.st.explodeT}`);
    const c12 = await setAndVerify('Desktop Corridor 1->2', 0.415, 2300, '05-corridor-1to2.png', -2);
    if (c12 && c12.st.explodeT > 0.02) errors.push(`Expected Corridor 1->2 explodeT == 0, got ${c12.st.explodeT}`);
    await setAndVerify('Desktop Ch3 Strategy', 0.53, 2300, '06-ch3-strategy.png', 2);
    await setAndVerify('Desktop Ch4 Peyderpey', 0.75, 2300, '07-ch4-peyderpey.png', 3);
    await setAndVerify('Desktop Ch5 360', 0.95, 2300, '08-ch5-360.png', 4);

    // ==================== 2. MOBILE (390x844) ====================
    await evalJS(`document.documentElement.classList.add('is-settling')`);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await evalJS(`window.dispatchEvent(new Event('resize')); void document.body.offsetHeight; document.documentElement.classList.remove('is-settling');`);
    await new Promise((r) => setTimeout(r, 80));
    await setAndVerify('Mobile Ch1', 0.02, 2300, '10-mobile-ch1.png', 0);
    await setAndVerify('Mobile Ch2 Optics', 0.30, 2300, '11-mobile-ch2.png', 1);

    // ==================== 3. SUBPAGES (1440x900 FULL DOM) ====================
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    const verifySubpage = async (relUrl, outFile) => {
      await navPage(relUrl, 'window.__PEY_SUBPAGE_SNAPSHOT');
      const snap = await evalJS('window.__PEY_SUBPAGE_SNAPSHOT()');
      await captureFullScreenshot(outFile, snap);
    };
    await verifySubpage('hizmetler.html', '12-hizmetler.png');
    await verifySubpage('referanslar.html', '13-referanslar.png');
    await verifySubpage('iletisim.html', '14-iletisim.png');

    // ==================== 4. OFFLINE file:/// VERIFICATION ====================
    await navPage('file:///c:/Users/bahad/Proje/Pey-Sel/resilient-kepler/index.html', 'window.__PEY_DEBUG');
    const offlineState = await evalJS(`(() => {
      window.__PEY_DEBUG.forceSettle(0.30, 2300);
      return window.__PEY_DEBUG.getState();
    })()`);
    console.log('[Offline file:///] explodeT=' + (offlineState ? offlineState.explodeT.toFixed(2) : 'null'));
    if (!offlineState || offlineState.explodeT < 0.7) {
      errors.push(`Offline file:/// Ch2 check failed: ${JSON.stringify(offlineState)}`);
    }

    ws.close();
  } finally {
    clearTimeout(watchdog);
    try { edge.kill(); } catch {}
    server.close();
    setTimeout(() => { try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {} }, 300);
  }

  if (errors.length) {
    console.error('\nVERIFICATION FAILURES:');
    for (const e of errors) console.error(' -', e);
    process.exitCode = 1;
  } else {
    console.log('\nALL BOUNDING-BOX, CORRIDOR, AND CONSOLE CHECKS PASSED WITH ZERO OVERLAPS!');
  }
}

run();
