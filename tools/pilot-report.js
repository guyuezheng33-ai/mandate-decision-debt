'use strict';

/**
 * 把 pilot/scorecard.csv 变成 docs/PILOT-REPORT.md + pilot/pilot-delta.svg。
 *
 *   npm run pilot:report
 *
 * 样本不足时**照样写文件**，但每一处都写着 INCOMPLETE 和缺什么 ——
 * 这样它可以当进度清单用，而不是等数据齐了才有东西可看。
 */

const fs = require('node:fs');
const path = require('node:path');

const pilot = require('../src/engine/pilot');

const ROOT = path.join(__dirname, '..');
const CARD = path.join(ROOT, 'pilot', 'scorecard.csv');
const QUOTES = path.join(ROOT, 'pilot', 'quotes.md');
const OUT_MD = path.join(ROOT, 'docs', 'PILOT-REPORT.md');
const OUT_SVG = path.join(ROOT, 'pilot', 'pilot-delta.svg');

function readIfExists(p) {
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
}

const card = readIfExists(CARD);
if (!card.trim()) {
  console.error('pilot: no pilot/scorecard.csv');
  process.exit(1);
}

const { rows } = pilot.parseCsv(card);
const summary = pilot.summarize(rows);
const quotes = readIfExists(QUOTES).trim();

const head = [
  '# Pilot report',
  '',
  '> 由 `npm run pilot:report` 生成，不要手改。数据源：`pilot/scorecard.csv`。',
  '> 判定门槛写在代码里：' + pilot.MIN_PARTICIPANTS + ' 位参与者、每个条件 ' + pilot.MIN_PER_CONDITION + ' 次测时。',
  '',
  summary.sufficient
    ? '**Status: SUFFICIENT** — 可以引用下面的数字，并在提交稿里注明人数与次数。'
    : '**Status: INCOMPLETE** — 还不能引用任何数字。缺什么见下。',
  '',
].join('\n');

const body = pilot.markdown(summary);

const tail = [
  '',
  '## How it was run',
  '',
  '- 同一个人、同一台机器、同一批 issue：先做 baseline（只用 Jira 原生界面），再做 mandate（打开面板），顺序按 `scorecard.csv` 的 `order` 列交叉，避免学习效应只落在一边。',
  '- 每个条件四个问题：谁签的字、记录在哪、这条还算不算有效、下一步该做什么。',
  '- 计时以"问完问题"到"说得出答案"为止，用秒表，四舍五入到秒。',
  '- 答对与否只看事实，不看态度：签字人是否与记录一致、是否找到那条记录、是否判对过期与否、是否选了与判决一致的动作。',
  '- 协议与同意书：`pilot/TIMING-SHEET.md`、`pilot/CONSENT.md`。原始行不可改，只允许追加。',
  '',
  '## Chart',
  '',
  '![pilot delta](pilot-delta.svg)',
  '',
  '（SVG 源文件在 `pilot/pilot-delta.svg`；站点若要引用，先 `cp` 到 `site/assets/` 再改路径。）',
  '',
  quotes ? '## What they said\n\n' + quotes + '\n' : '## What they said\n\n（`pilot/quotes.md` 还是空的。）\n',
  '',
  '## What this does not prove',
  '',
  '- 五个人不是市场。它证明的是"这四问能在几十秒内被答出来"，不是"所有团队都会买"。',
  '- 计时实验有主场优势：操作者知道这个工具。缓解办法是让每个参与者在两个条件下都先冷读一遍 issue。',
  '- 样本在 3–5 人区间时，中位数比均值稳，但仍会被一个人拉偏；报告只给中位数，不给"提升 X%"。',
].join('\n');

fs.writeFileSync(OUT_MD, head + '\n' + body + '\n' + tail + '\n', 'utf8');
fs.writeFileSync(OUT_SVG, pilot.svg(summary) + '\n', 'utf8');

console.log(
  `pilot report: ${summary.sufficient ? 'SUFFICIENT' : 'INCOMPLETE'} · ` +
    `${summary.participants} participants · ` +
    `${summary.byCondition.baseline ? summary.byCondition.baseline.filled : 0} baseline / ` +
    `${summary.byCondition.mandate ? summary.byCondition.mandate.filled : 0} mandate · ` +
    `wrote docs/PILOT-REPORT.md + pilot/pilot-delta.svg`,
);
if (summary.missing.length) {
  for (const m of summary.missing) console.log(`  missing: ${m}`);
}