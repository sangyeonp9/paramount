"""덤덤냥 — 무심한 표정의 삼색 고양이 이모티콘 (오리지널 캐릭터).

상황 소품이 프레임마다 움직이는 GIF 12종 + 정지형 PNG 12종을 만든다.
실행: python3 make_deadpan.py   (결과: deadpan/gif, deadpan/png, deadpan/preview*.{png,gif})
"""
import math
import os

from PIL import Image, ImageChops, ImageDraw

import make_emoticons as me
from make_gifs import SplitPen, save_gif

SIZE, S, LINE, WHITE = me.SIZE, me.S, me.LINE, me.WHITE
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "deadpan")
FRAMES, DURATION = 16, 80

FUR = (255, 252, 246, 255)
ORANGE = (243, 158, 78, 255)
BLACKP = (66, 60, 62, 255)
PINKN = (255, 150, 160, 255)
GRAY = (120, 115, 125, 255)
TEXT = (70, 66, 74, 255)


def wave(t, n=1, ph=0.0):
    return math.sin(2 * math.pi * (n * t + ph))


def text(p, s, color=TEXT, x=180, y=310, px=46):
    f = me.font(px)
    # 바깥 흰 테두리 → 같은 색 얇은 테두리(굵게 보이게)
    for sw, sf in ((10, WHITE), (2.2, color)):
        p.td.text((x * S, y * S), s, font=f, anchor="mm", fill=color,
                  stroke_width=int(sw * S), stroke_fill=sf)


def sub(p, s, x, y, px=22, color=GRAY):
    p.td.text((x * S, y * S), s, font=me.font(px), anchor="mm", fill=color,
              stroke_width=int(4 * S), stroke_fill=WHITE)


