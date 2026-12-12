// 真机验一次"拖进来的收据"：把 0 分那张收据当文件拖到有分收据页上，看它是否改判为 0/30 且仍 VERIFIED。
// 这是拖拽路径唯一能自动化验的地方——手工点选文件在无头环境里做不到，但 DataTransfer 可以构造。
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CHROME = process.env.CHROME_PATH
  || [process.env.ProgramFiles, process.env['ProgramFiles(x86)']]
    .filter(Boolean)
    .map((p) => path.join(p, 'Google', 'Chrome', 'Application', 'chrome.exe'))
    .find((p) => fs.existsSync(p))
  || 'chrome';
const BASE = 'https://guyuezheng33-ai.github.io/mandate-decision-debt/';
const port = 9800 + Math.floor(Math.random() * 100);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-drop-'));

const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  `--user-data-dir=${profile}`,
  `--remote-debugging-port=${port}`,
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let v;
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) { v = await r.json(); break; }
    } catch {}
    await sleep(200);
  }
  if (!v) throw new Error('chrome 没起来');

  const ws = new WebSocket(v.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  };
  const send = (method, params = {}, sessionId) => new Promise((res) => {
    id += 1; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });

  const { result: t } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: a } = await send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
  const s = a.sessionId;
  await send('Page.enable', {}, s);
  await send('Runtime.enable', {}, s);

  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, s);
    if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
    return r.result.result.value;
  };
  const goto = async (url) => {
    await send('Page.navigate', { url }, s);
    await sleep(2500);
  };

  await goto(BASE + 'receipt-zero-scored.html');
  const zeroJson = await ev(`document.querySelector('#json').value`);
  if (!zeroJson || zeroJson.length < 100) throw new Error('没读到 0 分收据的 JSON');

  await goto(BASE + 'receipt.html');
  const before = await ev(`document.querySelector('#verdict').textContent.replace(/\\s+/g,' ').trim().slice(0,80)`);

  const dropped = await ev(`(async () => {
    const text = ${JSON.stringify(zeroJson)};
    const file = new File([text], 'kafka-2026-11-28.json', { type: 'application/json' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const body = document.body;
    body.dispatchEvent(new DragEvent('dragenter', { bubbles: true, dataTransfer: dt }));
    body.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: dt }));
    await new Promise((r) => setTimeout(r, 1200));
    return {
      status: document.querySelector('#file-status').textContent.replace(/\\s+/g,' ').trim(),
      verdict: document.querySelector('#verdict').textContent.replace(/\\s+/g,' ').trim().slice(0,160),
      boxStartsWith: document.querySelector('#json').value.slice(0, 40),
    };
  })()`);

  console.log('before:', before);
  console.log('status:', dropped.status);
  console.log('verdict:', dropped.verdict);
  console.log('textarea now:', JSON.stringify(dropped.boxStartsWith));

  const okA = dropped.status.indexOf('kafka-2026-11-28.json') >= 0; const okB = dropped.verdict.indexOf('0/30 scored') >= 0; const okC = dropped.verdict.indexOf('KAFKA') >= 0; console.log('checks:', okA, okB, okC); const ok = okA && okB && okC;
  console.log(ok ? 'DROP PATH OK' : 'DROP PATH FAILED');
  ws.close();
  process.exitCode = ok ? 0 : 1;
})()
  .catch((e) => { console.error('FAIL', e.message); process.exitCode = 1; })
  .finally(async () => { chrome.kill(); await sleep(300); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} });