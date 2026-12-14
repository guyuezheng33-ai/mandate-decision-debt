# 2026-12-14 · 从 12-13 真机整屏（含判决带）切出视频要用的四块。
# 源图：site/assets/jira-page.png（980×785，12-13 真机裁切，带 NO CALL 判决带与页脚口径）
# 输出：preview/jira-live/app-page-1214.png / app-rows-1214.png / app-bottom-1214.png / app-buttons-1214.png
import os
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(ROOT))
SRC = os.path.join(REPO, 'site', 'assets', 'jira-page.png')
OUT = os.path.join(os.path.dirname(ROOT), 'jira-live')

src = Image.open(SRC).convert('RGB')
print('src', src.size)

# 坐标以 980×785 为准（12-13 整屏）；改版后需重测
crops = {
    'app-page-1214.png': (0, 0, 980, 760),
    'app-rows-1214.png': (50, 345, 935, 628),
    # 页脚镜头要占住画面，不能是一根 7:1 的细条：上带两行明细做上下文（旧片 app-bottom.png 也是 4:1）
    'app-bottom-1214.png': (50, 524, 935, 742),
    'app-buttons-1214.png': (50, 255, 430, 350),
}
for name, box in crops.items():
    im = src.crop(box)
    p = os.path.join(OUT, name)
    im.save(p)
    print(name, im.size, os.path.getsize(p))