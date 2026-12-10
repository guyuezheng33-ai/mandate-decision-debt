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
const { snapshot, diff } = require('../src/engine/handover-history');

const ROOT = path.join(__dirname, '..');

function labelsFor(lang) {
  const copy = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'ui', 'src', 'copy.json'), 'utf8'));
  const t = copy[lang] || copy.en;
  const labels = t.pack || {};
  const base = {
    title: labels.exTitle,
    scope: labels.exScope,
    exScanCap: labels.exScanCap,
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
  // 差量那几行也走同一份 copy.json：命令行和界面不许各自发明措辞。
  for (const k of [
    'historyTitle',
    'historyFirst',
    'historyMoved',
    'historySame',
    'historyAdded',
    'historyGone',
    'historyMore',
    'historySince',
  ]) {
    base[k] = labels[k];
  }
  return base;
}

/** run 可以是整份审计产物，也可以只是 aggregate。 */
function buildPack(run, lang = 'en', maxItems = 50) {
  const agg = run && run.aggregate ? run.aggregate : run;
  const bundles = Array.isArray(agg && agg.bundles) ? agg.bundles : [];
  const view = compactProject(agg, { maxItems: Math.min(bundles.length || maxItems, maxItems) });
  // 投影里的行首标签是界面语言写死的；命令行换了语言时要跟着换，否则一份英文包里会掉出中文。
  const word = (lang === 'zh'
    ? { pick: '接着干', ask: '先问人', file: '待补记录', unsorted: '未分类' }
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
  // 带值的选项后面那一位不是"源文件"，别把它当成位置参数：
  // 否则 `--state x.json` 会让程序去读 x.json 当跑批数据。
  const valueAt = new Set();
  for (const opt of ['--out', '--state']) {
    const at = args.indexOf(opt);
    if (at >= 0) valueAt.add(at + 1);
  }
  const src = args.find((a, i) => !a.startsWith('--') && !valueAt.has(i))
    || path.join(ROOT, 'runs', 'real-audit-mobl-30.json');

  const run = JSON.parse(fs.readFileSync(src, 'utf8'));
  const built = buildPack(run, lang);
  const view = built.view;
  const withHistory = args.includes('--history');
  const stateAt = args.indexOf('--state');
  let stateNote = '';
  if (withHistory) {
    // 差量存在 out 旁边的 .state.json 里：只存 key→route，不存证据，也不进 git。
    const stateFile = stateAt >= 0
      ? args[stateAt + 1]
      : outFile
        ? `${outFile}.state.json`
        : path.join(ROOT, 'preview', 'pack-state.json');
    let prev = null;
    if (fs.existsSync(stateFile)) {
      try {
        prev = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      } catch {
        prev = null; // 坏掉的存档按"没有上一份"处理，不猜
      }
    }
    const next = snapshot(view);
    view.history = diff(prev, next);
    fs.mkdirSync(path.dirname(stateFile), { recursive: true });
    fs.writeFileSync(stateFile, `${JSON.stringify(next, null, 2)}\n`);
    stateNote = `state: ${path.relative(ROOT, stateFile)}${view.history.first ? ' (first pack)' : ''}`;
  }
  const text = withHistory ? packText(view, labelsFor(lang)) : built.text;
  const head = `# source: ${path.relative(ROOT, src)} · ${view.pack.counts.pick}/${view.pack.counts.file}/${view.pack.counts.ask}/${view.pack.counts.unsorted}`;
  const body = `${text}\n`;
  if (outFile) {
    fs.writeFileSync(outFile, body);
    process.stdout.write(`${head}\nwritten: ${outFile} (${Buffer.byteLength(body)} bytes)${stateNote ? `\n${stateNote}` : ''}\n`);
  } else {
    process.stdout.write(`${head}\n\n${body}${stateNote ? `${stateNote}\n` : ''}`);
  }
}

if (require.main === module) main(process.argv);

module.exports = { buildPack };