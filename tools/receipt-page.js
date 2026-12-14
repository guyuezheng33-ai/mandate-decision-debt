'use strict';

/**
 * Generate site/receipt.html — the page that verifies a receipt in the browser.
 *
 * Why generate instead of hand-write: the page has to embed the receipt byte for
 * byte. A hand-copied JSON blob drifts the first time anyone rebuilds a receipt,
 * and a page that verifies a stale copy is worse than no page at all.
 *
 *   node tools/receipt-page.js                     # writes site/receipt.html
 *   node tools/receipt-page.js --check             # exits 1 if the file is stale
 *   node tools/receipt-page.js --input receipts/mobl-2026-11-28.json --out site/receipt.html
 */

const fs = require('node:fs');
const path = require('node:path');
const { releaseCall, releaseLine } = require('../src/engine/receipt');

const ROOT = path.join(__dirname, '..');

// 两张页面，对应两份真实收据：一张有分，一张 0 分。后者是故意的——
// 一张"什么也没读到"的收据也能验过，正是"验完整性 ≠ 验好消息"的现场证据。
const PAGES = [
  { input: 'receipts/mobl-2026-11-28.json', out: 'site/receipt.html' },
  { input: 'receipts/kafka-2026-11-28.json', out: 'site/receipt-zero-scored.html' },
];

function parseArgs(argv) {
  const out = { check: false, input: null, out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--check') out.check = true;
    else if (a === '--input') out.input = path.resolve(ROOT, argv[++i]);
    else if (a === '--out') out.out = path.resolve(ROOT, argv[++i]);
    else throw new Error(`unknown argument: ${a}`);
  }
  if (out.input && !out.out) throw new Error('--input needs --out');
  return out;
}

