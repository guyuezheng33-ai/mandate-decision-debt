"""Rebuild the Devpost cover as a designed graphic for the shipped v2 product.

Inputs are the already-captured live audit (runs/real-audit-mobl-30.json) and the
current app view render (preview/shot-top.png). The output is explicitly a cover
design, not a live Jira capture: the embedded app view is rendered from the audit
and the caption says so.

Run with a Python that has Pillow:
  <python> preview/make-cover.py [output.png]
"""

import hashlib
import json
import os
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUN = os.path.join(ROOT, 'runs', 'real-audit-mobl-30.json')
APP_VIEW = os.path.join(ROOT, 'preview', 'shot-top.png')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'preview', 'devpost-cover.png')
SPEC = os.path.join(ROOT, 'preview', 'cover-spec.json')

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


def main():
    with open(RUN, 'r', encoding='utf-8') as fh:
        run = json.load(fh)
    counts = run['counts']
    assert counts == {'stale': 1, 'missing': 28, 'unknown': 1}, counts
    n_items = len(run['rows'])
    assert n_items == 30, n_items
    # Strip labels come from the shipped project view (preview/shot-top.png) and
    # the archived numbering in docs/VIDEO-CUT.md. No number is invented here.
    numbers = [0, 1, 28, 1]
    labels = ['pick up', 'ask first', 'get on record', 'cannot sort']

    img = Image.new('RGB', (W, H), PAPER)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, 560, H], fill=NAVY)

    tracked(d, (48, 42), 'MANDATE', font('sansb', 30), WHITE, 2)
    tracked(d, (48, 84), 'HANDOVER PACK  /  JIRA', font('sans', 15), GOLD, 1)

    headline = 'Monday you inherit\na project. Monday\nyou hand back a pack.'
    hf = fit_text(d, 'serifb', 46, 'you hand back a pack.', 470)
    d.multiline_text((48, 148), headline, font=hf, fill=WHITE, spacing=8)

    rows = [
        ('0', 'safe to pick up tomorrow', GOLD),
        ('1', 'ask first  ·  Alana Grant  ·  1,703 days', RED),
        ('28', 'get a record before you touch them', GOLD),
    ]
    y = 368
    for number, label, color in rows:
        d.text((48, y), number, font=font('serifb', 32), fill=color)
        tracked(d, (116, y + 8), label, font('sans', 16), WHITE)
        y += 55

    tracked(d, (48, 588), 'CODEGEIST 2026  ·  APPS FOR SOFTWARE TEAMS', font('sans', 12), MUTED, 1)

    # Right: the four real strip numbers, then the current app view render.
    tracked(d, (600, 42), 'MOBL  ·  30 WORK ITEMS  ·  LIVE AUDIT RUN', font('sansb', 15), INK, 1)
    for i, (number, label) in enumerate(zip(numbers, labels)):
        x = 600 + i * 145
        rounded(d, [x, 78, x + 133, 174], 8, WHITE, outline=(220, 223, 228))
        d.text((x + 12, 88), str(number), font=font('serifb', 38), fill=RED if number == 1 else INK)
        tracked(d, (x + 12, 142), label.upper(), font('sans', 11), MUTED, 0.5)

    source = Image.open(APP_VIEW).convert('RGB')
    crop = source.crop((40, 44, 2090, 866))
    target_w, target_h = 560, 258
    crop = crop.resize((target_w, target_h), Image.LANCZOS)
    mask = Image.new('L', (target_w, target_h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, target_w - 1, target_h - 1], radius=8, fill=255)
    img.paste(crop, (600, 196), mask)
    d.rectangle([600, 196, 1160, 454], outline=(220, 223, 228), width=1)

    tracked(d, (600, 468), 'APP VIEW RENDERED FROM THE LIVE 30-ITEM AUDIT', font('sansb', 13), INK, 0.5)
    tracked(d, (600, 492), 'NOT A LIVE SITE CAPTURE  ·  COVER IS A DESIGNED GRAPHIC', font('sans', 11), MUTED, 0.5)
    tracked(d, (600, 534), 'Release sheet 3/9  ·  one name to ask  ·  three blank signature slots', font('sans', 14), INK)
    tracked(d, (600, 588), 'SOURCE: runs/real-audit-mobl-30.json  ·  preview/pack-en.md', font('sans', 11), MUTED)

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
            'audit': 'runs/real-audit-mobl-30.json',
            'auditSha256': digest(RUN),
            'appView': 'preview/shot-top.png',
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
