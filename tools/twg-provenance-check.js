'use strict';
/**
 * B4 · TWG live provenance 校验。
 *
 * 状态口径：
 * - INCOMPLETE：`runs/live-provenance-mobl57-twg.json` 尚未创建（按设计不预造）。exit 0，不是硬违规。
 * - PASS：载荷来自 TWG 端口、结构完整、与 live 收据口径一致。
 * - FAIL：把 REST/fixture 载荷改标 `twg`、issueKey 不对、判据行数不对等硬违规。exit 1。
 *
 * 用法：node tools/twg-provenance-check.js  （TWG_FILE 可覆盖载荷路径）
 */
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_FILE = path.join(__dirname, '..', 'runs', 'live-provenance-mobl57-twg.json');
const EXPECTED_ISSUE = 'MOBL-57';

function validateTwgProvenance(obj, expectedIssue = EXPECTED_ISSUE) {
  const problems = [];
  if (!obj || typeof obj !== 'object') return { status: 'FAIL', problems: ['载荷为空或不是 JSON 对象'] };
  if (obj.issueKey !== expectedIssue) problems.push(`issueKey=${obj.issueKey} 不是 ${expectedIssue}`);
  if (obj.source !== 'twg') problems.push(`source=${obj.source} 不是 twg（禁止把 REST/fixture 载荷改标 twg）`);
  if (!obj.authority || !obj.authority.verdict) problems.push('缺 authority.verdict');
  if (!Array.isArray(obj.criteria) || obj.criteria.length !== 6) problems.push('criteria 必须恰好 6 行判据');
  if (problems.length) return { status: 'FAIL', problems };
  return {
    status: 'PASS',
    issueKey: obj.issueKey,
    verdict: obj.authority.verdict,
    source: obj.source,
    coverage: obj.coverage || null,
  };
}

function main() {
  const file = process.env.TWG_FILE || DEFAULT_FILE;
  if (!fs.existsSync(file)) {
    console.log('INCOMPLETE  twg  TWG live 抓包未完成（B4，owner Forge 运行时）；当前 REST 降级证据见 runs/live-provenance-mobl57.json。未预造 twg 载荷。');
    process.exit(0);
  }
  let obj;
  try {
    obj = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.log(`FAIL  twg  载荷不是合法 JSON：${e.message}`);
    process.exit(1);
  }
  const r = validateTwgProvenance(obj);
  if (r.status === 'PASS') {
    console.log(`PASS  twg  ${r.issueKey} · verdict=${r.verdict} · source=${r.source}`);
    process.exit(0);
  }
  console.log(`FAIL  twg  ${r.problems.join(' · ')}`);
  process.exit(1);
}

if (require.main === module) main();
module.exports = { validateTwgProvenance };
