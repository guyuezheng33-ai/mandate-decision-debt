#!/usr/bin/env node
'use strict';

/**
 * 接手包 CLI：不装 Forge、不连 Jira，也能把一份已保存的跑批变成三张纸。
 *
 *   node tools/pack.js                                   # 默认 runs/real-audit-mobl-30.json，英文
 *   node tools/pack.js runs/real-audit-mobl-30.json --zh # 中文
 *   node tools/pack.js <run.json> --out pack.md          # 写文件（默认打到 stdout）
 *
 * 这条路径的意义：评委不必有站点账号，也能拿到与本产品页上完全同源的那份包——
 * 同一份 compact 投影、同一个 packText、同一份 payload。
 */

const fs = require('node:fs');
const path = require('node:path');
const { compactProject } = require('../src/io/compact');
const { packText } = require('../src/engine/handover');

const ROOT = path.join(__dirname, '..');

function labelsFor(lang) {
  const copy = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'ui', 'src', 'copy.json'), 'utf8'));
  const t = copy[lang] || copy.en;
  const labels = t.pack || {};
  return {
    title: labels.exTitle,
    scope: labels.exScope,
    generated: labels.exGenerated,
    none: labels.exNone,
    age: labels.exAge,
    askList: labels.exAskList,
    signTitle: labels.exSignTitle,
    signNone: labels.exSignNone,
    sign: labels.exSign,
    relLabels: t.release,
    pick: labels.pick,
    ask: labels.ask,
    file: labels.file,
    unsorted: labels.unsorted,
  };
}

/** run 可以是整份审计产物，也可以只是 aggregate。 */
function buildPack(run, lang = 'en', maxItems = 50) {
  const agg = run && run.aggregate ? run.aggregate : run;
  const bundles = Array.isArray(agg && agg.bundles) ? agg.bundles : [];
  const view = compactProject(agg, { maxItems: Math.min(bundles.length || maxItems, maxItems) });
  // 投影里的行首标签是界面语言写死的；命令行换了语言时要跟着换，否则一份英文包里会掉出中文。
  const word = (lang === 'zh'
    ? { pick: '接着干', ask: '先问人', file: '先补纸', unsorted: '未分类' }
    : { pick: 'pick up', ask: 'ask first', file: 'get it on record', unsorted: 'unsorted' });
  for (const it of view.items || []) {
    const label = it.label || '';
    const foreign = lang === 'en' ? /[^\x00-\x7F]/.test(label) : !/[^\x00-\x7F]/.test(label);
    if (foreign) it.label = word[it.route || 'unsorted'];
  }
  return { view, text: packText(view, labelsFor(lang)) };
}

function main(argv) {
  const args = argv.slice(2);
  const lang = args.includes('--zh') ? 'zh' : 'en';
  const outAt = args.indexOf('--out');
  const outFile = outAt >= 0 ? args[outAt + 1] : null;
  const src = args.find((a, i) => !a.startsWith('--') && (outAt < 0 || i !== outAt + 1))
    || path.join(ROOT, 'runs', 'real-audit-mobl-30.json');

  const run = JSON.parse(fs.readFileSync(src, 'utf8'));
  const { view, text } = buildPack(run, lang);
  const head = `# source: ${path.relative(ROOT, src)} · ${view.pack.counts.pick}/${view.pack.counts.file}/${view.pack.counts.ask}/${view.pack.counts.unsorted}`;
  const body = `${text}\n`;
  if (outFile) {
    fs.writeFileSync(outFile, body);
    process.stdout.write(`${head}\nwritten: ${outFile} (${Buffer.byteLength(body)} bytes)\n`);
  } else {
    process.stdout.write(`${head}\n\n${body}`);
  }
}

if (require.main === module) main(process.argv);

module.exports = { buildPack };