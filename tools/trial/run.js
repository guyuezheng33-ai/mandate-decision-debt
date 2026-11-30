'use strict';
/**
 * T3 · 陌生人 20 分钟跑通包 —— 一条命令起离线环境。
 *
 * 不依赖 Jira 账号、不联网、不读环境变量；用仓库内置 fixture 跑完整审计管线，
 * 让人在没有试用站点的情况下先看到：收据长什么样、分数怎么来、缺口怎么列。
 *
 * 用法：
 *   node tools/trial/run.js            # 文本报告
 *   node tools/trial/run.js --json     # 机器可读 JSON
 */
const fs = require('node:fs');
const path = require('node:path');
const { normalizeBundle } = require('../../src/engine/normalize');
const { aggregate } = require('../../src/engine/score');
const { getProfile } = require('../../src/engine/profiles');

const FIXTURES = path.join(__dirname, '..', '..', 'src', 'fixtures');
const AS_OF = '2026-11-20T00:00:00.000Z';

function loadBundles() {
  return fs.readdirSync(FIXTURES)
    .filter((f) => f.endsWith('.json'))
    .map((f) => normalizeBundle(JSON.parse(fs.readFileSync(path.join(FIXTURES, f), 'utf8'))));
}

function buildReport() {
  const bundles = loadBundles();
  const profile = getProfile('software', 'zh');
  const agg = aggregate(bundles, profile);
  return { bundles, profile: profile.key, agg };
}

function renderText({ agg }) {
  const out = [];
  out.push('Mandate · 离线试用（fixture 演示数据，未连接 Jira）');
  out.push('==================================================');
  out.push(`工作项 ${agg.itemCount} 条 · 计入打分 ${agg.countedCount} · 不可知 ${agg.unknownCount} · 覆盖率 ${Math.round(agg.coverageRatio * 100)}%`);
  out.push(`项目债务 ${agg.debt == null ? 'NO SCORE' : agg.debt} · 等级 ${agg.grade} · 确定度 ${agg.certainty}`);
  out.push(`带缺口 ${agg.flaggedCount} 条（占计入 ${Math.round(agg.flaggedShare * 100)}%）· 含 high/medium ${agg.severeCount} 条`);
  out.push('');
  out.push('逐条收据（按债务分降序）：');
  for (const it of agg.items) {
    const top = it.topFlag ? `${it.topFlag.primitive} ${it.flags[0].label}` : '无命中';
    out.push(`  ${it.issueKey}  debt=${it.debt}  grade=${it.grade}  verdict=${it.authority.verdict}  · ${top}`);
  }
  out.push('');
  out.push('主要驱动判据：' + agg.drivers.map((d) => `${d.p}(${d.items} 条)`).join(' · '));
  out.push('');
  out.push('边界声明：以上为内置 fixture 演示样本，不是客户导出；权重为工程初始值，未经真实标签校准（见 docs/calibration.md）。');
  return out.join('\n') + '\n';
}

function main() {
  const { bundles, profile, agg } = buildReport();
  if (process.argv.includes('--json')) {
    process.stdout.write(JSON.stringify({ profile, itemCount: bundles.length, aggregate: agg }, null, 2) + '\n');
  } else {
    process.stdout.write(renderText({ agg }));
  }
}

if (require.main === module) main();

module.exports = { buildReport, renderText, loadBundles };
