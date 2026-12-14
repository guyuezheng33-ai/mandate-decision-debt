# v3 cut (2026-12-14): same 67s timeline, same VO takes, new frames.
# Why: the shipped film was cut from the 6.25 build and had no verdict band, while the app a
# judge installs from the signed link is 6.35 and leads with "CAN WE SHIP? NO CALL 4/8 scored".
# Every frame below is a crop of the 12-13 real capture site/assets/jira-page.png (980x785),
# made by crop-1214.py, so picture and installed build finally show the same screen.
import os, sys, json, wave, subprocess, textwrap
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B

W, H, FPS = B.W, B.H, B.FPS
ROOT = os.path.dirname(os.path.abspath(__file__))
PREV = os.path.dirname(ROOT)
LIVE = os.path.join(PREV, 'jira-live')
VO = os.path.join(ROOT, 'vo3')
OUT = os.path.join(ROOT, 'handover-pack-80s-silent.mp4')
TIMING = os.path.join(ROOT, 'timing.json')
FF = os.environ.get('FFMPEG') or 'ffmpeg'  # set FFMPEG to a full path if ffmpeg is not on PATH

CARD_W = 1460
TOP_Y = 92
BG = B.bg_dark()
CARD_W_X = (W - CARD_W) // 2


def wav_dur(p):
    with wave.open(p, 'rb') as f:
        return f.getnframes() / float(f.getframerate())


def shot(name):
    return Image.open(name).convert('RGB')


def fit(img, max_w, max_h):
    r = min(max_w / img.width, max_h / img.height)
    return img.resize((int(img.width * r), int(img.height * r)), Image.LANCZOS)


def motion(img, t, dur, amount=0.05, anchor=0.4):
    k = B.ease(t / dur) * amount
    w, h = int(img.width * (1 - k)), int(img.height * (1 - k))
    x = (img.width - w) // 2
    y = int((img.height - h) * anchor)
    return img.crop((x, y, x + w, y + h)).resize(img.size, Image.LANCZOS)


