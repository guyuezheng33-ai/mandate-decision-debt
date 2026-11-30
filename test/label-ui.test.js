'use strict';
// T1 · seed 标注台。合成 fixture 仅自测管道，不构成真实测评标签。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  analyze, applyAnswer, validateAnswer, buildReport, LABELS, COLS,
} = require('../tools/label-ui/label');
const { parseCsv } = require('../tools/seed-bundles');

const FIXTURE_SEED = path.join(__dirname, 'fixtures', 'inbox', 'seed-21.csv');

function rows() {
  return parseCsv(fs.readFileSync(FIXTURE_SEED, 'utf8'));
}

test('analyze：六条判据齐全，候选分歧标签排除引擎已命中的判据', () => {
  const row = rows()[0];
  const v = analyze(row);
  assert.equal(v.criteria.length, 6);
  assert.ok(['hit', 'clear', 'unknown'].includes(v.criteria[0].state));
  if (v.engineLabel) assert.ok(!v.candidates.includes(v.engineLabel));
  assert.ok(v.rationale && v.rationale.length > 0);
});

test('analyze：同一行跑两次，视图逐字段一致（确定性）', () => {
  const row = rows()[1];
  assert.deepEqual(analyze(row), analyze(row));
});

test('applyAnswer：只覆盖 human_label / human_note，其余字段逐字保留', () => {
  const row = rows()[2];
  const out = applyAnswer(row, { label: '依据冲突', note: '两份依据各说各话' });
  for (const col of COLS) {
    if (col === 'human_label' || col === 'human_note') continue;
    assert.equal(out[col], row[col], `字段 ${col} 被改写`);
  }
  assert.equal(out.human_label, '依据冲突');
  assert.equal(out.human_note, '两份依据各说各话');
});

test('validateAnswer：1 采纳引擎标签；3 留空；非法分歧标签抛错；不预填默认值', () => {
  assert.deepEqual(validateAnswer({ choice: 1 }, '依据过时'), { label: '依据过时', note: '' });
  assert.deepEqual(validateAnswer({ choice: 1 }, ''), { label: '', note: '' });
  assert.deepEqual(validateAnswer({ choice: 3, note: '看不到页面' }), { label: '', note: '看不到页面' });
  assert.throws(() => validateAnswer({ choice: 2, label: '乱讲' }, ''), /分歧标签/);
  assert.throws(() => validateAnswer({ choice: 9 }, ''), /choice/);
});

test('buildReport：一致 / 分歧 / 留空计数与平均耗时', () => {
  const analysisByKey = new Map([
    ['A', { engineLabel: '依据过时' }],
    ['B', { engineLabel: '无依据' }],
    ['C', { engineLabel: '' }],
  ]);
  const records = [
    { issue_key: 'A', human_label: '依据过时', human_note: '' },
    { issue_key: 'B', human_label: '目标漂移', human_note: '' },
    { issue_key: 'C', human_label: '', human_note: '' },
  ];
  const report = buildReport(records, analysisByKey, [1200, 1800, 900]);
  assert.equal(report.total, 3);
  assert.equal(report.answered, 2);
  assert.equal(report.agree, 1);
  assert.equal(report.disagree, 1);
  assert.equal(report.blank, 1);
  assert.ok(report.avgSeconds > 0);
});

test('端到端：21 条 fixture 跑完，labels.json 同 schema 且只动标签两列', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'label-ui-'));
  const answers = {};
  for (const row of rows()) answers[row.issue_key] = { choice: 3, note: 'fixture 自测留空' };
  const { execFileSync } = require('node:child_process');
  execFileSync(process.execPath, [
    path.join(__dirname, '..', 'tools', 'label-ui', 'label.js'),
    '--seed', FIXTURE_SEED, '--out', dir, '--answers', JSON.stringify(answers),
  ], { stdio: 'pipe' });

  const labels = JSON.parse(fs.readFileSync(path.join(dir, 'labels.json'), 'utf8'));
  assert.equal(labels.length, 21);
  const source = Object.fromEntries(rows().map((r) => [r.issue_key, r]));
  for (const rec of labels) {
    const src = source[rec.issue_key];
    assert.ok(src, `多余记录 ${rec.issue_key}`);
    for (const col of COLS) {
      if (col === 'human_label' || col === 'human_note') continue;
      assert.equal(rec[col], src[col], `${rec.issue_key}.${col} 被改写`);
    }
    assert.equal(rec.human_label, '');
  }
  const csv = fs.readFileSync(path.join(dir, 'labels.csv'), 'utf8');
  assert.equal(csv.split(/\r?\n/)[0], COLS.join(','));
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  assert.equal(report.total, 21);
  assert.equal(report.blank, 21);
});

test('续填：已有记录原样保留，不被重新提问覆盖', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'label-ui-resume-'));
  const first = {};
  for (const row of rows()) first[row.issue_key] = { choice: 3, note: '首轮' };
  const labelJs = path.join(__dirname, '..', 'tools', 'label-ui', 'label.js');
  const { execFileSync } = require('node:child_process');
  execFileSync(process.execPath, [labelJs, '--seed', FIXTURE_SEED, '--out', dir, '--answers', JSON.stringify(first)], { stdio: 'pipe' });
  // 第二轮：答案全部改成 choice 2；已存在的记录必须保留首轮的留空答案。
  const second = {};
  for (const row of rows()) second[row.issue_key] = { choice: 2, label: LABELS[0], note: '二轮不应生效' };
  execFileSync(process.execPath, [labelJs, '--seed', FIXTURE_SEED, '--out', dir, '--answers', JSON.stringify(second)], { stdio: 'pipe' });
  const labels = JSON.parse(fs.readFileSync(path.join(dir, 'labels.json'), 'utf8'));
  for (const rec of labels) {
    assert.equal(rec.human_label, '');
    assert.equal(rec.human_note, '首轮');
  }
});
