import os
from PIL import Image

APP = r"C:\Users\Admin\AppData\Local\Temp\gcu-a64de07b-60b1-4e61-b4d7-0b93296c135c.png"
LIST = r"C:\Users\Admin\AppData\Local\Temp\gcu-9c1b3a1b-1ae2-4fa5-b83c-4342d90583b0.png"
OUT = r"D:\桌面\Codegeist 2026\decision-debt\site\assets"

app = Image.open(APP)
lst = Image.open(LIST)
print("app", app.size, "list", lst.size)

# hero: keep breadcrumb + tab strip + app body (proves it runs inside Jira)
hero = app.crop((300, 100, 1280, 885))
hero.save(os.path.join(OUT, "jira-page.png"), optimize=True)
print("hero", hero.size)

# right panel: Mandate app view of the same project
right = app.crop((340, 163, 1245, 880))
right.save(os.path.join(OUT, "gap-right.png"), optimize=True)
print("right", right.size)

# left panel: native Jira list, every row assigned, 50 of 53
left = lst.crop((18, 66, len_width := lst.size[0] - 14, lst.size[1] - 16))
left.save(os.path.join(OUT, "gap-left.png"), optimize=True)
print("left", left.size)

for f in ("jira-page.png", "gap-left.png", "gap-right.png"):
    p = os.path.join(OUT, f)
    print(f, os.path.getsize(p), Image.open(p).size)