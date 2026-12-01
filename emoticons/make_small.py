"""작은 사이즈 이모티콘 만들기 (몽냥이 + 덤덤냥).

고해상도로 다시 그린 뒤 원하는 크기로 줄여서 가장자리가 깨끗하다.
실행: python3 make_small.py [픽셀]     (기본 180 → 180x180)
결과: small_<픽셀>/mongnyang/{png,gif}, small_<픽셀>/deadpan/{png,gif}
"""
import os
import sys

from PIL import Image

import make_deadpan as dp
import make_emoticons as me
import make_gifs as mg

HERE = os.path.dirname(os.path.abspath(__file__))


def shrink(img, px):
    return img.resize((px, px), Image.LANCZOS)


def main(px):
    root = os.path.join(HERE, f"small_{px}")
    for d in ("mongnyang/png", "mongnyang/gif", "deadpan/png", "deadpan/gif"):
        os.makedirs(os.path.join(root, d), exist_ok=True)

    # 몽냥이
    for name, fn in me.STICKERS:
        key = name[:-4]
        p = me.Pen()
        fn(p)
        shrink(p.img, px).save(os.path.join(root, "mongnyang/png", key + ".png"))
        sp = mg.SplitPen()
        fn(sp)
        frames = []
        for i in range(mg.FRAMES):
            layer = mg.transform(sp.img, *mg.MOTIONS[key](i / mg.FRAMES))
            layer.alpha_composite(sp.timg)
            frames.append(shrink(layer, px))
        mg.save_gif(frames, os.path.join(root, "mongnyang/gif", key + ".gif"))
        print("몽냥이", key)

    # 덤덤냥
    for key, fn, still_t in dp.STICKERS:
        def full(t):
            p = dp.SplitPen()
            fn(p, t)
            p.img.alpha_composite(p.timg)
            return p.img
        shrink(full(still_t), px).save(os.path.join(root, "deadpan/png", key + ".png"))
        frames = [shrink(full(i / dp.FRAMES), px) for i in range(dp.FRAMES)]
        mg.save_gif(frames, os.path.join(root, "deadpan/gif", key + ".gif"))
        print("덤덤냥", key)


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 180)
