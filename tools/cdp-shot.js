// 截图工具（开发用，不进 CI）：比 chrome --screenshot 多两件事——
// ① 只截某个元素（clip 到它的 bounding box），② 截图前可以先跑一段页面内脚本（展开折叠块、滚动、点击）。
//
// 用法：
//   node tools/cdp-shot.js <url> <out.png> [--sel "CSS 选择器"] [--js "页面内要执行的语句"] [--width 1440] [--pad 24] [--wait 800]
//
// 为什么自己接 CDP：本机 chrome --dump-dom 返回空，puppeteer 也没装；Node 22 自带 WebSocket，
// 直接走 DevTools 协议，零依赖。元素找不到就退回整屏，并在 stderr 说明，绝不静默产出错图。
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Chrome 位置：优先 CHROME_PATH，其次按标准安装目录找，最后退回 PATH 里的 chrome。
const CHROME = process.env.CHROME_PATH
  || [process.env.ProgramFiles, process.env['ProgramFiles(x86)']]
    .filter(Boolean)
    .map((p) => path.join(p, 'Google', 'Chrome', 'Application', 'chrome.exe'))
    .find((p) => fs.existsSync(p))
  || 'chrome';

function arg(name, dflt) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? dflt : process.argv[i + 1];
}

const url = process.argv[2];
const out = process.argv[3];
if (!url || !out) {
  console.error('usage: node tools/cdp-shot.js <url> <out.png> [--sel css] [--js code] [--width 1440] [--pad 24] [--wait 800]');
  process.exit(2);
}
const sel = arg('sel', '');
const js = arg('js', '');
const width = Number(arg('width', '1440'));
const pad = Number(arg('pad', '24'));
const wait = Number(arg('wait', '800'));
const port = 9300 + Math.floor(Math.random() * 500);

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-shot-'));
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function version() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return r.json();
    } catch {}
    await sleep(200);
  }
  throw new Error('chrome 没起来');
}

async function main() {
  const v = await version();
  const ws = new WebSocket(v.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });

  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else if (msg.method) events.push(msg.method);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((res) => {
      id += 1;
      pending.set(id, res);
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { result: target } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: attached } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const s = attached.sessionId;

  await send('Page.enable', {}, s);
  await send('Runtime.enable', {}, s);
  await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 2, mobile: false }, s);
  await send('Page.navigate', { url }, s);
  for (let i = 0; i < 100 && !events.includes('Page.loadEventFired'); i += 1) await sleep(100);
  await sleep(wait);

  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, s);
    if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
    return r.result && r.result.result ? r.result.result.value : undefined;
  };

  if (js) await evalJs(js);
  await sleep(250);

  const boxExpr = arg('box', '');
  let box = null;
  if (boxExpr) {
    // --box 交给调用者：返回 {x,y,w,h}（页面坐标），比 --sel 灵活——区域可以跨好几个兄弟元素。
    box = await evalJs(`(() => { const b = (${boxExpr}); if (!b) return null;
      scrollTo(0, Math.max(0, b.y - 200)); return b; })()`);
  } else if (sel) {
    box = await evalJs(`(() => {
        const el = document.querySelector(${JSON.stringify(sel)});
        if (!el) return null;
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height };
      })()`);
  }
  await sleep(250);

  const params = { format: 'png', captureBeyondViewport: true };
  if (box && box.w > 0) {
    const x = Math.max(0, Math.round(box.x - pad));
    const y = Math.max(0, Math.round(box.y - pad));
    params.clip = { x, y, width: Math.round(box.w + pad * 2), height: Math.round(box.h + pad * 2), scale: 1 };
  } else if (sel) {
    console.error(`元素没找到：${sel} — 已退回整屏`);
  }

  const shot = await send('Page.captureScreenshot', params, s);
  if (!shot.result || !shot.result.data) throw new Error(JSON.stringify(shot).slice(0, 300));
  fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
  const { width: pw, height: ph } = { width: params.clip ? params.clip.width : width, height: params.clip ? params.clip.height : 0 };
  console.log(`${path.basename(out)}  ${pw}×${ph || 'viewport'}  ${Math.round(fs.statSync(out).size / 1024)} KB  ${sel || 'full page'}`);
  ws.close();
}

main()
  .catch((e) => {
    console.error('FAIL', e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    chrome.kill();
    await sleep(300);
    try {
      fs.rmSync(profile, { recursive: true, force: true });
    } catch {}
  });