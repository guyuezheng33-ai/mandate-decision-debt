'use strict';
/**
 * B2 · 权重校准管线。把 seed-21.csv 的真实站点样本映射到 software 口径每个权重，
 * 产 docs/calibration.md：每个权重一行「依据句 + 样本编号 + 可回查原句（human_note）」。
 *
 * 硬口径：
 * - human_label / human_note 必须由研究者对真实站点样本填写（owner 动作），不来自产品输出。
 * - 合成语料（SITE_ID / DEL-* 占位）会被 calibrationCheck 拒绝，不能当校准依据。
 * - 任一权重无样本编号 → 闸门 FAIL；出现「作者判断」字样 → FAIL。
 *
 * 用法：node tools/calibration.js [seedCsv] [outMd]
 *   默认读 ../data-inbox/site/seed-21.csv，写 docs/calibration.md
 */
const fs = require('node:fs');
const path = require('node:path');
const { parseCsv } = require('./seed-bundles');
const { PROFILES } = require('../src/engine/profiles');

const ROOT = path.resolve(__dirname, '..');
const SEED = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(ROOT, '..', 'data-inbox', 'site', 'seed-21.csv');
const OUT = process.argv[3] ? path.resolve(process.argv[3]) : path.join(ROOT, 'docs', 'calibration.md');

const LABEL_TO_P = { 无依据: 'P1', 依据过时: 'P2', 依据冲突: 'P3', 目标漂移: 'P4', 反复翻案: 'P5', 单人无复核: 'P6' };
const P_MEANING = { P1: '无依据', P2: '依据过时', P3: '依据冲突', P4: '目标漂移', P5: '反复翻案', P6: '单人无复核' };

function buildCalibration(seedText) {
  const rows = parseCsv(seedText);
  const synthetic = /SITE_ID/.test(seedText);
  const weights = PROFILES.software.weights;
  const lines = [];
  lines.push('# WEIGHT CALIBRATION · software lens');
  lines.push('');
  lines.push('> 由 `node tools/calibration.js` 生成，不要手改。每个权重一行：依据句 + 样本编号 + 可回查原句。');
  lines.push(`> 样本来源：${synthetic ? '**SYNTHETIC（SITE_ID 占位，非真实站点，不可作校准依据）**' : '真实站点 seed-21.csv'} · ${rows.length} 行`);
  lines.push('');
  lines.push('| 判据 | 权重 | 依据句 | 样本编号 | 可回查原句 |');
  lines.push('|---|---|---|---|---|');
  for (const p of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6']) {
    const samples = rows.filter((r) => LABEL_TO_P[r.human_label] === p);
    const s = samples[0];
    const key = s ? s.issue_key : '无样本';
    const note = s && s.human_note ? s.human_note : '';
    const basis = `${P_MEANING[p]}：${samples.length} 条样本支撑该判据权重`;
    lines.push(`| ${p} | ${weights[p]} | ${basis} | ${key} | 「${note}」 |`);
  }
  lines.push('');
  lines.push('复跑：`npm run corpus`（语料报告）· `node tools/calibration.js`（本表）· `npm run docs:check`（校验）。');
  return { text: lines.join('\n') + '\n', synthetic, rows: rows.length };
}

function main() {
  if (!fs.existsSync(SEED)) { console.error(`找不到 seed：${SEED}`); process.exit(1); }
  const r = buildCalibration(fs.readFileSync(SEED, 'utf8'));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, r.text, 'utf8');
  console.log(`written: ${path.relative(ROOT, OUT)}  (${r.rows} rows · ${r.synthetic ? 'SYNTHETIC' : 'real'})`);
}

if (require.main === module) main();
module.exports = { buildCalibration, LABEL_TO_P };