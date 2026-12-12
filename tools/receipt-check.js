'use strict';

/**
 * 仓库里每一张收据都必须在离线状态下自证。
 * 这是 CI 的一步：收据文件被改坏、被手改数字、或引擎规则变了却没重新生成，
 * 都会在这里变红——而不是等到有人打开文件才发现。
 *
 *   node tools/receipt-check.js            # 校验 receipts/*.json
 *   node tools/receipt-check.js --dir x    # 校验指定目录
 */

const fs = require('node:fs');
const path = require('node:path');
const { verifyReceipt } = require('../src/engine/receipt');

function main(argv) {
  const i = argv.indexOf('--dir');
  const dir = i > -1 && argv[i + 1] ? path.resolve(argv[i + 1]) : path.join(__dirname, '..', 'receipts');
  if (!fs.existsSync(dir)) {
    process.stdout.write(`no receipts directory at ${dir} — nothing to check\n`);
    return 0;
  }
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  if (!files.length) {
    process.stdout.write(`no receipts in ${dir} — nothing to check\n`);
    return 0;
  }
  let bad = 0;
  for (const f of files) {
    let v;
    try {
      v = verifyReceipt(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
    } catch (e) {
      bad += 1;
      process.stdout.write(`FAIL  ${f}  读不出来：${e.message}\n`);
      continue;
    }
    const s = v.summary;
    if (!v.ok) bad += 1;
    process.stdout.write(
      `${v.ok ? 'PASS' : 'FAIL'}  ${f.padEnd(28)} ${String(s.projectKey ?? '?').padEnd(6)} ${String(s.grade ?? '?').padEnd(8)} debt ${String(s.debt ?? 'null').padEnd(4)} ${s.counted}/${s.items} scored · ${s.at ?? '?'} · ${v.id ?? '(no id)'}\n`,
    );
    for (const p of v.problems) process.stdout.write(`        bad  ${p}\n`);
  }
  process.stdout.write(`${bad === 0 ? 'receipts OK' : 'receipts BROKEN'}  ${files.length} file(s)\n`);
  return bad === 0 ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { main };