# Build the 90s Mandate demo video from real screenshots + narration (10-shot cut).
# Rendering only; no mock UI is invented. Explanatory cards are labelled as such by context.
import os, math, subprocess, wave, struct, textwrap
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1920, 1080
FPS = 24
ROOT = os.path.dirname(os.path.abspath(__file__))
PREV = os.path.dirname(ROOT)
OUT = os.path.join(ROOT, 'mandate-90s.mp4')

DARK = (15, 18, 23)
DARK2 = (24, 29, 36)
INK = (27, 30, 35)
CREAM = (246, 243, 238)
WHITE = (255, 255, 255)
MUTED = (148, 156, 168)
LINE = (44, 51, 62)
RED = (193, 68, 43)
AMBER = (183, 121, 31)
GREEN = (47, 111, 78)
GOLD = (214, 173, 96)

F = {
    'serif': 'C:/Windows/Fonts/georgia.ttf',
    'serifb': 'C:/Windows/Fonts/georgiab.ttf',
    'sans': 'C:/Windows/Fonts/segoeui.ttf',
    'sansb': 'C:/Windows/Fonts/segoeuib.ttf',
    'sansl': 'C:/Windows/Fonts/segoeuil.ttf',
    'mono': 'C:/Windows/Fonts/consola.ttf',
    'monob': 'C:/Windows/Fonts/consolab.ttf',
}

def font(kind, size):
    return ImageFont.truetype(F[kind], size)

def tw(d, s, f, tracking=0):
    if tracking:
        return sum(d.textlength(ch, font=f) + tracking for ch in s) - tracking
    return d.textlength(s, font=f)

def text(d, xy, s, f, fill=WHITE, tracking=0, anchor='la'):
    lines = s.split('\n')
    line_h = f.size * 1.36
    x, y = xy
    if anchor[1] == 'm':
        y -= line_h * len(lines) / 2
    elif anchor[1] == 'b':
        y -= line_h * len(lines)
    for ln in lines:
        lx = x
        if anchor[0] == 'r':
            lx -= tw(d, ln, f, tracking)
        elif anchor[0] == 'm':
            lx -= tw(d, ln, f, tracking) / 2
        for ch in ln:
            d.text((lx, y), ch, font=f, fill=fill)
            lx += d.textlength(ch, font=f) + tracking
        y += line_h

def cover(img, w, h):
    r = max(w / img.width, h / img.height)
    im = img.resize((int(img.width * r + 1), int(img.height * r + 1)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def rounded(im, radius=18):
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width, im.height), radius=radius, fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im.convert('RGBA'), (0, 0), mask)
    return out

