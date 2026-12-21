'use strict';

/** 成片换了必须改文档：评审包与分镜表的字节数必须与磁盘上的 MP4 一致。 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const bytes = fs.statSync(path.join(ROOT, 'preview', 'video', 'handover-pack-live-final.mp4')).size;
const withCommas = bytes.toLocaleString('en-US');
const megabytes = (bytes / 1_000_000).toFixed(1);

test('video-size：分镜表与评审包写的视频大小等于磁盘实际大小', () => {
  const cut = fs.readFileSync(path.join(ROOT, 'docs', 'VIDEO-CUT.md'), 'utf8');
  const packet = fs.readFileSync(path.join(ROOT, 'docs', 'JUDGE-PACKET.md'), 'utf8');
  assert.ok(cut.includes(`${withCommas} 字节`), `VIDEO-CUT.md 应写 ${withCommas} 字节`);
  assert.ok(packet.includes(`${megabytes} MB`), `JUDGE-PACKET.md 应写 ${megabytes} MB`);
});
