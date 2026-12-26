#!/usr/bin/env python3
"""사주서당 OpenGraph 공유 썸네일(1200x630) 렌더 스크립트.

tools/og/og-thumbnail.html 을 Playwright(Chromium)로 1200x630 캡처한 뒤
assets/og-sajuseodang.jpg 로 저장한다. (카카오톡 권장 1MB 이하 · 150~350KB 목표)

사용:
    pip install playwright pillow && playwright install chromium
    python3 tools/og/render_og.py              # → assets/og-sajuseodang.jpg
    python3 tools/og/render_og.py --png /tmp/og.png   # PNG 원본도 함께 저장

검증(스크립트가 자동 확인):
    · 모든 카드와 제목·부제가 1200x630 안에 들어오는지
    · 제목·부제·도화 낭자 카드가 중앙 정사각 크롭(630x630, x 285~915) 안에 들어오는지
"""
import argparse
import io
import json
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HTML = ROOT / "tools" / "og" / "og-thumbnail.html"
OUT_JPG = ROOT / "assets" / "og-sajuseodang.jpg"

W, H = 1200, 630
SQ = (285, 0, 915, 630)  # 중앙 630x630 정사각 크롭

CHECK_JS = """() => {
  const r = e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.right, b.bottom]; };
  const cards = [...document.querySelectorAll('.fan-card')].map(c => ({k: c.dataset.k, box: r(c)}));
  const lns = [...document.querySelectorAll('.og-hook b .ln')].map(e => r(e));
  const subEl = document.querySelector('.og-hook > span');
  const rg = document.createRange(); rg.selectNodeContents(subEl);
  const sb = rg.getBoundingClientRect();
  const sub = [sb.x, sb.y, sb.right, sb.bottom];
  return {cards, lns, sub};
}"""

FONT_JS = """async () => {
  await Promise.all([
    document.fonts.load('700 52px "Nanum Myeongjo"'),
    document.fonts.load('400 22px "Nanum Myeongjo"'),
    document.fonts.load('400 15px "Noto Sans KR"'),
    document.fonts.load('700 27px "Nanum Myeongjo"')
  ]);
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(res => { i.onload = res; i.onerror = res; })));
  return [document.fonts.check('700 52px "Nanum Myeongjo"'), document.fonts.check('400 22px "Nanum Myeongjo"'),
          document.fonts.check('400 15px "Noto Sans KR"'), document.fonts.check('700 27px "Nanum Myeongjo"')];
}"""


def inside(box, region, pad=0.0):
    return (box[0] >= region[0] + pad and box[1] >= region[1] + pad
            and box[2] <= region[2] - pad and box[3] <= region[3] - pad)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--png", default=None, help="PNG 원본을 함께 저장할 경로(선택)")
    ap.add_argument("--quality", type=int, default=92, help="JPEG 품질(88~92 권장)")
    args = ap.parse_args()

    with sync_playwright() as pw:
        b = pw.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        pg.goto(HTML.as_uri(), wait_until="networkidle")
        fonts = pg.evaluate(FONT_JS)
        pg.wait_for_timeout(500)
        info = pg.evaluate(CHECK_JS)
        shot = pg.screenshot(type="png", clip={"x": 0, "y": 0, "width": W, "height": H})
        b.close()

    print("fonts loaded:", fonts)
    for c in info["cards"]:
        print(f"  card {c['k']:8s} box={[round(v) for v in c['box']]}  inCanvas={inside(c['box'], (0, 0, W, H))}  inSquare={inside(c['box'], SQ)}")
    for i, ln in enumerate(info["lns"]):
        print(f"  title line{i+1} box={[round(v) for v in ln]}  inSquare={inside(ln, SQ)}")
    print(f"  subtitle  box={[round(v) for v in info['sub']]}  inSquare={inside(info['sub'], SQ)}")
    print(f"  center card in square: {inside([c for c in info['cards'] if c['k']=='love'][0]['box'], SQ)}")

    im = Image.open(io.BytesIO(shot)).convert("RGB")
    assert im.size == (W, H), im.size
    if args.png:
        im.save(args.png, optimize=True)
        print("PNG :", args.png)

    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=args.quality, optimize=True, progressive=True)
    data = buf.getvalue()
    if len(data) > 400 * 1024:  # 400KB 넘으면 품질을 한 단계 낮춰 재시도
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=args.quality - 4, optimize=True, progressive=True)
        data = buf.getvalue()
    OUT_JPG.write_bytes(data)
    print(f"JPG : {OUT_JPG.relative_to(ROOT)}  {im.size[0]}x{im.size[1]}  {len(data)/1024:.1f} KB  q={args.quality}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
