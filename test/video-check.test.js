'use strict';

/**
 * 成片终检的判定边界。
 *
 * 这三条对应三种真实事故：
 *   1. 导出时忘了勾音轨（画面完美，播放器默认静音，评委以为坏了）；
 *   2. 时间线拖到 5 分钟以上（提交页直接拒收）；
 *   3. 素材其实是 720p 放大到 1080（字在投影上看不清）。
 * ffmpeg 探测本身要靠二进制，这里只钉判定逻辑，保证"没声音就是 FAIL"不会被改成 warn。
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { judge, parseArgs, candidates } = require('../tools/video-check');

const OK = { duration: 150, videoCodec: 'h264', width: 1920, height: 1080, hasAudio: true };
const limits = { maxSeconds: 300, minWidth: 1280 };

test('video-check：合格的 2:30 成片四项全过', () => {
  const rows = judge(OK, limits);
  assert.equal(rows.length, 4);
  assert.ok(rows.every((r) => r.ok));
});

test('video-check：没有音轨一律 FAIL，不当警告', () => {
  const rows = judge({ ...OK, hasAudio: false }, limits);
  const audio = rows.find((r) => r.name === 'audio track');
  assert.equal(audio.ok, false);
  assert.ok(audio.detail.includes('MISSING'));
});

test('video-check：超时与低分辨率分别 FAIL，且 detail 里带实测值', () => {
  const rows = judge({ ...OK, duration: 361.4, width: 960, height: 540 }, limits);
  const dur = rows.find((r) => r.name === 'duration');
  const res = rows.find((r) => r.name === 'resolution');
  assert.equal(dur.ok, false);
  assert.ok(dur.detail.includes('361.4s'));
  assert.equal(res.ok, false);
  assert.ok(res.detail.includes('960px'));
});

test('video-check：读不出流时不会假装通过', () => {
  const rows = judge({ duration: null, videoCodec: null, width: null, height: null, hasAudio: false }, limits);
  assert.ok(rows.every((r) => !r.ok));
});

test('video-check：参数解析把文件与限制分开，未知参数不吞掉路径', () => {
  const a = parseArgs(['preview/video/x.mp4', '--max', '120', '--min-width', '720']);
  assert.equal(a.file, 'preview/video/x.mp4');
  assert.equal(a.maxSeconds, 120);
  assert.equal(a.minWidth, 720);
});

// 真实事故：这台机器上 ffmpeg 装着但不在 PATH（imageio-ffmpeg 随包），
// 于是 `npm run video:check` 连续几轮都以"没验证"收场——而"没验证"最容易被读成通过。
// 候选顺序钉住：显式参数 > 环境变量 > PATH > 随包二进制；找不到就 BLOCK，绝不静默放行。
test('video-check：候选顺序固定，显式路径不被 PATH 上的 ffmpeg 顶掉', () => {
  const list = candidates('D:/x/ffmpeg.exe', { FFMPEG: 'D:/y/ffmpeg.exe' }, 'C:/Users/u');
  assert.equal(list[0], 'D:/x/ffmpeg.exe');
  assert.equal(list[1], 'D:/y/ffmpeg.exe');
  assert.ok(list.includes('ffmpeg'));
  assert.equal(new Set(list).size, list.length, '候选不得重复');
});