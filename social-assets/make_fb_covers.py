from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import math
import os

out_dir = Path(__file__).resolve().parent
desk = Path(os.path.expanduser(r"~\Desktop\Holistic-Living-Social"))
out_dir.mkdir(parents=True, exist_ok=True)
desk.mkdir(parents=True, exist_ok=True)

W, H = 1640, 624  # Facebook cover (exact fit)


def font(size, bold=False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def gradient(size, c1, c2, horizontal=False):
    img = Image.new("RGB", size)
    draw = ImageDraw.Draw(img)
    w, h = size
    steps = w if horizontal else h
    for i in range(steps):
        t = i / max(steps - 1, 1)
        color = (
            int(c1[0] + (c2[0] - c1[0]) * t),
            int(c1[1] + (c2[1] - c1[1]) * t),
            int(c1[2] + (c2[2] - c1[2]) * t),
        )
        if horizontal:
            draw.line([(i, 0), (i, h)], fill=color)
        else:
            draw.line([(0, i), (w, i)], fill=color)
    return img


def draw_lotus(draw_img, cx, cy, scale=1.0):
    """Simple gold lotus + stones — no photo paste."""
    layer = Image.new("RGBA", draw_img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # stones
    stones = [
        (cx - 90 * scale, cy + 70 * scale, 70 * scale, 28 * scale),
        (cx - 70 * scale, cy + 40 * scale, 55 * scale, 24 * scale),
        (cx - 55 * scale, cy + 14 * scale, 42 * scale, 20 * scale),
        (cx - 42 * scale, cy - 6 * scale, 30 * scale, 16 * scale),
    ]
    for x, y, w, h in stones:
        d.ellipse([x, y, x + w, y + h], fill=(140, 165, 190, 230))
    # petals
    petals = 8
    for i in range(petals):
        ang = -90 + i * (360 / petals)
        rad = math.radians(ang)
        px = cx + 28 * scale + math.cos(rad) * 55 * scale
        py = cy - 20 * scale + math.sin(rad) * 40 * scale
        d.ellipse(
            [px - 28 * scale, py - 45 * scale, px + 28 * scale, py + 45 * scale],
            fill=(255, 205, 70, 210),
        )
    # center
    d.ellipse(
        [cx - 22 * scale, cy - 42 * scale, cx + 48 * scale, cy + 18 * scale],
        fill=(255, 230, 120, 255),
    )
    d.ellipse(
        [cx - 6 * scale, cy - 28 * scale, cx + 30 * scale, cy],
        fill=(255, 250, 200, 255),
    )
    # soft glow
    glow = Image.new("RGBA", draw_img.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        [cx - 120 * scale, cy - 130 * scale, cx + 140 * scale, cy + 90 * scale],
        fill=(255, 220, 100, 55),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(24))
    out = Image.alpha_composite(draw_img.convert("RGBA"), glow)
    out = Image.alpha_composite(out, layer)
    return out.convert("RGB")


contact = [
    ("Website", "https://holistic-living.10xwealthcreators.com/"),
    ("Email", "ecs.sampathkumar@gmail.com"),
    ("Contact", "+91 9441415563"),
]
subtitle = "Sampath Kumar  ·  Growth Mindset Mentor, NLP, Psychologist"

# --- Style A: clean bar ---
a = gradient((W, H), (245, 250, 255), (225, 238, 252))
wash = gradient((W, H), (255, 255, 255), (255, 242, 210), horizontal=True)
a = Image.blend(a, wash, 0.18)
a = draw_lotus(a, 1280, 280, 1.35)
draw = ImageDraw.Draw(a)
draw.text((70, 130), "HOLISTIC LIVING", font=font(60, True), fill=(205, 155, 30))
draw.text((72, 210), subtitle, font=font(24), fill=(45, 70, 110))
bar_y = 390
draw.rounded_rectangle([48, bar_y, W - 48, bar_y + 135], radius=18, fill=(255, 255, 255))
for i, (label, val) in enumerate(contact):
    x = 78 + i * 520
    draw.ellipse([x, bar_y + 36, x + 32, bar_y + 68], fill=(230, 185, 50))
    draw.text((x + 46, bar_y + 28), label.upper(), font=font(15, True), fill=(180, 140, 40))
    draw.text((x + 46, bar_y + 58), val, font=font(18), fill=(35, 55, 90))
a_path = out_dir / "facebook-cover-style-a.jpg"
a.save(a_path, quality=95)

# --- Style B: centered chips ---
b = gradient((W, H), (255, 253, 248), (215, 232, 255))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
for r, alpha in [(380, 30), (260, 48), (150, 70)]:
    gd.ellipse([W - 260 - r, -20, W - 260 + r, 40 + r], fill=(255, 220, 100, alpha))
b = Image.alpha_composite(b.convert("RGBA"), glow).convert("RGB")
b = draw_lotus(b, 1320, 270, 1.15)
draw = ImageDraw.Draw(b)
title = "HOLISTIC LIVING"
tw = draw.textlength(title, font=font(56, True))
draw.text(((W - tw) / 2 - 140, 115), title, font=font(56, True), fill=(205, 150, 28))
sw = draw.textlength(subtitle, font=font(22))
draw.text(((W - sw) / 2 - 90, 190), subtitle, font=font(22), fill=(50, 75, 120))
chip_y = 300
chip_w = 500
gap = 20
start_x = (W - (3 * chip_w + 2 * gap)) // 2
for i, (label, val) in enumerate(contact):
    x = start_x + i * (chip_w + gap)
    draw.rounded_rectangle(
        [x, chip_y, x + chip_w, chip_y + 125],
        radius=16,
        fill=(255, 255, 255),
        outline=(230, 190, 80),
        width=2,
    )
    draw.text((x + 22, chip_y + 24), label.upper(), font=font(14, True), fill=(190, 150, 40))
    display = val.replace("https://", "")
    draw.text((x + 22, chip_y + 58), display, font=font(17), fill=(40, 60, 95))
b_path = out_dir / "facebook-cover-style-b.jpg"
b.save(b_path, quality=95)

# --- Style C: blue panel ---
c = gradient((W, H), (236, 244, 255), (250, 252, 255))
c = draw_lotus(c, 1220, 300, 1.4)
draw = ImageDraw.Draw(c)
draw.rounded_rectangle([40, 80, 780, 544], radius=26, fill=(24, 68, 135))
draw.rectangle([40, 80, 54, 544], fill=(230, 185, 50))
draw.text((88, 130), "HOLISTIC LIVING", font=font(44, True), fill=(255, 215, 90))
draw.text((88, 200), "Sampath Kumar", font=font(28, True), fill=(255, 255, 255))
draw.text(
    (88, 248),
    "Growth Mindset Mentor  ·  NLP  ·  Psychologist",
    font=font(18),
    fill=(185, 210, 245),
)
y = 330
for line in [
    "Web   holistic-living.10xwealthcreators.com",
    "Mail  ecs.sampathkumar@gmail.com",
    "Call  +91 9441415563",
]:
    draw.text((88, y), line, font=font(22), fill=(255, 255, 255))
    y += 48
c_path = out_dir / "facebook-cover-style-c.jpg"
c.save(c_path, quality=95)

# Main default = A
main = out_dir / "facebook-cover.jpg"
a.save(main, quality=95)

for p in [a_path, b_path, c_path, main]:
    Image.open(p).save(desk / p.name, quality=95)
    print(f"{p.name}: {Image.open(p).size}")

print("OK", out_dir)
