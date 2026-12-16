'use strict';

/**
 * 成片终检：一个命令回答"这条 mp4 能不能拿去提交"。
 *
 *   node tools/video-check.js preview/video/handover-pack-80s.mp4
 *   node tools/video-check.js <file> --max 300 --min-width 1280
 *
 * 为什么要有这个：提交规则里有四条硬约束（5 分钟以内、有声音、首屏能被看懂、
 * 不能超出参赛期才建的应用），而人工用播放器看一眼很容易漏掉"没有音轨"或
 * "其实是 720p 缩放上去的"。这里读的是容器里的真实参数，不是文件名。
 *
 * 只用 ffmpeg 的 stderr（没有 ffprobe 的环境也能跑）。找不到 ffmpeg 时退出码 2，
 * 明说"没验证"，绝不假装通过。
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const DEFAULTS = { maxSeconds: 300, minWidth: 1280, minAudio: true };

function parseArgs(argv) {
  const args = { file: '', maxSeconds: DEFAULTS.maxSeconds, minWidth: DEFAULTS.minWidth };
  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--max') {
      args.maxSeconds = Number(argv[i + 1]);
      i += 1;
    } else if (a === '--min-width') {
      args.minWidth = Number(argv[i + 1]);
      i += 1;
    } else if (a === '--ffmpeg') {
      args.ffmpeg = argv[i + 1];
      i += 1;
    } else {
      rest.push(a);
    }
  }
  args.file = rest[0] || '';
  return args;
}

// 这台机器上 ffmpeg 常常"装着但不在 PATH"（Python 的 imageio-ffmpeg 包自带一份
// ffmpeg-win-x86_64-*.exe）。终检因此三次在不同的机器上都以「没验证」收场，
// 而「没验证」被当成通过是最坏的一种绿。这里把已知的随包路径也当成候选，
// 仍然只认真正能跑起来的二进制（-version 退出码 0），找不到就 BLOCK。
const BUNDLED_GLOBS = [
  'AppData/Local/Doubao/User Data/sandbox_runtime/bases/*/python/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg*.exe',
  'AppData/Local/Programs/Python/*/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg*.exe',
  '.imageio/ffmpeg/*.exe',
  'AppData/Roaming/Python/*/site-packages/imageio_ffmpeg/binaries/ffmpeg*.exe',
];

function bundledCandidates(home) {
  const out = [];
  if (!home) return out;
  const globSync = typeof fs.globSync === 'function' ? fs.globSync : null;
  if (!globSync) return out;
  for (const rel of BUNDLED_GLOBS) {
    try {
      for (const hit of globSync(path.join(home, rel))) out.push(hit);
    } catch {
      // 目录不存在 / 无权限都只是"这条候选没有"，不影响其它候选。
    }
  }
  return out;
}

function candidates(explicit, env = process.env, home = env.USERPROFILE || env.HOME) {
  const list = [];
  if (explicit) list.push(explicit);
  if (env.FFMPEG) list.push(env.FFMPEG);
  list.push('ffmpeg');
  list.push(...bundledCandidates(home));
  return [...new Set(list)];
}

function findFfmpeg(explicit, env = process.env, home = env.USERPROFILE || env.HOME) {
  for (const candidate of candidates(explicit, env, home)) {
    if (candidate === 'ffmpeg') {
      const probe = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
      if (!probe.error && probe.status === 0) return 'ffmpeg';
      continue;
    }
    if (!fs.existsSync(candidate)) continue;
    const probe = spawnSync(candidate, ['-version'], { encoding: 'utf8' });
    if (!probe.error && probe.status === 0) return candidate;
  }
  return null;
}

function probe(ffmpeg, file) {
  // -i 不带输出：ffmpeg 会以退出码 1 打印流信息，这是预期行为，不是失败。
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const text = `${r.stderr || ''}${r.stdout || ''}`;
  const duration = (() => {
    const m = text.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (!m) return null;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  })();
  const video = text.match(/Stream #\d+:\d+.*?: Video: ([^,]+),.*?(\d{2,5})x(\d{2,5})/);
  const hasAudio = /Stream #\d+:\d+.*?: Audio: /.test(text);
  return {
    duration,
    videoCodec: video ? video[1].trim() : null,
    width: video ? Number(video[2]) : null,
    height: video ? Number(video[3]) : null,
    hasAudio,
  };
}

function judge(info, limits) {
  const rows = [];
  const push = (name, ok, detail) => rows.push({ name, ok, detail });
  push('has stream', info.duration !== null && info.width !== null, info.videoCodec ? `${info.videoCodec} ${info.width}×${info.height}` : 'no readable video stream');
  push('duration', info.duration !== null && info.duration <= limits.maxSeconds, info.duration === null ? 'unknown' : `${info.duration.toFixed(1)}s / max ${limits.maxSeconds}s`);
  push('resolution', info.width !== null && info.width >= limits.minWidth, info.width === null ? 'unknown' : `${info.width}px / min ${limits.minWidth}px`);
  push('audio track', info.hasAudio, info.hasAudio ? 'present' : 'MISSING — silent submissions read as unfinished');
  return rows;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.file) {
    console.error('usage: node tools/video-check.js <file.mp4> [--max 300] [--min-width 1280] [--ffmpeg <path>]');
    process.exit(2);
  }
  const file = path.resolve(args.file);
  if (!fs.existsSync(file)) {
    console.error(`video-check: not found ${file}`);
    process.exit(2);
  }
  const ffmpeg = findFfmpeg(args.ffmpeg);
  if (!ffmpeg) {
    console.error('video-check  BLOCK  no ffmpeg — the container was not verified');
    console.error('  候选：--ffmpeg <path> / FFMPEG=<path> / PATH 上的 ffmpeg / imageio-ffmpeg 随包二进制');
    console.error(`  这条 mp4 仍然只是"文件名和大小"，不是可提交的证据：${path.basename(file)} (${fs.statSync(file).size} B)`);
    process.exit(2);
  }
  const info = probe(ffmpeg, file);
  const rows = judge(info, { maxSeconds: args.maxSeconds, minWidth: args.minWidth });
  const bytes = fs.statSync(file).size;
  const failed = rows.filter((r) => !r.ok);

  console.log(`video-check: ${path.basename(file)} · ${(bytes / 1048576).toFixed(2)} MB`);
  for (const r of rows) console.log(`  ${r.ok ? 'ok  ' : 'FAIL'}  ${r.name.padEnd(12)} ${r.detail}`);
  if (failed.length) {
    console.log(`video-check  ${failed.length} problem(s)`);
    process.exit(1);
  }
  console.log('video-check  READY');
}

if (require.main === module) main();

module.exports = { parseArgs, probe, judge, candidates, findFfmpeg };