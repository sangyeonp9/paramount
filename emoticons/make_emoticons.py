"""몽냥이 채팅 이모티콘 생성기.

360x360 투명 PNG(카카오톡 등 정지형 이모티콘 규격) 12종과 미리보기 시트를 만든다.
실행: python3 make_emoticons.py
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

SIZE = 360          # 최종 크기
S = 4               # 슈퍼샘플링 배율 (안티앨리어싱)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "png")

LINE = (74, 52, 40, 255)      # 외곽선(진갈색)
BODY = (255, 228, 200, 255)   # 몸통(크림)
CHEEK = (255, 175, 176, 255)
WHITE = (255, 255, 255, 255)
PINK = (255, 92, 132, 255)
BLUE = (110, 190, 255, 255)
LW = 6                        # 기본 선 두께

FONT_PATHS = [
    "/usr/share/fonts/truetype/nanum/NanumGothicExtraBold.ttf",
    "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf",
    "/System/Library/Fonts/AppleSDGothicNeo.ttc",
    "C:/Windows/Fonts/malgunbd.ttf",
    "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
]


def font(px):
    for p in FONT_PATHS:
        if os.path.exists(p):
            return ImageFont.truetype(p, px * S)
    raise SystemExit("한글 폰트를 찾을 수 없습니다. FONT_PATHS 에 경로를 추가하세요.")


class Pen:
    """360 기준 좌표로 그리면 S배 캔버스에 그려주는 래퍼."""

    def __init__(self):
        self.img = Image.new("RGBA", (SIZE * S, SIZE * S), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)
        self.td = self.d  # 큰 문구를 그릴 대상 (GIF 생성 시 별도 레이어로 분리)

    @staticmethod
    def _b(cx, cy, w, h):
        return [(cx - w / 2) * S, (cy - h / 2) * S, (cx + w / 2) * S, (cy + h / 2) * S]

    def ellipse(self, cx, cy, w, h, fill=None, outline=LINE, width=LW):
        self.d.ellipse(self._b(cx, cy, w, h), fill=fill,
                       outline=outline, width=int(width * S) if outline else 0)

    def arc(self, cx, cy, w, h, start, end, color=LINE, width=LW):
        self.d.arc(self._b(cx, cy, w, h), start, end, fill=color, width=int(width * S))

    def line(self, pts, color=LINE, width=LW):
        self.d.line([(x * S, y * S) for x, y in pts], fill=color,
                    width=int(width * S), joint="curve")
        for x, y in (pts[0], pts[-1]):  # 둥근 끝
            r = width / 2
            self.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=color)

    def poly(self, pts, fill, outline=LINE, width=LW):
        p = [(x * S, y * S) for x, y in pts]
        self.d.polygon(p, fill=fill)
        if outline:
            self.d.line(p + [p[0]], fill=outline, width=int(width * S), joint="curve")

    def heart(self, cx, cy, size, fill=PINK, outline=LINE, width=4):
        pts = []
        for i in range(60):
            t = 2 * math.pi * i / 60
            x = 16 * math.sin(t) ** 3
            y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
            pts.append((cx + x * size / 32, cy - y * size / 32))
        self.poly(pts, fill, outline, width)

    def drop(self, cx, cy, size, fill=BLUE):
        pts = [(cx, cy - size)]
        for i in range(0, 181, 10):
            a = math.radians(i)
            pts.append((cx + math.cos(a) * size * 0.6, cy + math.sin(a) * size * 0.6))
        self.poly(pts, fill, LINE, 3)

    def text(self, s, color, y=306, px=50):
        f = font(px)
        self.td.text((SIZE / 2 * S, y * S), s, font=f, anchor="mm", fill=color,
                    stroke_width=int(7 * S), stroke_fill=WHITE)
        self.td.text((SIZE / 2 * S, y * S), s, font=f, anchor="mm", fill=color,
                    stroke_width=int(3 * S), stroke_fill=LINE)
        self.td.text((SIZE / 2 * S, y * S), s, font=f, anchor="mm", fill=color)

    def small(self, s, x, y, px, color=LINE):
        self.d.text((x * S, y * S), s, font=font(px), anchor="mm", fill=color,
                    stroke_width=int(4 * S), stroke_fill=WHITE)

    def save(self, name):
        out = self.img.resize((SIZE, SIZE), Image.LANCZOS)
        out.save(os.path.join(OUT, name))
        return out


# ---------------------------------------------------------------- 캐릭터 몸
def body(p, cx=180, cy=165, w=230, h=190, ears=True, fill=BODY):
    if ears:
        for sgn in (-1, 1):
            ex = cx + sgn * w * 0.30
            top = cy - h / 2 - 34
            p.poly([(ex - 32, cy - h / 2 + 30), (ex + sgn * 8, top), (ex + 34, cy - h / 2 + 30)],
                   BODY)
            p.poly([(ex - 14, cy - h / 2 + 20), (ex + sgn * 5, top + 20), (ex + 16, cy - h / 2 + 20)],
                   (255, 190, 190, 255), outline=None)
    p.ellipse(cx, cy, w, h, fill=fill)
    # 귀 밑 선이 몸통에 덮이도록 몸통을 나중에 그림. 볼터치
    p.ellipse(cx - 70, cy + 22, 36, 20, fill=CHEEK, outline=None)
    p.ellipse(cx + 70, cy + 22, 36, 20, fill=CHEEK, outline=None)


def hand(p, x, y, w=40, h=34):
    p.ellipse(x, y, w, h, fill=BODY)


# ---------------------------------------------------------------- 눈
def eyes_dot(p, cx=180, cy=150, gap=46, r=17):
    for sgn in (-1, 1):
        p.ellipse(cx + sgn * gap, cy, r, r * 1.2, fill=LINE, outline=None)
        p.ellipse(cx + sgn * gap - 3, cy - 4, 6, 6, fill=WHITE, outline=None)


def eyes_happy(p, cx=180, cy=152, gap=46):
    for sgn in (-1, 1):
        p.arc(cx + sgn * gap, cy + 8, 34, 30, 200, 340, width=7)


def eyes_xx(p, cx=180, cy=150, gap=46):  # > <
    p.line([(cx - gap - 14, cy - 12), (cx - gap + 10, cy), (cx - gap - 14, cy + 12)], width=7)
    p.line([(cx + gap + 14, cy - 12), (cx + gap - 10, cy), (cx + gap + 14, cy + 12)], width=7)


def eyes_line(p, cx=180, cy=152, gap=46):
    for sgn in (-1, 1):
        p.line([(cx + sgn * gap - 15, cy), (cx + sgn * gap + 15, cy)], width=7)


def eyes_shock(p, cx=180, cy=148, gap=46):
    for sgn in (-1, 1):
        p.ellipse(cx + sgn * gap, cy, 40, 46, fill=WHITE, width=5)
        p.ellipse(cx + sgn * gap, cy + 2, 9, 9, fill=LINE, outline=None)


def eyes_heart(p, cx=180, cy=150, gap=48):
    for sgn in (-1, 1):
        p.heart(cx + sgn * gap, cy, 40, width=3)


def eyes_cry(p, cx=180, cy=150, gap=46):
    for sgn in (-1, 1):
        p.arc(cx + sgn * gap, cy - 6, 34, 28, 20, 160, width=7)
        # 눈물 폭포
        x = cx + sgn * gap
        p.poly([(x - 9, cy + 6), (x + 9, cy + 6), (x + 13, cy + 70), (x - 13, cy + 70)],
               (160, 214, 255, 255), outline=LINE, width=3)


def brows_angry(p, cx=180, cy=118, gap=46):
    for sgn in (-1, 1):
        p.line([(cx + sgn * (gap + 20), cy - 10), (cx + sgn * (gap - 16), cy + 6)], width=7)


# ---------------------------------------------------------------- 입
def mouth_cat(p, cx=180, cy=180):
    p.arc(cx - 10, cy, 20, 18, 0, 180, width=5)
    p.arc(cx + 10, cy, 20, 18, 0, 180, width=5)


def mouth_open(p, cx=180, cy=182, w=56, h=46):
    p.d.chord(p._b(cx, cy - h / 4, w, h * 1.5), 0, 180, fill=(200, 60, 70, 255),
              outline=LINE, width=5 * S)
    p.ellipse(cx, cy + h * 0.32, w * 0.45, h * 0.28, fill=(255, 130, 140, 255), outline=None)


def mouth_o(p, cx=180, cy=188, w=22, h=26):
    p.ellipse(cx, cy, w, h, fill=(200, 60, 70, 255), width=5)


def mouth_wavy(p, cx=180, cy=186):
    pts = [(cx - 26 + i, cy + 5 * math.sin(i / 6.5)) for i in range(0, 53, 2)]
    p.line(pts, width=5)


def mouth_frown(p, cx=180, cy=192):
    p.arc(cx, cy + 10, 34, 24, 200, 340, width=6)


# ---------------------------------------------------------------- 스티커들
def s01_hello(p):
    body(p)
    hand(p, 308, 150)                               # 흔드는 손
    for r in (50, 70):                              # 흔들림 표시
        p.arc(308, 150, r, r, -80, -10, width=4)
    hand(p, 80, 225)
    eyes_dot(p); mouth_cat(p)
    p.text("안녕~!", (255, 140, 60, 255))


def s02_lol(p):
    body(p, cy=170)
    eyes_xx(p, cy=152); mouth_open(p, cy=190, w=70, h=54)
    p.drop(98, 165, 16); p.drop(262, 165, 16)
    hand(p, 72, 220); hand(p, 288, 220)
    p.small("ㅋ", 40, 70, 36, (255, 120, 50, 255))
    p.small("ㅋ", 318, 60, 40, (255, 120, 50, 255))
    p.text("ㅋㅋㅋㅋㅋ", (255, 120, 50, 255), px=54)


def s03_thanks(p):
    body(p, cy=172)
    eyes_happy(p, cy=158); mouth_cat(p, cy=188)
    hand(p, 160, 240, 38, 40); hand(p, 200, 240, 38, 40)   # 두 손 모음
    for x, y, s in ((50, 70, 26), (312, 84, 22), (300, 230, 18)):
        p.poly([(x, y - s), (x + s * .3, y - s * .3), (x + s, y), (x + s * .3, y + s * .3),
                (x, y + s), (x - s * .3, y + s * .3), (x - s, y), (x - s * .3, y - s * .3)],
               (255, 215, 70, 255), width=3)
    p.text("감사합니다", (60, 170, 110, 255), px=48)


def s04_wanna_go_home(p):
    # 녹아내리는 몸
    p.poly([(40, 228), (60, 178), (100, 128), (180, 98), (260, 128), (300, 178), (320, 228),
            (300, 246), (260, 240), (240, 258), (200, 244), (150, 260), (120, 240), (70, 248)],
           BODY)
    p.ellipse(88, 266, 22, 14, fill=BODY, width=4)
    p.ellipse(282, 264, 18, 12, fill=BODY, width=4)
    p.ellipse(110, 193, 30, 16, fill=CHEEK, outline=None)
    p.ellipse(250, 193, 30, 16, fill=CHEEK, outline=None)
    eyes_line(p, cy=168, gap=40); mouth_wavy(p, cy=200)
    p.drop(300, 100, 20)
    p.text("퇴근하고 싶다…", (120, 110, 200, 255), px=38)


def s05_okay(p):
    body(p)
    eyes_dot(p); mouth_cat(p)
    # 엄지척
    p.ellipse(292, 200, 52, 46, fill=BODY)
    p.ellipse(296, 160, 22, 44, fill=BODY)
    p.small("OK!", 58, 250, 40, (50, 150, 255, 255))
    p.text("오키도키!", (50, 150, 255, 255))


def s06_heol(p):
    body(p, cy=170)
    eyes_shock(p, cy=150); mouth_o(p, cy=196)
    p.line([(70, 60), (60, 30)], width=6); p.line([(95, 50), (95, 18)], width=6)
    p.line([(290, 60), (300, 30)], width=6); p.line([(265, 50), (265, 18)], width=6)
    p.drop(290, 120, 22)
    p.text("헐…", (90, 90, 90, 255), px=60)


def s07_love(p):
    body(p)
    eyes_heart(p); mouth_cat(p, cy=184)
    hand(p, 160, 238); hand(p, 200, 238)
    p.heart(180, 232, 54)
    p.heart(60, 70, 34); p.heart(305, 60, 44); p.heart(320, 140, 24)
    p.text("사랑해♥", PINK)


def s08_hungry(p):
    body(p, cy=158)
    eyes_shock(p, cy=140); mouth_o(p, cy=184, w=28, h=20)
    p.drop(206, 210, 14, (190, 230, 255, 255))     # 침
    # 밥그릇
    p.ellipse(180, 236, 120, 40, fill=WHITE)
    p.d.chord(p._b(180, 236, 140, 90), 0, 180, fill=(230, 90, 70, 255), outline=LINE, width=LW * S)
    p.small("꼬르륵", 306, 262, 26, (255, 140, 60, 255))
    p.text("배고파…", (230, 90, 70, 255))


def s09_sleepy(p):
    body(p, cy=172, h=180)
    eyes_line(p, cy=160); mouth_o(p, cy=196, w=18, h=18)
    p.ellipse(120, 190, 18, 18, fill=(200, 230, 255, 255), width=3)  # 콧방울
    p.small("Z", 270, 90, 36, (120, 110, 200, 255))
    p.small("z", 300, 60, 28, (120, 110, 200, 255))
    p.small("z", 322, 36, 22, (120, 110, 200, 255))
    p.text("졸려…", (120, 110, 200, 255))


def s10_angry(p):
    body(p, cy=170, fill=(255, 205, 190, 255))  # 붉어진 얼굴
    brows_angry(p, cy=128); eyes_dot(p, cy=152); mouth_frown(p, cy=196)
    # 김
    for x in (60, 300):
        p.ellipse(x, 60, 40, 30, fill=(235, 235, 235, 255), width=4)
        p.ellipse(x + 18, 40, 30, 24, fill=(235, 235, 235, 255), width=4)
    # 분노 마크
    p.line([(270, 118), (280, 128), (290, 118)], (230, 50, 50, 255), 5)
    p.line([(270, 142), (280, 132), (290, 142)], (230, 50, 50, 255), 5)
    p.text("화났음", (230, 50, 50, 255), px=54)


def s11_fighting(p):
    body(p)
    # 머리띠
    p.d.rectangle([90 * S, 96 * S, 270 * S, 118 * S], fill=WHITE)
    p.line([(90, 96), (270, 96)], width=4); p.line([(90, 118), (270, 118)], width=4)
    p.ellipse(180, 107, 18, 18, fill=(230, 50, 50, 255), outline=None)
    p.poly([(270, 104), (318, 88), (310, 116)], WHITE, width=4)
    eyes_dot(p, cy=152); mouth_open(p, cy=186, w=44, h=34)
    hand(p, 300, 190, 48, 44); hand(p, 60, 190, 48, 44)
    p.small("!!", 50, 70, 40, (255, 120, 50, 255))
    p.text("화이팅!", (255, 120, 50, 255), px=54)


def s12_sorry(p):
    body(p, cy=165)
    eyes_cry(p, cy=150); mouth_frown(p, cy=196)
    hand(p, 160, 240); hand(p, 200, 240)
    p.drop(300, 110, 18)
    p.text("미안해ㅠㅠ", (90, 140, 230, 255), px=50)


STICKERS = [
    ("01_hello.png", s01_hello),
    ("02_lol.png", s02_lol),
    ("03_thanks.png", s03_thanks),
    ("04_wanna_go_home.png", s04_wanna_go_home),
    ("05_okay.png", s05_okay),
    ("06_heol.png", s06_heol),
    ("07_love.png", s07_love),
    ("08_hungry.png", s08_hungry),
    ("09_sleepy.png", s09_sleepy),
    ("10_angry.png", s10_angry),
    ("11_fighting.png", s11_fighting),
    ("12_sorry.png", s12_sorry),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    imgs = []
    for name, fn in STICKERS:
        p = Pen()
        fn(p)
        imgs.append(p.save(name))
        print("saved", name)

    # 미리보기 시트 (4 x 3)
    cols, pad = 4, 20
    rows = math.ceil(len(imgs) / cols)
    sheet = Image.new("RGBA", (cols * (SIZE + pad) + pad, rows * (SIZE + pad) + pad + 90),
                      (252, 247, 240, 255))
    d = ImageDraw.Draw(sheet)
    d.text((sheet.width // 2, 50), "몽냥이 이모티콘", font=ImageFont.truetype(
        next(f for f in FONT_PATHS if os.path.exists(f)), 48), anchor="mm", fill=LINE)
    for i, im in enumerate(imgs):
        x = pad + (i % cols) * (SIZE + pad)
        y = 90 + pad + (i // cols) * (SIZE + pad)
        d.rounded_rectangle([x, y, x + SIZE, y + SIZE], 24, fill=WHITE)
        sheet.alpha_composite(im, (x, y))
    sheet.convert("RGB").save(os.path.join(os.path.dirname(OUT), "preview.png"))
    print("saved preview.png")


if __name__ == "__main__":
    main()
