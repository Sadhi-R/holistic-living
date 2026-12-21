"""Facebook cover exports at recommended 851 x 315 (fast load)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import math
import os

out_dir = Path(__file__).resolve().parent
desk = Path(os.path.expanduser(r"~\Desktop\Holistic-Living-Social"))
out_dir.mkdir(parents=True, exist_ok=True)
desk.mkdir(parents=True, exist_ok=True)

W, H = 851, 315


def font(size, bold=False):
    for p in (
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def gradient(size, c1, c2, horizontal=False):
    img = Image.new("RGB", size)
    d = ImageDraw.Draw(img)
    w, h = size
    steps = w if horizontal else h
    for i in range(steps):
        t = i / max(steps - 1, 1)
        color = tuple(int(c1[j] + (c2[j] - c1[j]) * t) for j in range(3))
        if horizontal:
            d.line([(i, 0), (i, h)], fill=color)
        else:
            d.line([(0, i), (w, i)], fill=color)
    return img


def draw_lotus(base, cx, cy, scale=1.0):
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    stones = [
        (cx - 55 * scale, cy + 38 * scale, 48 * scale, 18 * scale),
        (cx - 42 * scale, cy + 20 * scale, 38 * scale, 15 * scale),
        (cx - 32 * scale, cy + 5 * scale, 28 * scale, 12 * scale),
    ]
    for x, y, w, h in stones:
        d.ellipse([x, y, x + w, y + h], fill=(130, 160, 190, 235))
    for i in range(8):
        ang = math.radians(-90 + i * 45)
        px = cx + 10 * scale + math.cos(ang) * 32 * scale
        py = cy - 10 * scale + math.sin(ang) * 24 * scale
        d.ellipse(
            [px - 16 * scale, py - 26 * scale, px + 16 * scale, py + 26 * scale],
            fill=(255, 200, 60, 215),
        )
    d.ellipse(
        [cx - 10 * scale, cy - 28 * scale, cx + 30 * scale, cy + 8 * scale],
        fill=(255, 230, 120, 255),
    )
    d.ellipse(
        [cx, cy - 18 * scale, cx + 18 * scale, cy],
        fill=(255, 250, 210, 255),
    )
    glow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        [cx - 70 * scale, cy - 75 * scale, cx + 85 * scale, cy + 55 * scale],
        fill=(255, 220, 100, 50),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(14))
    out = Image.alpha_composite(base.convert("RGBA"), glow)
    out = Image.alpha_composite(out, layer)
    return out.convert("RGB")


def save_pair(img, stem):
    """JPG under 100KB + sharp PNG."""
    rgb = img.convert("RGB")
    jpg = out_dir / f"{stem}.jpg"
    png = out_dir / f"{stem}.png"
    # binary search quality for < 100KB
    lo, hi, best = 40, 92, 70
    data = None
    while lo <= hi:
        mid = (lo + hi) // 2
        from io import BytesIO

        buf = BytesIO()
        rgb.save(buf, format="JPEG", quality=mid, optimize=True, subsampling=1)
        size = buf.tell()
        if size <= 100_000:
            best = mid
            data = buf.getvalue()
            lo = mid + 1
        else:
            hi = mid - 1
    if data is None:
        from io import BytesIO

        buf = BytesIO()
        rgb.save(buf, format="JPEG", quality=55, optimize=True)
        data = buf.getvalue()
        best = 55
    jpg.write_bytes(data)
    rgb.save(png, format="PNG", optimize=True)
    for dest in (desk,):
        (dest / jpg.name).write_bytes(data)
        rgb.save(dest / png.name, format="PNG", optimize=True)
    print(f"{stem}.jpg  {jpg.stat().st_size} bytes  q={best}  {rgb.size}")
    print(f"{stem}.png  {png.stat().st_size} bytes  {rgb.size}")


contact = [
    ("WEBSITE", "holistic-living.10xwealthcreators.com"),
    ("EMAIL", "ecs.sampathkumar@gmail.com"),
    ("CONTACT", "+91 9441415563"),
]
subtitle = "Sampath Kumar  •  Growth Mindset Mentor, NLP, Psychologist"

# Style A — bar (matches preferred look)
a = gradient((W, H), (245, 250, 255), (225, 238, 252))
a = Image.blend(a, gradient((W, H), (255, 255, 255), (255, 240, 210), True), 0.15)
a = draw_lotus(a, 700, 145, 1.15)
d = ImageDraw.Draw(a)
d.text((28, 55), "HOLISTIC LIVING", font=font(36, True), fill=(205, 155, 30))
# diamond divider
y_line = 100
d.line([(28, y_line), (250, y_line)], fill=(210, 175, 80), width=1)
d.polygon([(255, y_line), (260, y_line - 4), (265, y_line), (260, y_line + 4)], fill=(210, 175, 80))
d.line([(270, y_line), (480, y_line)], fill=(210, 175, 80), width=1)
d.text((28, 112), subtitle, font=font(13), fill=(45, 70, 110))
bar_y = 220
d.rounded_rectangle([18, bar_y, W - 18, H - 18], radius=10, fill=(255, 255, 255))
for i, (label, val) in enumerate(contact):
    x = 32 + i * 270
    d.ellipse([x, bar_y + 18, x + 22, bar_y + 40], fill=(230, 185, 50))
    d.text((x + 30, bar_y + 12), label, font=font(10, True), fill=(180, 140, 40))
    d.text((x + 30, bar_y + 32), val, font=font(11), fill=(35, 55, 90))
save_pair(a, "facebook-cover-style-a")

# Style B — chips
b = gradient((W, H), (255, 253, 248), (215, 232, 255))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([620, -40, 920, 200], fill=(255, 220, 100, 55))
b = Image.alpha_composite(b.convert("RGBA"), glow.filter(ImageFilter.GaussianBlur(20))).convert("RGB")
b = draw_lotus(b, 720, 140, 1.0)
d = ImageDraw.Draw(b)
tw = d.textlength("HOLISTIC LIVING", font=font(34, True))
d.text(((W - tw) / 2 - 80, 40), "HOLISTIC LIVING", font=font(34, True), fill=(205, 150, 28))
sw = d.textlength(subtitle, font=font(12))
d.text(((W - sw) / 2 - 50, 85), subtitle, font=font(12), fill=(50, 75, 120))
chip_y = 175
chip_w = 255
gap = 12
start = (W - (3 * chip_w + 2 * gap)) // 2
for i, (label, val) in enumerate(contact):
    x = start + i * (chip_w + gap)
    d.rounded_rectangle(
        [x, chip_y, x + chip_w, chip_y + 95],
        radius=10,
        fill=(255, 255, 255),
        outline=(230, 190, 80),
        width=2,
    )
    d.text((x + 12, chip_y + 16), label, font=font(10, True), fill=(190, 150, 40))
    d.text((x + 12, chip_y + 42), val, font=font(11), fill=(40, 60, 95))
save_pair(b, "facebook-cover-style-b")

# Style C — panel
c = gradient((W, H), (236, 244, 255), (250, 252, 255))
c = draw_lotus(c, 680, 155, 1.2)
d = ImageDraw.Draw(c)
d.rounded_rectangle([16, 28, 430, H - 28], radius=14, fill=(24, 68, 135))
d.rectangle([16, 28, 24, H - 28], fill=(230, 185, 50))
d.text((40, 48), "HOLISTIC LIVING", font=font(26, True), fill=(255, 215, 90))
d.text((40, 88), "Sampath Kumar", font=font(16, True), fill=(255, 255, 255))
d.text((40, 114), "Growth Mindset Mentor · NLP · Psychologist", font=font(11), fill=(185, 210, 245))
y = 160
for line in (
    "Web  holistic-living.10xwealthcreators.com",
    "Mail ecs.sampathkumar@gmail.com",
    "Call +91 9441415563",
):
    d.text((40, y), line, font=font(13), fill=(255, 255, 255))
    y += 28
save_pair(c, "facebook-cover-style-c")

# Main = style A (JPG + PNG)
a.save(out_dir / "facebook-cover.jpg", quality=82, optimize=True)
a.save(out_dir / "facebook-cover.png", optimize=True)
# ensure main jpg under 100KB
from io import BytesIO

for q in range(88, 40, -2):
    buf = BytesIO()
    a.save(buf, format="JPEG", quality=q, optimize=True)
    if buf.tell() <= 100_000:
        (out_dir / "facebook-cover.jpg").write_bytes(buf.getvalue())
        (desk / "facebook-cover.jpg").write_bytes(buf.getvalue())
        print(f"facebook-cover.jpg {buf.tell()} bytes q={q}")
        break
a.save(desk / "facebook-cover.png", optimize=True)
print("Done", W, H)
