# Mix the per-scene narration takes onto the v2 silent cut, using the offsets build-v2.py wrote.
import os, json, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SILENT = os.path.join(ROOT, 'handover-pack-80s-silent.mp4')
OUT = os.path.join(ROOT, 'handover-pack-80s.mp4')
TIM = os.path.join(ROOT, 'timing.json')
VO = os.path.join(ROOT, 'vo3')
FF = r'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\fa694f517e5995233c80a9a8db5212c2\python\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe'

t = json.load(open(TIM))
offs, vos = t['offsets'], t['vo']

cmd = [FF, '-y', '-i', SILENT]
for v in vos:
    cmd += ['-i', os.path.join(VO, v)]

parts, labels = [], []
for i, (v, o) in enumerate(zip(vos, offs), start=1):
    ms = int(round(o * 1000))
    parts.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=mono,adelay={ms}|{ms}[a{i}]')
    labels.append(f'[a{i}]')
flt = ';'.join(parts) + ';' + ''.join(labels) + f'amix=inputs={len(vos)}:duration=longest:normalize=0,volume=1.35,alimiter=limit=0.84:attack=5:release=80:level=false[aout]'
cmd += ['-filter_complex', flt, '-map', '0:v', '-map', '[aout]',
        '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '1',
        '-movflags', '+faststart', '-t', str(t['total']), OUT]

print(subprocess.run(cmd, capture_output=True, text=True).stderr[-1200:])
print('out', OUT, os.path.getsize(OUT))