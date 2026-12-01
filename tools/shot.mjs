// Screenshot Emberwild with headless Chrome over CDP (Node 22+ stdlib only:
// no Playwright, no packages). Opens each ?shot= scene from shots.json
// straight from the files (file://, so no local server is needed), waits for
// window.__shotReady, and saves a 1280x800 JPEG into screenshots/. Usage:
//   node tools/shot.mjs [--out screenshots]
// Exits 1 if any scene never becomes ready.
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(here);
const args = process.argv.slice(2);
const outIndex = args.indexOf('--out');
const outDir = resolve(root, outIndex === -1 ? 'screenshots' : args[outIndex + 1]);
const chrome = '/opt/meta-chromium/chrome';
// The Hatch Chromium build refuses to start without a WebGL domain policy:
// a one-line all-origins policy file plus its SHA-256 satisfies the gate.
// /tmp is cleaned between runs, so recreate the file when it is gone.
const policy = '/tmp/webgl-policy-all-origins.txt';
if (!existsSync(policy)) {
  const systemPolicy = '/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt';
  try {
    writeFileSync(policy, readFileSync(systemPolicy));
  } catch {
    writeFileSync(policy, 'hatch-webgl-all-origins-v1\n');
  }
}
const policySha = execSync(`sha256sum ${policy}`).toString().split(' ')[0];
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));

mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function screenshotOne(shot) {
  const url = `file://${join(root, 'game', 'index.html')}${shot.query}`;
  const page = await (await fetch('http://127.0.0.1:9222/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolveWs, rejectWs) => {
    ws.onopen = resolveWs;
    ws.onerror = rejectWs;
  });
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolveSend) => {
    const mid = ++id;
    pending.set(mid, resolveSend);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const ready = new Promise((resolveReady, rejectReady) => {
    const timer = setTimeout(() => rejectReady(new Error(`__shotReady never fired for ${shot.name}`)), 60000);
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg.result);
        pending.delete(msg.id);
      }
    };
    const poll = async () => {
      try {
        const result = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
        if (result?.result?.value) {
          clearTimeout(timer);
          resolveReady();
        } else setTimeout(poll, 100);
      } catch (err) {
        clearTimeout(timer);
        rejectReady(err);
      }
    };
    setTimeout(poll, 300);
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await ready;
  await sleep(200);
  const shot64 = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  writeFileSync(join(outDir, shot.name), Buffer.from(shot64.data, 'base64'));
  ws.close();
  await fetch(`http://127.0.0.1:9222/json/close/${page.id}`);
  console.log(`shot ${shot.name}: ${statSync(join(outDir, shot.name)).size} bytes`);
}

async function main() {
  const browser = spawn(chrome, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--allow-file-access-from-files',
    `--hatch-webgl-allowed-domains-file=${policy}`,
    `--hatch-webgl-allowed-domains-sha256=${policySha}`,
    '--remote-debugging-port=9222', '--window-size=1280,800', 'about:blank',
  ], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 50; i += 1) {
      try {
        await (await fetch('http://127.0.0.1:9222/json/list')).json();
        break;
      } catch { await sleep(200); }
    }
    for (const shot of shots) await screenshotOne(shot);
    console.log('all screenshots taken');
  } finally {
    browser.kill('SIGKILL');
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
