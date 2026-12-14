'use strict';

/**
 * 试点数据的纯逻辑：把 scorecard 变成可以贴进提交稿的中位数与差值。
 *
 * 为什么单独一层：这台引擎的立身之本是"结论可以被别人重算"。试点数字如果
 * 只存在于某个人的表格里、由某个人口述，它就只是轶事。这里把"多少人才够报数"
 * 写进代码（MIN_PARTICIPANTS / MIN_PER_CONDITION），样本不足时不是打印 0，
 * 而是明确说"还不能报"。
 *
 * 三个不变量：
 *   1. 不足样本 → `sufficient: false`，任何中位数都不给（null，不是 0）；
 *   2. 未填的格子不算 0 秒，直接缺席（否则"没人做"会被读成"一秒做完"）；
 *   3. 差值方向固定为 `mandate - baseline`，负数 = 更快/更准，读的人不用猜。
 */

const MIN_PARTICIPANTS = 3;
const MIN_PER_CONDITION = 3;

const NUMERIC = [
  'seconds_to_owner',
  'seconds_to_record',
  'seconds_to_validity',
  'seconds_to_all_four',
  'confidence_1_5',
];

const CORRECT = ['correct_owner', 'correct_record', 'correct_validity', 'correct_action'];

const LABELS = {
  seconds_to_owner: 'Who signs it',
  seconds_to_record: 'Where the record is',
  seconds_to_validity: 'Is it still valid',
  seconds_to_all_four: 'All four answers',
  confidence_1_5: 'Confidence (1-5)',
  correct_owner: 'Got the signer right',
  correct_record: 'Found the record',
  correct_validity: 'Judged validity right',
  correct_action: 'Chose the right action',
};

function parseCsv(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length);
  if (!lines.length) return { header: [], rows: [] };

  const split = (line) => {
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else if (ch === '"') {
          quoted = false;
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === ',') {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out.map((c) => c.trim());
  };

  const header = split(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const cells = split(line);
    const row = {};
    header.forEach((h, i) => {
      row[h] = cells[i] === undefined ? '' : cells[i];
    });
    return row;
  });
  return { header, rows };
}

function number(v) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function truthy(v) {
  const s = String(v === undefined || v === null ? '' : v).trim().toLowerCase();
  if (!s) return null;
  if (['1', 'y', 'yes', 'true', 't', 'ok', 'right', 'correct'].includes(s)) return true;
  if (['0', 'n', 'no', 'false', 'f', 'wrong', 'incorrect'].includes(s)) return false;
  return null;
}

function median(values) {
  const nums = values.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!nums.length) return null;
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
}

function rate(values) {
  const bools = values.filter((v) => v === true || v === false);
  if (!bools.length) return null;
  return bools.filter(Boolean).length / bools.length;
}

/**
 * 条件（baseline / mandate）分组汇总。participants 参与人数按 participant_id 去重，
 * 交叉顺序（order）保留原样 —— 顺序本身是方法的一部分，改它就不能和协议对账。
 */
