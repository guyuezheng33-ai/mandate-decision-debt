'use strict';

/**
 * 跨站对照：同一引擎在两个真实站点上的输出，逐项从已归档 run 现算。
 *
 * 用途：证明「资料不足时拒绝判定」不是只在 fixture 上写死的口号。
 * 边界：KAFKA 是陌生公开站点、匿名只读，不是客户、不是 Impact 数据；
 *       MOBL 是 seeded demo tenant，也不是客户。两者都只证明行为，不证明采纳率。
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const RUNS = {
  mobl: path.join(ROOT, 'runs', 'real-audit-mobl-30.json'),
  kafka: path.join(ROOT, 'runs', 'real-audit-kafka-30.json'),
};

function readRun(name, file = RUNS[name]) {
  const run = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!run.site || !run.counts || !Array.isArray(run.rows)) {
    throw new Error(`${name}: not a completed audit run`);
  }
  return {
    name,
    site: run.site,
    anonymous: Boolean(run.anonymous),
    fetched: run.sample.fetched,
    rows: run.rows.length,
    counts: run.counts,
    note: run.note || null,
    generatedAt: run.generatedAt,
  };
}

function classify(run) {
  const c = run.counts;
  if (run.anonymous) {
    // 匿名站点不得出现"缺记录/过期"这类需要授权记录才能得出的结论。
    return {
      fabricatedFinding: Boolean(c.missing || c.stale),
      routes: { pickUp: 0, askFirst: 0, getOnRecord: 0, cannotSort: run.fetched },
    };
  }
  return {
    fabricatedFinding: false,
    routes: {
      pickUp: run.fetched - (c.missing || 0) - (c.stale || 0) - (c.unknown || 0),
      askFirst: c.stale || 0,
      getOnRecord: c.missing || 0,
      cannotSort: c.unknown || 0,
    },
  };
}

function main() {
  const mobl = readRun('mobl');
  const kafka = readRun('kafka');
  const mk = classify(mobl);
  const kk = classify(kafka);
  const honest = !mk.fabricatedFinding && !kk.fabricatedFinding
    && kafka.anonymous === true
    && /not a customer/i.test(kafka.note || '')
    && /not impact evidence/i.test(kafka.note || '');
  console.log(`same engine, two live sites (both seeded/public, neither is a customer)`);
  for (const [run, info] of [[mobl, mk], [kafka, kk]]) {
    const r = info.routes;
    console.log(`  ${run.name.padEnd(5)} ${run.site}`);
    console.log(`        ${run.fetched} items · ${run.anonymous ? 'anonymous' : 'authenticated run'}`);
    console.log(`        counts: ${JSON.stringify(run.counts)}`);
    console.log(`        routes: ${r.pickUp} pick up / ${r.askFirst} ask first / ${r.getOnRecord} get on record / ${r.cannotSort} cannot sort`);
  }
  console.log(`honesty: ${honest ? 'PASS' : 'FAIL'} (anonymous run fabricates no finding, carries both disclaimers)`);
  console.log('scope:  behavior evidence only; not customer evidence, not impact or accuracy data');
  if (!honest) process.exitCode = 1;
  return { mobl, kafka, mk, kk, honest };
}

if (require.main === module) main();

module.exports = { readRun, classify, RUNS };
