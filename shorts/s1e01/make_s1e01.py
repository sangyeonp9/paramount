#!/usr/bin/env python3
"""《2040, 평범한 하루》 시즌 1 · 1화 《불과 칼이 사라진 부엌》 60초 애니매틱 생성기.

노션의 'Claude 수정안' 대본을 그대로 장면으로 옮긴 1080x1920(9:16) 쇼츠 영상을 만든다.
그림은 모두 코드로 그리고, 음악·효과음도 numpy로 합성한다. 대사와 내레이션은 자막으로 넣는다.

사용법:
    python3 make_s1e01.py 출력.mp4 [--fonts 폰트폴더] [--preview 초]

필요한 것: Python 3, Pillow, numpy, ffmpeg. 폰트 폴더에 나눔 폰트가 없으면 자동으로 받는다.
"""
import argparse
import math
import os
import random
import subprocess
import sys
import tempfile
import urllib.request
import wave
from functools import lru_cache
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920          # 최종 해상도
W0, H0 = 720, 1280         # 장면을 그리는 해상도 (부드럽게 확대된다)
FPS = 24
DUR = 60.0
SR = 44100

FONT_FILES = {
    "myeongjo": "NanumMyeongjo-ExtraBold.ttf",
    "gothic": "NanumGothic-ExtraBold.ttf",
    "gothic_b": "NanumGothic-Bold.ttf",
}
FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/{}/{}"
FONT_DIR = None  # main()에서 정한다


# ---------------------------------------------------------------- 공통 도구
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def seg(t, a, b):
    """t가 a→b 사이에서 0→1로 가는 진행도."""
    return clamp((t - a) / (b - a))


def ease(u):
    return u * u * (3 - 2 * u)


def lerp(a, b, u):
    return a + (b - a) * u


def lc(c1, c2, u):
    return tuple(int(round(lerp(a, b, u))) for a, b in zip(c1, c2))


def fade_window(t, a, b, f=0.25):
    """a~b 동안 보이고, 앞뒤 f초 동안 서서히 나타나고 사라지는 투명도."""
    if t < a or t > b:
        return 0.0
    return clamp(min((t - a) / f, (b - t) / f))


def font(name, size):
    return _font(name, size)


@lru_cache(maxsize=64)
def _font(name, size):
    return ImageFont.truetype(os.path.join(FONT_DIR, FONT_FILES[name]), size)


def ensure_fonts(folder):
    os.makedirs(folder, exist_ok=True)
    for fn in FONT_FILES.values():
        path = os.path.join(folder, fn)
        if os.path.exists(path):
            continue
        family = "nanummyeongjo" if "Myeongjo" in fn else "nanumgothic"
        print(f"폰트 받는 중: {fn}")
        urllib.request.urlretrieve(FONT_URL.format(family, fn), path)


def vgrad(w, h, top, bottom):
    return _vgrad(w, h, tuple(top), tuple(bottom))


@lru_cache(maxsize=32)
def _vgrad(w, h, top, bottom):
    u = np.linspace(0, 1, h)[:, None, None]
    arr = (np.array(top)[None, None, :] * (1 - u) + np.array(bottom)[None, None, :] * u)
    arr = np.repeat(arr, w, axis=1).astype(np.uint8)
    return Image.fromarray(arr, "RGB")


@lru_cache(maxsize=8)
def radial(w, h, cx, cy, r, color, power=1.6):
    """가운데가 진하고 바깥으로 갈수록 투명해지는 RGBA 빛."""
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    a = np.clip(1 - d, 0, 1) ** power
    arr = np.zeros((h, w, 4), np.uint8)
    arr[..., :3] = color
    arr[..., 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


@lru_cache(maxsize=2)
def vignette(w, h, strength=200):
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2) / 1.42
    a = np.clip((d - 0.45) / 0.55, 0, 1) ** 1.5
    arr = np.zeros((h, w, 4), np.uint8)
    arr[..., 3] = (a * strength).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def add_light(img, light, alpha=1.0):
    """RGBA 빛을 더하기(스크린) 방식으로 얹는다."""
    if alpha <= 0:
        return img
    base = np.asarray(img).astype(np.float32)
    l = np.asarray(light).astype(np.float32)
    a = (l[..., 3:4] / 255.0) * alpha
    out = base + (l[..., :3] - base * 0.0) * a * 0.9
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")


def over(img, rgba, alpha=1.0):
    """RGBA를 일반 합성으로 얹는다."""
    if alpha <= 0:
        return img
    if alpha < 1:
        arr = np.asarray(rgba).copy()
        arr[..., 3] = (arr[..., 3] * alpha).astype(np.uint8)
        rgba = Image.fromarray(arr, "RGBA")
    out = img.convert("RGBA")
    out.alpha_composite(rgba)
    return out.convert("RGB")


def tint(img, color, alpha):
    if alpha <= 0:
        return img
    return Image.blend(img, Image.new("RGB", img.size, color), alpha)


def rot(pts, cx, cy, ang, s=1.0):
    ca, sa = math.cos(ang), math.sin(ang)
    return [(cx + s * (x * ca - y * sa), cy + s * (x * sa + y * ca)) for x, y in pts]


# ---------------------------------------------------------------- 캐릭터·소품
def draw_kongi(d, cx, by, s=1.0, eye=(90, 230, 255), shake=0.0, blink=False, back=False):
    """구형 가사 로봇 '콩이'. cx=가운데, by=바닥 y."""
    x = cx + shake
    body = (205, 214, 222)
    dark = (120, 132, 145)
    # 바퀴
    d.ellipse([x - 70 * s, by - 34 * s, x - 14 * s, by], fill=(60, 66, 74))
    d.ellipse([x + 14 * s, by - 34 * s, x + 70 * s, by], fill=(60, 66, 74))
    # 몸통
    d.rounded_rectangle([x - 85 * s, by - 190 * s, x + 85 * s, by - 26 * s], radius=40 * s, fill=body, outline=dark, width=max(1, int(4 * s)))
    d.rounded_rectangle([x - 50 * s, by - 150 * s, x + 50 * s, by - 80 * s], radius=14 * s, fill=(185, 195, 205))
    # 찌그러진 자국 (5년 차)
    d.arc([x + 30 * s, by - 120 * s, x + 70 * s, by - 90 * s], 200, 320, fill=dark, width=max(1, int(3 * s)))
    # 팔
    d.rounded_rectangle([x - 110 * s, by - 170 * s, x - 82 * s, by - 90 * s], radius=12 * s, fill=body, outline=dark, width=max(1, int(3 * s)))
    d.rounded_rectangle([x + 82 * s, by - 170 * s, x + 110 * s, by - 90 * s], radius=12 * s, fill=body, outline=dark, width=max(1, int(3 * s)))
    # 목·머리
    d.rectangle([x - 14 * s, by - 210 * s, x + 14 * s, by - 186 * s], fill=dark)
    d.rounded_rectangle([x - 95 * s, by - 330 * s, x + 95 * s, by - 205 * s], radius=46 * s, fill=body, outline=dark, width=max(1, int(4 * s)))
    # 안테나
    d.line([x + 40 * s, by - 330 * s, x + 58 * s, by - 372 * s], fill=dark, width=max(1, int(5 * s)))
    d.ellipse([x + 50 * s, by - 384 * s, x + 68 * s, by - 366 * s], fill=eye)
    if back:
        d.rounded_rectangle([x - 60 * s, by - 300 * s, x + 60 * s, by - 236 * s], radius=20 * s, fill=(175, 185, 196))
        # 옆으로 새어 나오는 눈빛
        d.ellipse([x + 78 * s, by - 282 * s, x + 100 * s, by - 252 * s], fill=eye)
        return
    # 얼굴 화면
    d.rounded_rectangle([x - 72 * s, by - 308 * s, x + 72 * s, by - 228 * s], radius=30 * s, fill=(22, 28, 36))
    if blink:
        d.line([x - 44 * s, by - 268 * s, x - 16 * s, by - 268 * s], fill=eye, width=max(1, int(6 * s)))
        d.line([x + 16 * s, by - 268 * s, x + 44 * s, by - 268 * s], fill=eye, width=max(1, int(6 * s)))
    else:
        d.ellipse([x - 46 * s, by - 286 * s, x - 14 * s, by - 250 * s], fill=eye)
        d.ellipse([x + 14 * s, by - 286 * s, x + 46 * s, by - 250 * s], fill=eye)


