const fs = require('fs');
const { spawn } = require('child_process');
const path = require('path');

async function capture(url, outPath, width = 1440, height = 960, delay = 2200) {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const port = 9222 + Math.floor(Math.random() * 50);
  const edge = spawn(edgePath, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    '--disable-gpu',
    `--window-size=${width},${height}`,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1200));
  try {
    const listRes = await fetch(`http://127.0.0.1:${port}/json/list`);
    const tabs = await listRes.json();
    const wsUrl = tabs[0].webSocketDebuggerUrl;
    const ws = new WebSocket(wsUrl);

    await new Promise(res => { ws.onopen = res; });

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise(res => {
        const curId = msgId++;
        const handler = evt => {
          const msg = JSON.parse(evt.data);
          if (msg.id === curId) {
            ws.removeEventListener('message', handler);
            res(msg.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id: curId, method, params }));
      });
    }

    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 768
    });
    await send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, delay));

    // Force loader removal if it's lingering
    await send('Runtime.evaluate', {
      expression: `
        const l = document.querySelector('.loader');
        if (l) l.remove();
        document.body.style.overflow = 'auto';
      `
    });
    await new Promise(r => setTimeout(r, 400));

    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
    console.log('Successfully captured:', outPath);
    ws.close();
  } catch (err) {
    console.error('Capture error:', err);
  } finally {
    edge.kill();
  }
}

async function run() {
  const page = process.argv[2] || 'index.html';
  const out = process.argv[3] || 'screenshots_verify/current_index_desktop.png';
  const w = parseInt(process.argv[4] || '1440', 10);
  const h = parseInt(process.argv[5] || '960', 10);
  const fileUrl = 'file:///' + path.resolve(page).replace(/\\/g, '/');
  await capture(fileUrl, out, w, h);
}

run();
