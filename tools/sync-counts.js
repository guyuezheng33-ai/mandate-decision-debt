'use strict';

/**
 * 文档里的断言数不该手抄。
 *
 * `verify` 每次加一条断言，README、验证协议、Devpost 稿、数据包记录里的数字就全部过期；
 * 手改四份文本迟早漏一处，而漏的那一处恰好会在评审点开时被看到。
 *
 * 这个脚本跑一次 verify，把真实结果**回填**进所有写死了数字的文件：
 *   - 逐组的 `name n/n`（compact 10/10 这类）
 *   - 末尾 `total N/N  => PASS`
 *   - 正文里的 `N assertions` / `N 条断言` / `**N 条**`
 *
 * 它只改数字，不改句子。用法：
 *   node tools/sync-counts.js          # 回填
 *   node tools/sync-counts.js --check  # 只检查，有漂移就 exit 1（可挂进 CI）
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const DESKTOP = path.resolve(ROOT, '..');
const CHECK = process.argv.includes('--check');

const FILES = [
  path.join(ROOT, 'README.md'),
  path.join(ROOT, 'README.zh.md'),
  path.join(ROOT, 'docs', 'verification.md'),
  path.join(DESKTOP, '00_你手上的事_操作手册.md'),
  path.join(DESKTOP, '02_验证协议与实现范围.md'),
  path.join(DESKTOP, '07_Devpost提交稿.md'),
  path.join(DESKTOP, '09_数据包回灌_变更说明.md'),
  path.join(DESKTOP, '10_评审打分表.md'),
  path.join(DESKTOP, 'OWNER-CHECKLIST.md'),
  path.join(ROOT, 'docs', 'STATUS.md'),
  path.join(ROOT, 'docs', 'JUDGE-PACKET.md'),
  path.join(ROOT, 'docs', 'AI-DISCLOSURE.md'),
  // VIDEO-CUT 也引用了断言数与 PASS 行；它不在名单里的时候，463 这个数字在
  // submission-check 的 counts 项上挂了两轮才被发现。凡是被闸门比对的文档都进名单。
  path.join(ROOT, 'docs', 'VIDEO-CUT.md'),
  // VIDEO-230 是 2:30 版的施工图，分镜表里写着"三行同屏"的断言数；写死过一次 454。
  path.join(ROOT, 'docs', 'VIDEO-230.md'),
  // BONUS-EVIDENCE 抬头既写版本又写 "N assertions across M suites"，长期停在 455/60。
  // 它是评委判断 bonus 资格的第一页，数字漂了比正文措辞漂更致命。
  path.join(ROOT, 'docs', 'BONUS-EVIDENCE.md'),
];

function runVerify() {
  try {
    return execFileSync(process.execPath, [path.join(ROOT, 'verify.js')], { encoding: 'utf8' });
  } catch (err) {
    // verify 失败也要读 stdout：数字照样要回填，失败与否由 CI 判断。
    return String(err.stdout || '');
  }
}

const out = runVerify();
const totalLine = out.split(/\r?\n/).find((l) => /total\s+\d+\/\d+/.test(l)) || '';
const totals = totalLine.match(/total\s+(\d+)\/(\d+)/);
if (!totals) {
  console.error('读不到 verify 的 total 行，什么都没改。输出：');
  console.error(out.trim() || '(empty)');
  process.exit(1);
}
const passed = Number(totals[1]);
const total = Number(totals[2]);

const suites = {};
for (const m of totalLine.matchAll(/([a-z][a-z0-9-]+)\s+(\d+)\/(\d+)/g)) {
  const [, name, , denom] = m;
  if (name === 'total') continue;
  suites[name] = Number(denom);
}
const suitesCount = Object.keys(suites).length;

let drift = 0;
const report = [];

// 判定规则住在 tools/sync-rules.js（纯函数，可被测试直接喂假 TAP）。
// 这里的唯一约束：passed<total 时任何被回填的判决词只能落在 FAIL / 有失败 上。
const { syncText } = require('./sync-rules');

for (const file of FILES) {
  if (!fs.existsSync(file)) {
    report.push(`skip    ${path.relative(DESKTOP, file)}（不存在）`);
    continue;
  }
  const original = fs.readFileSync(file, 'utf8');
  const { text, changed } = syncText(original, { passed, total, suites, suitesCount });

  if (changed) {
    drift += 1;
    if (!CHECK) fs.writeFileSync(file, text, 'utf8');
    report.push(`${CHECK ? 'DRIFT  ' : 'patched'} ${path.relative(DESKTOP, file)}`);
  } else {
    report.push(`ok      ${path.relative(DESKTOP, file)}`);
  }
}

console.log(`verify ${passed}/${total} · ${Object.keys(suites).length} suites`);
for (const line of report) console.log(line);

// D9 · 结构断言：METHOD.md 必须可独立引用（缺章节 = 漂移，--check 时 FAIL）
{
  const { methodDocCheck } = require('./doc-structure');
  const methodPath = path.join(ROOT, 'docs', 'METHOD.md');
  const text = fs.existsSync(methodPath) ? fs.readFileSync(methodPath, 'utf8') : '';
  const r = methodDocCheck(text);
  console.log(`${r.status === 'PASS' ? 'ok     ' : 'DRIFT  '} docs/METHOD.md  ${r.detail}`);
  if (r.status !== 'PASS') drift += 1;
}

// D8 · 状态基线：STATUS.md 为单一事实源，00/07/10 必须引用且无相反陈述
{
  const { statusBaselineCheck } = require('./doc-structure');
  const readIf = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');
  const statusText = readIf(path.join(ROOT, 'docs', 'STATUS.md'));
  // 作战文档在 repo 外的桌面目录；CI 只 checkout repo，且 10_评审打分表.md 属历史件
  // 可能在清理中被移除。缺失的文件跳过基线检查（与 doc-structure 集成测试同思路），
  // 存在的文件仍强制引用 + 日期 + 无相反陈述——不放宽判据，只不把「文件不存在」误判成「陈述相反」。
  const docs = [
    ['00', '00_你手上的事_操作手册.md'],
    ['07', '07_Devpost提交稿.md'],
    ['10', '10_评审打分表.md'],
  ]
    .filter(([, f]) => fs.existsSync(path.join(DESKTOP, f)))
    .map(([name, f]) => ({ name, text: readIf(path.join(DESKTOP, f)) }));
  const r = statusBaselineCheck(statusText, docs);
  console.log(`${r.status === 'PASS' ? 'ok     ' : 'DRIFT  '} docs/STATUS.md  ${r.detail}`);
  if (r.status !== 'PASS') drift += 1;
}

// B2 · 权重校准 与 F7 · 权重敏感性：2026-12-05 按「只留有用物」裁撤，
// 文档、工具与测试一并移除。闸门不再假装校验它们，F6/F7 的实测结论仍留在 docs/METHOD.md 的表里。

if (CHECK && drift > 0) {
  console.error(`\n${drift} 处文档漂移（断言数或 METHOD.md / F7 报告结构）：数字跑 node tools/sync-counts.js 回填；结构缺章节须补写 docs/METHOD.md。`);
  process.exit(1);
}
console.log(CHECK ? '\n文档与断言数一致。' : `\n回填完成：${drift} 个文件。`);