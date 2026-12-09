"""몽냥이 움직이는 이모티콘(GIF) 생성기.

make_emoticons.py 의 그림을 그대로 쓰고, 캐릭터 레이어에 흔들기/점프/두근두근 같은
움직임을 프레임별로 적용한다. 문구는 고정해서 읽기 쉽게 둔다.
실행: python3 make_gifs.py   (결과: gif/*.gif, preview_anim.gif)
"""
import math
import os

from PIL import Image, ImageDraw

import make_emoticons as me

SIZE, S = me.SIZE, me.S
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "gif")
FRAMES = 16          # 프레임 수
DURATION = 70        # 프레임당 ms  → 한 바퀴 약 1.1초


class SplitPen(me.Pen):
    """캐릭터와 큰 문구를 다른 레이어에 그린다."""

    def __init__(self):
        super().__init__()
        self.timg = Image.new("RGBA", self.img.size, (0, 0, 0, 0))
        self.td = ImageDraw.Draw(self.timg)


# ---------------------------------------------------------------- 움직임
# 각 함수는 t(0~1) 를 받아 (dx, dy, 회전각, 가로배율, 세로배율) 을 돌려준다.
# 회전·배율의 기준점은 캐릭터 발밑(180, 265).
def sway(amp):
    return lambda t: (0, 0, amp * math.sin(2 * math.pi * t), 1, 1)


def bounce(height, squash=0.08):
    def f(t):
        h = abs(math.sin(math.pi * t * 2))           # 두 번 콩콩
        land = max(0, 1 - h * 4)                      # 착지 순간 찌그러짐
        return (0, -height * h, 0, 1 + squash * land, 1 - squash * land)
    return f


def shake(amp, speed=4, rot=0):
    return lambda t: (amp * math.sin(2 * math.pi * t * speed), 0,
                      rot * math.sin(2 * math.pi * t * speed + 1), 1, 1)


def pulse(amt):
    def f(t):  # 두근-두근 (심장박동처럼 두 번)
        k = max(math.sin(2 * math.pi * t * 2), 0) ** 3
        return (0, 0, 0, 1 + amt * k, 1 + amt * k)
    return f


def nod(depth):
    def f(t):
        k = (1 - math.cos(2 * math.pi * t)) / 2
        return (0, depth * k, 0, 1 + 0.03 * k, 1 - 0.07 * k)
    return f


def melt(t):
    k = (1 - math.cos(2 * math.pi * t)) / 2
    return (0, 0, 0, 1 + 0.07 * k, 1 - 0.10 * k)


def laugh(t):
    dx, _, r, _, _ = shake(0, 4, 5)(t)
    return (dx, -8 * abs(math.sin(2 * math.pi * t * 2)), r, 1, 1)


def heol(t):  # 처음에 '헉!' 하고 커졌다가 덜덜
    pop = math.exp(-t * 8) * 0.15
    return (3 * math.sin(2 * math.pi * t * 8), 0, 0, 1 + pop, 1 + pop)


def sorry(t):
    return (2 * math.sin(2 * math.pi * t * 8), 4 * (1 - math.cos(2 * math.pi * t)) / 2,
            0, 1, 1)


MOTIONS = {
    "01_hello": sway(8),
    "02_lol": laugh,
    "03_thanks": nod(14),
    "04_wanna_go_home": melt,
    "05_okay": bounce(18),
    "06_heol": heol,
    "07_love": pulse(0.08),
    "08_hungry": shake(6, speed=1, rot=3),
    "09_sleepy": sway(4),
    "10_angry": shake(6, speed=6),
    "11_fighting": bounce(30, 0.12),
    "12_sorry": sorry,
}


def transform(layer, dx, dy, ang, sx, sy):
    """기준점(발밑) 기준으로 확대·회전·이동을 한 번의 아핀 변환으로 적용."""
    ax, ay = 180 * S, 265 * S
    tx, ty = ax + dx * S, ay + dy * S
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    a, b, d, e = c / sx, -s / sx, s / sy, c / sy
    data = (a, b, ax - a * tx - b * ty, d, e, ay - d * tx - e * ty)
    return layer.transform(layer.size, Image.AFFINE, data, resample=Image.BICUBIC)


def to_gif_frame(im):
    """RGBA → 투명색(255번)을 가진 팔레트 이미지."""
    alpha = im.getchannel("A")
    # 투명 부분을 흰색 위에 얹어 색을 뽑는다: 투명을 지원하지 않는 앱이 배경을 채워도 검은 테두리 대신 흰색이 된다.
    flat = Image.alpha_composite(Image.new("RGBA", im.size, (255, 255, 255, 255)), im).convert("RGB")
    p = flat.quantize(colors=255, method=Image.Quantize.MEDIANCUT)
    pal = p.getpalette()[:765]
    pal += [255] * (765 - len(pal))
    p.putpalette(pal + [255, 255, 255])
    p.paste(255, mask=alpha.point(lambda a: 255 if a < 110 else 0))
    return p


def save_gif(frames, path, transparent=True):
    if transparent:
        fr = [to_gif_frame(f) for f in frames]
        fr[0].save(path, save_all=True, append_images=fr[1:], duration=DURATION,
                   loop=0, disposal=2, transparency=255, optimize=False)
    else:
        fr = [f.convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT)
              for f in frames]
        fr[0].save(path, save_all=True, append_images=fr[1:], duration=DURATION,
                   loop=0, optimize=False)


def main():
    os.makedirs(OUT, exist_ok=True)
    all_frames = []
    for name, fn in me.STICKERS:
        key = name[:-4]
        p = SplitPen()
        fn(p)
        motion = MOTIONS[key]
        frames = []
        for i in range(FRAMES):
            layer = transform(p.img, *motion(i / FRAMES))
            layer.alpha_composite(p.timg)
            frames.append(layer.resize((SIZE, SIZE), Image.LANCZOS))
        save_gif(frames, os.path.join(OUT, key + ".gif"))
        all_frames.append(frames)
        print("saved", key + ".gif")

    # 미리보기 (4x3, 칸당 200px, 흰 배경)
    cell, pad, cols = 200, 12, 4
    rows = math.ceil(len(all_frames) / cols)
    sheet_frames = []
    for i in range(FRAMES):
        sheet = Image.new("RGBA", (cols * (cell + pad) + pad, rows * (cell + pad) + pad),
                          (252, 247, 240, 255))
        d = ImageDraw.Draw(sheet)
        for j, frames in enumerate(all_frames):
            x, y = pad + (j % cols) * (cell + pad), pad + (j // cols) * (cell + pad)
            d.rounded_rectangle([x, y, x + cell, y + cell], 16, fill=(255, 255, 255, 255))
            sheet.alpha_composite(frames[i].resize((cell, cell), Image.LANCZOS), (x, y))
        sheet_frames.append(sheet)
    save_gif(sheet_frames, os.path.join(HERE, "preview_anim.gif"), transparent=False)
    print("saved preview_anim.gif")


if __name__ == "__main__":
    main()