def draw_person(d, cx, top, s, skin, hair, shirt, long_hair=False, smile=0.0, glasses=None):
    """가슴 위까지 보이는 사람 (식탁 장면용)."""
    # 몸
    d.rounded_rectangle([cx - 105 * s, top + 150 * s, cx + 105 * s, top + 420 * s], radius=60 * s, fill=shirt)
    d.rectangle([cx - 22 * s, top + 120 * s, cx + 22 * s, top + 160 * s], fill=skin)
    if long_hair:
        d.rounded_rectangle([cx - 78 * s, top - 10 * s, cx + 78 * s, top + 180 * s], radius=60 * s, fill=hair)
    # 얼굴
    d.ellipse([cx - 62 * s, top, cx + 62 * s, top + 140 * s], fill=skin)
    # 머리
    d.chord([cx - 68 * s, top - 14 * s, cx + 68 * s, top + 96 * s], 180, 360, fill=hair)
    # 눈
    ey = top + 70 * s
    for ex in (cx - 24 * s, cx + 24 * s):
        if smile > 0.5:
            d.arc([ex - 10 * s, ey - 6 * s, ex + 10 * s, ey + 8 * s], 200, 340, fill=(40, 28, 22), width=max(1, int(4 * s)))
        else:
            d.ellipse([ex - 6 * s, ey - 7 * s, ex + 6 * s, ey + 7 * s], fill=(40, 28, 22))
    if glasses:
        d.rounded_rectangle([cx - 46 * s, ey - 14 * s, cx + 46 * s, ey + 12 * s], radius=8 * s, outline=glasses, width=max(1, int(3 * s)))
    # 입
    my = top + 104 * s
    if smile > 0:
        d.arc([cx - 22 * s, my - 14 * s, cx + 22 * s, my + 10 * s], 15, 165, fill=(150, 60, 50), width=max(1, int(4 * s)))
    else:
        d.line([cx - 12 * s, my, cx + 12 * s, my], fill=(150, 60, 50), width=max(1, int(3 * s)))


def draw_flame(d, cx, by, t, s=1.0, alpha=1.0):
    """캠핑 버너의 파란 불꽃."""
    if alpha <= 0:
        return
    for i in range(7):
        ph = t * 9 + i * 1.7
        off = (i - 3) * 13 * s
        hgt = (52 + 16 * math.sin(ph) + 9 * math.sin(ph * 2.3)) * s * alpha
        wid = 11 * s
        d.polygon([(cx + off - wid, by), (cx + off + wid, by), (cx + off + 3 * math.sin(ph), by - hgt)], fill=(70, 140, 255))
        d.polygon([(cx + off - wid * 0.5, by), (cx + off + wid * 0.5, by), (cx + off, by - hgt * 0.55)], fill=(200, 230, 255))
    d.polygon([(cx - 26 * s, by), (cx + 26 * s, by), (cx + 4 * math.sin(t * 7), by - 64 * s * alpha)], fill=(255, 170, 80))