def place(base, img, tag=None, right=None):
    x = (W - img.width) // 2
    y = TOP_Y + max(0, (H - 128 - TOP_Y - 24 - img.height) // 2)
    B.shadow_card(base, img, (x, y), radius=12, border=(52, 60, 72), shadow=0.5)
    d = ImageDraw.Draw(base)
    ty = y - 38
    if tag:
        B.text(d, (x, ty), tag.upper(), B.font('sansb', 20), (120, 132, 148), tracking=1.6)
    if right:
        B.text(d, (x + img.width, ty), right, B.font('sans', 20), (96, 108, 124), anchor='ra')
    return base


# 一张真图，四个镜头：全页 / 八行 / 页脚 / 细节，全部同一张实拍裁出来
src_page = shot(os.path.join(LIVE, 'app-page-1214.png'))
src_rows = shot(os.path.join(LIVE, 'app-rows-1214.png'))
src_footer = shot(os.path.join(LIVE, 'app-bottom-1214.png'))
page = fit(src_page, CARD_W, H - 128 - TOP_Y - 60)
rows = fit(src_rows, 1420, H - 128 - TOP_Y - 60)
footer = fit(src_footer, 1500, 430)

panel3 = fit(shot(os.path.join(PREV, 'shot-kan3.png')).crop((0, 16, 1376, 1010)), 900, 860)
doc = fit(shot(os.path.join(PREV, 'shot-doc.png')).crop((0, 0, 1960, 1400)), 1240, 860)
btns = fit(shot(os.path.join(LIVE, 'app-buttons-1214.png')), 1140, 300)
doc_tail = fit(shot(os.path.join(PREV, 'doc-tail.png')), 1400, 620)
# 同一份导出件的头部：真下载下来的 handover-mobl.md，第一屏就写着 "This page shows 8 of 8 items"
doc_head = fit(shot(os.path.join(PREV, 'shot-doc.png')).crop((0, 0, 1960, 700)), 1400, 560)
kafka = fit(shot(os.path.join(PREV, 'shot-kafka.png')).crop((0, 0, 1456, 997)), 1080, 860)


def cap_band(im, caption):
    """字幕就是旁白原句：30px、每行 52 字符、最多三行，宁可三行也不删词。"""
    band_h = 152
    ov = Image.new('RGBA', (W, band_h), (7, 9, 12, 205))
    im.alpha_composite(ov, (0, H - band_h))
    d = ImageDraw.Draw(im)
    lines = textwrap.wrap(caption, 52)[:3]
    f = B.font('sans', 30)
    lh = 30 * 1.34
    y = H - band_h + (band_h - lh * len(lines)) / 2
    for ln in lines:
        B.text(d, (W / 2, y), ln, f, (255, 255, 255), anchor='ma')
        y += lh
    return im


def scene(img, caption, tag, right=None, amount=0.0, anchor=0.4):
    # 不做逐帧裁切缩放：整数裁切会让文字与表格线每秒抖一次。
    # 画面在整段内保持静止，只用镜头之间的溶解交代切换。
    def f(t, dur):
        base = BG.copy().convert('RGBA')
        place(base, img, tag, right)
        base = cap_band(base, caption)
        return base.convert('RGB')
    return f


def s_doc(t, dur):
    """先给导出件第一屏（8 of 8、放行单 3/9），再落到谁签的字。硬切，不做叠化：
    两张是同一个文件的两屏，尺寸不同，叠化会糊成重影。"""
    cap = "If a delivery lead has to answer who signed off on this, this page is the answer."
    base = BG.copy().convert('RGBA')
    if t < 2.4:
        place(base, doc_head, "handover-mobl.md \u00b7 the file that just downloaded", "8 of 8 items")
    else:
        place(base, doc_tail, "handover-mobl.md \u00b7 the file, after copy", "who to ask")
    base = cap_band(base, cap)
    return base.convert('RGB')


def s_tail(t, dur):
    base = BG.copy().convert('RGBA')
    d = ImageDraw.Draw(base)
    k = B.ease(t / 1.2)
    y = int(H * 0.26 + (1 - k) * 20)
    B.text(d, (W / 2, y), "MANDATE", B.font('sansb', 92), (255, 255, 255), tracking=8, anchor='ma')
    B.text(d, (W / 2, y + 116), "Handover Pack for Jira", B.font('sansl', 44), (168, 180, 196), anchor='ma')
    rows_txt = [
        ("25 items on the page \u00b7 8 read per load \u00b7 4 cannot be scored", (226, 232, 240)),
        ("read-only \u00b7 deterministic \u00b7 no model in the path", (140, 152, 168)),
        ("a Jira we do not own: 30 of 30 refused, not guessed", (140, 152, 168)),
    ]
    yy = y + 204
    for txt, col in rows_txt:
        B.text(d, (W / 2, yy), txt, B.font('sans', 30), col, anchor='ma')
        yy += 54

    mono = B.font('mono', 26)
    rows2 = [
        ('$ npm run pack -- --history', ''),
        ('first handover', 'no earlier pack to compare against'),
        ('next handover', 'Since the last handover: no item changed route'),
    ]
    lab_w = max(d.textlength(a, font=mono) for a, _ in rows2) + 24
    total_w = lab_w + max(d.textlength(b, font=mono) for _, b in rows2)
    x0 = (W - total_w) / 2
    by = yy + 34
    for a, b in rows2:
        B.text(d, (x0, by), a, mono, (130, 142, 158))
        if b:
            B.text(d, (x0 + lab_w, by), b, mono, (168, 180, 196))
        by += 42

    B.text(d, (W / 2, H - 150), "Install: the Try it out link on the Devpost page",
           B.font('sans', 26), (150, 200, 255), anchor='ma')
    B.text(d, (W / 2, H - 114), "Source: github.com/guyuezheng33-ai/mandate-decision-debt",
           B.font('sans', 22), (110, 122, 138), anchor='ma')
    return base.convert('RGB')


SCENES = [
    scene(page, "Monday. Twenty-five work items on a project I do not own. The page reads eight at a time, and it prints that limit where I can see it.",
          "MOBL \u00b7 project page \u00b7 inside Jira", "NO CALL \u00b7 4 of 8 scored", amount=0.05, anchor=0.33),
    scene(rows, "Four of those eight cannot be scored. The goal link and the review trace are not visible, so it says unknown instead of guessing.",
          "MOBL \u00b7 the eight rows, as rendered", "4 cannot sort", amount=0.04, anchor=0.2),
    scene(footer, "Eight of twenty-five, in the product's own words. The gap stays on the screen, not in a footnote.",
          "MOBL \u00b7 page footer", "8 of 25", amount=0.03, anchor=0.5),
    scene(panel3, "Open one item, and you get a sentence you can send, plus the authority behind it.",
          "issue panel \u00b7 KAN-3 \u00b7 sample data", None, amount=0.05, anchor=0.15),
    scene(btns, "Press copy. The file lands on my disk, not in someone else's inbox.",
          "MOBL \u00b7 the two buttons, as rendered", "press copy", amount=0.03, anchor=0.5),
    s_doc,
    scene(kafka, "A Jira we do not own: thirty of thirty refused, not guessed.",
          "issues.apache.org/jira \u00b7 anonymous, no token", "30 of 30 cannot sort", amount=0.04, anchor=0.3),
    s_tail,
]

VO_FILES = ['v1.wav', 'v2.wav', 'v3.wav', 'v4.wav', 'v5.wav', 'v8.wav', 'v6.wav', 'v9.wav']
LEAD = 0.45
TAIL = 0.72

durs, offs, acc = [], [], 0.0
for name in VO_FILES:
    d = wav_dur(os.path.join(VO, name))
    total = round(LEAD + d + TAIL, 3)
    offs.append(round(acc + LEAD, 3))
    durs.append(total)
    acc += total
TOTAL = round(acc, 3)
DURS = durs


def render():
    cmd = [FF, '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-t', f'{TOTAL:.3f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    n = int(round(TOTAL * FPS))
    starts, a = [], 0.0
    for d in DURS:
        starts.append(a); a += d
    for f in range(n):
        tg = f / FPS
        i = 0
        while i + 1 < len(DURS) and tg >= starts[i + 1]:
            i += 1
        local = tg - starts[i]
        img = SCENES[i](local, DURS[i])
        if i + 1 < len(DURS) and local > DURS[i] - 0.34:
            k = B.ease((local - (DURS[i] - 0.34)) / 0.34)
            nxt = SCENES[i + 1](0.0, DURS[i + 1])
            img = Image.blend(img.convert('RGB'), nxt.convert('RGB'), k * 0.85)
        proc.stdin.write(img.convert('RGB').tobytes())
        if f % 240 == 0:
            print(f'{f}/{n} {tg:.1f}s', flush=True)
    proc.stdin.close()
    proc.wait()
    json.dump({'durs': DURS, 'offsets': offs, 'total': TOTAL, 'vo': VO_FILES},
              open(TIMING, 'w'), indent=1)
    print('video', OUT, os.path.getsize(OUT), 'total', TOTAL)
    for i, (d, o) in enumerate(zip(DURS, offs)):
        print(f'  scene {i+1}: dur {d:6.2f}  vo at {o:6.2f}')


if __name__ == '__main__':
    render()

