'use strict';

/**
 * 稿件对账工具本身要能被检验：它说"对得上"，是因为真的对上了。
 *
 * 两个方向都要测：
 *   - 一个写着旧版本号 + 旧断言数的文件，必须被判 STALE（否则工具是橡皮图章）；
 *   - 一个当前数字的文件，必须通过（否则它会天天误报，最后没人看）。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { productionVersion, assertionCount } = require('../tools/devpost-claims');

const ROOT = path.join(__dirname, '..');
const TOOL = path.join(ROOT, 'tools', 'devpost-claims.js');

function run(file) {
  try {
    const out = execFileSync(process.execPath, [TOOL, '--file', file], { cwd: ROOT, encoding: 'utf8' });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status, out: String(e.stdout || '') + String(e.stderr || '') };
  }
}

test('the source of truth is readable', () => {
  assert.match(productionVersion() || '', /^\d+\.\d+\.\d+$/, 'STATUS.md 里找不到 "production **X.Y.Z**"');
  assert.ok(assertionCount() > 300, `verification.md 里的断言数看起来不对：${assertionCount()}`);
});

test('a file quoting yesterday’s numbers is caught', () => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'devpost-')), 'stale.md');
  fs.writeFileSync(tmp, 'A Forge app in production (6.28.0). node verify.js runs 391 assertions across 52 suites.\n');
  const r = run(tmp);
  assert.equal(r.code, 1, '旧数字没有被判 STALE：' + r.out);
  assert.match(r.out, /6\.28\.0/);
  assert.match(r.out, /391 assertions/);
});

test('a file quoting today’s numbers passes', () => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'devpost-')));
  const file = path.join(tmp, 'ok.md');
  const suites = fs.readdirSync(path.join(ROOT, 'test')).filter((f) => f.endsWith('.test.js')).length;
  fs.writeFileSync(
    file,
    `A Forge app in production (${productionVersion()}). node verify.js runs ${assertionCount()} assertions across ${suites} suites.\n`,
  );
  const r = run(file);
  assert.equal(r.code, 0, '当前数字被判 STALE：' + r.out);
  assert.match(r.out, /all numbers agree/);
});

test('the review version is allowed to differ, but only where it says so', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devpost-'));
  const ok = path.join(dir, 'review.md');
  fs.writeFileSync(
    ok,
    `Marketplace listing in review: 6.14.0 is the build under review (ticket ECOHELP-192128).\nProduction is ${productionVersion()}.\n`,
  );
  assert.equal(run(ok).code, 0, '送审版本被误判');

  const bad = path.join(dir, 'prod.md');
  fs.writeFileSync(bad, 'Marketplace listing in review. The current production build (6.25.0) is fine.\n');
  assert.equal(run(bad).code, 1, '同一行里写着 production build 的旧版本被放过了');
});