'use strict';

/**
 * P0-1 · 授权记录链接必须落在站点域名上。
 *
 * 真机缺陷：面板里 `RECORDED IN` 点开是
 *   https://api.atlassian.com/ex/jira/<cloudId>/browse/MDEMO-2
 * → `{"status":404,"error":"Not Found","path":"/login.jsp"}`。
 *
 * 下面每条都是能被程序拒绝的反例：
 *   - 任何 api 主机 + /browse/KEY 的链接没被改写 → FAIL
 *   - 站点地址未知却仍吐出 api 主机链接（点了必 404）→ FAIL
 *   - javascript:/data: 进了 href → FAIL
 *   - 正常 wiki 链接被误改 → FAIL
 *   - 非法 key 被拼成链接 → FAIL
 *   - shapeDecisionIssue 在拿不到 siteUrl 时又回流到 raw.self → FAIL
 */

const test = require('node:test');
const assert = require('node:assert');

const { canonicalRecordUrl } = require('../src/io/record-link');
const { safeUrl } = require('../src/io/safe');
const { shapeDecisionIssue } = require('../src/ports/jira.client');
const { adfFromText } = require('../src/io/adf');

const SITE = 'https://one-atlas-ngpq.atlassian.net';
const API_BROWSE = 'https://api.atlassian.com/ex/jira/a66d3a97-816d-4eae-9ded-0b7751b040aa/browse/MDEMO-2';

test('api 主机 + /browse/KEY → 改写成 siteBase/browse/KEY', () => {
  assert.equal(canonicalRecordUrl(API_BROWSE, SITE), `${SITE}/browse/MDEMO-2`);
  // 带尾斜杠的站点基址也不许多一个斜杠
  assert.equal(canonicalRecordUrl(API_BROWSE, `${SITE}/`), `${SITE}/browse/MDEMO-2`);
});

test('站点地址未知 → 不给 api 主机链接（宁可无链接，也不给点了必 404 的地址）', () => {
  assert.equal(canonicalRecordUrl(API_BROWSE, null), null);
  assert.equal(canonicalRecordUrl(API_BROWSE, ''), null);
  assert.equal(canonicalRecordUrl(API_BROWSE, 'javascript:alert(1)'), null);
  // api 主机上不是 /browse/KEY 的路径同样不给
  assert.equal(canonicalRecordUrl('https://api.atlassian.com/ex/jira/abc/rest/api/3/issue/1', SITE), null);
});

test('javascript:/data: 一律 null（safeUrl 白名单之外）', () => {
  assert.equal(safeUrl('javascript:alert(1)'), null);
  assert.equal(safeUrl('data:text/html;base64,PHNjcmlwdD4='), null);
  const base = 'javascript:alert(1)';
  assert.equal(canonicalRecordUrl(base, SITE), null);
  assert.equal(canonicalRecordUrl('data:text/html,<script>', SITE), null);
});

test('正常 wiki / 站点链接不被误改', () => {
  const wiki = `${SITE}/wiki/spaces/MD/pages/3112996/Product+requirements`;
  assert.equal(canonicalRecordUrl(wiki, SITE), wiki);
  const browse = `${SITE}/browse/MDEMO-2`;
  assert.equal(canonicalRecordUrl(browse, SITE), browse);
  // 站点地址缺失时，非 api 主机的链接照样可用（不需要改写）
  assert.equal(canonicalRecordUrl(wiki, null), wiki);
});

test('非法 key 不拼链接', () => {
  assert.equal(canonicalRecordUrl('https://api.atlassian.com/ex/jira/abc/browse/not-a-key', SITE), null);
  assert.equal(canonicalRecordUrl('https://api.atlassian.com/ex/jira/abc/browse/', SITE), null);
});

/** 一条最小的 MANDATE 授权记录（与真站点同形：self 在 api 主机上）。 */
function rawRecord(self, key = 'MDEMO-2') {
  return {
    key,
    self,
    fields: {
      summary: 'Product requirements — approval record',
      updated: '2026-11-23T17:16:22.000+0000',
      assignee: { accountId: 'acc-1', displayName: 'Alana Grant' },
      description: adfFromText('MANDATE\napproved: 2022-03-26\nowner: Alana Grant'),
    },
  };
}

const API_SELF = 'https://api.atlassian.com/ex/jira/a66d3a97-816d-4eae-9ded-0b7751b040aa/rest/api/3/issue/66401';

test('shapeDecisionIssue：给了 siteUrl 就拼站点地址', () => {
  const shaped = shapeDecisionIssue(rawRecord(API_SELF), SITE);
  assert.ok(shaped, 'MANDATE 记录必须被识别');
  assert.equal(shaped.url, `${SITE}/browse/MDEMO-2`);
});

test('shapeDecisionIssue：没有 siteUrl 时不得回流到 raw.self 的 API 主机', () => {
  const shaped = shapeDecisionIssue(rawRecord(API_SELF));
  assert.ok(shaped, '识别逻辑不受链接影响');
  assert.equal(shaped.url, null);
  assert.ok(!/api\.atlassian\.com/.test(String(shaped.url || '')), 'url 不许指向 API 主机');
  // 站点地址来自 example.atlassian.net 的 self 也一样：self 不再当基址
  const legacy = shapeDecisionIssue(rawRecord('https://example.atlassian.net/rest/api/3/issue/66401'));
  assert.equal(legacy.url, null);
});

test('shapeDecisionIssue：非法 key 不拼链接', () => {
  const shaped = shapeDecisionIssue(rawRecord(API_SELF, 'bad key/../x'), SITE);
  if (shaped) assert.equal(shaped.url, null);
});