function summarize(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const conditions = [...new Set(list.map((r) => String(r.condition || '').trim()).filter(Boolean))].sort();
  const byCondition = {};

  for (const condition of conditions) {
    const mine = list.filter((r) => String(r.condition || '').trim() === condition);
    const filled = mine.filter((r) => NUMERIC.some((k) => number(r[k]) !== null) || CORRECT.some((k) => truthy(r[k]) !== null));
    const entry = { condition, rows: mine.length, filled: filled.length, participants: new Set(), medians: {}, rates: {} };
    for (const r of mine) {
      const id = String(r.participant_id || '').trim();
      if (id) entry.participants.add(id);
    }
    for (const key of NUMERIC) entry.medians[key] = median(mine.map((r) => number(r[key])));
    for (const key of CORRECT) entry.rates[key] = rate(mine.map((r) => truthy(r[key])));
    entry.participants = entry.participants.size;
    byCondition[condition] = entry;
  }

  const participants = new Set(list.map((r) => String(r.participant_id || '').trim()).filter(Boolean)).size;
  const missing = [];
  for (const condition of conditions) {
    const e = byCondition[condition];
    if (e.filled < MIN_PER_CONDITION) {
      missing.push(`${condition}: ${e.filled}/${MIN_PER_CONDITION} filled sessions`);
    }
  }
  if (participants < MIN_PARTICIPANTS) {
    missing.push(`${participants}/${MIN_PARTICIPANTS} participants`);
  }

  const sufficient = conditions.length >= 2 && missing.length === 0;

  // 差值只在两边都有数时给，缺一边就是 null —— 不拿 0 顶上。
  const delta = {};
  const base = byCondition.baseline;
  const treat = byCondition.mandate;
  for (const key of [...NUMERIC, ...CORRECT]) {
    const a = base ? (NUMERIC.includes(key) ? base.medians[key] : base.rates[key]) : null;
    const b = treat ? (NUMERIC.includes(key) ? treat.medians[key] : treat.rates[key]) : null;
    delta[key] = a === null || b === null || a === undefined || b === undefined ? null : Number((b - a).toFixed(3));
  }

  return { participants, conditions, byCondition, sufficient, missing, delta };
}

function fmtSeconds(v) {
  if (v === null || v === undefined) return '—';
  if (v < 60) return `${v.toFixed(0)}s`;
  const m = Math.floor(v / 60);
  const s = Math.round(v - m * 60);
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}

function fmtRate(v) {
  if (v === null || v === undefined) return '—';
  return `${Math.round(v * 100)}%`;
}

function fmtDelta(key, v) {
  if (v === null || v === undefined) return '—';
  if (CORRECT.includes(key)) {
    const points = Math.round(v * 100);
    return `${points > 0 ? '+' : ''}${points} pts`;
  }
  if (v === 0) return '0s';
  const sign = v > 0 ? '+' : '−';
  return `${sign}${fmtSeconds(Math.abs(v))}`;
}

/** 提交稿可用的一张表：两个条件 × 九个指标，加一列差值。 */
function tableOf(summary) {
  const rows = [];
  for (const key of [...NUMERIC, ...CORRECT]) {
    const base = summary.byCondition.baseline;
    const treat = summary.byCondition.mandate;
    const pick = (e) => (e ? (NUMERIC.includes(key) ? fmtSeconds(e.medians[key]) : fmtRate(e.rates[key])) : '—');
    rows.push({
      metric: LABELS[key],
      baseline: pick(base),
      mandate: pick(treat),
      delta: fmtDelta(key, summary.delta[key]),
    });
  }
  return rows;
}

function markdown(summary) {
  const lines = [];
  lines.push('# Pilot: what five people did, timed');
  lines.push('');
  if (!summary.sufficient) {
    lines.push('**INCOMPLETE — do not quote a number yet.**');
    lines.push('');
    for (const m of summary.missing) lines.push(`- missing: ${m}`);
    lines.push('');
  }
  lines.push('| Question | Without Mandate | With Mandate | Difference |');
  lines.push('|---|---|---|---|');
  for (const row of tableOf(summary)) {
    lines.push(`| ${row.metric} | ${row.baseline} | ${row.mandate} | ${row.delta} |`);
  }
  lines.push('');
  lines.push(
    `Sessions: ${summary.byCondition.baseline ? summary.byCondition.baseline.filled : 0} baseline · ` +
      `${summary.byCondition.mandate ? summary.byCondition.mandate.filled : 0} with Mandate · ` +
      `${summary.participants} participants. Difference is \`mandate − baseline\`; negative seconds means faster.`,
  );
  return `${lines.join('\n')}\n`;
}