function escapeJsonForScript(text) {
  // A receipt is a JSON document; keep it valid inside <script type="application/json">
  // by breaking the only sequence that can close the tag early.
  return text.replace(/<\//g, '<\\/');
}

function render(receiptText, receipt, opts = {}) {
  const s = receipt.result || {};
  // 发布判决：静态渲染一份（无 JS 也能看），进页面后再由本标签页按同一规则重算一次。
  const v = releaseCall(receipt);
  const callText = releaseLine(v);
  const callCls = v.call === 'SHIP' ? 'ok' : v.call === 'BLOCK' ? 'bad' : 'wait';
  const when = receipt.at || '(no date)';
  const json = (opts.jsonPath || 'receipts/mobl-2026-11-28.json').replace(/\\/g, '/');
  // 一张"什么也没读到"的收据：允许页脚指向它自己的 JSON，而不是主收据。
  const zero = Number(s.countedCount ?? 0) === 0;
  const lede = zero
    ? `Below is the whole receipt for project <b>${receipt.projectKey || '(none)'}</b>, written ${when}, ${(receipt.items || []).length} items, lens <span class="mono">${receipt.profile || 'software'}</span>. It verifies perfectly — and it scores nothing, on purpose. A public Jira nobody gave us access to returns no readable record, so the engine refuses to grade all of it instead of inventing a number.`
    : `Below is the whole receipt for project <b>${receipt.projectKey || '(none)'}</b>, written ${when}, ${(receipt.items || []).length} items, lens <span class="mono">${receipt.profile || 'software'}</span>. Every number on this page is recomputed by your browser from the evidence listed in the file.`;
  const itemRows = (receipt.items || [])
    .map(
      (it) =>
        `        <tr><td class="mono">${it.key}</td><td>${it.debt}</td><td>${it.grade}</td><td>${it.certainty}</td><td>${(it.flags || []).length}</td></tr>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Mandate — receipt verifier</title>
<meta name="description" content="A decision receipt that re-derives every number in your browser: no network, no Jira token, no model. Change a digit and the page names the line that stops following." />
<meta name="robots" content="index" />
<style>
  :root{
    --bg:#0a0e13; --panel:#111821; --line:#1e2a36; --text:#e8eef5;
    --muted:#93a3b4; --dim:#6c7c8d; --ok:#3fb27f; --bad:#d9694f; --warn:#d9a13b;
  }
  *{box-sizing:border-box}
  html,body{margin:0}
  body{background:var(--bg);color:var(--text);
    font:16px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif;
    -webkit-font-smoothing:antialiased}
  body.dragging{outline:2px dashed #3fb27f;outline-offset:-12px}
  body.dragging .wrap::before{content:"Drop the receipt anywhere";position:fixed;left:50%;top:18px;transform:translateX(-50%);
    background:#0e1f18;color:#3fb27f;border:1px solid #255c45;border-radius:999px;padding:7px 16px;font-size:13px;
    letter-spacing:.14em;text-transform:uppercase;z-index:9}
  .wrap{max-width:900px;margin:0 auto;padding:0 28px 96px}
  a{color:#8fb8e8;text-decoration:none}
  a:hover{text-decoration:underline}
  header.top{display:flex;align-items:center;justify-content:space-between;padding:26px 0 0;
    font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim)}
  .brand{display:flex;align-items:center;gap:10px;color:var(--text);letter-spacing:.22em}
  .mark{width:10px;height:10px;background:#e8eef5;transform:rotate(45deg)}
  .eyebrow{margin:64px 0 16px;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--dim)}
  h1{font-size:clamp(28px,4vw,44px);line-height:1.16;margin:0 0 20px;letter-spacing:-.01em;font-weight:650}
  .lede{font-size:18px;color:#c2cfdb;max-width:720px;margin:0 0 12px}
  .lede.sub{font-size:15.5px;color:var(--muted)}
  h2{font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:var(--dim);
     margin:44px 0 16px;padding-bottom:12px;border-bottom:1px solid var(--line);font-weight:600}
  .mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;letter-spacing:.02em}
  .verdict{margin:34px 0 0;border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:26px 26px 22px}
  .verdict .top{display:flex;flex-wrap:wrap;align-items:baseline;gap:16px}
  .badge{font-size:13px;letter-spacing:.16em;text-transform:uppercase;padding:5px 11px;border-radius:999px;border:1px solid}
  .badge.ok{color:var(--ok);border-color:#255c45;background:#0e1f18}
  .badge.bad{color:var(--bad);border-color:#5c2f25;background:#1f100e}
  .badge.wait{color:var(--warn);border-color:#5c4a25;background:#1f180e}
  .verdict p{margin:14px 0 0;color:var(--muted);font-size:14.5px}
  .call{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:clamp(19px,2.6vw,26px);
    letter-spacing:.01em;margin:20px 0 0 !important;font-weight:600;color:var(--text);white-space:pre-wrap}
  .call.ok{color:var(--ok)} .call.bad{color:var(--bad)} .call.wait{color:var(--warn)}
  .call small{display:block;font-size:12.5px;color:var(--dim);letter-spacing:.08em;margin-top:8px;font-weight:400;text-transform:uppercase}
  table{width:100%;border-collapse:collapse;font-size:14px;margin:8px 0 0}
  th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
  th{font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);font-weight:600}
  td.num{text-align:right;font-variant-numeric:tabular-nums}
  .check{display:flex;gap:12px;align-items:flex-start;padding:11px 0;border-bottom:1px solid var(--line)}
  .check .dot{width:9px;height:9px;border-radius:50%;margin-top:9px;flex:0 0 9px}
  .check .dot.ok{background:var(--ok)}
  .check .dot.bad{background:var(--bad)}
  .check b{display:block;font-size:14.5px;font-weight:600}
  .check span{display:block;color:var(--muted);font-size:14px}
  .note{border-left:2px solid #2f4a63;padding:2px 0 2px 18px;color:#c2cfdb;font-size:15px;margin:24px 0 0}
  .warnbox{border:1px solid #4a3d22;background:#171208;border-radius:10px;padding:16px 18px;margin:18px 0 0;color:#e4cf9f;font-size:14.5px}
  .warnbox ul{margin:8px 0 0;padding-left:20px}
  textarea{width:100%;min-height:220px;margin:10px 0 0;padding:14px 16px;border-radius:10px;border:1px solid var(--line);
    background:#0d141c;color:#cfe0f0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.5;resize:vertical}
  .row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:14px 0 0}
  button{font:inherit;font-size:14.5px;font-weight:600;padding:11px 20px;border-radius:8px;cursor:pointer;
    border:1px solid var(--line);background:#e8eef5;color:#0a0e13}
  button.ghost{background:transparent;color:var(--text)}
  /* 原生 file 输入在各家浏览器里长得不一样，还会跟着浏览器语言变成"选择文件"——
     一页英文里冒出一句中文按钮，等于把"这是个 demo"写在脸上。改用它自己的按钮样式。 */
  .hidden-file{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
  .filepick{display:inline-block;font-size:14.5px;font-weight:600;padding:11px 20px;border-radius:8px;cursor:pointer;
    border:1px solid var(--line);background:#e8eef5;color:#0a0e13}
  .hidden-file:focus-visible + .filepick{outline:2px solid #3fb27f;outline-offset:2px}
  .fine{font-size:13px;color:var(--dim);margin:16px 0 0}
  footer{margin-top:56px;border-top:1px solid var(--line);padding-top:24px;display:flex;flex-wrap:wrap;gap:20px;font-size:13.5px;color:var(--dim)}
  footer .sp{flex:1}
  @media (max-width:720px){.wrap{padding:0 18px 72px}td,th{padding:8px 6px;font-size:13px}}
</style>
</head>
<body>
<div class="wrap">

  <header class="top">
    <a class="brand" href="./index.html"><span class="mark"></span>Mandate</a>
    <div>Receipt verifier</div>
  </header>

  <p class="eyebrow">Decision receipt · ${s.grade || 'unknown'} · debt ${s.debt === null ? 'null' : s.debt}</p>
  <h1>${zero ? 'This receipt proves nothing. It still verifies.' : 'Do not take the score on trust. This page re-derives it.'}</h1>
  <p class="lede" id="lede">${lede}</p>
  <p class="lede sub">No network call, no Jira token, no model. Change one digit in the JSON at the bottom and press <b>Verify</b> — the page names the row that stops following.</p>

  <div class="verdict" id="verdict">
    <div class="top">
      <span class="badge wait" id="badge">checking…</span>
      <span class="mono" id="rid">${receipt.receiptId}</span>
    </div>
    <p class="call ${callCls}" id="call">${callText}<small>the release call — what this file says about shipping it</small></p>
    <p id="verdict-line">Running the same arithmetic the CLI runs.</p>
  </div>

  <h2>What was re-derived</h2>
  <div id="checks"></div>

  <div id="warnings"></div>

  <h2 id="itemhead">The ${(receipt.items || []).length} items, as written</h2>
  <table>
    <thead><tr><th>Key</th><th class="num">Debt</th><th>Grade</th><th class="num">Certainty</th><th class="num">Flagged</th></tr></thead>
    <tbody id="itemrows">
${itemRows}
    </tbody>
  </table>
  <p class="fine">Debt is the sum of the criteria that fired; grade is that sum placed in a band (≤15 healthy, ≤35 watch, ≤60 at risk), then raised by three floors: a non-low flag cannot be healthy, a missing or stale authority cannot be healthy, and an item whose goal link or review trace is invisible is <span class="mono">unknown</span> rather than scored. Certainty is (applicable − unknown) ÷ applicable across the six criteria.</p>

  <h2>Check a receipt you were given</h2>
  <p class="lede sub">Any receipt this engine wrote can be checked here — another project, another day, another team. It loads into the box below and the verdict above is recomputed from it, in this tab. Nothing is uploaded anywhere: the file never leaves the browser.</p>
  <div class="row">
    <input id="file" type="file" accept=".json,application/json" class="hidden-file" />
    <label class="filepick" for="file">Choose a receipt (.json)</label>
    <span class="fine" id="file-status">Pick any <span class="mono">.json</span> receipt this engine wrote — or drop one anywhere on this page.</span>
  </div>

  <h2>Break it on purpose</h2>
  <p class="lede sub">Edit the JSON and press Verify. Three things can happen, and all three are the point: the content hash stops matching, an item's debt no longer equals the criteria that are listed for it, or the project total no longer equals its items. In a hurry? <a href="?break=1">Let this page change one weight for you</a> — it edits a single number (25 → 26) and shows you the failure it causes. Or take the harder path: <a href="?break=2">lower one weight from 25 to 5 and re-seal the receipt id</a>, the way someone who knows the algorithm would. The hash then matches and the file looks intact — and the arithmetic still refuses it, because that item's debt no longer equals the criteria listed under it.</p>
  <textarea id="json" spellcheck="false">${escapeJsonForScript(receiptText)}</textarea>
  <div class="row">
    <button id="verify" type="button">Verify</button>
    <button id="reset" class="ghost" type="button">Reset to the file</button>
  </div>
  <p class="fine" id="status">Ready.</p>

  <p class="note">A receipt is not a certificate. It cannot prove the Jira records exist — that needs your tenant. It proves that this file follows from the evidence it lists, and that nobody has edited it since. What it does not prove is written down in the repository.</p>

  <footer>
    <a href="./index.html">← The app</a>
    <span class="sp"></span>
    <a href="https://github.com/guyuezheng33-ai/mandate-decision-debt/blob/master/${json}">This receipt, as JSON</a>
    <a href="https://github.com/guyuezheng33-ai/mandate-decision-debt/blob/master/docs/RECEIPT.md">What a receipt does not prove</a>
    <a href="https://github.com/guyuezheng33-ai/mandate-decision-debt/blob/master/site/assets/receipt-check.js">The verifier, in full</a>
    <a href="${zero ? './receipt.html' : './receipt-zero-scored.html'}">${zero ? 'The same test on a receipt that scores thirty items' : 'The same test on a receipt that scores nothing'}</a>
  </footer>

</div>

<script type="application/json" id="receipt">${escapeJsonForScript(receiptText)}</script>
<script type="module">
  import { verifyReceipt, receiptIdOf } from './assets/receipt-check.js';

  const $ = (id) => document.getElementById(id);
  const source = $('receipt').textContent;
  const box = $('json');
  const badge = $('badge');
  // 那份页面自带的收据首段说的是"下面这份收据"——评委拖进别的文件时它就成了假话，
  // 所以记住原文，换文件时改成"你载入的是 X"，复位时再换回来。
  const ledeEl = $('lede');
  const ledeHome = ledeEl.innerHTML;
  const stamp = () => new Date().toISOString().slice(11, 19) + 'Z';
  const escapeHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // 同一件事对条目表也成立：评委载入 KAFKA 的收据，表里却列着 MOBL-25，那就是假话。
  // 所以表头和 tbody 都记原文；载入文件时按文件重画，复位时换回来。
  const itemHeadEl = $('itemhead');
  const itemRowsEl = $('itemrows');
  const headHome = itemHeadEl.textContent;
  const rowsHome = itemRowsEl.innerHTML;
  function paintItems(parsed) {
    if (!parsed || !Array.isArray(parsed.items) || !parsed.items.length) return;
    // 这段活在外层模板字符串里，所以拼串不用反引号，免得提前结束模板。
    itemRowsEl.innerHTML = parsed.items
      .map(function (it) {
        return (
          '<tr><td class="mono">' + escapeHtml(it.key) + '</td><td>' + escapeHtml(it.debt) +
          '</td><td>' + escapeHtml(it.grade) + '</td><td>' + escapeHtml(it.certainty) +
          '</td><td>' + (it.flags || []).length + '</td></tr>'
        );
      })
      .join('');
    itemHeadEl.textContent = 'The ' + parsed.items.length + ' items in the file you loaded';
  }

  // 发布判决的镜子：规则与 src/engine/receipt.js 的 releaseCall 一一对应。
  // 放在这里是为了判决也由本标签页现算——改一个数字，判决行要跟着变，
  // 而不是留在生成页面时的那个静态答案上。
  function releaseCall(sm) {
    const total = sm.items || 0;
    const scored = sm.counted || 0;
    const debt = sm.debt === undefined ? null : sm.debt;
    const grade = sm.grade || 'unknown';
    if (debt === null || scored === 0) return { call: 'NO CALL', scored, total, debt, grade, reason: 'nothing was scored' };
    if (total > 0 && scored / total < 0.5) return { call: 'NO CALL', scored, total, debt, grade, reason: 'only ' + scored + ' of ' + total + ' items could be scored' };
    if (grade === 'partial') return { call: 'NO CALL', scored, total, debt, grade, reason: 'the grade is a lower bound — not every criterion could be judged' };
    if (grade === 'at_risk' || grade === 'critical') return { call: 'BLOCK', scored, total, debt, grade, reason: 'grade ' + grade + ' is above the watch band' };
    return { call: 'SHIP', scored, total, debt, grade, reason: debt > 0 ? 'debt ' + debt + ' is inside the ' + grade + ' band' : 'no debt recorded' };
  }
  function releaseLine(c) {
    if (c.call === 'NO CALL') return 'NO CALL  ' + c.scored + '/' + c.total + ' scored — ' + c.reason;
    return c.call + '  debt ' + c.debt + ' · ' + c.grade + ' · ' + c.scored + '/' + c.total + ' scored';
  }
  function paintCall(c, note) {
    const el = $('call');
    el.className = 'call ' + (c.call === 'SHIP' ? 'ok' : c.call === 'BLOCK' ? 'bad' : 'wait');
    el.innerHTML = '';
    el.appendChild(document.createTextNode(releaseLine(c)));
    const small = document.createElement('small');
    small.textContent = note;
    el.appendChild(small);
  }

  // 失败时不要只说"对不上"：指出停在第几条判据、是哪一条、差在哪个数，
  // 否则读者得自己在一屏勾里找那个红点。
  function describeStop(result) {
    const checks = result.checks || [];
    const bad = checks.filter((c) => !c.ok);
    if (!bad.length) return 'The file no longer follows from its own evidence.';
    const first = bad[0];
    const idx = checks.indexOf(first) + 1;
    const rest = bad.length > 1 ? ' (' + bad.length + ' of ' + checks.length + ' checks disagree)' : '';
    return 'The file no longer follows from its own evidence. It stops at check ' + idx + ' of ' + checks.length + ' — ' + first.label + ': ' + first.detail + rest;
  }
  function paint(result, parsed, error) {
    $('checks').innerHTML = '';
    $('warnings').innerHTML = '';
    if (error) {
      badge.className = 'badge bad';
      badge.textContent = 'not a receipt';
      $('rid').textContent = '—';
      $('verdict-line').textContent = error;
      const el = $('call');
      el.className = 'call bad';
      el.innerHTML = '';
      el.appendChild(document.createTextNode('NO CALL  this file is not a receipt'));
      return;
    }
    badge.className = 'badge ' + (result.ok ? 'ok' : 'bad');
    badge.textContent = result.ok ? 'verified' : 'does not add up';
    $('rid').textContent = result.id || '—';
    const sm = result.summary;
    paintCall(
      result.ok
        ? releaseCall(sm)
        : { call: 'NO CALL', scored: sm.counted, total: sm.items, debt: sm.debt, grade: sm.grade, reason: 'the file no longer adds up, so there is nothing to ship on' },
      'the release call — re-derived in this tab',
    );
    $('verdict-line').textContent = result.ok
      ? \`\${sm.projectKey} · \${sm.grade} · debt \${sm.debt === null ? 'null' : sm.debt} · \${sm.counted}/\${sm.items} scored · certainty \${sm.certainty}. Re-derived in this tab at \${stamp()}, no request sent.\`
      : describeStop(result);

    for (const c of result.checks) {
      const row = document.createElement('div');
      row.className = 'check';
      row.innerHTML = \`<span class="dot \${c.ok ? 'ok' : 'bad'}"></span><div><b></b><span class="dt"></span></div>\`;
      row.querySelector('b').textContent = c.label;
      row.querySelector('.dt').textContent = c.detail;
      $('checks').appendChild(row);
    }
    if (result.problems.length) {
      const box2 = document.createElement('div');
      box2.className = 'warnbox';
      box2.innerHTML = '<b>Every disagreement, in order:</b><ul></ul>';
      const ul = box2.querySelector('ul');
      for (const p of result.problems) {
        const li = document.createElement('li');
        li.textContent = p;
        ul.appendChild(li);
      }
      $('warnings').appendChild(box2);
    }
    if (result.warnings.length) {
      const box3 = document.createElement('div');
      box3.className = 'warnbox';
      box3.innerHTML = '<b>True of this receipt, and worth reading before you trust the number:</b><ul></ul>';
      const ul = box3.querySelector('ul');
      for (const w of result.warnings) {
        const li = document.createElement('li');
        li.textContent = w;
        ul.appendChild(li);
      }
      $('warnings').appendChild(box3);
    }
  }

  async function run() {
    $('status').textContent = 'Hashing the body and re-doing every item…';
    let parsed = null;
    try {
      parsed = JSON.parse(box.value);
    } catch (e) {
      paint(null, null, 'This is not valid JSON: ' + e.message);
      $('status').textContent = 'Not JSON, so not a receipt.';
      return;
    }
    const result = await verifyReceipt(parsed);
    paint(result, parsed, null);
    $('status').textContent = result.ok
      ? 'Hash matched, every item re-derived, totals agree. This is the same verdict the CLI prints.'
      : \`\${result.problems.length} disagreement(s). Nothing was sent anywhere — the failures are arithmetic, not connectivity.\`;
  }

  $('verify').addEventListener('click', run);
  $('reset').addEventListener('click', () => {
    box.value = source;
    ledeEl.innerHTML = ledeHome;
    itemHeadEl.textContent = headHome;
    itemRowsEl.innerHTML = rowsHome;
    $('file-status').innerHTML = 'Pick any <span class="mono">.json</span> receipt this engine wrote — or drop one anywhere on this page.';
    run();
  });

  // 任何一份本引擎写出的收据都能在这里现场验：换项目、换日期、换团队都行。
  // 文件不上传——只在本标签页里读成文本，验算也在这个标签页里完成。
  async function loadFile(f) {
    if (!f) return;
    const text = await f.text();
    box.value = text;
    $('file-status').textContent = \`\${f.name} · \${Math.max(1, Math.round(text.length / 1024))} KB — checked below, not uploaded.\`;
    ledeEl.innerHTML = \`You loaded <b>\${escapeHtml(f.name)}</b>. The checks above apply to that file, not to the reference receipt this page shipped with — nothing was uploaded, and nothing left the browser.\`;
    let loaded = null;
    try {
      loaded = JSON.parse(text);
    } catch (e) {
      loaded = null;
    }
    paintItems(loaded);
    await run();
    $('verdict').scrollIntoView({ block: 'center' });
  }

  $('file').addEventListener('change', () => {
    const f = $('file').files && $('file').files[0];
    loadFile(f);
  });

  // 拖到页面任意位置都算：评委手上那份 json 不该要求他先找到按钮。
  // 只接管文件拖拽，页面内选中文字再拖不受影响。
  let dragDepth = 0;
  addEventListener('dragenter', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    dragDepth += 1;
    document.body.classList.add('dragging');
  });
  addEventListener('dragover', (e) => {
    if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault();
  });
  addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) document.body.classList.remove('dragging');
  });
  addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    e.preventDefault();
    dragDepth = 0;
    document.body.classList.remove('dragging');
    loadFile(e.dataTransfer.files[0]);
  });

  // 「故意弄坏」：?break=1 把这份收据里一个权重从 25 改成 26，然后照常验算。
  // 评委不用装 Node、不用开终端，就能看到它会失败 —— 这是"可被反对"最短的一条路。
  async function breakOnPurpose() {
    let copy;
    try {
      copy = JSON.parse(source);
    } catch {
      return;
    }
    const it = (copy.items || []).find((x) => (x.criteria || []).some((c) => c.w === 25));
    if (!it) return;
    const c = it.criteria.find((x) => x.w === 25);
    c.w = 26;
    box.value = JSON.stringify(copy, null, 2);
    $('file-status').textContent =
      'A copy of this receipt with one weight changed: ' + it.key + ' ' + c.p + ' 25 → 26. Nothing else was touched.';
    await run();
    $('verdict').scrollIntoView({ block: 'center' });
  }

  // 「重新封了 hash 的伪造」：?break=2。真正难挡的不是改一个字节，是改完之后
  // 把 receiptId 按新内容重算写回——文件自洽、哈希对得上，看上去完好无损。
  // 这一档才是护城河：它只能被"算一遍"挡住，而算一遍正是这个页面在做的事。
  async function resealOnPurpose() {
    let copy;
    try {
      copy = JSON.parse(source);
    } catch {
      return;
    }
    // 伪造者会改计算债务用的 weights（flags），不是清单上的字：把一条命中项从 25 压到 5，
    // 让这条看起来只欠 5。改完再把 receiptId 重算写回。
    const it = (copy.items || []).find((x) => (x.flags || []).some((f) => f.w === 25));
    if (!it) return;
    const f = it.flags.find((x) => x.w === 25);
    f.w = 5;
    const sealed = await receiptIdOf(copy);
    copy.receiptId = sealed;
    box.value = JSON.stringify(copy, null, 2);
    $('file-status').textContent =
      'A forger with the algorithm: ' + it.key + ' ' + f.p + ' 25 → 5, and the receipt id re-sealed to ' + sealed + '.';
    await run();
    $('verdict').scrollIntoView({ block: 'center' });
  }

  if (!globalThis.crypto || !crypto.subtle) {
    badge.className = 'badge bad';
    badge.textContent = 'cannot verify here';
    $('verdict-line').textContent = 'This browser withholds Web Crypto on plain http. Open the page over https and reload.';
  } else if (/[?&]break=1(?:&|$)/.test(location.search)) {
    breakOnPurpose();
  } else if (/[?&]break=2(?:&|$)/.test(location.search)) {
    resealOnPurpose();
  } else {
    run();
  }
</script>
</body>
</html>
`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const jobs = args.input
    ? [{ input: path.relative(ROOT, args.input), out: path.relative(ROOT, args.out) }]
    : PAGES;

  let stale = 0;
  for (const job of jobs) {
    const inPath = path.resolve(ROOT, job.input);
    const outPath = path.resolve(ROOT, job.out);
    const receiptText = fs.readFileSync(inPath, 'utf8');
    const receipt = JSON.parse(receiptText);
    const html = render(receiptText.trim(), receipt, { jsonPath: job.input });

    if (args.check) {
      const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
      if (current !== html) {
        console.error(`STALE  ${job.out} does not match ${job.input}`);
        stale += 1;
      } else {
        console.log(`OK     ${job.out} matches ${job.input}`);
      }
      continue;
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, 'utf8');
    console.log(`WROTE  ${job.out}  ${html.length} bytes  ${receipt.receiptId}`);
  }
  if (stale) process.exit(1);
}

if (require.main === module) {
  try {
    main();
  } catch (e) {
    console.error('FAIL  ' + (e && e.message ? e.message : String(e)));
    process.exit(1);
  }
}

module.exports = { render, parseArgs };