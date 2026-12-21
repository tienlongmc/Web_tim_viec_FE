"""
Vẽ lại các ảnh PNG theo tên web và màu chủ đạo trong src/config/brand-defaults.ts:
public/icon-192.png, public/icon-512.png, public/apple-touch-icon.png, public/og-image.png.

Chạy lại sau khi đổi tên hoặc màu (logo.svg, CSS, Ant Design thì tự đổi, không cần chạy):
    python scripts/make-brand-images.py
Cần Python 3 + Pillow (pip install pillow). Phông: Segoe UI (Windows) hoặc DejaVu Sans.
"""
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
src = (ROOT / "src/config/brand-defaults.ts").read_text(encoding="utf-8")
NAME = re.search(r'name:\s*"([^"]+)"', src).group(1)
COLOR = re.search(r'primaryColor:\s*"(#[0-9a-fA-F]{6})"', src).group(1)
rgb = tuple(int(COLOR[i : i + 2], 16) for i in (1, 3, 5))
deep = tuple(round(v * 0.38) for v in rgb)  # giống "deep" trong brand-defaults.ts
WHITE = (255, 255, 255)

FONTS = ["C:/Windows/Fonts/segoeuib.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
FONTS_REG = ["C:/Windows/Fonts/segoeui.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]


def font(paths, size):
    for p in paths:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def icon(size, rounded=True, bg=None):
    """Logo ô vuông: giống logo.svg (viewBox 64), vẽ to gấp 4 rồi thu nhỏ cho mịn"""
    s = size * 4
    k = s / 64
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0) if bg is None else bg)
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=14 * k, fill=rgb)
    else:
        d.rectangle([0, 0, s, s], fill=rgb)
    d.rounded_rectangle([14 * k, 24 * k, 50 * k, 48 * k], radius=4 * k, fill=WHITE)  # thân cặp
    d.rounded_rectangle([23 * k, 18 * k, 41 * k, 24 * k], radius=3 * k, fill=WHITE)  # quai
    d.rectangle([27 * k, 20 * k, 37 * k, 24 * k], fill=rgb)
    d.rectangle([14 * k, 32.5 * k, 50 * k, 35.5 * k], fill=rgb)  # đường ngang
    return img.resize((size, size), Image.LANCZOS)


icon(192).save(ROOT / "public/icon-192.png")
icon(512).save(ROOT / "public/icon-512.png")
icon(180, rounded=False).convert("RGB").save(ROOT / "public/apple-touch-icon.png")

# Ảnh chia sẻ 1200 x 630: dải màu từ đậm (trên) tới màu chủ đạo (dưới)
W, H = 1200, 630
og = Image.new("RGB", (W, H))
d = ImageDraw.Draw(og)
for y in range(H):
    t = y / (H - 1)
    d.line([(0, y), (W, y)], fill=tuple(round(deep[i] + (rgb[i] - deep[i]) * t) for i in range(3)))
logo = icon(72, bg=None)
og.paste(logo, (80, 120), logo)
d.text((172, 128), NAME, font=font(FONTS, 52), fill=WHITE)
d.text((80, 240), "Tìm việc làm nhanh", font=font(FONTS, 84), fill=WHITE)
d.text((80, 350), "Hàng nghìn việc làm mới mỗi ngày trên toàn quốc", font=font(FONTS_REG, 40), fill=WHITE)
og.save(ROOT / "public/og-image.png")
print(f"Đã vẽ lại ảnh cho {NAME} ({COLOR})")
