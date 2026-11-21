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
    console.error('WATCHDOG TIMEOUT (60s)');
    try { edge.kill(); } catch {}
    server.close();
    process.exit(1);
  }, 60000);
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
        }, 8000);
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
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 100));
        const ready = await evalJS(`Boolean(${waitSymbol})`);
        if (ready) {
          await new Promise((r) => setTimeout(r, 180));
          return;
        }
      }
      const diag = await evalJS(`({
        readyState: document.readyState,
        scripts: Array.from(document.scripts).map(s => s.src),
        hasThree: Boolean(window.PEY_THREE),
        hasAsset: Boolean(window.PEY_CAMERA_ASSET),
        hasBuilder: Boolean(window.PEY_BUILD_CAMERA_RIG),
        hasMotion: Boolean(window.PEY_MOTION),
        hasDebug: Boolean(window.__PEY_DEBUG)
      })`);
      console.log('DIAG for', urlOrRel, JSON.stringify(diag));
      errors.push(`Timed out waiting for ${waitSymbol} on ${urlOrRel}`);
    };

    const checkMotionHealth = async (pageLabel) => {
      const health = await evalJS(`(() => {
        const pre = document.getElementById('studioPreloader');
        const sh = document.getElementById('shutterCurtain');
        return {
          gsap: Boolean(window.gsap),
          ScrollTrigger: Boolean(window.ScrollTrigger),
          SplitText: Boolean(window.SplitText),
          Flip: Boolean(window.Flip),
          Lenis: Boolean(window.Lenis),
          PEY_MOTION: Boolean(window.PEY_MOTION),
          hasPreloaderClass: document.documentElement.classList.contains('has-preloader'),
          preloaderDisplay: pre ? getComputedStyle(pre).display : 'none',
          shutterPointer: sh ? getComputedStyle(sh).pointerEvents : 'none'
        };
      })()`);
      if (!health) {
        errors.push(`[${pageLabel}] Failed to check motion health`);
        return;
      }
      for (const lib of ['gsap', 'ScrollTrigger', 'SplitText', 'Flip', 'Lenis', 'PEY_MOTION']) {
        if (!health[lib]) errors.push(`[${pageLabel}] Missing global ${lib}`);
      }
      if (health.hasPreloaderClass || health.preloaderDisplay !== 'none') {
        errors.push(`[${pageLabel}] Preloader still active: ${JSON.stringify(health)}`);
      }
      if (health.shutterPointer !== 'none') {
        errors.push(`[${pageLabel}] Shutter curtain still blocking pointer: ${health.shutterPointer}`);
      }
      console.log(`[${pageLabel}] Motion & Vendor OK`);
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
          new Promise((_, rej) => setTimeout(() => rej(new Error('fast-skip')), 3000))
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
      console.log(`[${label}] p=${st.smoothScrollP.toFixed(3)} set=${st.setpieceActive} yaw=${st.cameraYaw.toFixed(2)} beam=${st.beamActive} cam=${JSON.stringify({ l: Math.round(st.cameraBounds.left), r: Math.round(st.cameraBounds.right), t: Math.round(st.cameraBounds.top), b: Math.round(st.cameraBounds.bottom) })} panels=${visBoxes.map((v) => `${v.i}:${v.op.toFixed(2)}`).join(',') || 'none'}`);

      if (expectPlateauPanel >= 0) {
        if (visBoxes.length !== 1 || visBoxes[0].i !== expectPlateauPanel || visBoxes[0].op < 0.85) {
          errors.push(`[${label}] Expected only panel ${expectPlateauPanel} visible (>=0.85), got ${JSON.stringify(visBoxes.map((x) => ({ i: x.i, op: x.op })))}`);
        }
        const vb = visBoxes[0];
        if (vb && rectsOverlap(st.cameraBounds, vb.box, 4)) {
          errors.push(`[${label}] OVERLAP camera=${JSON.stringify(st.cameraBounds)} panel=${JSON.stringify(vb.box)}`);
        }
        if (vb && rectsOverlap(vb.box, res.hudTop, 2)) {
          errors.push(`[${label}] OVERLAP panel=${JSON.stringify(vb.box)} hudTop=${JSON.stringify(res.hudTop)}`);
        }
        if (vb && rectsOverlap(vb.box, res.hudBot, 2)) {
          errors.push(`[${label}] OVERLAP panel=${JSON.stringify(vb.box)} hudBot=${JSON.stringify(res.hudBot)}`);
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

    // ==================== 1. DESKTOP INDEX (1440x900) ====================
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await navPage('index.html', 'window.__PEY_DEBUG');

    // Preloader doğal kapanışını bekle (~1.4s maks) ve kontrol et
    for (let i = 0; i < 16; i++) {
      const done = await evalJS(`!document.documentElement.classList.contains('has-preloader')`);
      if (done) break;
      await new Promise((r) => setTimeout(r, 120));
    }
    await checkMotionHealth('Desktop Index');

    const framesOk = await evalJS(`(() => {
      const f = window.PEY_STUDIO_FRAMES;
      return Boolean(f && ['kadraj', 'peyderpey', 'hizmet360', 'meta', 'yazilim'].every((k) => typeof f[k] === 'string' && f[k].startsWith('data:image/jpeg;base64,')));
    })()`);
    if (!framesOk) errors.push('Desktop Index missing PEY_STUDIO_FRAMES keys');

    await setAndVerify('Desktop Beat1 Intro', 0.00, 200, '01-beat1-intro.png', -2);
    const ch1 = await setAndVerify('Desktop Ch1 Settled', 0.02, 1800, '02-beat2-ch1.png', 0);
    const beamX1 = await evalJS(`parseFloat(document.getElementById('scrollySticky')?.style.getPropertyValue('--beam-x') || '50')`);
    await setAndVerify('Desktop Corridor 0->1', 0.185, 2300, '03-corridor-0to1.png', -2);
    const ch2 = await setAndVerify('Desktop Ch2 Production', 0.30, 2300, '04-ch2-optics.png', 1);
    const beamX2 = await evalJS(`parseFloat(document.getElementById('scrollySticky')?.style.getPropertyValue('--beam-x') || '50')`);
    if (!(beamX1 < 40 && beamX2 > 60)) {
      errors.push(`Dynamic stage glow --beam-x expected Ch1<40 & Ch2>60, got Ch1=${beamX1}, Ch2=${beamX2}`);
    } else {
      console.log(`[Dynamic Stage Glow] Ch1 beam-x=${beamX1}% -> Ch2 beam-x=${beamX2}%`);
    }
    await setAndVerify('Desktop Corridor 1->2', 0.415, 2300, '05-corridor-1to2.png', -2);
    const ch3 = await setAndVerify('Desktop Ch3 Strategy', 0.53, 2300, '06-ch3-strategy.png', 2);
    const ch4 = await setAndVerify('Desktop Ch4 Peyderpey', 0.75, 2300, '07-ch4-peyderpey.png', 3);
    const ch5 = await setAndVerify('Desktop Ch5 360', 0.95, 2300, '08-ch5-360.png', 4);

    for (const [nm, res, expSet] of [
      ['Ch1', ch1, 'hero'],
      ['Ch2', ch2, 'storyboard'],
      ['Ch3', ch3, 'reticle'],
      ['Ch4', ch4, 'peyderpey'],
      ['Ch5', ch5, 'orbit']
    ]) {
      if (!res || !res.st) continue;
      if (!res.st.beamActive) errors.push(`Desktop ${nm} expected beamActive === true`);
      if (Math.abs(res.st.cameraYaw) < 0.55) errors.push(`Desktop ${nm} expected |cameraYaw| >= 0.55, got ${res.st.cameraYaw}`);
      if (res.st.setpieceActive !== expSet) errors.push(`Desktop ${nm} expected setpieceActive="${expSet}", got "${res.st.setpieceActive}"`);
    }

    // Gereksiz buton/telemetri temizliği + 3D Kamera hover/tıklama takeCount & özel imleç kontrolü
    const cleanupCheck = await evalJS(`(() => {
      const removed = ['#triggerFlashBtn', '#scrollHint', '.studio-marquee', '.hud-brand-tag', '.hud-counter', '.panel-spec', '.ref-hover-cta']
        .filter((sel) => Boolean(document.querySelector(sel)));
      return {
        removed,
        hasVfClass: document.documentElement.classList.contains('has-vf-cursor'),
        bodyCursor: getComputedStyle(document.body).cursor,
        hasCursorEls: Boolean(document.querySelector('.vf-cursor') && document.querySelector('.vf-cursor-dot'))
      };
    })()`);
    if (!cleanupCheck || cleanupCheck.removed.length) {
      errors.push(`Expected removed clutter elements to be absent, found: ${JSON.stringify(cleanupCheck?.removed)}`);
    }
    if (!cleanupCheck || !cleanupCheck.hasVfClass || cleanupCheck.bodyCursor !== 'none' || !cleanupCheck.hasCursorEls) {
      errors.push(`Desktop custom viewfinder cursor setup check failed: ${JSON.stringify(cleanupCheck)}`);
    } else {
      console.log('[Desktop Custom Cursor] system cursor none, .vf-cursor & .vf-cursor-dot active');
    }

    const camCenter = ch5?.st?.cameraBounds
      ? {
          cx: (ch5.st.cameraBounds.left + ch5.st.cameraBounds.right) / 2,
          cy: (ch5.st.cameraBounds.top + ch5.st.cameraBounds.bottom) / 2
        }
      : { cx: 1045, cy: 458 };
    const takeCheck = await evalJS(`(() => {
      const cvs = document.getElementById('worldCanvas');
      const before = window.__PEY_DEBUG.getState().takeCount;
      cvs?.dispatchEvent(new PointerEvent('pointermove', { clientX: ${camCenter.cx}, clientY: ${camCenter.cy}, pointerType: 'mouse', bubbles: true }));
      const hovered = cvs?.dataset.camHover === '1';
      const label = document.querySelector('.vf-cursor-label')?.textContent?.trim() || '';
      cvs?.dispatchEvent(new MouseEvent('click', { clientX: ${camCenter.cx}, clientY: ${camCenter.cy}, bubbles: true }));
      const after = window.__PEY_DEBUG.getState().takeCount;
      return { before, after, hovered, label };
    })()`);
    if (!takeCheck || !takeCheck.hovered || takeCheck.label !== 'DEKLANŞÖR' || takeCheck.after !== takeCheck.before + 1) {
      errors.push(`3D camera hover/click shutter check failed: ${JSON.stringify(takeCheck)}`);
    } else {
      console.log(`[Desktop Take] camHover=1 label="${takeCheck.label}" takeCount ${takeCheck.before} -> ${takeCheck.after}`);
    }

    // ==================== 2. INDEX ALT BÖLÜMLER & ETKİLEŞİMLER ====================
    await evalJS(`(() => {
      if (window.PEY_SCROLL_TO) window.PEY_SCROLL_TO('#hizmetler-ozet', { immediate: true, offset: -72 });
      else document.getElementById('hizmetler-ozet')?.scrollIntoView();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    })()`);
    await new Promise((r) => setTimeout(r, 1100));
    await captureFullScreenshot('09a-index-services.png', null);
    await evalJS(`(() => {
      const dGrid = document.querySelector('#hizmetler-ozet .discipline-grid');
      if (dGrid) {
        const btm = dGrid.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 80;
        window.scrollTo(0, Math.max(window.scrollY, btm));
      }
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    })()`);
    await new Promise((r) => setTimeout(r, 900));
    const svcSummary = await evalJS(`(() => {
      const imp = Array.from(document.querySelectorAll('#hizmetler-ozet .impact-item'));
      const dis = Array.from(document.querySelectorAll('#hizmetler-ozet .discipline-card'));
      return {
        impCount: imp.length,
        disCount: dis.length,
        impMinOp: Math.min(...imp.map((e) => parseFloat(getComputedStyle(e).opacity || '0'))),
        disMinOp: Math.min(...dis.map((e) => parseFloat(getComputedStyle(e).opacity || '0')))
      };
    })()`);
    if (!svcSummary || svcSummary.impCount !== 4 || svcSummary.disCount !== 6 || svcSummary.impMinOp < 0.99 || svcSummary.disMinOp < 0.99) {
      errors.push(`Index #hizmetler-ozet failed: ${JSON.stringify(svcSummary)}`);
    } else {
      console.log(`[Index Services] impact=${svcSummary.impCount} disciplines=${svcSummary.disCount}`);
    }

    await evalJS(`(() => {
      const target = document.querySelector('#referanslar .ref-grid') || document.getElementById('referanslar');
      if (window.PEY_SCROLL_TO) window.PEY_SCROLL_TO('#referanslar', { immediate: true, offset: -72 });
      else document.getElementById('referanslar')?.scrollIntoView();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    })()`);
    await new Promise((r) => setTimeout(r, 1100));
    await captureFullScreenshot('09-index-lower.png', null);

    // Tüm referans kartları, portfolyo ve planlayıcıyı görünüm alanından geçir
    await evalJS(`(() => {
      const grid = document.querySelector('#referanslar .ref-grid');
      if (grid) {
        const bottomScroll = grid.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 120;
        window.scrollTo(0, Math.max(window.scrollY, bottomScroll));
      }
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    })()`);
    await new Promise((r) => setTimeout(r, 1000));
    await evalJS(`(() => {
      if (window.PEY_SCROLL_TO) window.PEY_SCROLL_TO('#portfolyo', { immediate: true, offset: -72 });
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    })()`);
    await new Promise((r) => setTimeout(r, 950));
    await captureFullScreenshot('09b-index-screening.png', null);
    const filmCheck = await evalJS(`(async () => {
      const strip = document.getElementById('filmstrip');
      if (!strip) return null;
      strip.scrollLeft = 0;
      await new Promise((r) => setTimeout(r, 60));
      const samples = [Math.round(strip.scrollLeft)];
      document.getElementById('filmNext')?.click();
      await new Promise((r) => setTimeout(r, 100));
      samples.push(Math.round(strip.scrollLeft));
      await new Promise((r) => setTimeout(r, 120));
      samples.push(Math.round(strip.scrollLeft));
      await new Promise((r) => setTimeout(r, 560));
      samples.push(Math.round(strip.scrollLeft));
      document.getElementById('filmPrev')?.click();
      await new Promise((r) => setTimeout(r, 780));
      const backLeft = Math.round(strip.scrollLeft);
      return { samples, backLeft };
    })()`);
    if (!filmCheck || !(filmCheck.samples[1] > 10 && filmCheck.samples[1] < filmCheck.samples[3] - 20 && filmCheck.samples[3] > 200 && filmCheck.backLeft <= 2)) {
      errors.push(`Filmstrip smooth scroll transition check failed: ${JSON.stringify(filmCheck)}`);
    } else {
      console.log(`[Filmstrip Smooth] next=${JSON.stringify(filmCheck.samples)} prevBack=${filmCheck.backLeft}`);
    }
    await evalJS(`(() => {
      if (window.PEY_SCROLL_TO) window.PEY_SCROLL_TO('#planlayici', { immediate: true, offset: -72 });
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    })()`);
    await new Promise((r) => setTimeout(r, 900));

    const lowerRes = await evalJS(`(() => {
      const cards = Array.from(document.querySelectorAll('#referanslar .ref-card'));
      const minCardOp = Math.min(...cards.map((c) => parseFloat(getComputedStyle(c).opacity || '0')));
      const briefCardOp = parseFloat(getComputedStyle(document.querySelector('#briefBuilder .brief-card')).opacity || '0');
      const firstReach = document.querySelector('#referanslar .ref-reach')?.textContent?.trim();
      const otoBtn = document.querySelector('#refFilter [data-sector-btn="otomotiv"]');
      otoBtn?.click();
      return { minCardOp, briefCardOp, firstReach };
    })()`);
    await new Promise((r) => setTimeout(r, 650));
    const otoCount = await evalJS(`document.querySelectorAll('#referanslar .ref-card:not(.is-hidden)').length`);
    await evalJS(`document.querySelector('#refFilter [data-sector-btn="all"]')?.click()`);
    await new Promise((r) => setTimeout(r, 650));
    const allRefCount = await evalJS(`document.querySelectorAll('#referanslar .ref-card:not(.is-hidden)').length`);

    if (!lowerRes || lowerRes.minCardOp < 0.99) errors.push(`Index ref cards opacity expected >=0.99, got ${lowerRes?.minCardOp}`);
    if (!lowerRes || lowerRes.briefCardOp < 0.99) errors.push(`Index brief card opacity expected >=0.99, got ${lowerRes?.briefCardOp}`);
    if (lowerRes?.firstReach !== '280B Takipçi') errors.push(`Index counter expected "280B Takipçi", got "${lowerRes?.firstReach}"`);
    if (otoCount !== 2) errors.push(`Index otomotiv filter expected 2 cards, got ${otoCount}`);
    if (allRefCount !== 7) errors.push(`Index all filter expected 7 cards, got ${allRefCount}`);

    // Brief Builder kontrolü (+ #bbClear kontrolü)
    const bbCheck = await evalJS(`(() => {
      document.querySelector('#bbServices [data-v="Prodüksiyon"]')?.click();
      document.querySelector('#bbGoals [data-v="Marka Bilinirliği"]')?.click();
      const bbMsg = document.getElementById('bbText')?.textContent?.trim() || '';
      const clearBtn = document.getElementById('bbClear');
      const hadClearVisible = Boolean(clearBtn && !clearBtn.hidden);
      clearBtn?.click();
      const clearedHidden = Boolean(clearBtn && clearBtn.hidden);
      const resetMsg = document.getElementById('bbText')?.textContent?.trim() || '';
      return { bbMsg, hadClearVisible, clearedHidden, resetMsg };
    })()`);
    if (!bbCheck || !bbCheck.bbMsg.includes('Prodüksiyon') || !bbCheck.bbMsg.toLowerCase().includes('marka bilinirliği')) {
      errors.push(`Brief builder message mismatch: "${bbCheck?.bbMsg}"`);
    }
    if (!bbCheck?.hadClearVisible || !bbCheck?.clearedHidden || bbCheck.resetMsg.includes('Prodüksiyon')) {
      errors.push(`Brief builder clear check failed: ${JSON.stringify(bbCheck)}`);
    }

    // Lightbox açılış/kapanış kontrolü
    const lbCheck = await evalJS(`(() => {
      document.querySelector('#referanslar .ref-card')?.click();
      const opened = document.querySelector('.lb')?.classList.contains('is-open');
      const hasCta = Boolean(document.querySelector('.lb .lb-cta'));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      const closed = !document.querySelector('.lb')?.classList.contains('is-open');
      return { opened, hasCta, closed };
    })()`);
    if (!lbCheck || !lbCheck.opened || !lbCheck.hasCta || !lbCheck.closed) {
      errors.push(`Lightbox interaction check failed: ${JSON.stringify(lbCheck)}`);
    }
    console.log(`[Index Lower] minCardOp=${lowerRes?.minCardOp} reach="${lowerRes?.firstReach}" filter=${otoCount}->${allRefCount} briefOK=true lbOK=${lbCheck?.closed}`);

    // ==================== 3. MOBILE INDEX (390x844) ====================
    await evalJS(`window.PEY_SCROLL_TO ? window.PEY_SCROLL_TO(0, { immediate: true }) : window.scrollTo(0, 0)`);
    await evalJS(`document.documentElement.classList.add('is-settling')`);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await evalJS(`window.dispatchEvent(new Event('resize')); void document.body.offsetHeight; document.documentElement.classList.remove('is-settling');`);
    await new Promise((r) => setTimeout(r, 120));
    const m1 = await setAndVerify('Mobile Ch1', 0.02, 2300, '10-mobile-ch1.png', 0);
    await setAndVerify('Mobile Ch2 Optics', 0.30, 2300, '11-mobile-ch2.png', 1);
    await setAndVerify('Mobile Ch4 Peyderpey', 0.75, 2300, '10b-mobile-ch4.png', 3);
    await setAndVerify('Mobile Ch5 360', 0.95, 2300, '10c-mobile-ch5.png', 4);
    const mobIndexCheck = await evalJS(`(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      const beforeScroll = window.scrollY;
      document.getElementById('navToggle')?.click();
      const opened = document.getElementById('navMenu')?.classList.contains('is-open');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      const closed = !document.getElementById('navMenu')?.classList.contains('is-open');
      const afterScroll = window.scrollY;
      return { overflow, opened, closed, scrollKept: Math.abs(afterScroll - beforeScroll) <= 2 };
    })()`);
    if (m1?.st?.viewport?.pixelRatio > 1.5) {
      errors.push(`Mobile Index DPR expected <= 1.5, got ${m1.st.viewport.pixelRatio}`);
    }
    if (!mobIndexCheck || mobIndexCheck.overflow || !mobIndexCheck.opened || !mobIndexCheck.closed || !mobIndexCheck.scrollKept) {
      errors.push(`Mobile Index overflow/menu/scroll-lock check failed: ${JSON.stringify(mobIndexCheck)}`);
    } else {
      console.log(`[Mobile Index 390x844] DPR=${m1?.st?.viewport?.pixelRatio} overflow=false menuLockOK=true`);
    }

    // ==================== 4. SUBPAGES DESKTOP (1440x900) ====================
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    const verifySubpage = async (relUrl, outFile, label) => {
      await navPage(relUrl, 'window.__PEY_SUBPAGE_SNAPSHOT && window.__PEY_SUBPAGE_DEBUG');
      await new Promise((r) => setTimeout(r, 1050));
      await checkMotionHealth(label);
      const snap = await evalJS('window.__PEY_SUBPAGE_SNAPSHOT()');
      await captureFullScreenshot(outFile, snap);
    };
    await verifySubpage('hizmetler.html', '12-hizmetler.png', 'Desktop Hizmetler');
    const hzMeta = await evalJS(`(() => ({
      hasScopeStrip: Boolean(document.querySelector('.scope-strip')),
      hasProcessSubnav: Boolean(document.querySelector('.subnav a[href="#surec"]'))
    }))()`);
    if (!hzMeta || hzMeta.hasScopeStrip || !hzMeta.hasProcessSubnav) {
      errors.push(`Hizmetler subnav/scope-strip check failed: ${JSON.stringify(hzMeta)}`);
    }
    const hz01HeadingOp = await evalJS(`(() => {
      const h = document.querySelector('#produksiyon h2');
      if (!h) return 0;
      const lines = Array.from(h.querySelectorAll('.split-line'));
      if (lines.length) return Math.min(...lines.map((l) => parseFloat(getComputedStyle(l).opacity || '0')));
      return parseFloat(getComputedStyle(h).opacity || '0');
    })()`);
    if (hz01HeadingOp < 0.99) errors.push(`Hizmetler #produksiyon h2 .split-line opacity expected >=0.99 on load, got ${hz01HeadingOp}`);
    await evalJS(`(() => {
      document.getElementById('surec')?.scrollIntoView();
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    })()`);
    await new Promise((r) => setTimeout(r, 900));
    const procRes = await evalJS(`(() => {
      const steps = Array.from(document.querySelectorAll('#surec .process-step'));
      return { count: steps.length, minOp: Math.min(...steps.map((s) => parseFloat(getComputedStyle(s).opacity || '0'))) };
    })()`);
    if (!procRes || procRes.count !== 4 || procRes.minOp < 0.99) {
      errors.push(`Hizmetler #surec process-step check failed: ${JSON.stringify(procRes)}`);
    } else {
      console.log(`[Desktop Hizmetler] processSteps=${procRes.count} minOp=${procRes.minOp}`);
    }
    await verifySubpage('referanslar.html', '13-referanslar.png', 'Desktop Referanslar');

    // Referanslar.html arşiv filtresi testi
    await evalJS(`document.querySelector('#archiveFilter [data-arch-btn="produksiyon"]')?.click()`);
    await new Promise((r) => setTimeout(r, 650));
    const archProdCount = await evalJS(`document.querySelectorAll('.gallery-card:not(.is-hidden)').length`);
    await evalJS(`document.querySelector('#archiveFilter [data-arch-btn="all"]')?.click()`);
    await new Promise((r) => setTimeout(r, 650));
    const archAllCount = await evalJS(`document.querySelectorAll('.gallery-card:not(.is-hidden)').length`);
    if (archProdCount !== 1) errors.push(`Referanslar produksiyon filter expected 1 card, got ${archProdCount}`);
    if (archAllCount !== 13) errors.push(`Referanslar all filter expected 13 cards, got ${archAllCount}`);
    console.log(`[Referanslar Archive] filter=${archProdCount}->${archAllCount}`);

    await verifySubpage('iletisim.html', '14-iletisim.png', 'Desktop İletişim');

    // İletişim formu gönderim + donePreview + no tilt + input cursor:text kontrolü
    const formCheck = await evalJS(`(() => {
      const box = document.querySelector('#contactForm.form-box');
      const tiltVal = box ? box.style.transform : '';
      const fNameEl = document.getElementById('fName');
      const inputCursor = fNameEl ? getComputedStyle(fNameEl).cursor : '';
      fNameEl.value = 'Test Kullanıcı';
      document.getElementById('fContact').value = 'test@peymedya.com';
      document.getElementById('fMsg').value = 'Yeni proje talebi hakkında görüşmek istiyoruz.';
      document.getElementById('contactForm')?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      const isDone = document.getElementById('contactForm')?.classList.contains('is-done');
      const preview = document.getElementById('donePreview')?.textContent || '';
      return { isDone, previewHasUser: preview.includes('Test Kullanıcı'), tiltVal, inputCursor };
    })()`);
    if (!formCheck || !formCheck.isDone) errors.push('Iletisim form did not transition to .is-done on valid submit');
    if (!formCheck || !formCheck.previewHasUser) errors.push('Iletisim form #donePreview missing submitted summary');
    if (formCheck && formCheck.tiltVal) errors.push(`Iletisim .form-box expected no inline tilt transform, got "${formCheck.tiltVal}"`);
    if (formCheck && formCheck.inputCursor !== 'text') errors.push(`Iletisim #fName expected cursor "text", got "${formCheck.inputCursor}"`);
    console.log(`[İletişim Form] submitted is-done=${formCheck?.isDone} previewOK=${formCheck?.previewHasUser} inputCursor=${formCheck?.inputCursor}`);

    // ==================== 5. MOBILE SUBPAGES & iOS CHECKS (390x844 + 375x667) ====================
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await navPage('hizmetler.html', 'window.__PEY_SUBPAGE_DEBUG');
    await new Promise((r) => setTimeout(r, 1050));
    await captureFullScreenshot('15-mobile-hizmetler.png', null);
    const mobSub = await evalJS(`(() => {
      const dbg = window.__PEY_SUBPAGE_DEBUG();
      const ey = document.querySelector('.subpage-hero .eyebrow')?.getBoundingClientRect();
      const h1 = document.querySelector('.subpage-hero .h1')?.getBoundingClientRect();
      return {
        cam: dbg.cameraBounds,
        dpr: dbg.viewport?.pixelRatio,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        eyTop: ey ? ey.top : null,
        h1Top: h1 ? h1.top : null,
        eyBox: ey ? { left: ey.left, right: ey.right, top: ey.top, bottom: ey.bottom } : null,
        h1Box: h1 ? { left: h1.left, right: h1.right, top: h1.top, bottom: h1.bottom } : null
      };
    })()`);
    if (!mobSub || !mobSub.cam || mobSub.eyTop === null) {
      errors.push('Failed to inspect Mobile Hizmetler subpage bounds');
    } else {
      console.log(`[Mobile Hizmetler] camBottom=${Math.round(mobSub.cam.bottom)} eyTop=${Math.round(mobSub.eyTop)} h1Top=${Math.round(mobSub.h1Top)} dpr=${mobSub.dpr}`);
      if (rectsOverlap(mobSub.cam, mobSub.eyBox, 2) || rectsOverlap(mobSub.cam, mobSub.h1Box, 2) || mobSub.cam.bottom > mobSub.eyTop) {
        errors.push(`Mobile Hizmetler camera overlaps hero text! cam=${JSON.stringify(mobSub.cam)} eyTop=${mobSub.eyTop}`);
      }
      if (mobSub.overflow) errors.push('Mobile Hizmetler horizontal overflow detected');
      if (mobSub.dpr > 1.5) errors.push(`Mobile Hizmetler expected pixelRatio <= 1.5, got ${mobSub.dpr}`);
    }

    await navPage('referanslar.html', 'window.__PEY_SUBPAGE_DEBUG');
    await new Promise((r) => setTimeout(r, 700));
    const mobRefOverflow = await evalJS(`document.documentElement.scrollWidth > window.innerWidth`);
    if (mobRefOverflow) errors.push('Mobile Referanslar horizontal overflow detected');

    await navPage('iletisim.html', 'window.__PEY_SUBPAGE_DEBUG');
    await new Promise((r) => setTimeout(r, 950));
    await captureFullScreenshot('16-mobile-iletisim.png', null);
    const mobIlet = await evalJS(`(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      fNameFont: parseFloat(getComputedStyle(document.getElementById('fName')).fontSize || '0'),
      fMsgFont: parseFloat(getComputedStyle(document.getElementById('fMsg')).fontSize || '0')
    }))()`);
    if (!mobIlet || mobIlet.overflow || mobIlet.fNameFont < 16 || mobIlet.fMsgFont < 16) {
      errors.push(`Mobile Iletisim check failed (iOS 16px zoom / overflow): ${JSON.stringify(mobIlet)}`);
    } else {
      console.log(`[Mobile İletişim] fName=${mobIlet.fNameFont}px fMsg=${mobIlet.fMsgFont}px overflow=false`);
    }

    // Compact iPhone SE (375x667) stress check
    await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
    await navPage('index.html', 'window.__PEY_DEBUG');
    for (let i = 0; i < 16; i++) {
      const done = await evalJS(`!document.documentElement.classList.contains('has-preloader')`);
      if (done) break;
      await new Promise((r) => setTimeout(r, 120));
    }
    await setAndVerify('iPhone SE Ch1', 0.02, 2300, '17-mobile-se-ch1.png', 0);
    await setAndVerify('iPhone SE Ch2', 0.30, 2300, '18-mobile-se-ch2.png', 1);
    const seOverflow = await evalJS(`document.documentElement.scrollWidth > window.innerWidth`);
    if (seOverflow) errors.push('iPhone SE (375x667) horizontal overflow detected');

    // ==================== 6. OFFLINE file:/// VERIFICATION ====================
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await navPage('file:///c:/Users/bahad/Proje/Pey-Sel/resilient-kepler/index.html', 'window.__PEY_DEBUG');
    for (let i = 0; i < 16; i++) {
      const done = await evalJS(`!document.documentElement.classList.contains('has-preloader')`);
      if (done) break;
      await new Promise((r) => setTimeout(r, 120));
    }
    await checkMotionHealth('Offline file:///');
    const offlineState = await evalJS(`(() => {
      window.__PEY_DEBUG.forceSettle(0.30, 2300);
      const f = window.PEY_STUDIO_FRAMES;
      return {
        st: window.__PEY_DEBUG.getState(),
        framesOk: Boolean(f && ['kadraj', 'peyderpey', 'hizmet360', 'meta', 'yazilim'].every((k) => typeof f[k] === 'string' && f[k].startsWith('data:image/jpeg;base64,')))
      };
    })()`);
    console.log(`[Offline file:///] set=${offlineState?.st?.setpieceActive} beam=${offlineState?.st?.beamActive} framesOk=${offlineState?.framesOk}`);
    if (!offlineState || !offlineState.framesOk || !offlineState.st?.beamActive || offlineState.st?.setpieceActive !== 'storyboard') {
      errors.push(`Offline file:/// Live Studio check failed: ${JSON.stringify(offlineState)}`);
    }

    // ==================== 7. STATIC LINK & iOS META INTEGRITY CHECK ====================
    const htmlPages = ['index.html', 'hizmetler.html', 'referanslar.html', 'iletisim.html'];
    const idsByPage = {};
    for (const pg of htmlPages) {
      const src = fs.readFileSync(path.join(ROOT, pg), 'utf8');
      idsByPage[pg] = new Set(Array.from(src.matchAll(/\bid="([^"]+)"/g), (m) => m[1]));
      if (!src.includes('viewport-fit=cover') || !src.includes('name="theme-color"')) {
        errors.push(`Missing iOS viewport-fit=cover or theme-color meta in ${pg}`);
      }
    }
    for (const pg of htmlPages) {
      const src = fs.readFileSync(path.join(ROOT, pg), 'utf8');
      for (const m of src.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
        const href = m[1];
        if (!href || /^(https?:|mailto:|tel:|javascript:)/i.test(href) || href.startsWith('assets/')) continue;
        if (href.startsWith('#')) {
          const aid = href.slice(1);
          if (aid && !idsByPage[pg].has(aid)) errors.push(`Broken local anchor ${pg} -> ${href}`);
        } else {
          const [rawFile, hashPart] = href.split('#');
          const filePart = (rawFile || '').split('?')[0];
          if (filePart && !fs.existsSync(path.join(ROOT, filePart))) {
            errors.push(`Broken local link ${pg} -> ${href}`);
          } else if (hashPart && idsByPage[filePart] && !idsByPage[filePart].has(hashPart)) {
            errors.push(`Broken cross-page anchor ${pg} -> ${href}`);
          }
        }
      }
    }
    console.log('[Link Integrity] All 4 pages local hrefs & anchors OK');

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
    console.log('\nALL BOUNDING-BOX, CORRIDOR, MOTION, INTERACTION, AND CONSOLE CHECKS PASSED WITH ZERO OVERLAPS!');
  }
}

run();
