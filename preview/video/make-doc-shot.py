# Regenerate preview/shot-doc.png straight from preview/pack-en.md.
#
# Why this file exists: the 0:56 shot in the demo is a picture of the exported
# pack. If that picture is drawn by hand it drifts away from what `npm run pack`
# actually writes -- and then the caption promises a page the product does not
# produce. So the shot is rendered from the artifact itself: change the pack,
# re-run this script, and the frame follows.
#
#   python preview/video/make-doc-shot.py
#
# Output: preview/shot-doc.png, 1960x1400, the exact crop build-handover.py takes.
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
PREV = os.path.dirname(ROOT)
SRC = os.path.join(PREV, 'pack-en.md')
OUT = os.path.join(PREV, 'shot-doc.png')

W, H = 1960, 1400
PAD_X, PAD_TOP = 56, 34
LINE_H, SIZE = 58, 36
MONO = 'C:/Windows/Fonts/consola.ttf'
MONOB = 'C:/Windows/Fonts/consolab.ttf'
INK, MUTED = (27, 35, 48), (139, 148, 158)


def main():
    lines = open(SRC, encoding='utf-8').read().replace('\t', '    ').split('\n')
    im = Image.new('RGB', (W, H), (255, 255, 255))
    d = ImageDraw.Draw(im)

    # The line the product itself puts above a copied pack.
    d.text((PAD_X, PAD_TOP), 'handover-mobl.md  ·  copied from the project page',
           font=ImageFont.truetype(MONO, 30), fill=MUTED)
    d.line((PAD_X, 104, W - PAD_X, 104), fill=(236, 238, 241), width=2)

    y = 132
    shown = 0
    for raw in lines:
        if y + LINE_H * 2 > H - 24:
            break
        line = raw.rstrip()
        if line.startswith('## '):
            d.text((PAD_X, y), line, font=ImageFont.truetype(MONOB, SIZE), fill=(11, 18, 32))
        elif line.startswith('# '):
            d.text((PAD_X, y), line, font=ImageFont.truetype(MONOB, SIZE), fill=(11, 18, 32))
        elif line:
            d.text((PAD_X, y), line, font=ImageFont.truetype(MONO, SIZE), fill=INK)
        y += LINE_H
        shown += 1

    # 页面到底了还没印完：明说还剩多少行，别让裁切线冒充文件结尾。
    rest = len(lines) - shown
    if rest > 0:
        d.text((PAD_X, y + 4), f'... {rest} more lines in this file',
               font=ImageFont.truetype(MONO, SIZE), fill=MUTED)

    im.save(OUT)
    print(f'{OUT}  {im.width}x{im.height}  lines_drawn={shown}  total_lines={len(lines)}')


if __name__ == '__main__':
    main()