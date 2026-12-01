# Prepare Marketplace listing assets at official dimensions.
# Source: submission/gallery live captures (originals untouched).
#   primary screenshots 1840x900 ; highlight crops 580x330.
import os
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(ROOT)
GALLERY = os.path.join(os.path.dirname(REPO), 'submission', 'gallery')
OUT = os.path.join(ROOT, 'listing-assets')
os.makedirs(OUT, exist_ok=True)

def cover(src, w, h, box=None):
    im = Image.open(src).convert('RGB')
    if box:
        im = im.crop(box)
    r = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * r + 1), int(im.height * r + 1)), Image.LANCZOS)
    x = (im.width - w) // 2
    y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def fit_pad(src, w, h, box=None):
    im = Image.open(src).convert('RGB')
    if box:
        im = im.crop(box)
    r = min(w / im.width, h / im.height)
    im = im.resize((max(1, int(im.width * r)), max(1, int(im.height * r))), Image.LANCZOS)
    canvas = Image.new('RGB', (w, h), (255, 255, 255))
    canvas.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
    return canvas

jobs = [
    # primary 1840x900 : full-context live captures
    ('cover', '04-live-context-mobl57.png', 'primary-1-context.png', 1840, 900, None),
    ('cover', '02-checks-mobl57.png', 'primary-2-checks.png', 1840, 900, None),
    ('pad', '03-no-record-mobl56.png', 'primary-3-no-record.png', 1840, 900, None),
    # highlight 580x330 : receipt / no-record (fit, white pad)
    ('pad', '01-receipt-mobl57.png', 'highlight-1-receipt.png', 580, 330, None),
    ('pad', '03-no-record-mobl56.png', 'highlight-2-no-record.png', 580, 330, None),
    # H3 crop from the six-checks band of 02 (x0,y0,x1,y1)
    ('pad', '02-checks-mobl57.png', 'highlight-3-checks.png', 580, 330, (380, 895, 1300, 1030)),
    # UPM banner 1120x548 : brand cover crop
    ('cover', '00-cover.png', 'banner-upm.png', 1120, 548, None),
]

for mode, src, dst, w, h, box in jobs:
    fn = cover if mode == 'cover' else fit_pad
    im = fn(os.path.join(GALLERY, src), w, h, box)
    im.save(os.path.join(OUT, dst))
    print(dst, im.size)
