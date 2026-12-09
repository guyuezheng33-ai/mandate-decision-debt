# Build the 80s Handover Pack demo: real screen captures only, captions burned in. Narration is mixed in separately (preview/video/narration.txt -> TTS -> ffmpeg mux), not by this script.
# Every frame comes from the shipped UI rendered against runs/real-audit-mobl-30.json (MOBL)
# or the panel fixtures (KAN-3 / KAN-11, labelled 'Sample data' by the product itself).
import os, sys, subprocess
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B  # reuse fonts, bg, shadow_card, caption_band, ease

W, H, FPS = B.W, B.H, B.FPS
ROOT = os.path.dirname(os.path.abspath(__file__))
PREV = os.path.dirname(ROOT)
OUT = os.path.join(ROOT, 'handover-pack-80s.mp4')
FF = r'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\fa694f517e5995233c80a9a8db5212c2\python\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe'

CARD_W = 1460
TOP_Y = 92
BG = B.bg_dark()


def shot(name):
    return Image.open(os.path.join(PREV, name)).convert('RGB')


def card(img, width=CARD_W):
    r = width / img.width
    return img.resize((width, int(img.height * r + 1)), Image.LANCZOS)


def label(im, txt, right=None):
    d = ImageDraw.Draw(im)
    f = B.font('sansb', 20)
    B.text(d, (CARD_W_X, TOP_Y - 34), txt.upper(), f, (120, 132, 148), tracking=1.6)
    if right:
        B.text(d, (CARD_W_X + CARD_W, TOP_Y - 34), right, B.font('sans', 20), (96, 108, 124), anchor='ra')


CARD_W_X = (W - CARD_W) // 2


def motion(img, t, dur, amount=0.035):
    """Slow push-in: crop a shrinking window, then resize back to card size."""
    k = B.ease(t / dur) * amount
    w, h = int(img.width * (1 - k)), int(img.height * (1 - k))
    x = (img.width - w) // 2
    y = int((img.height - h) * 0.35)
    return img.crop((x, y, x + w, y + h)).resize(img.size, Image.LANCZOS)


def frame(img, caption, tag, right=None, zoom=True, t=0.0, dur=1.0):
    base = BG.copy().convert('RGBA')
    c = motion(img, t, dur) if zoom else img
    max_h = H - 128 - TOP_Y - 40
    if c.height > max_h:
        # tall panel shots: crop from the top, keep the first screen
        c = c.crop((0, 0, c.width, max_h))
    B.shadow_card(base, c, (CARD_W_X, TOP_Y), radius=12, border=(52, 60, 72), shadow=0.5)
    label(base, tag, right)
    base = B.caption_band(base.convert('RGBA'), caption)
    return base.convert('RGB')


src_top = shot('shot-top.png').crop((0, 0, 1880, 1500))
src_rows = shot('shot-rows.png').crop((0, 0, 1880, 1500))
src_kan3 = shot('shot-kan3.png').crop((0, 16, 1376, 1010))
src_doc = shot('shot-doc.png').crop((0, 0, 1960, 1400))
pack_top = card(src_top, width=1240)
pack_rows = card(src_rows, width=1240)
panel3 = card(src_kan3, width=680)
panel11 = card(shot('shot-kan11.png').crop((0, 16, 1376, 1010)), width=680)
doc = card(src_doc, width=1180)
kafka = card(shot('shot-kafka.png').crop((0, 0, 1456, 997)), width=1240)


def zoom(img, box):
    """按比例框裁一块再放大到卡片宽度：同一张真图的细节，不是另做的示意图。"""
    w, h = img.size
    x0, y0, x1, y1 = box
    return img.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))


top_detail = card(zoom(src_top, (0.00, 0.05, 0.62, 0.40)), width=1560)
rows_detail = card(zoom(src_rows, (0.00, 0.08, 0.70, 0.42)), width=1500)
kan3_detail = card(zoom(src_kan3, (0.02, 0.16, 0.98, 0.86)), width=880)
doc_detail = card(zoom(src_doc, (0.02, 0.10, 0.55, 0.62)), width=1000)


def blend_scene(fa, fb, split, fade=0.45):
    """前半段看全貌，后半段推近到真正被讲解的那一排字。"""
    def f(t, dur):
        if t < split - fade:
            return fa(t, dur)
        if t > split:
            return fb(t, dur)
        k = B.ease((t - (split - fade)) / fade)
        return Image.blend(fa(t, dur).convert('RGB'), fb(t, dur).convert('RGB'), k)
    return f


CAP1 = "Monday: thirty items are moving, and no note says which are safe."


def s1_wide(t, dur):
    return frame(pack_top, CAP1, "MOBL · project page", "30 items · 0 can be picked up", t=t, dur=dur)


def s1_close(t, dur):
    return centered(top_detail, CAP1, "MOBL · the counts strip, closer", t, dur)


CAP2 = "One read per item: pick up, ask first, or get it on record."


def s2_wide(t, dur):
    return frame(pack_rows, CAP2, "MOBL · the same page, one screen down",
                 "28 of 30 carry no record", t=t, dur=dur)


def s2_close(t, dur):
    return centered(rows_detail, CAP2, "MOBL · one row: route, person, age of the record", t, dur)


