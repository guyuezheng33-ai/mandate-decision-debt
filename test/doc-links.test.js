'use strict';

/**
 * 文档链接闸门（2026-12-05 减面后新增）。
 *
 * 为什么需要它：评委只会点 README 和 JUDGE-PACKET 里的路径。2026-12-05 真出现过一次
 * 事故——Presentation 行还指着已删除的 90 秒片。删文件时没有任何测试会红，所以这里
 * 把「文档里写的仓库路径必须存在」变成断言。
 *
 * 检查范围：反引号内、带目录的仓库路径。裸文件名（`score.js`）靠上下文才定位，跳过；
 * 外链、hostname、父目录交付物、通配符、占位符跳过。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const SCRIPTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts;

const DOCS = [
  'README.md',
  'README.zh.md',
  'PRODUCT.md',
  'CONTRACT.md',
  'docs/JUDGE-PACKET.md',
  'docs/STATUS.md',
  'docs/METHOD.md',
  'docs/IMPACT.md',
  'docs/COMPETITORS.md',
  'docs/VIDEO-CUT.md',
  'docs/GALLERY.md',
  'docs/ARCHITECTURE.md',
  'docs/SPEC-decision-debt.md',
  'docs/ADR.md',
  'docs/AI-DISCLOSURE.md',
];

/** 2026-12-05 减面时删掉的路径。STATUS/ADR 是登记这次删除的两份文件，允许提到它们。 */
const RETIRED = [
  'tools/label-ui',
  'tools/trial',
  'docs/TRIAL-DRYRUN.md',
  'README-ONE-PAGE.md',
  'docs/OFFICIAL-RULES.md',
  'docs/DECISIONS-PENDING.md',
  'docs/data-inbox-verification.md',
  'preview/mandate-90s.mp4',
  'seed/fill.html',
  'marketplace/listing-assets/',
];
const RETIRED_SCAN = DOCS.filter((d) => d !== 'docs/STATUS.md' && d !== 'docs/ADR.md');

/** 指向仓库之外（桌面侧交付物、外部站点）的路径前缀。 */
const OUTSIDE_PREFIXES = ['submission/', 'graph/', 'data-inbox/'];

