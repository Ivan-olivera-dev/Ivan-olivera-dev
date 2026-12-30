"""Turn a portrait photo into assets/portrait.json, the ASCII artwork of the cover.

Run only when the photo changes, then run `npm run build`:
  python3 scripts/build_portrait.py <photo>
Requires Pillow and a 460x460 photo on a white background. The photo itself is never stored.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

# JetBrains Mono glyphs from lightest to densest.
RAMP = " .'`,:;~-^=+*!iovcxsanzeukhdbpqwmXUOZ0QKHB%8&#W@M"
LEVELS = 9
BOX = (56, 70, 404, 460)  # Head and shoulders.
RATIO = .6 / 1.08  # Character width over row height.
SCALE = 4  # Enlarged before sharpening, so thin strokes such as lashes survive.
VARIANTS = {"wide": 214, "narrow": 176}  # Characters per row.


def pixels(image):
    return (getattr(image, "get_flattened_data", None) or image.getdata)()


def load(path):
    """Return the contrast-corrected photo and the mask of the person."""
    image = Image.open(path).convert("RGB")
    if image.size != (460, 460):
        raise SystemExit(f"Expected a 460x460 photo, got {image.size}")
    filled = image.copy()
    for point in [(0, 0), (459, 0), (0, 200), (459, 200)]:
        ImageDraw.floodfill(filled, point, (255, 0, 255), thresh=22)
    mask = Image.new("L", image.size)
    mask.putdata([0 if p == (255, 0, 255) else 255 for p in pixels(filled)])
    mask = mask.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(5))
    grey = Image.composite(image.convert("L"), Image.new("L", image.size, 105), mask)
    size = (460 * SCALE, 460 * SCALE)
    crop = tuple(SCALE * n for n in BOX)
    grey = grey.resize(size, Image.Resampling.BICUBIC)
    wide = grey.filter(ImageFilter.GaussianBlur(20 * SCALE)).crop(crop)
    grey, mask = grey.crop(crop), mask.resize(size, Image.Resampling.BICUBIC).crop(crop)

    def tone(a, b):
        v = a * .75 if a < 60 else 45 + (a - 60) * 1.35 if a < 190 else 205 + (a - 190) * .2
        return max(0, min(255, int(v + 1.1 * (a - b))))

    out = Image.new("L", grey.size)
    out.putdata([tone(a, b) for a, b in zip(pixels(grey), pixels(wide))])
    out = out.filter(ImageFilter.UnsharpMask(2 * SCALE, 130, 2)).filter(ImageFilter.UnsharpMask(SCALE * .7, 90, 1))
    return out, mask


def fade(x, y):
    """Dissolve the shoulders and the side edges into the background."""
    return min(1, max(0, (.86 - y) / .2)) * min(1, x / .06, (1 - x) / .06)


def draw(photo, mask, cols):
    count = round(cols * (BOX[3] - BOX[1]) / (BOX[2] - BOX[0]) * RATIO)
    photo = photo.resize((cols, count), Image.Resampling.LANCZOS)
    mask = mask.resize((cols, count), Image.Resampling.BOX)
    rows, levels, head = [], [], []
    for y in range(count):
        solid = [x for x in range(cols) if mask.getpixel((x, y)) >= 120]
        chars, steps = [" "] * cols, [" "] * cols
        for x in solid:
            v = min(1, photo.getpixel((x, y)) / 255 * fade(x / cols, y / count))
            if v >= .04:
                chars[x] = RAMP[max(1, min(len(RAMP) - 1, round(v ** .85 * (len(RAMP) - 1))))]
                steps[x] = str(min(LEVELS - 1, int(v * LEVELS)))
        rows.append("".join(chars).rstrip())
        levels.append("".join(steps).rstrip())
        # First and last column of the person: what hides the name behind the head.
        head.append([solid[0], solid[-1]] if y < count * .8 and solid and solid[-1] - solid[0] > 4 else None)
    return {"columns": cols, "rows": rows, "levels": levels, "head": head}


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    photo, mask = load(sys.argv[1])
    output = Path(__file__).resolve().parents[1] / "assets/portrait.json"
    artwork = {name: draw(photo, mask, cols) for name, cols in VARIANTS.items()}
    output.write_text(json.dumps(artwork, separators=(",", ":")) + "\n")
    print(f"Wrote {output}")


main()