def centered(img, caption, tag, t, dur):
    base = BG.copy().convert('RGBA')
    c = motion(img, t, dur, 0.03)
    x = (W - c.width) // 2
    y = max(TOP_Y + 56, (H - 128 - c.height) // 2)
    B.shadow_card(base, c, (x, y), radius=12, border=(52, 60, 72), shadow=0.5)
    d = ImageDraw.Draw(base)
    B.text(d, (W / 2, y - 40), tag.upper(), B.font('sansb', 20), (120, 132, 148), tracking=1.6, anchor='ma')
    base = B.caption_band(base.convert('RGBA'), caption)
    return base.convert('RGB')


CAP3 = "On sample data: the panel opens with a sentence you can send."


def s3_wide(t, dur):
    return centered(panel3, CAP3, "issue panel · KAN-3", t, dur)


def s3_close(t, dur):
    return centered(kan3_detail, CAP3, "issue panel · KAN-3 · the sentence and the receipt", t, dur)


def s4(t, dur):
    return centered(panel11, "No score and no clean tick: it refuses to sort, and names the gap.",
                    "issue panel · KAN-11 · sample data", t, dur)


def s4b(t, dur):
    # 真的站点，真的拒绝：runs/real-audit-kafka-30.json，匿名无 token，30 条全 unknown。
    return frame(kafka, "No score and no clean tick: it refuses to sort, and names the gap.",
                 "issues.apache.org/jira · anonymous · no token", "30 of 30 cannot sort", t=t, dur=dur)


CAP5 = "One file leaves the screen: the nine checks, the names, the items."


def s5_wide(t, dur):
    return frame(doc, CAP5, "handover-mobl.md", "0 pick up · 1 ask first · 28 on record", t=t, dur=dur)


def s5_close(t, dur):
    return centered(doc_detail, CAP5, "handover-mobl.md · the release sheet, 3 of 9", t, dur)


def s6(t, dur):
    base = BG.copy().convert('RGBA')
    d = ImageDraw.Draw(base)
    k = B.ease(t / 1.4)
    y = int(H * 0.30 + (1 - k) * 24)
    B.text(d, (W / 2, y), "MANDATE", B.font('sansb', 92), (255, 255, 255), tracking=8, anchor='ma')
    B.text(d, (W / 2, y + 118), "Handover Pack for Jira", B.font('sansl', 44), (168, 180, 196), anchor='ma')
    rows = [
        ("30 items · 28 with no record · 1 record 1,703 days old", (226, 232, 240)),
        ("read-only · deterministic · no model in the path", (140, 152, 168)),
        ("a site we do not own: 30 of 30 refused, not guessed", (140, 152, 168)),
    ]
    yy = y + 210
    for txt, col in rows:
        B.text(d, (W / 2, yy), txt, B.font('sans', 30), col, anchor='ma')
        yy += 54

    # 同一个命令跑第二次才有的一句话。两行都是真实输出（runs/real-audit-mobl-30.json 连跑两次），
    # 不是示意：第一份说没有可比的上一份，第二份说没有条目换栏。编一个差量比不编更糟。
    mono = B.font('mono', 26)
    rows2 = [
        ('$ npm run pack -- --history', ''),
        ('first handover', 'no earlier pack to compare against'),
        ('next handover', 'Since the last handover: no item changed route'),
    ]
    lab_w = max(d.textlength(a, font=mono) for a, _ in rows2) + 24
    total_w = lab_w + max(d.textlength(b, font=mono) for _, b in rows2)
    x0 = (W - total_w) / 2
    by = yy + 40
    for a, b in rows2:
        B.text(d, (x0, by), a, mono, (130, 142, 158))
        if b:
            B.text(d, (x0 + lab_w, by), b, mono, (168, 180, 196))
        by += 42

    # 收尾给评委两条真链接：没有这一步，片子看完也不知道去哪儿装。
    k2 = B.ease(max(0.0, (t - 2.2) / 1.2))
    B.text(d, (W / 2, H - 168), "Install: telegra.ph/Install-Mandate-on-Jira-11-23",
           B.font('sans', 26), (150, 200, 255) if k2 > 0.5 else (120, 132, 148), anchor='ma')
    B.text(d, (W / 2, H - 132), "Source: github.com/guyuezheng33-ai/mandate-decision-debt",
           B.font('sans', 22), (110, 122, 138), anchor='ma')
    return base.convert('RGB')


SCENES = [
    blend_scene(s1_wide, s1_close, 8.0),
    blend_scene(s2_wide, s2_close, 7.0),
    blend_scene(s3_wide, s3_close, 7.0),
    s4, s4b,
    blend_scene(s5_wide, s5_close, 7.0),
    s6,
]
DURS = [14.0, 14.0, 14.0, 7.0, 7.0, 14.0, 10.0]


def render():
    total = sum(DURS)
    cmd = [FF, '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-t', f'{total:.3f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
           '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    n = int(round(total * FPS))
    starts, acc = [], 0.0
    for d in DURS:
        starts.append(acc); acc += d
    for f in range(n):
        tg = f / FPS
        i = 0
        while i + 1 < len(DURS) and tg >= starts[i + 1]:
            i += 1
        local = tg - starts[i]
        img = SCENES[i](local, DURS[i])
        if i + 1 < len(DURS) and local > DURS[i] - 0.36:
            a = B.ease((local - (DURS[i] - 0.36)) / 0.36)
            nxt = SCENES[i + 1](0.0, DURS[i + 1])
            img = Image.blend(img.convert('RGB'), nxt.convert('RGB'), a * 0.85)
        proc.stdin.write(img.convert('RGB').tobytes())
        if f % 240 == 0:
            print(f'{f}/{n} {tg:.1f}s', flush=True)
    proc.stdin.close()
    proc.wait()
    print('video', OUT, os.path.getsize(OUT), 'total', round(total, 2))


if __name__ == '__main__':
    render()