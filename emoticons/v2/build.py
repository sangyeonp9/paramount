"""v2 빌드: stickers.html 을 Chromium 으로 렌더한 프레임을 GIF/PNG 로 묶는다.

실행: python3 build.py                       (덤덤냥: stickers.html → out/, out_small/)
      python3 build.py jindo.html jindo        (진도리: → jindo/out/, jindo/out_small/)
      python3 build.py jindo2.html jindo2      (진도리 시즌2)
      python3 build.py yeti.html yeti          (뭉티)
      python3 build.py yeti_motion.html yeti_motion  (뭉티 무대사 모션팩)
필요: node + playwright(크로미움), Pillow
"""
import glob
import math
import os
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from make_gifs import save_gif  # noqa: E402

FRAMES, DURATION = 16, 80
STILL = {"05_form": 12, "11_hyunta": 12, "04_T": 12, "13_form": 12, "02_peek": 8, "13_heol": 1, "16_charge": 12, "13_snowball": 10, "08_hide": 4, "12_away": 6, "m12_faint": 12, "m14_peek": 6, "m13_kiss": 8, "m06_lol": 0, "m02_fingerheart": 6, "m08_clap": 4}  # 정지 PNG 로 쓸 프레임 (기본 4)


def clean_png(im):
    """완전히 투명한 픽셀의 숨은 색을 흰색으로: 투명을 무시하는 앱에서도 배경이 검게 나오지 않는다."""
    white = Image.new("RGBA", im.size, (255, 255, 255, 0))
    return Image.composite(im, white, im.getchannel("A").point(lambda a: 255 if a else 0))


def main(html="stickers.html", sub=""):
    base = os.path.join(HERE, sub)
    tmp = tempfile.mkdtemp(prefix="frames_")
    subprocess.run(["node", os.path.join(HERE, "render.js"), tmp, str(FRAMES), html], check=True)
    ids = sorted({os.path.basename(p).split("__")[0] for p in glob.glob(f"{tmp}/*.png")})
    sizes = {360: os.path.join(base, "out"), 180: os.path.join(base, "out_small"), 120: os.path.join(base, "out_tiny")}
    anims = {px: [] for px in sizes}
    for id_ in ids:
        raw = [Image.open(f"{tmp}/{id_}__{i:02d}.png").convert("RGBA") for i in range(FRAMES)]
        for px, root in sizes.items():
            os.makedirs(f"{root}/gif", exist_ok=True)
            os.makedirs(f"{root}/png", exist_ok=True)
            frames = [f.resize((px, px), Image.LANCZOS) for f in raw]
            save_gif(frames, f"{root}/gif/{id_}.gif")
            clean_png(frames[STILL.get(id_, 4)]).save(f"{root}/png/{id_}.png")
            anims[px].append(frames)
        print("built", id_)

    # 미리보기 (360 기준, 칸 200px)
    cell, pad, cols = 200, 12, 4
    rows = math.ceil(len(ids) / cols)
    def sheet(i):
        sh = Image.new("RGBA", (cols * (cell + pad) + pad, rows * (cell + pad) + pad), (247, 244, 240, 255))
        d = ImageDraw.Draw(sh)
        for j, fr in enumerate(anims[360]):
            x, y = pad + (j % cols) * (cell + pad), pad + (j // cols) * (cell + pad)
            d.rounded_rectangle([x, y, x + cell, y + cell], 16, fill=(255, 255, 255, 255))
            sh.alpha_composite(fr[i].resize((cell, cell), Image.LANCZOS), (x, y))
        return sh
    save_gif([sheet(i) for i in range(FRAMES)], os.path.join(base, "preview_anim.gif"), transparent=False)
    sheet(4).convert("RGB").save(os.path.join(base, "preview.png"))
    print("previews done")


if __name__ == "__main__":
    main(*sys.argv[1:3])
