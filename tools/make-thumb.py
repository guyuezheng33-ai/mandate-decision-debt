import os
from PIL import Image, ImageDraw, ImageFont

ASSETS = r"D:\桌面\Codegeist 2026\decision-debt\site\assets"
left = Image.open(os.path.join(ASSETS, "gap-left.png")).convert("RGB")
right = Image.open(os.path.join(ASSETS, "gap-right.png")).convert("RGB")

W, H = 1200, 630
BG = (10, 14, 19)
canvas = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(canvas)

bold = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 34)
small = ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf", 20)
mono = ImageFont.truetype(r"C:\Windows\Fonts\consola.ttf", 17)

d.text((56, 44), "Nothing on the left is broken.", font=bold, fill=(232, 238, 245))
d.text((56, 86), "That is the problem.", font=bold, fill=(226, 122, 84))

# two panels
pad = 56
gap = 22
top = 150
bottom = H - 92
pw = (W - pad * 2 - gap) // 2
ph = bottom - top


def fit(img, bw, bh):
    r = min(bw / img.width, bh / img.height)
    return img.resize((max(1, int(img.width * r)), max(1, int(img.height * r))), Image.LANCZOS)


for i, (img, label) in enumerate(((left, "JIRA · ALL WORK · 50 of 53"), (right, "MANDATE · SAME PROJECT"))):
    x = pad + i * (pw + gap)
    panel = Image.new("RGB", (pw, ph), (17, 24, 33))
    im = fit(img, pw - 2, ph - 2)
    panel.paste(im, ((pw - im.width) // 2, (ph - im.height) // 2))
    canvas.paste(panel, (x, top))
    d.text((x + 10, top - 26), label, font=mono, fill=(150, 163, 178))

d.text((pad, H - 62), "28 of 30 items have no record of who authorised the decision · one approval unreviewed for 1,703 days",
       font=small, fill=(196, 207, 219))
d.text((W - pad - 210, H - 30), "mandate · decision debt", font=mono, fill=(120, 132, 146))

out = r"D:\桌面\Codegeist 2026\decision-debt\docs\gallery-1212\thumb-side-by-side.png"
canvas.save(out, optimize=True)
print(out, os.path.getsize(out), canvas.size)