function readDoc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function backtickTokens(md) {
  const out = [];
  const re = /`([^`\n]+)`/g;
  let m;
  while ((m = re.exec(md)) !== null) out.push(m[1].trim());
  return out;
}

function looksLikeRepoPath(tok) {
  if (!tok || /\s/.test(tok)) return false;
  if (!tok.includes('/')) return false;
  if (/^https?:\/\//.test(tok)) return false;
  if (/atlassian\.net/.test(tok)) return false;      // 站点 host，不是仓库路径
  if (/[<>*]/.test(tok)) return false;               // 通配符 / 占位符
  if (/^[.(]/.test(tok)) return false;
  return /^[A-Za-z0-9_.\-/]+\.(md|json|js|png|mp4|html)$/.test(tok) ||
    /^[A-Za-z0-9_.\-]+\/$/.test(tok);
}

function resolveToken(tok) {
  const clean = tok.replace(/#.*$/, '').replace(/^\.\//, '');
  if (OUTSIDE_PREFIXES.some((p) => clean.startsWith(p))) return null;
  if (/^(00_|02_|07_|09_|10_|OWNER-CHECKLIST)/.test(clean)) return null;
  return path.join(ROOT, clean);
}

test('文档里的仓库路径必须真实存在（死链闸门）', () => {
  const broken = [];
  let checked = 0;
  for (const rel of DOCS) {
    for (const tok of backtickTokens(readDoc(rel))) {
      if (!looksLikeRepoPath(tok)) continue;
      const target = resolveToken(tok);
      if (!target) continue;
      checked += 1;
      if (!fs.existsSync(target)) broken.push(`${rel} -> ${tok}`);
    }
  }
  assert.ok(checked >= 40, `检查到的路径太少（${checked}），闸门形同虚设`);
  assert.deepEqual(broken, [], `发现死链：\n${broken.join('\n')}`);
});

test('被引用的路径必须已入库（只在本机存在 = CI 上消失）', () => {
  // 2026-12-05 真实事故：CONTRACT 引 preview/dev/payloads.json、ADR 引 preview/harness-partial.png，
  // 两者都只在作者机器上存在（被 gitignore），本地全绿、GitHub Actions 立刻红。
  if (!fs.existsSync(path.join(ROOT, '.git'))) return; // 打包副本没有 .git，无法判定
  const tracked = new Set(
    execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const notInGit = [];
  for (const rel of DOCS) {
    for (const tok of backtickTokens(readDoc(rel))) {
      if (!looksLikeRepoPath(tok)) continue;
      const clean = tok.replace(/#.*$/, '').replace(/^\.\//, '');
      if (OUTSIDE_PREFIXES.some((p) => clean.startsWith(p))) continue;
      if (/^(00_|02_|07_|09_|10_|OWNER-CHECKLIST)/.test(clean)) continue;
      if (clean.endsWith('/')) continue; // 目录：git 不存空目录，靠内部文件证明存在
      if (!tracked.has(clean)) notInGit.push(`${rel} -> ${tok}`);
    }
  }
  assert.deepEqual(notInGit, [], `文档引用了未入库的文件：\n${notInGit.join('\n')}`);
});

test('已裁撤的路径不得再被引用（STATUS/ADR 的删除登记除外）', () => {
  const hits = [];
  for (const rel of RETIRED_SCAN) {
    const md = readDoc(rel);
    for (const dead of RETIRED) {
      if (md.includes(dead)) hits.push(`${rel} -> ${dead}`);
    }
  }
  assert.deepEqual(hits, [], `文档仍在引用已删除的文件：\n${hits.join('\n')}`);
});

test('ADR 合并本按序保留十九个决定', () => {
  const md = readDoc('docs/ADR.md');
  const ids = [...md.matchAll(/^## ADR-(\d{4}) · .+$/gm)].map((m) => m[1]);
  assert.deepEqual(
    ids,
    ['0001', '0002', '0003', '0004', '0005', '0006', '0007', '0008', '0009', '0010',
      '0011', '0012', '0013', '0014', '0015', '0016', '0017', '0018', '0019'],
    'ADR 合并本缺条或乱序'
  );
  // 合并时最怕丢的是论证结构：每条都得有背景段和决定段
  const context = (md.match(/^### (Context|背景)$/gm) || []).length;
  const decision = (md.match(/^### (Decision|决定)$/gm) || []).length;
  assert.equal(context, 19, '有 ADR 丢了背景段');
  assert.equal(decision, 19, '有 ADR 丢了决定段');
});

test('ADR 锚点引用都能落回合并本', () => {
  const adr = readDoc('docs/ADR.md');
  const refs = new Set();
  for (const rel of DOCS) {
    for (const m of readDoc(rel).matchAll(/docs\/ADR\.md#adr-(\d{4})/g)) refs.add(m[1]);
  }
  assert.ok(refs.size >= 1, '至少应有一处引用带锚点');
  for (const id of refs) {
    assert.match(adr, new RegExp(`^## ADR-${id} · `, 'm'), `docs/ADR.md 缺 ADR-${id} 一节`);
  }
});

test('JUDGE-PACKET 引用的脚本与 npm script 都真实存在', () => {
  const md = readDoc('docs/JUDGE-PACKET.md');
  const nodeScripts = [...md.matchAll(/`node ([A-Za-z0-9_./-]+)/g)]
    .map((m) => m[1])
    .filter((c) => !SCRIPTS[c]);
  assert.ok(nodeScripts.length >= 3, '证据表里应至少有三条 node 脚本');
  for (const c of nodeScripts) {
    assert.ok(fs.existsSync(path.join(ROOT, c)), `JUDGE-PACKET 引用了不存在的脚本：${c}`);
  }
  const npmScripts = [...md.matchAll(/`npm run ([A-Za-z0-9_:-]+)/g)].map((m) => m[1]);
  assert.ok(npmScripts.length >= 3, '证据表里应至少有三条 npm script');
  for (const c of npmScripts) {
    assert.ok(SCRIPTS[c], `JUDGE-PACKET 引用了不存在的 npm script：${c}`);
  }
});