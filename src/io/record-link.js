'use strict';

/**
 * 授权记录的链接规范化。
 *
 * 背景（真机缺陷）：REST 返回的 `self` 是 API 主机
 * `https://api.atlassian.com/ex/jira/<cloudId>/rest/api/3/issue/…`。
 * 早期实现拿它当基址拼 `/browse/KEY`，在真站点上点开是一段 JSON 404
 * （`permissionViolation=true&os_destination=/browse/MDEMO-2`）。
 *
 * 这里只做一件事：把落在 API 主机上的 browse 链接改回站点地址；
 * 站点地址未知时返回 null（界面降级成纯文本），绝不把点了必错的地址放进 href。
 * 非 API 主机的链接原样返回（safeUrl 已经挡掉 javascript:/data:）。
 */

const { safeUrl } = require('./safe');

const KEY_RE = /^[A-Za-z][A-Za-z0-9_]*-[0-9]+$/;
const API_HOST = /(^|\.)api\.atlassian\.com$/i;
const BROWSE_TAIL = /\/browse\/([A-Za-z][A-Za-z0-9_]*-[0-9]+)$/;

/**
 * @param {string} url 证据里的原始链接
 * @param {string|null} siteBase 站点基址（来自 view.getContext().siteUrl）
 * @returns {string|null} 可安全放进 href 的链接，或 null
 */
function canonicalRecordUrl(url, siteBase) {
  const href = safeUrl(url);
  if (!href) return null;
  let parsed;
  try {
    parsed = new URL(href);
  } catch {
    return null;
  }
  if (!API_HOST.test(parsed.hostname)) return href;

  // API 主机上除了 /browse/KEY 之外没有可读页面：别的路径一律不给链接。
  const hit = parsed.pathname.match(BROWSE_TAIL);
  if (!hit) return null;
  const key = hit[1];
  if (!KEY_RE.test(key)) return null;

  const base = typeof siteBase === 'string' ? siteBase.trim().replace(/\/+$/, '') : '';
  if (!/^https:\/\/[^\s/]+$/i.test(base)) return null;
  return `${base}/browse/${key}`;
}

module.exports = { canonicalRecordUrl, KEY_RE, API_HOST };