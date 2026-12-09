"""Rebuild the Devpost cover as a designed graphic for the shipped v3 product.

Inputs are the artifact the product actually writes (preview/pack-en.md, byte-for-byte
the handover-mobl.md a judge downloads) and a real capture of the page inside Jira
(preview/jira-live/app-page.png). The four numbers on the cover are parsed out of the
pack itself, so the cover cannot drift away from the export. The output is explicitly
a cover design, not a live Jira capture; the caption says so.

Run with a Python that has Pillow:
  <python> preview/make-cover.py [output.png]
"""

import hashlib
import json
import os
import re
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACK = os.path.join(ROOT, 'preview', 'pack-en.md')
APP_VIEW = os.path.join(ROOT, 'preview', 'jira-live', 'app-page.png')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'preview', 'devpost-cover.png')
SPEC = os.path.join(ROOT, 'preview', 'cover-spec.json')

SECTIONS = ['Pick up', 'Ask first', 'Get it on record', 'Cannot sort']

W, H = 1200, 630
NAVY = (15, 18, 23)
PAPER = (245, 246, 248)
INK = (27, 30, 35)
MUTED = (120, 129, 141)
WHITE = (255, 255, 255)
GOLD = (214, 173, 96)
RED = (193, 68, 43)
AMBER = (183, 121, 31)
BLUE = (52, 91, 168)

FONTS = {
    'sans': 'C:/Windows/Fonts/segoeui.ttf',
    'sansb': 'C:/Windows/Fonts/segoeuib.ttf',
    'sansl': 'C:/Windows/Fonts/segoeuil.ttf',
    'serifb': 'C:/Windows/Fonts/georgiab.ttf',
    'mono': 'C:/Windows/Fonts/consola.ttf',
}


def font(kind, size):
    return ImageFont.truetype(FONTS[kind], size)


def tracked(draw, xy, value, f, fill, tracking=0):
    x, y = xy
    for ch in value:
        draw.text((x, y), ch, font=f, fill=fill)
        x += draw.textlength(ch, font=f) + tracking


def fit_text(draw, kind, size, value, max_width):
    f = font(kind, size)
    while f.size > 18 and draw.textlength(value, font=f) > max_width:
        f = font(kind, f.size - 1)
    return f


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def read_pack():
    """四个数字与页眉里的扫描上限，全部从真实导出件里读，不在这里手写。"""
    with open(PACK, 'r', encoding='utf-8') as fh:
        text = fh.read()
    got = {}
    for name in SECTIONS:
        m = re.search(r'^## ' + re.escape(name) + r' \((\d+)\)\s*$', text, re.M)
        if not m:
            raise SystemExit(f'pack is missing section: {name}')
        got[name] = int(m.group(1))
    m = re.search(r'^This page shows (\d+) of (\d+) items\s*$', text, re.M)
    if not m:
        raise SystemExit('pack is missing the "This page shows N of M items" line')
    return got, int(m.group(1)), int(m.group(2))