# ---------------------------------------------------------------- 캐릭터
def cat(p, cx=180, cy=168, k=1.0, eyes="deadpan", mouth="w", tail=True,
        tired=False, blush=False):
    W, H = 220 * k, 180 * k
    if tail:  # 꼬리 (주황 + 검은 끝)
        pts = [(cx + 0.38 * W, cy + 0.32 * H), (cx + 0.55 * W, cy + 0.22 * H),
               (cx + 0.62 * W, cy + 0.02 * H), (cx + 0.6 * W, cy - 0.12 * H)]
        p.line(pts, LINE, 22 * k + 2 * me.LW)
        p.line(pts, ORANGE, 22 * k)
        p.ellipse(pts[-1][0], pts[-1][1], 22 * k, 22 * k, fill=BLACKP, outline=None)
    for sgn, col in ((-1, ORANGE), (1, BLACKP)):  # 귀
        ex = cx + sgn * W * 0.30
        base = cy - H / 2 + 30 * k
        p.poly([(ex - 32 * k, base), (ex + sgn * 8 * k, cy - H / 2 - 34 * k),
                (ex + 34 * k, base)], col)
        p.poly([(ex - 13 * k, base - 8 * k), (ex + sgn * 5 * k, cy - H / 2 - 12 * k),
                (ex + 15 * k, base - 8 * k)],
               (255, 190, 190, 255) if sgn < 0 else (110, 96, 100, 255), outline=None)
    p.ellipse(cx, cy, W, H, fill=FUR)
    # 무늬: 몸통 모양으로 잘라 붙이기
    layer = Image.new("RGBA", p.img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse(p._b(cx - 0.42 * W, cy - 0.30 * H, 0.62 * W, 0.72 * H), fill=ORANGE)
    d.ellipse(p._b(cx + 0.36 * W, cy - 0.52 * H, 0.52 * W, 0.50 * H), fill=BLACKP)
    d.ellipse(p._b(cx + 0.30 * W, cy + 0.48 * H, 0.40 * W, 0.34 * H), fill=ORANGE)
    mask = Image.new("L", p.img.size, 0)
    ImageDraw.Draw(mask).ellipse(p._b(cx, cy, W, H), fill=255)
    p.img.paste(layer, (0, 0), ImageChops.multiply(layer.getchannel("A"), mask))
    p.ellipse(cx, cy, W, H)  # 외곽선 다시
    # 수염
    for sgn in (-1, 1):
        for dy, tilt in ((0.10, -4), (0.18, 4)):
            x0 = cx + sgn * 0.36 * W
            p.line([(x0, cy + dy * H), (x0 + sgn * 0.17 * W, cy + dy * H + tilt * k)],
                   width=3)
    if blush:
        for sgn in (-1, 1):
            p.ellipse(cx + sgn * 0.3 * W, cy + 0.14 * H, 32 * k, 16 * k,
                      fill=(255, 185, 185, 255), outline=None)
    # 눈
    ey = cy - 0.02 * H
    for sgn in (-1, 1):
        ex = cx + sgn * 0.2 * W
        if eyes in ("deadpan", "side"):
            fill = LINE if eyes == "deadpan" else WHITE
            p.d.chord(p._b(ex, ey - 2 * k, 26 * k, 26 * k), 0, 180, fill=fill,
                      outline=LINE, width=int(3 * S))
            if eyes == "side":
                p.ellipse(ex - 6 * k, ey + 4 * k, 10 * k, 10 * k, fill=LINE, outline=None)
            else:
                p.ellipse(ex + 4 * k, ey + 3 * k, 5 * k, 5 * k, fill=WHITE, outline=None)
            p.line([(ex - 17 * k, ey - 2 * k), (ex + 17 * k, ey - 2 * k)], width=6)
        elif eyes == "sparkle":
            p.ellipse(ex, ey, 32 * k, 36 * k, fill=LINE, outline=None)
            p.ellipse(ex - 6 * k, ey - 7 * k, 11 * k, 11 * k, fill=WHITE, outline=None)
            p.ellipse(ex + 6 * k, ey + 7 * k, 5 * k, 5 * k, fill=WHITE, outline=None)
        elif eyes == "happy":
            p.arc(ex, ey + 8 * k, 30 * k, 26 * k, 200, 340, width=6)
        if tired:
            p.arc(ex, ey + 12 * k, 30 * k, 14 * k, 20, 160, (150, 140, 170, 255), 3)
    # 코·입
    my = cy + 0.13 * H
    p.ellipse(cx, my - 9 * k, 11 * k, 7 * k, fill=PINKN, outline=None)
    if mouth == "w":
        p.arc(cx - 6 * k, my, 12 * k, 10 * k, 0, 180, width=4)
        p.arc(cx + 6 * k, my, 12 * k, 10 * k, 0, 180, width=4)
    elif mouth == "flat":
        p.line([(cx - 8 * k, my + 2 * k), (cx + 8 * k, my + 2 * k)], width=4)
    elif mouth == "open":
        p.d.chord(p._b(cx, my, 30 * k, 30 * k), 0, 180, fill=(200, 70, 80, 255),
                  outline=LINE, width=int(4 * S))
    elif mouth == "chew":
        pts = [(cx - 12 * k + i, my + 3 * k + 3 * k * math.sin(i / 3)) for i in range(0, 25, 2)]
        p.line(pts, width=4)
    return W, H


def paw(p, x, y, w=36, h=30):
    p.ellipse(x, y, w, h, fill=FUR)
    for dx in (-7, 0, 7):
        p.line([(x + dx * w / 36, y - h / 2 + 5), (x + dx * w / 36, y - h / 2 + 10)], width=2)


def sweat(p, x, y, s=14):
    p.drop(x, y, s, (140, 200, 255, 255))


# ---------------------------------------------------------------- 스티커 (t: 0~1)
def s01_soul(p, t):
    cat(p, eyes="deadpan", mouth="flat")
    # 머리에서 빠져나가는 영혼
    gy = 80 - 60 * t
    gx = 180 + 14 * wave(t, 2)
    p.poly([(gx - 22, gy), (gx - 24, gy + 30), (gx - 10, gy + 22), (gx, gy + 34),
            (gx + 10, gy + 22), (gx + 24, gy + 30), (gx + 22, gy)], (235, 245, 255, 255), width=4)
    p.ellipse(gx, gy, 46, 44, fill=(235, 245, 255, 255), width=4)
    p.line([(gx - 12, gy - 2), (gx - 4, gy - 2)], width=3)
    p.line([(gx + 4, gy - 2), (gx + 12, gy - 2)], width=3)
    text(p, "네~", (110, 130, 200, 255), x=130, px=54)
    sub(p, "(영혼 없음)", 250, 314, 26)


def s02_monday(p, t):
    cat(p, cx=212, eyes="deadpan", mouth="flat", tired=True)
    # 달력
    shake = 3 * wave(t, 4)
    x, y = 56 + shake, 86
    p.d.rounded_rectangle(p._b(x, y, 84, 90), radius=10 * S, fill=WHITE,
                          outline=LINE, width=me.LW * S)
    p.d.rectangle(p._b(x, y - 31, 78, 22), fill=(235, 80, 80, 255))
    p.line([(x - 42, y - 20), (x + 42, y - 20)], width=5)
    p.small("월", x, y + 12, 44, (235, 80, 80, 255))
    sweat(p, 284, 120 + 50 * t, 14)
    text(p, "월요일… 실화냐", (220, 80, 80, 255), px=42)


def s03_thinking(p, t):
    cat(p, cy=160, eyes="side", mouth="flat")
    # 폰
    p.d.rounded_rectangle(p._b(180, 228, 62, 88), radius=10 * S, fill=(80, 90, 110, 255),
                          outline=LINE, width=me.LW * S)
    p.d.rounded_rectangle(p._b(180, 226, 48, 66), radius=4 * S, fill=(200, 230, 255, 255))
    paw(p, 146, 240); paw(p, 214, 240)
    # 생각 말풍선 … (점이 하나씩)
    p.ellipse(286, 64, 92, 56, fill=WHITE, width=4)
    p.ellipse(258, 106, 16, 14, fill=WHITE, width=3)
    n = 1 + int(t * 3) % 3
    for i in range(n):
        p.ellipse(264 + i * 22, 64, 11, 11, fill=LINE, outline=None)
    text(p, "읽씹 아님. 생각 중", (90, 110, 150, 255), px=36)


def s04_blanket(p, t):
    dx = 5 * wave(t, 2)
    cat(p, cx=180 + dx, cy=140, k=0.82, eyes="deadpan", mouth="w", tail=False)
    # 이불 부리또
    bx = 180 + dx * 0.6
    p.d.rounded_rectangle(p._b(bx, 228, 270, 120), radius=55 * S, fill=(150, 190, 240, 255),
                          outline=LINE, width=me.LW * S)
    for i, (x, y) in enumerate(((100, 210), (150, 250), (210, 215), (260, 248), (240, 270),
                                (125, 272))):
        p.ellipse(x + dx * 0.6, y, 14, 14, fill=WHITE, outline=None)
    p.arc(bx - 10, 190, 230, 40, 10, 170, width=5)  # 접힌 이불 끝
    paw(p, bx - 40, 178, 30, 24); paw(p, bx + 40, 178, 30, 24)
    text(p, "이불 밖은 위험해", (80, 140, 220, 255), px=40)


def s05_coffee(p, t):
    cat(p, cx=160, eyes="deadpan", mouth="flat", tired=True, tail=False)
    # 링거 거치대 + 커피 팩
    p.line([(300, 28), (300, 262)], GRAY, 6)
    p.line([(270, 262), (330, 262)], GRAY, 6)
    p.line([(280, 30), (320, 30)], GRAY, 6)
    p.d.rounded_rectangle(p._b(300, 74, 50, 70), radius=12 * S, fill=(140, 90, 60, 255),
                          outline=LINE, width=4 * S)
    p.small("☕", 300, 74, 24, WHITE)
    tube = [(300, 109), (300, 150), (280, 190), (238, 212)]
    p.line(tube, (170, 120, 90, 255), 4)
    paw(p, 232, 214)
    # 관을 따라 내려가는 커피 방울
    for off in (0, 0.5):
        u = (t + off) % 1
        seg = min(int(u * 3), 2)
        f = u * 3 - seg
        (x0, y0), (x1, y1) = tube[seg], tube[seg + 1]
        p.ellipse(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 9, 9, fill=(100, 60, 40, 255),
                  outline=None)
    text(p, "커피 수혈 중", (140, 90, 60, 255), px=46)


def s06_broke(p, t):
    cat(p, cy=150, eyes="deadpan", mouth="flat")
    # 텅 빈 지갑
    p.d.rounded_rectangle(p._b(180, 236, 120, 62), radius=8 * S, fill=(170, 110, 70, 255),
                          outline=LINE, width=me.LW * S)
    p.d.rectangle(p._b(180, 214, 104, 14), fill=(60, 40, 30, 255))
    paw(p, 116, 236); paw(p, 244, 236)
    # 날아가는 나방
    mx, my = 150 - 90 * t + 12 * wave(t, 2), 205 - 165 * t
    flap = abs(wave(t, 4))
    for sgn in (-1, 1):
        p.ellipse(mx + sgn * 11, my - 2, 8 + 16 * flap, 18, fill=(200, 195, 185, 255), width=3)
    p.ellipse(mx, my, 8, 16, fill=GRAY, outline=None)
    sub(p, "훨훨~", 300, 250, 24)
    text(p, "통장… 텅장", (120, 115, 125, 255), px=46)


def s07_diet(p, t):
    bite = max(0.0, wave(t)) ** 2
    cat(p, cy=160, eyes="happy" if bite > 0.5 else "deadpan",
        mouth="open" if bite > 0.5 else "chew", blush=bite > 0.5)
    # 닭다리
    bx, by = 262 - 55 * bite, 212 - 12 * bite
    p.line([(bx + 18, by + 18), (bx + 46, by + 40)], WHITE, 12)
    p.ellipse(bx + 48, by + 36, 14, 14, fill=WHITE, width=3)
    p.ellipse(bx + 42, by + 46, 14, 14, fill=WHITE, width=3)
    p.ellipse(bx, by, 58, 46, fill=(205, 130, 60, 255))
    p.ellipse(bx - 8, by - 8, 16, 10, fill=(235, 175, 100, 255), outline=None)
    paw(p, bx + 34, by + 30, 30, 26)
    if bite > 0.5:
        for x, y in ((140, 236), (226, 232), (200, 250)):
            p.ellipse(x, y, 6, 6, fill=(205, 130, 60, 255), outline=None)
    text(p, "다이어트는 내일부터", (230, 120, 50, 255), px=36)


def s08_me(p, t):
    cat(p, eyes="deadpan", mouth="flat")
    paw(p, 138, 244, 40, 34)  # 가슴에 손: 저요?
    for i, (x, y) in enumerate(((60, 70), (300, 60), (320, 150))):
        u = (t * 2 + i / 3) % 1
        s = 26 + 18 * min(u * 4, 1)
        p.small("?", x, y - 10 * u, int(s), (120, 110, 200, 255))
    text(p, "제가요? 왜요?", (120, 110, 200, 255), px=44)


def s09_offwork(p, t):
    hop = abs(wave(t, 2))
    cy = 168 - 14 * hop
    # 스피드 라인 (왼쪽으로 흐름)
    for i, y in enumerate((110, 150, 190, 230)):
        x = 60 - ((t * 2 + i * 0.27) % 1) * 60
        p.line([(x, y), (x + 40, y)], GRAY, 4)
    # 다리
    step = wave(t, 2)
    p.ellipse(150 + 10 * step, cy + 92, 30, 20, fill=FUR)
    p.ellipse(210 - 10 * step, cy + 92, 30, 20, fill=FUR)
    cat(p, cx=190, cy=cy, eyes="happy", mouth="w")
    # 가방
    p.d.rounded_rectangle(p._b(300, cy + 58, 64, 46), radius=8 * S, fill=(90, 70, 60, 255),
                          outline=LINE, width=me.LW * S)
    p.arc(300, cy + 34, 28, 20, 180, 360, width=5)
    paw(p, 290, cy + 32, 28, 24)
    text(p, "그럼 이만 퇴근!", (60, 160, 110, 255), px=42)


def s10_ignore(p, t):
    peek = (1 - math.cos(2 * math.pi * t)) / 2
    cat(p, cx=320 - 70 * peek, cy=170, eyes="side", mouth="flat", tail=False)
    # 벽
    p.d.rectangle([250 * S, 0, SIZE * S, 272 * S], fill=(205, 195, 185, 255))
    p.line([(250, 0), (250, 272)], width=5)
    for y in (40, 100, 160, 220):
        p.line([(250, y), (360, y)], (180, 168, 158, 255), 3)
    if peek > 0.6:
        sweat(p, 300 - 70 * peek, 110, 13)
    text(p, "못 본 척…", (110, 105, 115, 255), px=48)


def s11_conclusion(p, t):
    k = 0.85 + 0.35 * min(t * 1.3, 1)            # 점점 다가오는 줌
    cat(p, cx=180, cy=160 + 10 * k, k=k, eyes="deadpan", mouth="flat", tail=False)
    text(p, "그래서 결론이 뭔데", (70, 66, 74, 255), px=36)


def s12_parcel(p, t):
    hop = abs(wave(t, 2))
    cy = 172 - 26 * hop
    cat(p, cy=cy, eyes="sparkle", mouth="open", blush=True)
    # 상자
    bx, by = 180, cy + 70
    p.d.rectangle(p._b(bx, by, 110, 70), fill=(215, 165, 110, 255),
                  outline=LINE, width=me.LW * S)
    p.d.rectangle(p._b(bx, by, 22, 70), fill=(240, 215, 160, 255))
    p.line([(bx - 55, by - 35), (bx + 55, by - 35)], width=me.LW)
    paw(p, bx - 60, by - 6); paw(p, bx + 60, by - 6)
    for i, (x, y, s) in enumerate(((50, 70, 24), (310, 60, 20), (320, 160, 16), (40, 170, 14))):
        sc = s * (0.6 + 0.4 * abs(wave(t, 2, i / 4)))
        p.poly([(x, y - sc), (x + sc * .3, y - sc * .3), (x + sc, y), (x + sc * .3, y + sc * .3),
                (x, y + sc), (x - sc * .3, y + sc * .3), (x - sc, y), (x - sc * .3, y - sc * .3)],
               (255, 215, 70, 255), width=3)
    text(p, "택배 왔다!!!", (235, 110, 40, 255), px=48)


STICKERS = [
    ("01_soul", s01_soul, 0.3), ("02_monday", s02_monday, 0.3),
    ("03_thinking", s03_thinking, 0.9), ("04_blanket", s04_blanket, 0.0),
    ("05_coffee", s05_coffee, 0.2), ("06_broke", s06_broke, 0.9),
    ("07_diet", s07_diet, 0.25), ("08_me", s08_me, 0.4),
    ("09_offwork", s09_offwork, 0.1), ("10_ignore", s10_ignore, 0.5),
    ("11_conclusion", s11_conclusion, 0.9), ("12_parcel", s12_parcel, 0.25),
]


def render(fn, t):
    p = SplitPen()
    fn(p, t)
    p.img.alpha_composite(p.timg)
    return p.img.resize((SIZE, SIZE), Image.LANCZOS)


def sheet(images, cell, cols=4, pad=12):
    rows = math.ceil(len(images) / cols)
    sh = Image.new("RGBA", (cols * (cell + pad) + pad, rows * (cell + pad) + pad),
                   (247, 244, 240, 255))
    d = ImageDraw.Draw(sh)
    for j, im in enumerate(images):
        x, y = pad + (j % cols) * (cell + pad), pad + (j // cols) * (cell + pad)
        d.rounded_rectangle([x, y, x + cell, y + cell], 16, fill=(255, 255, 255, 255))
        sh.alpha_composite(im.resize((cell, cell), Image.LANCZOS), (x, y))
    return sh


def main():
    for sub_dir in ("gif", "png"):
        os.makedirs(os.path.join(OUT, sub_dir), exist_ok=True)
    stills, anims = [], []
    for key, fn, still_t in STICKERS:
        frames = [render(fn, i / FRAMES) for i in range(FRAMES)]
        save_gif(frames, os.path.join(OUT, "gif", key + ".gif"))
        still = render(fn, still_t)
        still.save(os.path.join(OUT, "png", key + ".png"))
        stills.append(still)
        anims.append(frames)
        print("saved", key)
    sheet(stills, SIZE, pad=20).convert("RGB").save(os.path.join(OUT, "preview.png"))
    save_gif([sheet([a[i] for a in anims], 200) for i in range(FRAMES)],
             os.path.join(OUT, "preview_anim.gif"), transparent=False)
    print("saved previews")


if __name__ == "__main__":
    main()
