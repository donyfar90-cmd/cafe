from PIL import Image, ImageDraw
import os

os.makedirs('assets/icons', exist_ok=True)
sizes = [48, 72, 96, 144, 192, 512]

for size in sizes:
    im = Image.new('RGBA', (size, size), (78, 42, 24, 255))
    d = ImageDraw.Draw(im)
    m = size * 0.08
    d.rounded_rectangle((m, m, size - m, size - m), radius=size * 0.22, fill=(111, 61, 36, 255))

    # Saucer
    sx1, sy1 = size * 0.20, size * 0.72
    sx2, sy2 = size * 0.76, size * 0.79
    d.rounded_rectangle((sx1, sy1, sx2, sy2), radius=size * 0.035, fill=(245, 222, 195, 255))

    # Cup body
    cx1, cy1 = size * 0.25, size * 0.40
    cx2, cy2 = size * 0.71, size * 0.70
    d.rounded_rectangle((cx1, cy1, cx2, cy2), radius=size * 0.08, fill=(255, 255, 255, 255))

    # Cup handle
    hx1, hy1 = size * 0.68, size * 0.45
    hx2, hy2 = size * 0.81, size * 0.63
    d.arc((hx1, hy1, hx2, hy2), start=-90, end=90, fill=(255, 255, 255, 255), width=max(2, int(size * 0.055)))

    # Steam lines
    for dx in [0.36, 0.48, 0.60]:
        x = size * dx
        d.line((x, size * 0.23, x, size * 0.34), fill=(245, 195, 130, 255), width=max(2, int(size * 0.035)))

    im.save(f'assets/icons/cafe-{size}.png')