# ---------------------------------------------------------------- 정적 배경 (한 번만 그림)
@lru_cache(maxsize=1)
def city_layers():
    """차가운 미래 도시. 원경·근경 두 장(가로로 넓게)."""
    rnd = random.Random(2040)
    layers = []
    for li, (cnt, hmin, hmax, col, wincol) in enumerate([
        (26, 520, 1000, (46, 62, 80), (120, 190, 215)),
        (18, 330, 760, (24, 34, 46), (140, 220, 240)),
    ]):
        im = Image.new("RGBA", (W0 + 400, H0), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        x = -40
        while x < W0 + 400:
            bw = rnd.randint(60, 130)
            bh = rnd.randint(hmin, hmax)
            top = H0 - bh
            d.rectangle([x, top, x + bw, H0], fill=col + (255,))
            if rnd.random() < 0.4:
                d.rectangle([x + bw // 2 - 3, top - 60, x + bw // 2 + 3, top], fill=col + (255,))
            for wy in range(top + 18, H0 - 10, 26):
                for wx in range(x + 10, x + bw - 12, 18):
                    if rnd.random() < 0.33:
                        d.rectangle([wx, wy, wx + 7, wy + 11], fill=wincol + (rnd.randint(110, 230),))
            x += bw + rnd.randint(4, 30)
        layers.append(im)
    return layers


def city_scene(t, pan=0.0, dim=0.0):
    img = vgrad(W0, H0, (12, 20, 30), (58, 78, 98)).copy()
    far, near = city_layers()
    img = over(img, far.crop((int(pan * 0.4), 0, int(pan * 0.4) + W0, H0)).copy())
    d = ImageDraw.Draw(img)
    # 공중 물류망: 레일과 움직이는 화물
    for k, y in enumerate((380, 470, 560)):
        d.line([0, y, W0, y + 30], fill=(80, 110, 130), width=2)
        for j in range(5):
            px = (t * (60 + 25 * k) + j * 180 + k * 70) % (W0 + 100) - 50
            py = y + 30 * px / W0
            d.rectangle([px - 10, py - 6, px + 10, py + 6], fill=(170, 220, 240))
    # 드론 불빛
    rnd = random.Random(7)
    for j in range(14):
        sp = rnd.uniform(20, 70)
        y0 = rnd.uniform(150, 700)
        px = (rnd.uniform(0, W0) + t * sp) % W0
        d.ellipse([px - 3, y0 - 3 + 4 * math.sin(t * 2 + j), px + 3, y0 + 3 + 4 * math.sin(t * 2 + j)], fill=(220, 245, 255))
    img = over(img, near.crop((int(pan), 0, int(pan) + W0, H0)).copy())
    if dim:
        img = tint(img, (5, 8, 14), dim)
    return img


@lru_cache(maxsize=1)
def cloud_texture():
    rnd = random.Random(99)
    im = Image.new("RGBA", (W0 + 200, 900), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for _ in range(140):
        cx = rnd.uniform(-50, W0 + 250)
        cy = rnd.uniform(0, 600) * rnd.uniform(0.4, 1.0)
        r = rnd.uniform(60, 170)
        g = rnd.randint(8, 30)
        d.ellipse([cx - r * 1.4, cy - r, cx + r * 1.4, cy + r], fill=(g, g, g + 6, 235))
    return im.filter(ImageFilter.GaussianBlur(18))


@lru_cache(maxsize=1)
def night_city_big():
    """마지막 줌아웃용 큰 도시 그림. 가운데 아래에 우리 집 창문이 있다."""
    bw, bh = W0 * 2, H0 * 2
    img = vgrad(bw, bh, (10, 16, 26), (40, 56, 74)).copy()
    d = ImageDraw.Draw(img)
    rnd = random.Random(1)
    for layer, (col, hmin, hmax) in enumerate([((36, 50, 66), 1100, 2000), ((20, 28, 38), 700, 1500)]):
        x = -30
        while x < bw:
            w = rnd.randint(110, 240)
            h = rnd.randint(hmin, hmax)
            d.rectangle([x, bh - h, x + w, bh], fill=col)
            for wy in range(bh - h + 30, bh - 20, 46):
                for wx in range(x + 16, x + w - 20, 32):
                    if rnd.random() < 0.28:
                        c = rnd.randint(90, 170)
                        d.rectangle([wx, wy, wx + 12, wy + 20], fill=(c // 2, c, c + 40))
            x += w + rnd.randint(6, 40)
    # 우리 집 (따뜻한 창문)
    hx, hy = W0, int(bh * 0.62)
    d.rectangle([hx - 150, hy - 120, hx + 150, bh], fill=(30, 26, 24))
    d.rectangle([hx - 60, hy - 40, hx + 60, hy + 50], fill=(255, 196, 96))
    d.line([hx, hy - 40, hx, hy + 50], fill=(120, 70, 30), width=6)
    d.line([hx - 60, hy + 5, hx + 60, hy + 5], fill=(120, 70, 30), width=6)
    glow = radial(bw, bh, hx, hy, 260, (255, 170, 70), 2.2)
    img = add_light(img, glow, 0.8)
    return img, (hx, hy)


# ---------------------------------------------------------------- 장면들
def scene_drawer(t):
    """0~3초: 천에 싸인 2026년의 식칼."""
    img = vgrad(W0, H0, (46, 30, 18), (16, 10, 6)).copy()
    d = ImageDraw.Draw(img)
    for y in range(140, H0, 170):
        d.line([0, y, W0, y + 6], fill=(30, 19, 11), width=4)
    cx, cy, ang = 360, 640, math.radians(-24)
    blade = rot([(-250, -36), (110, -40), (110, 34), (-180, 34), (-250, -10)], cx, cy, ang)
    spine = rot([(-240, -30), (108, -34)], cx, cy, ang)
    handle = rot([(110, -30), (300, -26), (310, 24), (110, 28)], cx, cy, ang)
    d.polygon(blade, fill=(178, 186, 194))
    d.line(spine, fill=(120, 126, 134), width=6)
    edge = rot([(-230, 30), (105, 30)], cx, cy, ang)
    d.line(edge, fill=(225, 232, 238), width=4)
    # 녹 자국
    for px, py in [(-120, -10), (-40, 8), (40, -14)]:
        (qx, qy), = rot([(px, py)], cx, cy, ang)
        d.ellipse([qx - 9, qy - 6, qx + 9, qy + 6], fill=(140, 96, 60))
    d.polygon(handle, fill=(74, 42, 24))
    for px in (160, 230):
        (qx, qy), = rot([(px, 0)], cx, cy, ang)
        d.ellipse([qx - 7, qy - 7, qx + 7, qy + 7], fill=(200, 190, 170))
    # 칼날을 스치는 빛
    g = seg(t, 1.45, 2.25)
    if 0 < g < 1:
        mask = Image.new("L", (W0, H0), 0)
        ImageDraw.Draw(mask).polygon(blade, fill=255)
        band = Image.new("L", (W0, H0), 0)
        bx = lerp(-300, 160, g)
        ImageDraw.Draw(band).polygon(rot([(bx - 18, -80), (bx + 18, -80), (bx + 40, 80), (bx + 4, 80)], cx, cy, ang), fill=255)
        band = band.filter(ImageFilter.GaussianBlur(6))
        a = Image.fromarray((np.asarray(band, np.float32) * np.asarray(mask, np.float32) / 255).astype(np.uint8))
        img.paste((255, 255, 255), (0, 0), a)
    # 천이 양옆으로 펼쳐진다
    u = ease(seg(t, 0.25, 1.5))
    cloth = (176, 160, 134)
    fold = (140, 124, 100)
    off = u * 520
    left = [(-40 - off, 300), (380 - off, 360), (330 - off, 980), (-40 - off, 1000)]
    right = [(340 + off, 340), (760 + off, 300), (760 + off, 1000), (300 + off, 960)]
    d.polygon(left, fill=cloth)
    d.polygon(right, fill=cloth)
    for k in range(4):
        d.line([(40 + k * 80 - off, 330), (20 + k * 80 - off, 990)], fill=fold, width=5)
        d.line([(420 + k * 80 + off, 330), (400 + k * 80 + off, 980)], fill=fold, width=5)
    img = over(img, radial(W0, H0, 360, 640, 520, (255, 210, 150), 1.4), 0.35 * u)
    return img


def scene_city(t):
    """3~8초: 멸균실처럼 고요한 무인 도시."""
    return city_scene(t, pan=(t - 3) * 22)


def kitchen_base(t, amber=0.0, warm=0.0):
    wall = lc(lc((206, 220, 230), (232, 168, 86), amber), (240, 190, 120), warm)
    img = vgrad(W0, H0, wall, lc(wall, (90, 90, 100), 0.35)).copy()
    d = ImageDraw.Draw(img)
    # 창문 (밖은 차가운 도시)
    d.rectangle([60, 170, 330, 470], fill=(150, 170, 185))
    win = city_scene(t, pan=40, dim=0.1).resize((262, 292))
    img.paste(win, (64, 174))
    d.line([196, 170, 196, 470], fill=(150, 170, 185), width=6)
    # 냉장고
    d.rounded_rectangle([600, 300, 760, 840], radius=16, fill=lc((228, 234, 240), (240, 200, 150), amber * 0.6), outline=(160, 170, 180), width=4)
    d.line([600, 520, 760, 520], fill=(160, 170, 180), width=4)
    # 조리대
    d.rectangle([0, 820, W0, H0], fill=lc((96, 106, 118), (110, 80, 60), max(amber, warm) * 0.6))
    d.rectangle([0, 820, W0, 846], fill=lc((150, 160, 172), (190, 150, 110), max(amber, warm) * 0.6))
    for x in range(0, W0, 180):
        d.rectangle([x + 10, 880, x + 170, 1240], outline=lc((80, 90, 100), (90, 60, 40), amber * 0.6), width=4)
    # 천장 스피커 (집안 AI)
    d.ellipse([330, 40, 390, 70], fill=(70, 80, 90))
    return img


def draw_printer(d, t, x0=380, y0=600, screen=0.0, text=None):
    d.rounded_rectangle([x0, y0, x0 + 200, y0 + 222], radius=20, fill=(238, 242, 246), outline=(170, 180, 190), width=4)
    sc = lc((26, 34, 42), (60, 200, 230), screen)
    d.rounded_rectangle([x0 + 20, y0 + 20, x0 + 180, y0 + 90], radius=10, fill=sc)
    d.rectangle([x0 + 40, y0 + 150, x0 + 160, y0 + 200], fill=(40, 48, 56))
    d.rectangle([x0 + 40, y0 + 150, x0 + 160, y0 + 158], fill=lc((60, 80, 90), (120, 240, 255), 0.5 + 0.5 * screen))
    d.ellipse([x0 + 168, y0 + 110, x0 + 188, y0 + 130], fill=(220, 60, 60) if screen > 0 else (90, 90, 90))
    if text and screen > 0.5:
        f = font("gothic_b", 17)
        d.text((x0 + 100, y0 + 55), text, font=f, fill=(10, 30, 40), anchor="mm")


def scene_kitchen(t):
    """8~15초: 버너에 불을 켜고, 콩이가 칼을 보고 허둥댄다."""
    img = kitchen_base(t)
    d = ImageDraw.Draw(img)
    draw_printer(d, t)
    # 버너가 조리대 위로 올라온다
    u = ease(seg(t, 8.2, 9.0))
    by = lerp(900, 820, u)
    d.rounded_rectangle([90, by - 46, 300, by], radius=8, fill=(60, 64, 70))
    d.ellipse([150, by - 58, 240, by - 40], fill=(40, 42, 46))
    lit = seg(t, 9.5, 9.8)
    draw_flame(d, 195, by - 50, t, 1.0, lit)
    # 칼은 도마 위에
    d.rectangle([40, 800, 330, 822], fill=(170, 120, 75))
    d.polygon([(70, 796), (220, 790), (220, 806), (90, 806)], fill=(180, 188, 196))
    d.rectangle([220, 792, 290, 804], fill=(74, 42, 24))
    if lit > 0:
        img = add_light(img, radial(W0, H0, 195, int(by - 60), 300, (255, 160, 60), 1.8), 0.55 * lit)
        d = ImageDraw.Draw(img)
    # 콩이 등장 → 냉장고에 쿵
    k = ease(seg(t, 10.6, 12.2))
    kx = lerp(900, 560, k)
    shake = 0.0
    if 12.2 <= t < 12.8:
        shake = 14 * math.sin((t - 12.2) * 60) * (1 - seg(t, 12.2, 12.8))
    wob = 6 * math.sin(t * 10) if t < 12.2 else 0
    blink = 13.4 < t < 13.6
    draw_kongi(d, kx + wob, 1180, 1.25, eye=(255, 90, 90) if 11.4 < t < 13.3 and int(t * 8) % 2 == 0 else (90, 230, 255), shake=shake, blink=blink)
    return img


def scene_daughter(t):
    """15~20초: 처음 불꽃을 본 딸의 눈."""
    flick = 0.75 + 0.25 * math.sin(t * 13) * math.sin(t * 5.3)
    img = vgrad(W0, H0, (40, 24, 16), (16, 10, 8)).copy()
    img = add_light(img, radial(W0, H0, 360, 1150, 700, (255, 150, 60), 1.3), 0.8 * flick)
    d = ImageDraw.Draw(img)
    u = ease(seg(t, 15.4, 16.6))
    cx, cy = 360, 640
    d.rounded_rectangle([cx - 230, cy + 260, cx + 230, H0 + 40], radius=120, fill=(232, 176, 60))
    d.ellipse([cx - 250, cy - 300, cx + 250, cy + 220], fill=(46, 28, 22))
    d.ellipse([cx - 205, cy - 240, cx + 205, cy + 250], fill=(244, 204, 172))
    d.chord([cx - 220, cy - 290, cx + 220, cy - 10], 180, 360, fill=(46, 28, 22))
    d.polygon([(cx - 210, cy - 150), (cx - 120, cy - 90), (cx - 40, cy - 150), (cx + 40, cy - 92), (cx + 120, cy - 150), (cx + 210, cy - 100), (cx + 210, cy - 170), (cx - 210, cy - 170)], fill=(46, 28, 22))
    brow = 22 * u
    for ex in (cx - 85, cx + 85):
        d.arc([ex - 50, cy - 95 - brow, ex + 50, cy - 45 - brow], 200, 340, fill=(60, 36, 26), width=8)
        ry = 26 + 26 * u
        d.ellipse([ex - 50, cy - ry, ex + 50, cy + ry], fill=(255, 255, 255))
        ir = 26 + 5 * u
        d.ellipse([ex - ir, cy - ir, ex + ir, cy + ir], fill=(60, 36, 24))
        fr = 9 + 4 * flick
        d.ellipse([ex - fr + 4, cy - fr + 2, ex + fr + 4, cy + fr + 2], fill=(255, 170, 70))
        d.ellipse([ex - 14, cy - 18, ex - 4, cy - 8], fill=(255, 255, 255))
    d.ellipse([cx - 150, cy + 50, cx - 90, cy + 90], fill=(250, 170, 160))
    d.ellipse([cx + 90, cy + 50, cx + 150, cy + 90], fill=(250, 170, 160))
    mr = 8 + 20 * u
    d.ellipse([cx - mr * 0.8, cy + 130 - mr * 0.6, cx + mr * 0.8, cy + 130 + mr], fill=(150, 60, 56))
    return img


def scene_chop(t):
    """20~25초: 서툰 칼질, 그리고 손끝에 맺힌 피 한 방울."""
    img = kitchen_base(t)
    img = tint(img, (40, 30, 24), 0.15)
    d = ImageDraw.Draw(img)
    # 도마와 대파 (가까이)
    d.rounded_rectangle([20, 880, 700, 960], radius=14, fill=(186, 134, 84))
    d.line([40, 906, 680, 910], fill=(160, 112, 66), width=3)
    period = 0.55
    n = int(max(0, t - 20.3) / period)
    n = min(n, 6)
    cutx = 430 - 26 * n
    d.rounded_rectangle([cutx, 846, 660, 880], radius=16, fill=(80, 170, 70))
    d.rounded_rectangle([600, 846, 670, 880], radius=16, fill=(236, 240, 220))
    rnd = random.Random(3)
    for i in range(n):
        px = 440 - 26 * i + rnd.uniform(-4, 4)
        d.rounded_rectangle([px, 850 + rnd.uniform(-3, 3), px + 22, 880], radius=8, fill=(90, 180, 80))
    # 왼손 (대파를 잡은 손)
    hx = cutx + 60
    d.rounded_rectangle([hx, 800, hx + 150, 878], radius=34, fill=(236, 190, 156))
    for i in range(3):
        d.ellipse([hx - 18 + i * 4, 812 + i * 20, hx + 26 + i * 4, 846 + i * 20], fill=(230, 182, 148))
    # 칼 (위아래로)
    if t < 23.5:
        ph = ((t - 20.3) % period) / period if t > 20.3 else 0.0
        lift = 0.5 + 0.5 * math.cos(2 * math.pi * ph)
    else:
        lift = 0.6 * ease(seg(t, 23.55, 24.2))
    ky = 846 - 170 * lift
    kx = cutx - 120
    d.polygon([(kx, ky - 150), (kx + 120, ky - 150), (kx + 128, ky), (kx - 20, ky)], fill=(182, 190, 198))
    d.line([(kx - 18, ky - 2), (kx + 126, ky - 2)], fill=(232, 238, 244), width=4)
    d.rounded_rectangle([kx + 30, ky - 230, kx + 80, ky - 148], radius=14, fill=(74, 42, 24))
    # 피 한 방울
    b = seg(t, 23.5, 24.4)
    if b > 0:
        fx, fy = hx - 6, 812
        r = 5 + 10 * ease(b)
        d.ellipse([fx - r, fy - r * 1.3, fx + r, fy + r * 0.7], fill=(200, 20, 30))
        d.ellipse([fx - r * 0.35, fy - r * 0.9, fx, fy - r * 0.5], fill=(255, 120, 120))
    if 23.5 <= t < 23.58:
        img = tint(img, (255, 255, 255), 0.5)
    return img


def draw_dad_side(d, x, top, hand=None, bandage=False):
    """옆모습 아빠 (주방 넓은 장면)."""
    d.rounded_rectangle([x - 90, top + 150, x + 90, top + 620], radius=50, fill=(70, 92, 120))
    d.rounded_rectangle([x - 70, top + 170, x + 70, top + 600], radius=40, fill=(225, 220, 205))  # 앞치마
    d.ellipse([x - 64, top, x + 64, top + 140], fill=(236, 194, 160))
    d.chord([x - 70, top - 10, x + 70, top + 90], 160, 380, fill=(52, 40, 34))
    d.ellipse([x + 22, top + 60, x + 34, top + 74], fill=(40, 28, 22))
    d.line([x + 10, top + 108, x + 40, top + 104], fill=(140, 70, 60), width=4)
    if hand:
        hx, hy = hand
        d.line([x + 60, top + 230, hx, hy], fill=(70, 92, 120), width=34)
        d.ellipse([hx - 24, hy - 24, hx + 24, hy + 24], fill=(236, 194, 160))
        if bandage:
            d.rectangle([hx - 8, hy - 34, hx + 10, hy - 18], fill=(236, 214, 170))
        else:
            d.ellipse([hx - 6, hy - 36, hx + 6, hy - 24], fill=(200, 20, 30))


def scene_ai(t):
    """25~35초: 지독하게 다정한 집안 AI, 그리고 아빠가 끈 분자 프린터."""
    amber = ease(seg(t, 25.0, 26.2)) * (1 - 0.6 * ease(seg(t, 33.3, 34.2)))
    img = kitchen_base(t, amber=amber)
    d = ImageDraw.Draw(img)
    on = seg(t, 31.0, 31.4) * (1 - seg(t, 33.3, 33.45))
    pct = int(clamp((t - 31.2) / 2.0) * 64)
    draw_printer(d, t, 400, 598, on, f"계란말이 출력 {pct}%")
    # 버너는 계속 켜져 있다
    d.rounded_rectangle([90, 774, 300, 820], radius=8, fill=(60, 64, 70))
    draw_flame(d, 195, 770, t, 0.9, 1.0)
    d.ellipse([140, 742, 250, 770], fill=(40, 40, 44))
    d.ellipse([170, 748, 222, 764], fill=(250, 220, 120))
    # 아빠: 손가락을 들어 보다가, 프린터 전원 버튼을 누른다
    reach = ease(seg(t, 32.3, 33.3)) * (1 - ease(seg(t, 33.6, 34.4)))
    hand = (lerp(330, 576, reach), lerp(470, 718, reach))
    draw_dad_side(d, 250, 300, hand=hand, bandage=False)
    # 천장에서 퍼지는 호박색 음성 파동
    if 25.0 < t < 31.2:
        for k in range(4):
            r = ((t - 25.0) * 140 + k * 90) % 360
            a = 1 - r / 360
            col = lc((232, 168, 86), (255, 236, 200), a)
            d.ellipse([360 - r, 55 - r * 0.45, 360 + r, 55 + r * 0.45], outline=col, width=4)
    if on > 0:
        img = add_light(img, radial(W0, H0, 500, 650, 260, (80, 220, 255), 1.8), 0.6 * on)
    return img


def scene_table(t):
    """35~50초: 못생겼지만 김이 나는 계란말이."""
    warm = 0.6 + 0.4 * ease(seg(t, 48.0, 50.0))
    img = vgrad(W0, H0, lc((70, 40, 20), (110, 64, 26), warm), lc((180, 110, 40), (240, 160, 60), warm)).copy()
    d = ImageDraw.Draw(img)
    # 창문 빛줄기
    d.rectangle([250, 120, 470, 420], fill=lc((230, 170, 90), (255, 214, 140), warm))
    rays = Image.new("RGBA", (W0, H0), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for k in range(4):
        rd.polygon([(260 + k * 50, 420), (300 + k * 50, 420), (160 + k * 140, 1000), (60 + k * 140, 1000)], fill=(255, 220, 150, 40))
    img = over(img, rays)
    d = ImageDraw.Draw(img)
    # 엄마 (48초부터, 뒤쪽 가운데)
    m = ease(seg(t, 47.9, 49.0))
    if m > 0:
        mom = Image.new("RGBA", (W0, H0), (0, 0, 0, 0))
        draw_person(ImageDraw.Draw(mom), 360, 430, 0.85, (240, 200, 168), (60, 36, 30), (150, 70, 80), long_hair=True, smile=1.0)
        img = over(img, mom, m)
        d = ImageDraw.Draw(img)
    # 아빠 (왼쪽), 딸 (오른쪽)
    draw_person(d, 170, 520, 1.15, (236, 194, 160), (52, 40, 34), (70, 92, 120), smile=1.0)
    bounce = 10 * abs(math.sin((t - 37) * 8)) if 37.0 < t < 39.0 else 0
    draw_person(d, 545, 610 - bounce, 0.9, (244, 204, 172), (46, 28, 22), (232, 176, 60), long_hair=True, smile=1.0 if t > 37 else 0.3)
    # 식탁과 접시
    d.rectangle([0, 920, W0, H0], fill=(126, 72, 36))
    d.rectangle([0, 920, W0, 946], fill=(160, 98, 52))
    d.ellipse([190, 900, 530, 1000], fill=(250, 244, 230))
    d.ellipse([220, 912, 500, 988], fill=(240, 232, 214))
    rnd = random.Random(5)
    for i in range(5):
        px = 240 + i * 50 + rnd.uniform(-6, 6)
        py = 918 + rnd.uniform(-6, 8)
        wv = 40 + rnd.uniform(-8, 10)
        hv = 46 + rnd.uniform(-8, 8)
        d.rounded_rectangle([px, py, px + wv, py + hv], radius=12, fill=(250, 206, 70))
        d.arc([px + 8, py + 10, px + wv - 8, py + hv - 8], 0, 300, fill=(200, 140, 40), width=3)
    # 김
    for k in range(3):
        pts = []
        for j in range(14):
            yy = 900 - j * 16 - ((t * 40) % 16)
            xx = 300 + k * 60 + 10 * math.sin(j * 0.7 + t * 2 + k)
            pts.append((xx, yy))
        d.line(pts, fill=(255, 240, 210), width=4)
    # 아빠 손 (반창고)이 계란말이를 딸에게
    f = ease(seg(t, 35.0, 36.6)) * (1 - ease(seg(t, 39.0, 40.0)))
    hx, hy = lerp(300, 470, f), lerp(900, 760, f)
    d.line([250, 760, hx, hy], fill=(70, 92, 120), width=36)
    d.ellipse([hx - 24, hy - 24, hx + 24, hy + 24], fill=(236, 194, 160))
    d.rectangle([hx - 8, hy - 36, hx + 10, hy - 20], fill=(236, 214, 170))
    if f > 0.05:
        d.rounded_rectangle([hx + 12, hy - 30, hx + 46, hy + 6], radius=8, fill=(250, 206, 70))
    img = add_light(img, radial(W0, H0, 360, 600, 700, (255, 200, 110), 1.2), 0.25 + 0.35 * warm)
    return img


def scene_kongi_window(t):
    """50~54초: 창가의 콩이가 알 수 없는 신호를 받는다."""
    img = vgrad(W0, H0, (16, 20, 34), (8, 10, 18)).copy()
    d = ImageDraw.Draw(img)
    d.rectangle([90, 160, 630, 860], fill=(30, 40, 56))
    win = city_scene(t, pan=120, dim=0.45).resize((520, 680))
    img.paste(win, (100, 170))
    d.line([360, 160, 360, 860], fill=(30, 40, 56), width=10)
    d.line([90, 510, 630, 510], fill=(30, 40, 56), width=10)
    g = seg(t, 50.8, 52.2)
    if g < 1:
        eye = lc((90, 230, 255), (190, 60, 255), g)
    else:
        eye = (190, 60, 255) if int(t * 14) % 3 else (255, 40, 60)
    draw_kongi(d, 360, 1240, 1.55, eye=eye, back=True)
    img = add_light(img, radial(W0, H0, 500, 830, 220, eye, 2.0), 0.5)
    return img


def scene_zoomout(t):
    """54~60초: 따뜻한 창문에서 멀어지면, 도시 위로 먹구름이 몰려온다."""
    big, (hx, hy) = night_city_big()
    bw, bh = big.size
    u = ease(seg(t, 54.0, 58.0))
    cw = lerp(200, bw, u)
    ch = cw * H0 / W0
    cx = lerp(hx, bw / 2, u)
    cy = lerp(hy, bh - ch / 2, u)
    cy = min(cy, bh - ch / 2)
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    img = big.crop(tuple(int(v) for v in box)).resize((W0, H0), Image.BICUBIC)
    c = seg(t, 54.6, 59.0)
    if c > 0:
        cl = cloud_texture()
        y = int(lerp(-700, -60, ease(c)))
        x = int((t - 54) * 18) % 200
        layer = Image.new("RGBA", (W0, H0), (0, 0, 0, 0))
        src = cl.crop((x, max(0, -y), x + W0, cl.height))
        layer.alpha_composite(src, (0, max(0, y)))
        img = over(img, layer, 0.95 * ease(c))
    if 57.0 <= t < 57.12 or 57.22 <= t < 57.3:
        img = tint(img, (220, 225, 255), 0.45)
    return img


SCENES = [
    (0.0, 3.0, scene_drawer),
    (3.0, 8.0, scene_city),
    (8.0, 15.0, scene_kitchen),
    (15.0, 20.0, scene_daughter),
    (20.0, 25.0, scene_chop),
    (25.0, 35.0, scene_ai),
    (35.0, 50.0, scene_table),
    (50.0, 54.0, scene_kongi_window),
    (54.0, 60.01, scene_zoomout),
]

# 각 장면의 카메라: (시작 배율, 끝 배율, 중심 x, 중심 y) — 천천히 다가가는 느낌
CAMERA = {
    scene_drawer: (1.0, 1.10, 360, 640),
    scene_city: (1.04, 1.0, 360, 640),
    scene_kitchen: (1.0, 1.06, 380, 760),
    scene_daughter: (1.0, 1.12, 360, 640),
    scene_chop: (1.05, 1.15, 380, 860),
    scene_ai: (1.0, 1.05, 360, 640),
    scene_table: (1.0, 1.08, 360, 760),
    scene_kongi_window: (1.0, 1.1, 360, 800),
    scene_zoomout: (1.0, 1.0, 360, 640),
}


def camera(img, z, cx, cy, shake=(0, 0)):
    if z <= 1.0001 and shake == (0, 0):
        return img
    cw, ch = W0 / z, H0 / z
    x0 = clamp(cx - cw / 2 + shake[0], 0, W0 - cw)
    y0 = clamp(cy - ch / 2 + shake[1], 0, H0 - ch)
    return img.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W0, H0), Image.BICUBIC)


def glitch(img, t, amount):
    if amount <= 0:
        return img
    arr = np.asarray(img).copy()
    rnd = random.Random(int(t * 24))
    for _ in range(int(6 + 10 * amount)):
        y = rnd.randint(0, arr.shape[0] - 20)
        h = rnd.randint(4, 30)
        s = int(rnd.randint(-40, 40) * amount)
        arr[y:y + h] = np.roll(arr[y:y + h], s, axis=1)
    arr[..., 0] = np.roll(arr[..., 0], int(6 * amount), axis=1)
    return Image.fromarray(arr)


# ---------------------------------------------------------------- 자막·글자 (최종 해상도에서 선명하게)
SUBS = [
    # (시작, 끝, 화자, 문장, 종류)
    (3.3, 7.9, "내레이션", "2040년.\n안전이라는 이름으로,", "nar"),
    (8.1, 11.3, "내레이션", "인간의 집에서 불과 칼이\n사라진 지 10년.", "nar"),
    (11.6, 14.8, "콩이", "위, 위험물 감지!\n위험물… 감지?", "kongi"),
    (15.4, 19.6, None, "(태어나 처음 보는 불꽃)", "sfx"),
    (25.4, 28.4, "집안 AI", "왜 굳이 스스로를\n다치게 하시나요?", "ai"),
    (28.5, 31.4, "집안 AI", "제가 완벽하게\n해 드릴 수 있는데.", "ai"),
    (36.4, 39.6, "딸", "아빠, 아픈데 왜 웃어?", "talk"),
    (40.0, 43.0, "아빠", "글쎄… 살아 있는 건", "talk"),
    (43.0, 46.4, "아빠", "원래 좀 서툴고\n아픈 법이거든.", "talk"),
    (54.3, 57.2, "내레이션", "그날, 우리 가족은\n완벽한 낙원을 거절했다.", "nar"),
    (57.3, 59.2, "내레이션", "그리고… 기나긴 여정이 시작됐다.", "nar"),
]

STYLE = {
    "nar": dict(font="myeongjo", size=66, color=(255, 246, 228), label=(70, 70, 80)),
    "kongi": dict(font="gothic", size=64, color=(150, 238, 255), label=(40, 120, 150)),
    "ai": dict(font="myeongjo", size=64, color=(255, 214, 150), label=(160, 100, 30)),
    "talk": dict(font="gothic", size=66, color=(255, 255, 255), label=(60, 80, 110)),
    "sfx": dict(font="gothic_b", size=48, color=(255, 220, 180), label=None),
}

SUB_CENTER_Y = 1330   # 쇼츠 하단 버튼 영역(아래 약 20%)을 피한 위치
MAX_TEXT_W = 900


@lru_cache(maxsize=64)
def sub_patch(text, speaker, kind):
    st = STYLE[kind]
    f = font(st["font"], st["size"])
    lines = text.split("\n")
    sizes = [f.getbbox(l, stroke_width=4) for l in lines]
    lw = max(b[2] - b[0] for b in sizes)
    lh = st["size"] + 18
    pad = 34
    label_h = 64 if speaker else 0
    bw = min(lw + pad * 2, W - 60)
    bh = lh * len(lines) + pad * 2 - 18
    im = Image.new("RGBA", (bw, bh + label_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if kind != "sfx":
        d.rounded_rectangle([0, label_h, bw, label_h + bh], radius=28, fill=(0, 0, 0, 120))
    if speaker:
        lf = font("gothic", 36)
        tw = lf.getbbox(speaker)[2] + 40
        d.rounded_rectangle([bw // 2 - tw // 2, 0, bw // 2 + tw // 2, 52], radius=26, fill=st["label"] + (230,))
        d.text((bw // 2, 26), speaker, font=lf, fill=(255, 255, 255), anchor="mm")
    for i, l in enumerate(lines):
        d.text((bw // 2, label_h + pad + i * lh + st["size"] // 2), l, font=f, fill=st["color"], anchor="mm",
               stroke_width=4, stroke_fill=(10, 10, 14))
    return im


@lru_cache(maxsize=16)
def text_block(lines, fname, size, color, stroke=5, spacing=16, align="mm"):
    f = font(fname, size)
    lw = max(f.getbbox(l, stroke_width=stroke)[2] for l in lines)
    lh = size + spacing
    im = Image.new("RGBA", (lw + 40, lh * len(lines) + 30), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i, l in enumerate(lines):
        d.text((im.width // 2, 15 + i * lh + size // 2), l, font=f, fill=color, anchor="mm", stroke_width=stroke, stroke_fill=(8, 8, 10))
    return im


def paste_center(base, patch, cx, cy, alpha):
    if alpha <= 0:
        return
    if alpha < 1:
        arr = np.asarray(patch).copy()
        arr[..., 3] = (arr[..., 3] * alpha).astype(np.uint8)
        patch = Image.fromarray(arr, "RGBA")
    base.alpha_composite(patch, (int(cx - patch.width / 2), int(cy - patch.height / 2)))


@lru_cache(maxsize=1)
def fact_card():
    im = Image.new("RGBA", (940, 420), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, 940, 420], radius=36, fill=(12, 14, 22, 215), outline=(255, 210, 140, 255), width=4)
    d.rounded_rectangle([330, 34, 610, 92], radius=29, fill=(255, 196, 96, 255))
    d.text((470, 63), "실제 연구", font=font("gothic", 38), fill=(30, 20, 10), anchor="mm")
    d.text((470, 165), "사람은 직접, 서툴게 만든 것을", font=font("myeongjo", 54), fill=(255, 246, 228), anchor="mm")
    d.text((470, 238), "더 귀하게 여긴다", font=font("myeongjo", 54), fill=(255, 246, 228), anchor="mm")
    d.text((470, 318), "‘이케아 효과’", font=font("gothic", 42), fill=(255, 205, 120), anchor="mm")
    d.text((470, 370), "Norton · Mochon · Ariely (2012)", font=font("gothic_b", 30), fill=(200, 200, 210), anchor="mm")
    return im


@lru_cache(maxsize=1)
def hud_patch():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([40, 40, W - 40, H - 40], outline=(255, 60, 60, 200), width=6)
    for (x, y) in [(40, 40), (W - 40, 40), (40, H - 40), (W - 40, H - 40)]:
        d.ellipse([x - 14, y - 14, x + 14, y + 14], fill=(255, 60, 60, 230))
    d.rounded_rectangle([80, 520, W - 80, 820], radius=20, fill=(60, 0, 0, 170), outline=(255, 80, 80, 255), width=4)
    d.text((W // 2, 600), "⚠ 경고", font=font("gothic", 58), fill=(255, 120, 120), anchor="mm")
    d.text((W // 2, 700), "글로벌 AI 자기 진화 속도: 이상", font=font("gothic", 56), fill=(255, 235, 235), anchor="mm")
    d.text((W // 2, 770), "AR 렌즈 · 실시간 네트워크 감시", font=font("gothic_b", 32), fill=(255, 160, 160), anchor="mm")
    return im


def overlay_text(img, t):
    base = img.convert("RGBA")
    # 0~3초 훅 문구
    a = fade_window(t, 0.12, 3.0, 0.2)
    if a:
        paste_center(base, text_block(("2040년,", "우리 집에서 사라진 물건"), "myeongjo", 84, (255, 244, 224), 6, 26), W / 2, 330, a)
    # 시리즈 이름
    a = fade_window(t, 3.2, 7.6, 0.4)
    if a:
        paste_center(base, text_block(("2040, 평범한 하루 · 1화", "불과 칼이 사라진 부엌"), "gothic", 44, (230, 240, 248), 4, 14), W / 2, 210, a)
    for (s, e, spk, txt, kind) in SUBS:
        a = fade_window(t, s, e, 0.2)
        if a:
            p = sub_patch(txt, spk, kind)
            paste_center(base, p, W / 2, SUB_CENTER_Y, a)
    # 엄마의 AR 경고 (46.5~48초, 깜빡임)
    if 46.5 <= t < 48.0 and int(t * 12) % 4 != 0:
        paste_center(base, hud_patch(), W / 2, H / 2, 1.0)
    # 팩트 자막
    a = fade_window(t, 50.3, 54.0, 0.3)
    if a:
        paste_center(base, fact_card(), W / 2, 420, a)
    # 엔딩: 어둡게 사라지며 다음 화 예고
    k = seg(t, 59.15, 59.85)
    if k > 0:
        base.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, int(255 * k))))
    a = fade_window(t, 58.4, 60.5, 0.35)
    if a:
        paste_center(base, text_block(("다음 화 —", "콩이가 받은 신호"), "myeongjo", 76, (255, 230, 200), 6, 22), W / 2, 760, a)
    return base.convert("RGB")


# ---------------------------------------------------------------- 한 프레임 만들기
def render_frame(i):
    t = i / FPS
    for (a, b, fn) in SCENES:
        if a <= t < b:
            break
    img = fn(t)
    z0, z1, cx, cy = CAMERA[fn]
    u = seg(t, a, b)
    shake = (0, 0)
    if 12.2 <= t < 12.6 or 23.5 <= t < 23.8:
        r = random.Random(i)
        shake = (r.uniform(-14, 14), r.uniform(-14, 14))
    img = camera(img, lerp(z0, z1, u), cx, cy, shake)
    g = 0.0
    if 46.5 <= t < 48.0:
        g = 0.6
    elif 51.0 <= t < 53.8 and int(t * 10) % 3 == 0:
        g = 0.8
    img = glitch(img, t, g)
    if 46.5 <= t < 48.0:
        img = tint(img, (120, 0, 0), 0.25)
    img = over(img, vignette(W0, H0, 170))
    # 장면 사이 짧은 페이드 (암전)
    for cut in (3.0, 15.0, 20.0, 35.0, 50.0, 54.0):
        dd = abs(t - cut)
        if dd < 0.12:
            img = tint(img, (0, 0, 0), 1 - dd / 0.12)
    img = img.resize((W, H), Image.BICUBIC)
    img = overlay_text(img, t)
    return img.tobytes()


# ---------------------------------------------------------------- 음악·효과음 합성
def _t(dur):
    return np.arange(int(dur * SR)) / SR


def env(n, a, r, sr=SR):
    e = np.ones(n)
    na, nr = int(a * sr), int(r * sr)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lowpass(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))


def bandpass(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (1 / np.sqrt(1 + (f / hi) ** 4)) * (1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4))
    return np.fft.irfft(X, len(x))


def cello(freq, dur, amp=1.0, att=0.5, rel=0.8):
    t = _t(dur)
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - 0.3) / 0.5, 0, 1)
    ph = 2 * np.pi * freq * np.cumsum(vib) / SR
    y = sum((1 / k ** 1.25) * np.sin(k * ph + k) for k in range(1, 10))
    y += 0.02 * np.random.default_rng(int(freq)).standard_normal(len(t))
    return y * env(len(t), att, rel) * amp * 0.25


def pad(freqs, dur, amp=1.0, att=1.4, rel=1.6):
    t = _t(dur)
    y = np.zeros(len(t))
    for f in freqs:
        for det in (-0.004, 0.0, 0.004):
            ph = 2 * np.pi * f * (1 + det) * t
            y += sum((1 / k) * np.sin(k * ph) for k in range(1, 8))
    y /= len(freqs) * 3
    return y * env(len(t), att, rel) * amp * 0.35


def tremolo(freqs, dur, amp=1.0):
    t = _t(dur)
    y = sum(np.sin(2 * np.pi * f * t) for f in freqs) / len(freqs)
    y *= 0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)
    return y * env(len(t), 1.5, 0.6) * amp * 0.2


def timpani(freq=55, amp=1.0, dur=1.6):
    t = _t(dur)
    f = freq * (1 + 0.15 * np.exp(-t * 20))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
    n = lowpass(np.random.default_rng(5).standard_normal(len(t)), 400) * np.exp(-t * 18) * 0.6
    return (y + n) * amp * 0.7


def noise(dur, seed=0):
    return np.random.default_rng(seed).standard_normal(int(dur * SR))


def sweep(f0, f1, dur, amp=1.0, decay=4.0):
    t = _t(dur)
    f = np.geomspace(f0, f1, len(t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * decay) * amp


def bell(freq, dur=2.0, amp=1.0):
    t = _t(dur)
    y = np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 3)
    return y * np.exp(-t * 2.2) * amp * 0.3


def reverb(x, seconds=2.4, mix=0.3):
    n = int(seconds * SR)
    ir = np.random.default_rng(11).standard_normal(n) * np.exp(-np.arange(n) / SR * 3.0)
    ir = lowpass(ir, 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    L = len(x) + n
    nfft = 1 << (L - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[:len(x)]
    return x * (1 - mix) + y * mix * 0.6


NOTE = dict(Bb1=58.27, C2=65.41, D2=73.42, F2=87.31, G2=98.0, Gs2=103.83, A2=110.0, Bb2=116.54,
            C3=130.81, D3=146.83, E3=164.81, F3=174.61, G3=196.0, A3=220.0, D4=293.66, F4=349.23, A4=440.0,
            A5=880.0, Bb5=932.33)


def build_audio(path):
    N = int(DUR * SR)
    music = np.zeros(N)
    sfx = np.zeros(N)

    def put(buf, at, y, gain=1.0):
        i = int(at * SR)
        y = y[: max(0, N - i)]
        buf[i:i + len(y)] += y * gain

    n = NOTE
    # 0~15초: 첼로 독주와 차가운 저음
    put(music, 0.0, cello(n["D2"], 3.4, 1.0, 0.25))
    for at, nt, du in [(3.0, "A2", 3.2), (6.0, "F2", 3.2), (9.0, "G2", 3.2), (12.0, "A2", 3.6)]:
        put(music, at, cello(n[nt], du, 0.9))
    put(music, 3.0, pad([n["D2"], n["A2"], n["D3"], n["F3"]], 12.5, 0.45))
    # 15~25초: 긴장 (높은 현 트레몰로)
    put(music, 15.0, cello(n["D2"], 8.8, 0.8, 0.8))
    put(music, 15.0, tremolo([n["A5"], n["Bb5"]], 8.6, 0.6))
    put(music, 23.5, pad([n["D3"], n["Gs2"] * 2, n["A3"]], 1.4, 0.8, 0.01, 1.2))
    put(music, 23.5, timpani(55, 0.5))
    # 25~33초: 슬프고 다정한 화음
    put(music, 25.0, pad([n["Bb1"], n["F2"], n["Bb2"], n["D3"]], 6.4, 0.6))
    put(music, 25.0, cello(n["D3"], 3.0, 0.5))
    put(music, 28.0, cello(n["C3"], 3.2, 0.5))
    # 35~50초: 따뜻한 장조
    put(music, 34.6, pad([n["F2"], n["C3"], n["F3"], n["A3"]], 5.6, 0.7))
    put(music, 40.0, pad([n["Bb1"], n["F2"], n["D3"], n["F3"]], 4.2, 0.7))
    put(music, 44.0, pad([n["C3"], n["F3"], n["A3"]], 2.8, 0.7, 1.0, 0.6))
    put(music, 48.0, pad([n["F2"], n["A2"], n["C3"], n["F3"], n["A3"]], 2.8, 0.9, 0.8, 1.2))
    for at, nt, du in [(35.0, "F3", 2.7), (37.5, "A3", 2.7), (40.0, "G3", 2.2), (42.0, "F3", 2.2), (44.0, "E3", 2.6), (48.0, "F3", 2.6)]:
        put(music, at, cello(n[nt], du, 0.7))
    # 50~54초: 불길한 저음 (트라이톤)
    put(music, 50.0, cello(n["D2"], 4.4, 0.7, 0.4))
    put(music, 50.0, cello(n["Gs2"], 4.4, 0.4, 0.8))
    # 54~60초: 웅장한 폭발
    put(music, 54.0, pad([n["D2"], n["A2"], n["D3"], n["F3"], n["A3"]], 4.6, 1.0, 2.5, 0.4))
    put(music, 54.0, timpani(55, 1.0))
    t_roll = 55.0
    gap = 0.4
    while t_roll < 58.3:
        put(music, t_roll, timpani(55, 0.35 + 0.4 * (t_roll - 55) / 3.3, 0.6))
        t_roll += gap
        gap = max(0.09, gap * 0.85)
    rev = noise(2.0, 21)
    rev = bandpass(rev, 2000, 9000) * np.linspace(0, 1, len(rev)) ** 2
    put(music, 56.4, rev, 0.35)
    put(music, 58.4, pad([n["D2"], n["A2"], n["D3"], n["F3"], n["A3"], n["D4"]], 1.6, 1.4, 0.01, 1.4))
    put(music, 58.4, cello(n["D2"] / 2 * 2, 1.6, 1.0, 0.01, 1.4))
    put(music, 58.4, timpani(41, 1.4, 1.6))
    crash = bandpass(noise(1.6, 31), 3000, 12000) * np.exp(-_t(1.6) * 2.5)
    put(music, 58.4, crash, 0.5)
    put(music, 54.0, crash, 0.3)

    # 효과음
    rustle = bandpass(noise(1.3, 2), 800, 5000) * env(int(1.3 * SR), 0.3, 0.6)
    put(sfx, 0.25, rustle, 0.12)
    put(sfx, 1.55, sweep(2800, 6200, 0.8, 1.0, 5) + 0.4 * sweep(5600, 9000, 0.8, 1.0, 7), 0.18)
    click = bandpass(noise(0.03, 3), 2000, 9000)
    put(sfx, 9.5, click, 0.5)
    whoosh = lowpass(noise(0.7, 4), 900) * env(int(0.7 * SR), 0.05, 0.5)
    put(sfx, 9.52, whoosh, 0.35)
    hiss = bandpass(noise(10.5, 5), 400, 3000) * env(int(10.5 * SR), 0.3, 1.0)
    put(sfx, 9.6, hiss, 0.05)
    hiss2 = bandpass(noise(10.0, 6), 400, 3000) * env(int(10.0 * SR), 0.5, 1.0)
    put(sfx, 25.0, hiss2, 0.035)
    for k, at in enumerate((11.6, 11.85, 12.1)):
        tt = _t(0.12)
        put(sfx, at, np.sign(np.sin(2 * np.pi * 900 * tt)) * env(len(tt), 0.005, 0.03), 0.06)
    thud = timpani(70, 1.0, 0.6)
    put(sfx, 12.2, thud, 0.6)
    put(sfx, 13.6, sweep(900, 450, 0.5, 1.0, 1.5) * np.sign(np.sin(np.arange(int(0.5 * SR)) / SR * 2 * np.pi * 40)), 0.05)
    for k in range(6):
        at = 20.3 + 0.55 * (k + 1) - 0.01
        chop = np.sin(2 * np.pi * 190 * _t(0.07)) * np.exp(-_t(0.07) * 60) + bandpass(noise(0.07, 40 + k), 1000, 6000) * np.exp(-_t(0.07) * 80) * 0.5
        put(sfx, at, chop, 0.5)
    put(sfx, 23.5, bell(2400, 1.2, 1.0), 0.3)
    put(sfx, 25.0, bell(1320, 2.5, 1.0) + bell(1980, 2.5, 0.6), 0.6)
    tt = _t(2.3)
    hum = (np.sin(2 * np.pi * 120 * tt) + 0.4 * np.sin(2 * np.pi * 240 * tt)) * env(len(tt), 0.2, 0.02)
    put(sfx, 31.0, sweep(200, 700, 0.4, 1.0, 1.0), 0.08)
    put(sfx, 31.0, hum, 0.06)
    put(sfx, 33.3, click * 2, 0.6)
    put(sfx, 33.32, sweep(700, 90, 0.4, 1.0, 3), 0.1)
    for k in range(8):
        at = 46.5 + k * 0.18
        put(sfx, at, np.sign(np.sin(2 * np.pi * 1500 * _t(0.06))) * 0.5 + bandpass(noise(0.06, 60 + k), 2000, 8000), 0.06)
    for k in range(10):
        at = 51.0 + k * 0.28
        put(sfx, at, sweep(400 + 200 * (k % 3), 2400, 0.2, 1.0, 6), 0.06)
    thunder = lowpass(noise(2.6, 77), 160) * np.exp(-_t(2.6) * 1.4)
    put(sfx, 57.0, thunder, 1.6)

    mix = reverb(music, 2.6, 0.35) * 0.55 + reverb(sfx, 1.2, 0.15) * 0.7
    mix *= np.clip((DUR - _t(DUR)) / 0.8, 0, 1)
    mix = np.tanh(mix * 1.2)
    mix /= max(1e-6, np.max(np.abs(mix))) / 0.9
    left = mix
    right = np.roll(mix, int(0.012 * SR)) * 0.96 + mix * 0.04
    st = np.stack([left, right], 1)
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


# ---------------------------------------------------------------- 실행
def _init(font_dir):
    global FONT_DIR
    FONT_DIR = font_dir


def main():
    global FONT_DIR, DUR
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--fonts", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts"))
    ap.add_argument("--still", type=float, nargs="*", help="이 시각(초)의 정지 화면만 PNG로 저장")
    ap.add_argument("--workers", type=int, default=os.cpu_count() or 2)
    args = ap.parse_args()
    FONT_DIR = args.fonts
    ensure_fonts(FONT_DIR)

    if args.still:
        for s in args.still:
            Image.frombytes("RGB", (W, H), render_frame(int(s * FPS))).save(f"{args.out}_{s:05.1f}.png")
        return

    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "audio.wav")
        print("음악·효과음 합성 중…")
        build_audio(wav)
        print("장면 그리는 중…")
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
               "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
               "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", args.out]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        total = int(DUR * FPS)
        with Pool(args.workers, initializer=_init, initargs=(FONT_DIR,)) as pool:
            for k, fr in enumerate(pool.imap(render_frame, range(total), chunksize=4)):
                proc.stdin.write(fr)
                if k % 120 == 0:
                    print(f"  {k / FPS:4.1f}초 / {DUR:.0f}초")
        proc.stdin.close()
        if proc.wait() != 0:
            sys.exit("ffmpeg 인코딩 실패")
    print("완료:", args.out)


if __name__ == "__main__":
    main()
