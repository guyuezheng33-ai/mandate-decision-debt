'use strict';

/**
 * 文档数字回填的**纯函数**部分（无 IO、无子进程），供 tools/sync-counts.js 与测试共用。
 *
 * 为什么单独拆出来：sync-counts.js 是脚本，读文件、跑 verify、写文件都在顶层，
 * 一旦被 require 就会拉起一次完整 verify。判定规则要能被"喂一段假 TAP"直接测，
 * 所以规则住在这里。
 *
 * 核心不变量：**判决词跟着数字走**。
 * 回填规则原本把 `(\d+)/(\d+)\s+PASS` 一律写成 `${passed}/${total} PASS`；
 * 一旦真有一条断言挂了，这句话会变成 `462/463 PASS`——数字真的，结论假的，
 * 而它恰好是评审一眼扫过的那句。所以 passed<total 时，任何被回填的判决词
 * 只能落在 FAIL / 有失败 上。
 */

function syncText(original, counts) {
  const { passed, total, suites = {}, suitesCount } = counts;
  const held = passed === total;
  const nSuites = suitesCount === undefined ? Object.keys(suites).length : suitesCount;
  let text = original;

  // 1) 逐组 n/n → 真实值（同一组可能在文档里出现多次）
  //    要求名字前面是空白或行首：否则 `entry 9/9` 会匹配进 `agent-entry 9/9` 里面，
  //    先把 agent-entry 改成 15/15，再被 entry 那条改回 9/9——两组互相覆盖，永远是错的。
  for (const [name, denom] of Object.entries(suites)) {
    const re = new RegExp(`(^|\\s)(${name}\\s+)(\\d+)/(\\d+)`, 'g');
    text = text.replace(re, (all, lead, pre) => `${lead}${pre}${denom}/${denom}`);
  }

  // 2) total N/N（含 `verify: N/N PASS` 这种简写）
  text = text.replace(/(verify:\s*)(\d+)\/(\d+)/g, (all, pre) => `${pre}${passed}/${total}`);
  text = text.replace(/total\s+(\d+)\/(\d+)(\s*=>\s*(PASS|FAIL))?/g, (all, a, b, tail) => {
    const verdict = tail ? `  => ${held ? 'PASS' : 'FAIL'}` : '';
    return `total ${passed}/${total}${verdict}`;
  });

  // 3) 中文版把套数写成「N 条断言 · M 套」，英文套数写 "suites"——只回填 "suites" 的那条规则
  //    漏掉了中文 README，于是同一份仓库里英文 62 suites、中文 56 套，两处都能被评委读到。
  text = text.replace(/(\d+)\s*条断言\s*·\s*(\d+)\s*套/g, () => `${total} 条断言 · ${nSuites} 套`);

  // 3b) 「N 条断言全过」：失败时必须改口，不许留着"全过"配一个新数字
  text = text.replace(/(\d+)\s+条断言全过/g, () => (
    held ? `${total} 条断言全过` : `${total} 条断言（${total - passed} 条失败）`
  ));

  // verify.js 简写：`277/277 PASS（33 suites）` 或 `277/277 PASS`
  text = text.replace(/(\d+)\/(\d+)\s+PASS（\s*\d+\s+suites\s*）/g,
    `${passed}/${total} ${held ? 'PASS' : 'FAIL'}（${nSuites} suites）`);
  text = text.replace(/(\d+)\/(\d+)\s+PASS/g, `${passed}/${total} ${held ? 'PASS' : 'FAIL'}`);

  // 4) 正文里的总数（offline 变体须先于裸 assertions 处理）
  //    裸「N 条」可能是样本/规则条数，不是断言数，不许回填；
  //    只有带 assertions / 条断言 / pass-fail / suites 字样的才是断言账。
  text = text.replace(/(\d+)\s+offline\s+assertions/gi, `${total} offline assertions`);
  text = text.replace(/(\d+)\s+assertions/g, `${total} assertions`);
  text = text.replace(/(\d+)\s+条断言/g, `${total} 条断言`);
  text = text.replace(/(\d+)\s+pass\s*\/\s*\d+\s+fail/g, `${passed} pass / ${total - passed} fail`);
  text = text.replace(/(\d+)\s+suites/g, `${nSuites} suites`);

  return { text, changed: text !== original };
}

module.exports = { syncText };