/** 一张 720×260 的分组柱图，两个指标：全部答对所需秒数、选对动作的比例。 */
function svg(summary) {
  const W = 720;
  const H = 260;
  const pad = { l: 56, r: 24, t: 34, b: 46 };
  const bars = [
    { key: 'seconds_to_all_four', label: 'Seconds to all four answers', inverted: true },
    { key: 'correct_action', label: 'Chose the right action (share)', inverted: false },
  ];
  const groups = bars.map((bar) => {
    const base = summary.byCondition.baseline;
    const treat = summary.byCondition.mandate;
    const val = (e) => (e ? (bar.inverted ? e.medians[bar.key] : e.rates[bar.key]) : null);
    return { ...bar, baseline: val(base), mandate: val(treat) };
  });
  const maxOf = (g) => Math.max(g.baseline || 0, g.mandate || 0, 1);
  const svgParts = [];
  svgParts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pilot comparison">`);
  svgParts.push(`<rect width="${W}" height="${H}" fill="#ffffff"/>`);
  svgParts.push(`<text x="${pad.l}" y="22" font-family="ui-sans-serif,system-ui,sans-serif" font-size="14" font-weight="600" fill="#111">Pilot: same questions, two ways</text>`);

  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const groupW = plotW / groups.length;
  groups.forEach((g, gi) => {
    const gx = pad.l + gi * groupW;
    const max = maxOf(g);
    const barW = Math.min(64, groupW / 4);
    const scale = (v) => (v === null || v === undefined ? 0 : (v / max) * plotH);
    const baseH = scale(g.baseline);
    const treatH = scale(g.mandate);
    const midX = gx + groupW / 2;
    const baseColor = '#b8b8b8';
    const treatColor = '#1f6feb';
    svgParts.push(
      `<rect x="${(midX - barW - 6).toFixed(1)}" y="${(pad.t + plotH - baseH).toFixed(1)}" width="${barW}" height="${baseH.toFixed(1)}" fill="${baseColor}"/>`,
    );
    svgParts.push(
      `<rect x="${(midX + 6).toFixed(1)}" y="${(pad.t + plotH - treatH).toFixed(1)}" width="${barW}" height="${treatH.toFixed(1)}" fill="${treatColor}"/>`,
    );
    const labelOf = (v) => (v === null || v === undefined ? 'no data' : g.inverted ? `${Math.round(v)}s` : `${Math.round(v * 100)}%`);
    svgParts.push(
      `<text x="${(midX - barW / 2 - 6).toFixed(1)}" y="${(pad.t + plotH - baseH - 6).toFixed(1)}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11" fill="#555">${labelOf(g.baseline)}</text>`,
    );
    svgParts.push(
      `<text x="${(midX + barW / 2 + 6).toFixed(1)}" y="${(pad.t + plotH - treatH - 6).toFixed(1)}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11" fill="#1f6feb">${labelOf(g.mandate)}</text>`,
    );
    svgParts.push(
      `<text x="${midX.toFixed(1)}" y="${(H - 26).toFixed(1)}" text-anchor="middle" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" fill="#333">${g.label}</text>`,
    );
  });
  svgParts.push(`<line x1="${pad.l}" y1="${pad.t + plotH}" x2="${W - pad.r}" y2="${pad.t + plotH}" stroke="#ddd"/>`);
  // 图例
  svgParts.push(`<rect x="${W - 176}" y="12" width="10" height="10" fill="#b8b8b8"/><text x="${W - 160}" y="21" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" fill="#333">baseline</text>`);
  svgParts.push(`<rect x="${W - 100}" y="12" width="10" height="10" fill="#1f6feb"/><text x="${W - 84}" y="21" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" fill="#333">Mandate</text>`);
  if (!summary.sufficient) {
    svgParts.push(
      `<text x="${W / 2}" y="${pad.t + plotH / 2}" text-anchor="middle" font-family="ui-sans-serif,system-ui,sans-serif" font-size="13" fill="#b42318">INCOMPLETE — not enough sessions to plot</text>`,
    );
  }
  svgParts.push('</svg>');
  return svgParts.join('\n');
}

module.exports = {
  MIN_PARTICIPANTS,
  MIN_PER_CONDITION,
  NUMERIC,
  CORRECT,
  LABELS,
  parseCsv,
  median,
  rate,
  summarize,
  tableOf,
  markdown,
  svg,
  fmtSeconds,
  fmtRate,
  fmtDelta,
};