def main():
    counts, shown, scanned = read_pack()
    numbers = [counts[n] for n in SECTIONS]
    labels = ['pick up', 'ask first', 'get on record', 'cannot sort']
    assert sum(numbers) == shown, (numbers, shown)
    # 放行单里的总数只到这一屏：8 行里 3 条能上记录、4 条排不了、1 条要先问人。
    assert numbers == [0, 1, 3, 4], numbers

    img = Image.new('RGB', (W, H), PAPER)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, 560, H], fill=NAVY)

    tracked(d, (48, 42), 'MANDATE', font('sansb', 30), WHITE, 2)
    tracked(d, (48, 84), 'HANDOVER PACK  /  JIRA', font('sans', 15), GOLD, 1)

    headline = 'Monday you inherit\na project. Monday\nyou hand back a pack.'
    hf = fit_text(d, 'serifb', 46, 'you hand back a pack.', 470)
    d.multiline_text((48, 148), headline, font=hf, fill=WHITE, spacing=8)

    rows = [
        (str(numbers[0]), 'safe to pick up tomorrow', GOLD),
        (str(numbers[1]), 'ask first  ·  Alana Grant  ·  1,703 days', RED),
        (str(numbers[2]), 'get a record before you touch them', GOLD),
        (str(numbers[3]), 'cannot sort  ·  the goal link is not visible', MUTED),
    ]
    y = 368
    for number, label, color in rows:
        d.text((48, y), number, font=font('serifb', 32), fill=color)
        tracked(d, (116, y + 8), label, font('sans', 16), WHITE)
        y += 55

    tracked(d, (48, 588), 'CODEGEIST 2026  ·  APPS FOR SOFTWARE TEAMS', font('sans', 12), MUTED, 1)

    # Right: the four real strip numbers, then the live Jira capture of the same page.
    tracked(d, (600, 42), f'MOBL  ·  {shown} ITEMS PER LOAD  ·  REST CAPS AT {shown}', font('sansb', 15), INK, 1)
    for i, (number, label) in enumerate(zip(numbers, labels)):
        x = 600 + i * 145
        rounded(d, [x, 78, x + 133, 174], 8, WHITE, outline=(220, 223, 228))
        d.text((x + 12, 88), str(number), font=font('serifb', 38), fill=RED if number == 1 else INK)
        tracked(d, (x + 12, 142), label.upper(), font('sans', 11), MUTED, 0.5)

    source = Image.open(APP_VIEW).convert('RGB')
    sw, sh = source.size
    ch = int(round(sw / (560 / 258)))
    crop = source.crop((0, max(0, sh - ch), sw, sh))
    target_w, target_h = 560, 258
    crop = crop.resize((target_w, target_h), Image.LANCZOS)
    mask = Image.new('L', (target_w, target_h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, target_w - 1, target_h - 1], radius=8, fill=255)
    img.paste(crop, (600, 196), mask)
    d.rectangle([600, 196, 1160, 454], outline=(220, 223, 228), width=1)

    tracked(d, (600, 468), f'REAL JIRA CAPTURE  ·  {shown} ROWS, {numbers[3]} CANNOT BE SCORED', font('sansb', 13), INK, 0.5)
    tracked(d, (600, 492), 'NOT A MOCK-UP  ·  COVER IS A DESIGNED GRAPHIC', font('sans', 11), MUTED, 0.5)
    tracked(d, (600, 534), 'Release sheet 3/9  ·  one name to ask  ·  four items cannot be sorted', font('sans', 14), INK)
    tracked(d, (600, 588), 'SOURCE: preview/pack-en.md  ·  the pack a judge downloads, unchanged', font('sans', 11), MUTED)

    img.save(OUT, optimize=True)

    def digest(path):
        with open(path, 'rb') as fh:
            return hashlib.sha256(fh.read()).hexdigest()

    spec = {
        'generatedBy': 'preview/make-cover.py',
        'kind': 'designed cover graphic, not a live site capture',
        'output': os.path.relpath(OUT, ROOT).replace('\\', '/'),
        'outputSha256': digest(OUT),
        'inputs': {
            'pack': 'preview/pack-en.md',
            'packSha256': digest(PACK),
            'packScanned': scanned,
            'appView': 'preview/jira-live/app-page.png',
            'appViewSha256': digest(APP_VIEW),
        },
        'numbers': numbers,
        'labels': labels,
        'headline': 'Monday you inherit a project. Monday you hand back a pack.',
    }
    with open(SPEC, 'w', encoding='utf-8') as fh:
        json.dump(spec, fh, indent=2, ensure_ascii=False)
        fh.write('\n')
    print(json.dumps({'out': OUT, 'bytes': os.path.getsize(OUT), 'size': [W, H], 'numbers': numbers}, indent=2))


if __name__ == '__main__':
    main()