def shadow_card(base, img, xy, radius=18, border=(48, 56, 68), shadow=0.45):
    x, y = xy
    sh = Image.new('RGBA', (img.width + 80, img.height + 80), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((40, 40, 40 + img.width, 40 + img.height), radius=radius + 8,
                                         fill=(0, 0, 0, int(255 * shadow)))
    sh = sh.filter(ImageFilter.GaussianBlur(28))
    base.paste(sh, (x - 40, y - 30), sh)
    card = rounded(img, radius)
    d = ImageDraw.Draw(card)
    d.rounded_rectangle((0, 0, card.width - 1, card.height - 1), radius=radius, outline=border, width=1)
    base.paste(card, (x, y), card)

def bg_dark():
    im = Image.new('RGB', (W, H), DARK)
    d = ImageDraw.Draw(im)
    for y in range(H):
        v = int(8 * (1 - y / H))
        d.line((0, y, W, y), fill=(DARK[0] + v, DARK[1] + v, DARK[2] + v))
    for x in range(0, W, 96):
        d.line((x, 0, x, H), fill=(18, 22, 28))
    return im

def bg_panel():
    return Image.new('RGB', (W, H), (12, 15, 20))

def ease(x):
    x = max(0, min(1, x))
    return x * x * (3 - 2 * x)

# ---------------------------------------------------------------- assets
screen57 = Image.open(os.path.join(PREV, 'real-screen-mobl57-en.png')).convert('RGB')
hero = Image.open(os.path.join(PREV, 'video-hero-57.png')).convert('RGB')
panel57 = Image.open(os.path.join(PREV, 'video-panel-57.png')).convert('RGB')
panel56 = Image.open(os.path.join(PREV, 'video-panel-56.png')).convert('RGB').crop((0, 28, 842, 532))
kan11 = Image.open(os.path.join(PREV, 'receipt-kan11.png')).convert('RGB').crop((0, 0, 1280, 580))

BG = bg_dark()
PANELBG = bg_panel()

CAPTIONS = [
    "Every ticket says it was approved. Almost none can show by whom, or whether that approval still holds.",
    "Mandate opens with an authority receipt, not a dashboard: who authorised it, when, in which record, and whether it still holds.",
    "Approval apps collect new votes and signatures. Mandate creates no event. It audits whether the authority behind work already in flight still holds.",
    "This approval is 1,703 days old. The work is still open, and nobody has re-confirmed it since. That gap is Decision Debt.",
    "When authority is current, the corner shows the debt score. When it is stale, it shows the fact that decides the case; a score never contradicts the receipt.",
    "When there is no record at all, it says so. Zero authority records is a finding, not a clean bill.",
    "When evidence is unreachable, it refuses to score. Unknown is not clean; it names the missing edges, then recomputes.",
    "The same receipt reaches the panel, the project page, the Rovo agent and MCP: read-only, deterministic, no model in the scoring path.",
    "Every finding ends with one named owner, one action, and a note you can paste into the review.",
    "Status tells you the work is moving. Mandate tells you whether it is still allowed to.",
]

def caption_band(im, caption):
    """Burned English subtitle band; <=42 chars per line, 28px."""
    d = ImageDraw.Draw(im)
    band_h = 128
    ov = Image.new('RGBA', (W, band_h), (7, 9, 12, 205))
    im.alpha_composite(ov, (0, H - band_h))
    d = ImageDraw.Draw(im)
    lines = textwrap.wrap(caption, 42)[:2]
    f = font('sans', 28)
    lh = 28 * 1.36
    y = H - band_h + (band_h - lh * len(lines)) / 2
    for ln in lines:
        text(d, (W / 2, y), ln, f, WHITE, anchor='ma')
        y += lh
    return im

# ---------------------------------------------------------------- scenes
def scene1(t, dur):
    # Shot 1: real Jira issue page, full-bleed, browser chrome + Jira top bar visible.
    im = cover(screen57, W, H).convert('RGBA')
    badge = Image.new('RGBA', im.size, (0, 0, 0, 0))
    bd = ImageDraw.Draw(badge)
    bd.rounded_rectangle((1180, 44, 1860, 96), radius=8, fill=(10, 13, 18, 210))
    im = Image.alpha_composite(im, badge)
    d = ImageDraw.Draw(im)
    text(d, (1840, 58), 'LIVE JIRA  ·  MOBL-57  ·  one-atlas-ngpq.atlassian.net', font('mono', 15),
         (233, 236, 242), tracking=1, anchor='ra')
    im = im.convert('RGB')
    return caption_band(im.convert('RGBA'), CAPTIONS[0]).convert('RGB')

def scene2(t, dur):
    # Shot 2: receipt close-up, four facts.
    im = PANELBG.copy()
    d = ImageDraw.Draw(im)
    text(d, (90, 92), 'FOUR FACTS, NOT A DASHBOARD', font('mono', 18), GOLD, tracking=3)
    text(d, (90, 132), 'Who approved it — and is it still valid?', font('serif', 52), WHITE)
    card = cover(panel57, 1120, 768)
    shadow_card(im, card, (80, 235), shadow=0.5)
    rows = [
        ('AUTHORISED BY', 'Alana Grant'),
        ('APPROVED ON', '26 Mar 2022'),
        ('RECORDED IN', 'linked approval record'),
        ('STILL VALID', 'No'),
    ]
    base_y = 298
    step = 150
    for i, (k, v) in enumerate(rows):
        appear = 0.04 + i * 0.18
        if t / dur < appear:
            continue
        col = RED if i == 3 else WHITE
        kx = 1266
        d.rectangle((kx, base_y + i * step + 8, kx + 3, base_y + i * step + 94),
                     fill=RED if i == 3 else GOLD)
        text(d, (kx + 20, base_y + i * step), k, font('mono', 17), (196, 173, 128), tracking=2)
        text(d, (kx + 20, base_y + i * step + 34), v, font('sansb', 32), col)
    return caption_band(im.convert('RGBA'), CAPTIONS[1]).convert('RGB')

def scene3(t, dur):
    # Shot 3: differentiation card (explanatory card, labelled).
    im = BG.copy()
    d = ImageDraw.Draw(im)
    text(d, (120, 100), 'NOT ANOTHER APPROVAL APP', font('mono', 18), GOLD, tracking=3)
    text(d, (120, 142), 'Audit authority, don’t collect votes.', font('serif', 52), WHITE)
    # left: approval apps
    d.rounded_rectangle((150, 320, 910, 800), radius=18, fill=(22, 27, 34), outline=LINE, width=1)
    d.rectangle((150, 320, 158, 800), fill=MUTED)
    text(d, (194, 362), 'APPROVAL APPS', font('mono', 17), MUTED, tracking=2)
    text(d, (194, 430), 'Collect new votes\nand signatures', font('serif', 40), (214, 218, 226))
    text(d, (194, 600), 'New events recorded\non transitions.', font('sans', 24), MUTED)
    # right: Mandate
    d.rounded_rectangle((1010, 320, 1770, 800), radius=18, fill=(27, 33, 41), outline=(92, 101, 116), width=1)
    d.rectangle((1010, 320, 1018, 800), fill=GOLD)
    text(d, (1054, 362), 'MANDATE', font('mono', 17), GOLD, tracking=2)
    text(d, (1054, 430), 'Audits the authority behind\nwork already in flight', font('serif', 40), WHITE)
    text(d, (1054, 600), 'Creates no new event.\nA diff, not a signature.', font('sans', 24), (210, 214, 222))
    text(d, (960, 872), 'Existing approval record vs in-flight work — measured against the last confirmation.',
         font('sans', 22), MUTED, anchor='ma')
    return caption_band(im.convert('RGBA'), CAPTIONS[2]).convert('RGB')

def scene4(t, dur):
    im = hero.filter(ImageFilter.GaussianBlur(11)).convert('RGB')
    ov = Image.new('RGBA', (W, H), (9, 11, 15, 176))
    im = Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')
    d = ImageDraw.Draw(im)
    d.rectangle((92, 170, 98, 610), fill=RED)
    text(d, (124, 150), 'DAYS UNCONFIRMED', font('mono', 20), (202, 176, 125), tracking=3)
    text(d, (116, 190), '1,703', font('serifb', 224), RED)
    text(d, (126, 448), 'This approval is out of date.', font('serif', 48), WHITE)
    text(d, (128, 512), 'Approved 26 Mar 2022. Work is still open.\nNobody has re-confirmed it since.',
         font('sans', 27), (210, 214, 222))
    y = 846
    x0, x1 = 150, 1760
    d.line((x0, y, x1, y), fill=(88, 96, 110), width=3)
    for x in range(x0 + 40, x1 - 30, 34):
        d.line((x, y - 6, x + 14, y + 6), fill=RED, width=2)
    d.ellipse((x0 - 12, y - 12, x0 + 12, y + 12), fill=WHITE)
    d.ellipse((x1 - 12, y - 12, x1 + 12, y + 12), fill=RED)
    text(d, (x0 - 12, y + 32), '26 MAR 2022', font('mono', 18), WHITE, tracking=2)
    text(d, (x0 - 12, y + 58), 'approved', font('sans', 19), MUTED)
    text(d, (x1, y + 32), 'TODAY', font('mono', 18), WHITE, tracking=2, anchor='ra')
    text(d, (x1, y + 58), 'still open', font('sans', 19), MUTED, anchor='ra')
    text(d, (960, y - 72), '1,703 DAYS  ·  NO RE-CONFIRMATION', font('mono', 20), (214, 173, 96),
         tracking=2, anchor='ma')
    text(d, (1760, 150), 'DECISION DEBT', font('mono', 18), GOLD, tracking=3, anchor='ra')
    return caption_band(im.convert('RGBA'), CAPTIONS[3]).convert('RGB')

def scene5(t, dur):
    im = BG.copy()
    d = ImageDraw.Draw(im)
    text(d, (120, 100), 'THE SCORE NEVER CONTRADICTS THE RECEIPT', font('mono', 18), GOLD, tracking=3)
    text(d, (120, 142), 'One corner. Two truths.', font('serif', 56), WHITE)
    for x, head, col in [
        (150, 'AUTHORITY CURRENT', GREEN),
        (990, 'AUTHORITY STALE', RED),
    ]:
        d.rounded_rectangle((x, 302, x + 780, 760), radius=18, fill=(22, 27, 34), outline=LINE, width=1)
        d.rectangle((x, 302, x + 8, 760), fill=col)
        text(d, (x + 44, 344), head, font('mono', 17), col, tracking=2)
        if head.endswith('CURRENT'):
            text(d, (x + 44, 404), '0–100', font('serifb', 92), WHITE)
            text(d, (x + 44, 520), 'DEBT SCORE · GRADE', font('mono', 16), MUTED, tracking=2)
            text(d, (x + 44, 574), 'the number is the summary', font('sans', 24), (210, 214, 222))
        else:
            text(d, (x + 44, 392), '1,703', font('serifb', 128), RED)
            text(d, (x + 48, 536), 'DAYS UNCONFIRMED', font('mono', 16), MUTED, tracking=2)
            text(d, (x + 44, 574), 'the fact replaces the score', font('sans', 24), (210, 214, 222))
    text(d, (960, 826), 'A score of 0 beside “out of date” is a lie with a font.', font('serif', 34),
         (214, 218, 226), anchor='ma')
    text(d, (960, 884), 'So the receipt prints the fact that decides the case.', font('sans', 24), MUTED, anchor='ma')
    return caption_band(im.convert('RGBA'), CAPTIONS[4]).convert('RGB')

def scene6(t, dur):
    im = PANELBG.copy()
    d = ImageDraw.Draw(im)
    text(d, (90, 92), 'LIVE JIRA  ·  MOBL-56  ·  NO RECORD', font('mono', 18), GOLD, tracking=2)
    matte = Image.new('RGB', (panel56.width + 48, panel56.height + 40), (255, 255, 255))
    matte.paste(panel56, (24, 20))
    card = cover(matte, 1100, 659)
    shadow_card(im, card, (80, 200))
    d.rectangle((1280, 230, 1284, 720), fill=RED)
    text(d, (1320, 230), 'AUTHORITY RECORDS', font('mono', 18), (202, 176, 125), tracking=2)
    text(d, (1312, 268), '0', font('serifb', 190), RED)
    text(d, (1320, 480), 'Nothing authorises\nthis work.', font('serif', 42), WHITE)
    text(d, (1322, 600), 'No linked decision record or goal.\nThe absence of evidence is the finding.',
         font('sans', 23), (206, 210, 220))
    return caption_band(im.convert('RGBA'), CAPTIONS[5]).convert('RGB')

def scene7(t, dur):
    # Shot 7: offline fixture KAN-11, UNVERIFIABLE · NO SCORE. Sample data watermark persists.
    im = PANELBG.copy()
    d = ImageDraw.Draw(im)
    text(d, (90, 92), 'OFFLINE FIXTURE  ·  KAN-11', font('mono', 18), AMBER, tracking=2)
    matte = Image.new('RGB', (kan11.width + 48, kan11.height + 40), (255, 255, 255))
    matte.paste(kan11, (24, 20))
    card = cover(matte, 1000, 758)
    shadow_card(im, card, (80, 190))
    d.rectangle((1220, 230, 1224, 720), fill=AMBER)
    text(d, (1260, 230), 'UNVERIFIABLE', font('mono', 18), AMBER, tracking=2)
    # 108pt keeps the full glyph inside 1920px (120pt measured 674px wide, x=1252 -> 1926 = clipped).
    text(d, (1252, 272), 'NO SCORE', font('serifb', 108), WHITE)
    text(d, (1260, 450), 'Cannot verify\nthe authorisation.', font('serif', 38), WHITE)
    text(d, (1262, 580), 'Unknown is not clean. Missing edges\nare named, then recomputed.',
         font('sans', 23), (206, 210, 220))
    # persistent Sample data watermark, bottom-right above caption band
    text(d, (1830, 916), 'Sample data', font('mono', 18), AMBER, tracking=2, anchor='ra')
    return caption_band(im.convert('RGBA'), CAPTIONS[6]).convert('RGB')

def scene8(t, dur):
    im = BG.copy()
    d = ImageDraw.Draw(im)
    text(d, (120, 84), 'ONE ENGINE  ·  ONE CONTRACT', font('mono', 18), GOLD, tracking=3)
    text(d, (120, 124), 'Same contract. Same numbers.', font('serif', 50), WHITE)
    text(d, (120, 196), 'Not a customer export, not a benchmark · exact run: runs/real-audit-mobl-30.json',
         font('sans', 16), MUTED)
    cx, cy = 960, 470
    nodes = [(420, 300, 'JIRA ISSUE PANEL'), (1500, 300, 'PROJECT MODULE'),
             (420, 650, 'ROVO AGENT'), (1500, 650, 'MCP')]
    for x, y, _ in nodes:
        d.line((cx, cy, x, y), fill=(52, 61, 74), width=2)
    d.rounded_rectangle((cx - 230, cy - 110, cx + 230, cy + 110), radius=20, fill=(27, 33, 41),
                        outline=(92, 101, 116), width=1)
    text(d, (cx, cy - 56), 'MANDATE ENGINE', font('mono', 22), GOLD, tracking=2, anchor='ma')
    text(d, (cx, cy - 12), 'six checks · one JSON', font('sans', 24), WHITE, anchor='ma')
    text(d, (cx, cy + 36), 'deterministic · read-only', font('sans', 19), MUTED, anchor='ma')
    for x, y, label in nodes:
        w, h = 320, 92
        d.rounded_rectangle((x - w // 2, y - h // 2, x + w // 2, y + h // 2), radius=14,
                            fill=(18, 22, 28), outline=(52, 61, 74), width=1)
        text(d, (x, y - 12), label, font('mono', 17), (225, 228, 234), tracking=1, anchor='ma')
        text(d, (x, y + 18), 'same receipt', font('sans', 17), MUTED, anchor='ma')
    d.line((120, 806, 1800, 806), fill=(44, 51, 62), width=1)
    text(d, (120, 836), 'LIVE TENANT AUDIT  ·  SEEDED DEMO TENANT  ·  30 MOST RECENT MOBL ISSUES',
         font('mono', 15), (202, 176, 125), tracking=1)
    nums = [('30', 'ISSUES AUDITED'), ('28', 'NO RECORD'), ('1', 'STALE · 1,703 DAYS'), ('1', 'UNSCORABLE')]
    for i, (n, lab) in enumerate(nums):
        x = 140 + i * 420
        text(d, (x, 878), n, font('serifb', 56), RED if i in (1, 2) else WHITE)
        text(d, (x + 100, 894), lab, font('mono', 15), MUTED, tracking=1)
    return caption_band(im.convert('RGBA'), CAPTIONS[7]).convert('RGB')

def scene9(t, dur):
    im = PANELBG.copy()
    d = ImageDraw.Draw(im)
    text(d, (90, 92), 'THE RECEIPT ENDS IN ONE ACTION', font('mono', 18), GOLD, tracking=2)
    card = cover(panel57, 1080, 742)
    shadow_card(im, card, (80, 190))
    sx, sy, sw, sh = 80 + int(1080 * 0.02), 190 + int(742 * 0.735), int(1080 * 0.96), int(742 * 0.095)
    pulse = 0.55 + 0.45 * (0.5 + 0.5 * math.sin(t * 2.4))
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.rounded_rectangle((sx, sy, sx + sw, sy + sh), radius=8, fill=(183, 121, 31, int(26 * pulse)),
                         outline=(214, 173, 96, int(210 * pulse)), width=2)
    im = Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')
    d = ImageDraw.Draw(im)
    rows = [
        ('ONE OWNER', 'Alana Grant'),
        ('ONE ACTION', 'Re-confirm the approval'),
        ('ONE NOTE', 'Copy audit note'),
    ]
    for i, (k, v) in enumerate(rows):
        y = 280 + i * 190
        d.rectangle((1240, y, 1244, y + 128), fill=GOLD)
        text(d, (1266, y), k, font('mono', 17), (202, 176, 125), tracking=2)
        text(d, (1266, y + 34), v, font('sansb', 30), WHITE)
    return caption_band(im.convert('RGBA'), CAPTIONS[8]).convert('RGB')

def scene10(t, dur):
    im = BG.copy()
    d = ImageDraw.Draw(im)
    d.rectangle((92, 240, 98, 700), fill=RED)
    text(d, (130, 260), 'MANDATE', font('serifb', 142), WHITE)
    text(d, (136, 438), 'Authority audit for Jira', font('sansl', 40), (214, 218, 226))
    text(d, (136, 540), 'Decision debt you can see\nis debt you can repay.', font('serif', 36), RED)
    text(d, (136, 720), 'Read-only  ·  deterministic  ·  no model in the scoring path', font('mono', 17),
         MUTED, tracking=1)
    return caption_band(im.convert('RGBA'), CAPTIONS[9]).convert('RGB')

SCENES = [scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9, scene10]

# ---------------------------------------------------------------- audio
def ff_exe():
    return subprocess.check_output(['python', '-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],
                                   text=True).strip()

def build_audio():
    ff = ff_exe()
    clips = []
    durations = []
    for i in range(1, 11):
        src = os.path.join(ROOT, f'n{i}.mp3')
        wav = os.path.join(ROOT, f'n{i}.wav')
        subprocess.run([ff, '-y', '-i', src, '-ar', '48000', '-ac', '1', wav], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with wave.open(wav, 'rb') as w:
            clips.append(np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16))
            durations.append(w.getnframes() / w.getframerate())
    # per-scene video duration: clip + 1.6s pad, floor 6.0s
    durs = [max(6.0, round(d + 1.6, 2)) for d in durations]
    # assemble master; tail silence padded so audio >= video total (avoids -shortest cut)
    lead_s = 1.0
    gap_s = 0.7
    gap = np.zeros(int(48000 * gap_s), dtype=np.int16)
    lead = np.zeros(int(48000 * lead_s), dtype=np.int16)
    total = sum(durs)
    spoken = sum(durations) + gap_s * (len(clips) - 1) + lead_s
    tail_s = max(2.5, total - spoken)
    tail = np.zeros(int(48000 * tail_s), dtype=np.int16)
    parts = [lead]
    for i, c in enumerate(clips):
        parts.append(c)
        if i < len(clips) - 1:
            parts.append(gap)
    parts.append(tail)
    master = np.concatenate(parts)
    out = os.path.join(ROOT, 'master.wav')
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000)
        w.writeframes(master.tobytes())
    return out, durs

# ---------------------------------------------------------------- render
def render():
    audio, DURS = build_audio()
    total = sum(DURS)
    ff = ff_exe()
    cmd = [ff, '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-i', audio, '-t', f'{total:.3f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
           '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', OUT]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    n = int(round(total * FPS))
    starts = []
    acc = 0.0
    for d in DURS:
        starts.append(acc); acc += d
    for f in range(n):
        tg = f / FPS
        i = 0
        while i + 1 < len(DURS) and tg >= starts[i + 1]:
            i += 1
        local = tg - starts[i]
        img = SCENES[i](local, DURS[i])
        if i + 1 < len(DURS) and local > DURS[i] - 0.42:
            a = ease((local - (DURS[i] - 0.42)) / 0.42)
            nxt = SCENES[i + 1](0.0, DURS[i + 1])
            img = Image.blend(img.convert('RGB'), nxt.convert('RGB'), a * 0.9)
        proc.stdin.write(img.tobytes())
        if f % 240 == 0:
            print(f'{f}/{n}  {tg:.1f}s', flush=True)
    proc.stdin.close()
    proc.wait()
    print('video', OUT, os.path.getsize(OUT))
    print('durations', DURS, 'total', round(total, 2))

if __name__ == '__main__':
    render()
