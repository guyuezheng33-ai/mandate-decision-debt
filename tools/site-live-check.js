'use strict';

/**
 * 线上站点与仓库是否是同一代。
 *
 * 为什么会需要这个：仓库里的 `site/index.html` 已经改到 470 / 62，但如果没 push，
 * 评委点开的是上一代（今天读到的是 463 / 61）。Devpost 正文、README、站点三处一旦
 * 不同步，评委随手一比对就看到矛盾——而所有离线闸门都是绿的，因为它们只读本地文件。
 *
 * 用法：
 *   node tools/site-live-check.js           # 比对线上 proofbar 与 docs/verification.md
 *   node tools/site-live-check.js --json    # 机器可读
 *
 * 注意：这是**手动**闸门，不进 CI。CI 不该因为网络或 Pages 缓存而红。
 */

const fs = require('node:fs');
const path = require('node:path');

const SITE = 'https://guyuezheng33-ai.github.io/mandate-decision-debt/';
const ROOT = path.resolve(__dirname, '..');
const JSON_OUT = process.argv.includes('--json');

function repoCounts() {
  const proof = fs.readFileSync(path.join(ROOT, 'docs', 'verification.md'), 'utf8');
  const m = proof.match(/(\d+)\s+assertions/i);
  if (!m) return null;
  const total = Number(m[1]);
  // 套数从 verify.js 的输出里数不准，改从 README 的 "N suites" 取——它由 sync-counts 维护
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const s = readme.match(/(\d+)\s+assertions across (\d+)\s+suites/i);
  return { total, suites: s ? Number(s[2]) : null };
}

async function liveCounts() {
  const res = await fetch(SITE, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const m = html.match(/(\d+)\s+assertions across\s+(\d+)\s+suites/i);
  if (!m) return { total: null, suites: null, html };
  return { total: Number(m[1]), suites: Number(m[2]) };
}

(async () => {
  let repo;
  try {
    repo = repoCounts();
  } catch (err) {
    console.log(`site-live  BLOCK  读不到仓库里的数字：${err.message}`);
    process.exit(2);
  }
  if (!repo || !repo.total) {
    console.log('site-live  BLOCK  docs/verification.md 里没有 "N assertions"');
    process.exit(2);
  }

  let live;
  try {
    live = await liveCounts();
  } catch (err) {
    console.log(`site-live  BLOCK  打不开 ${SITE}：${err.message}`);
    process.exit(2);
  }

  if (!live.total) {
    console.log(`site-live  BLOCK  线上页面里找不到 proofbar（是不是改了版式？）`);
    process.exit(2);
  }

  const same = live.total === repo.total && (repo.suites == null || live.suites === repo.suites);
  if (JSON_OUT) {
    console.log(JSON.stringify({ site: SITE, live, repo, same }, null, 2));
  } else {
    console.log(`site-live  ${same ? 'SAME' : 'DRIFT'}  线上 ${live.total} / ${live.suites} 套 · 仓库 ${repo.total} / ${repo.suites ?? '?'} 套`);
    if (!same) {
      console.log('  评委点开的是线上那一代。若仓库已改而线上未变，缺的动作是 push（owner），不是改文件。');
      console.log('  改数字不会让线上变——`git push` 之后 GitHub Pages 才会重建。');
    }
  }
  process.exit(same ? 0 : 1);
})();