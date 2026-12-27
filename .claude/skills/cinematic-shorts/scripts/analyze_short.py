#!/usr/bin/env python3
"""영상 파일을 초 단위로 분해한다: 컷, 색, 움직임, 소리 크기, 화면 글자 구간.
사용: python3 analyze_short.py video.mp4 --out result [--max-seconds 180]"""
import argparse, json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

FPS = 10          # 분석 간격 0.1초
W = 360           # 분석용 너비
BANDS = {"위": (.04, .38), "가운데": (.38, .55), "아래": (.55, .88)}


def run(cmd):
    p = subprocess.run(cmd, capture_output=True)
    if p.returncode:
        sys.exit("실패: " + " ".join(cmd[:2]) + "\n" + p.stderr.decode(errors="replace")[-600:])
    return p.stdout


def probe(path):
    d = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path]))
    v = next((s for s in d["streams"] if s["codec_type"] == "video"), None)
    if not v:
        sys.exit("영상 트랙이 없습니다")
    return v, any(s["codec_type"] == "audio" for s in d["streams"]), float(d["format"]["duration"])


def frames(path, limit):
    # ffmpeg가 회전 정보를 적용한 뒤의 크기를 쓰도록 첫 장으로 크기를 잰다
    one = run(["ffmpeg", "-v", "error", "-i", path, "-frames:v", "1", "-vf", f"scale={W}:-2", "-f", "image2pipe", "-c:v", "png", "-"])
    import io
    h = Image.open(io.BytesIO(one)).height
    cmd = ["ffmpeg", "-v", "error", "-t", str(limit), "-i", path, "-vf", f"fps={FPS},scale={W}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n = W * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, W, 3)
    p.wait()


def text_mask(im):
    """밝은 글자 + 바로 옆 어두운 테두리."""
    a = np.asarray(im).astype(int)
    bright = a.max(2) > 215
    dark = Image.fromarray(((a.max(2) < 70) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
    m = bright & (np.asarray(dark) > 0)
    m[:, : int(W * .04)] = False
    m[:, int(W * .96):] = False
    return m, bright


def text_box(m, bright, lo, hi):
    h = m.shape[0]
    y0 = int(h * lo)
    s = m[y0:int(h * hi)]
    rows = np.where(s.sum(1) > W * .008)[0]
    if s.sum() < W * h * .0012 or len(rows) < h * .012:
        return None
    cols = np.where(s.sum(0) > 0)[0]
    lines = [r for r in np.split(rows, np.where(np.diff(rows) > h * .008)[0] + 1) if len(r) > h * .018]
    if not lines or np.percentile(cols, 97) - np.percentile(cols, 3) < W * .1:
        return None
    top, bot = lines[0][0], lines[-1][-1] + 1
    if s[top:bot].sum() < .55 * bright[y0 + top:y0 + bot, cols[0]:cols[-1] + 1].sum():   # 흰 옷·하늘처럼 테두리 없는 밝은 면
        return None
    if max(len(r) for r in lines) > h * .14:   # 글자가 아니라 큰 밝은 면
        return None
    return dict(y0=(y0 + lines[0][0]) / h, y1=(y0 + lines[-1][-1]) / h, x0=cols[0] / W, x1=cols[-1] / W,
                lines=len(lines), size=float(np.median([len(r) for r in lines])) / h)


def colours(a, k=4):
    im = Image.fromarray(a).resize((48, 84)).quantize(k)
    pal = im.getpalette()
    return ["#%02X%02X%02X" % tuple(pal[i * 3:i * 3 + 3]) for _, i in sorted(im.getcolors(), reverse=True)]


def audio(path, limit):
    raw = run(["ffmpeg", "-v", "error", "-t", str(limit), "-i", path, "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"])
    x = np.frombuffer(raw, np.int16) / 32768
    n = 1600
    x = x[: len(x) // n * n].reshape(-1, n)
    return 20 * np.log10(np.sqrt((x ** 2).mean(1)) + 1e-5)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--out", required=True)
    ap.add_argument("--max-seconds", type=float, default=180)
    o = ap.parse_args()
    if not Path(o.video).is_file():
        sys.exit("파일이 없습니다: " + o.video)
    out = Path(o.out)
    out.mkdir(parents=True, exist_ok=True)
    v, has_audio, dur = probe(o.video)
    lim = min(dur, o.max_seconds)

    prev = ph = None
    cuts, motion, sheet, sec = [0.0], [], [], {}
    live = {b: None for b in BANDS}
    segs = []
    H = None
    i = -1
    for i, a in enumerate(frames(o.video, lim)):
        t = i / FPS
        H = a.shape[0]
        im = Image.fromarray(a)
        small = np.asarray(im.resize((36, 64)).convert("L")).astype(float)
        hist = np.concatenate([np.histogram(a[..., c], 16, (0, 256))[0] for c in range(3)]) / (a.shape[0] * W)
        diff = 0 if prev is None else float(np.abs(small - prev).mean())
        dh = 0 if ph is None else float(np.abs(hist - ph).sum()) / 2
        if prev is not None and diff > 14 and dh > .35 and t - cuts[-1] >= .3:
            cuts.append(t)
            motion.append(0)
        else:
            motion.append(diff)
        prev, ph = small, hist
        if i % (FPS // 2) == 0:
            sheet.append((t, im.copy()))
        if i % FPS == 0:
            sec[int(t)] = (small.mean() / 255 * 100, colours(a))
        m, bright = text_mask(im)
        for b, (lo, hi) in BANDS.items():
            box = text_box(m, bright, lo, hi)
            cur = live[b]
            region = m[int(H * lo):int(H * hi)]
            if box and cur:
                inter = (region & cur["mask"]).sum()
                same = inter / max(1, min(region.sum(), cur["mask"].sum())) > .55
                if same:
                    cur["end"] = t + 1 / FPS
                    cur["mask"] = region
                    continue
            if cur:
                segs.append(cur)
                live[b] = None
            if box:
                px = a[int(H * lo):int(H * hi)][region]
                live[b] = dict(band=b, start=t, end=t + 1 / FPS, mask=region, img=im.copy(), box=box,
                               col="#%02X%02X%02X" % tuple(int(c) for c in np.median(px, 0)))
    if i < 0:
        sys.exit("장면을 읽지 못했습니다")
    segs += [c for c in live.values() if c]
    segs = sorted((s for s in segs if s["end"] - s["start"] >= .4), key=lambda s: s["start"])
    end = (i + 1) / FPS

    db = audio(o.video, lim) if has_audio else None
    # 장면 모음
    tw, th = 180, round(180 * H / W)
    per = 40
    for p in range(0, len(sheet), per):
        part = sheet[p:p + per]
        g = Image.new("RGB", (10 * (tw + 4), -(-len(part) // 10) * (th + 20)), "#111111")
        d = ImageDraw.Draw(g)
        for n, (t, im) in enumerate(part):
            x, y = n % 10 * (tw + 4), n // 10 * (th + 20)
            g.paste(im.resize((tw, th)), (x, y + 16))
            d.text((x + 4, y + 2), f"{t:.1f}s", fill="white")
        g.save(out / f"sheet_{p // per + 1:02d}.jpg", quality=88)
    for p in range(0, len(segs), 12):
        part = segs[p:p + 12]
        g = Image.new("RGB", (6 * 364, -(-len(part) // 6) * (H + 20)), "#111111")
        d = ImageDraw.Draw(g)
        for n, s in enumerate(part):
            x, y = n % 6 * 364, n // 6 * (H + 20)
            g.paste(s["img"], (x, y + 16))
            d.text((x + 4, y + 2), f"#{p + n + 1}  {s['start']:.1f}-{s['end']:.1f}s", fill="white")
        g.save(out / f"text_{p // 12 + 1:02d}.jpg", quality=88)

    L = ["# 영상 분해 결과", "", f"- 파일: {Path(o.video).name}", f"- 크기: {v['width']}×{v['height']} · 길이 {dur:.1f}초 (분석 {end:.1f}초) · 소리 {'있음' if has_audio else '없음'}"]
    ends = cuts[1:] + [end]
    ln = [b - a for a, b in zip(cuts, ends)]
    L += [f"- 컷 {len(cuts)}개, 평균 {np.mean(ln):.1f}초, 가장 짧은 컷 {min(ln):.1f}초, 첫 전환 {cuts[1]:.1f}초" if len(cuts) > 1 else "- 컷 전환을 찾지 못함 (한 컷이거나 부드러운 전환)"]
    cover = sum(1 for k in range(i + 1) if any(s["start"] <= k / FPS < s["end"] for s in segs)) / (i + 1)
    L += [f"- 화면 글자로 보이는 구간 {len(segs)}개, 전체 시간의 {cover * 100:.0f}%" + (f", 첫 글자 {segs[0]['start']:.1f}초" if segs else ""), "",
          "컷과 글자는 자동 추정이다. 장면 모음과 대조해 고친다.", "", "## 컷", "", "| # | 시작 | 끝 | 길이 |", "|---|---|---|---|"]
    L += [f"| {n + 1} | {a:.1f} | {b:.1f} | {b - a:.1f} |" for n, (a, b) in enumerate(zip(cuts, ends))]
    L += ["", "## 화면 글자 구간", "", "문구는 text_*.jpg를 보고 적는다. 위치·크기는 화면 높이나 너비에 대한 비율이다.", "",
          "| # | 시작 | 끝 | 유지 | 자리 | 세로 중심 | 가로 폭 | 줄 | 글자 높이 | 색 | 문구 |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    for n, s in enumerate(segs):
        b = s["box"]
        L.append(f"| {n + 1} | {s['start']:.1f} | {s['end']:.1f} | {s['end'] - s['start']:.1f} | {s['band']} | {(b['y0'] + b['y1']) * 50:.0f}% | {(b['x1'] - b['x0']) * 100:.0f}% | {b['lines']} | {b['size'] * 100:.1f}% | {s['col']} |  |")
    L += ["", "## 초별 표", "", "움직임은 화면 변화량(컷 제외), 소리는 평균 크기(dBFS)다.", "", "| 초 | 밝기 | 주요 색 | 움직임 | 소리 | 글자 # |", "|---|---|---|---|---|---|"]
    for s, (br, cs) in sorted(sec.items()):
        mo = np.mean(motion[s * FPS:(s + 1) * FPS])
        word = "정지" if mo < .6 else "느림" if mo < 2.5 else "보통" if mo < 6 else "빠름"
        a = db[s * 10:(s + 1) * 10] if db is not None else []
        snd = f"{a.mean():.0f}" + (" (정적)" if a.mean() < -50 else "") if len(a) else "-"
        ids = ",".join(str(n + 1) for n, g in enumerate(segs) if g["start"] < s + 1 and g["end"] > s)
        L.append(f"| {s} | {br:.0f}% | {' '.join(cs)} | {word} {mo:.1f} | {snd} | {ids} |")
    if db is not None and len(db) > 6:
        base = np.array([db[max(0, k - 5):k].mean() if k else db[0] for k in range(len(db))])
        up = [k for k in range(5, len(db)) if db[k] - base[k] > 12 and db[k] > -40]
        up = [k for n, k in enumerate(up) if not n or k - up[n - 1] > 3]
        quiet, st = [], None
        for k, x in enumerate(list(db) + [0]):
            if x < -50 and st is None:
                st = k
            elif x >= -50 and st is not None:
                if k - st >= 3:
                    quiet.append(f"{st / 10:.1f}~{k / 10:.1f}초")
                st = None
        L += ["", "## 소리 변화", "", "- 갑자기 커지는 순간: " + (", ".join(f"{k / 10:.1f}초" for k in up) or "없음"), "- 정적: " + (", ".join(quiet) or "없음")]
    (out / "report.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"완료: {out / 'report.md'} · 컷 {len(cuts)} · 글자 구간 {len(segs)}")


if __name__ == "__main__":
    main()
