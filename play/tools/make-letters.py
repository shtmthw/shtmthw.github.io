"""Turns the site's own Archivo font into play/letters.js.

For each letter it writes the outline at weight 800 (for the 3D mesh) and a
small stack of boxes that fills the same shape (for the physics).

    pip install fonttools brotli skia-pathops
    python3 play/tools/make-letters.py
"""
import json
from pathlib import Path

import pathops
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
NAMES = "optine jessDek ponnoKhoj Iris AutomatioAgentica eaternity Scriptcast cart2heavy"
ROW = 35  # height of one collision row, in font units

font = instantiateVariableFont(
    TTFont(ROOT / "assets/fonts/archivo-latin-var.woff2"), {"wght": 800}
)
cmap, glyphs = font.getBestCmap(), font.getGlyphSet()


def contours_of(char):
    """Outline with overlaps removed, as lists of ('L', pt) / ('Q', ctrl, pt)."""
    path = pathops.Path()
    glyphs[cmap[ord(char)]].draw(path.getPen(glyphSet=glyphs))
    path.simplify(fix_winding=True, keep_starting_points=False)
    path.convertConicsToQuads()
    out, current = [], None
    for verb, points in path.segments:
        if verb == "moveTo":
            current = [("M", points[0])]
        elif verb == "lineTo":
            current.append(("L", points[0]))
        elif verb == "qCurveTo":
            for control, end in decomposeQuadraticSegment(points):
                current.append(("Q", control, end))
        elif verb in ("closePath", "endPath"):
            out.append(current)
    return out


def flatten(contour, steps=10):
    points = [contour[0][1]]
    for segment in contour[1:]:
        if segment[0] == "L":
            points.append(segment[1])
        else:
            (x0, y0), (cx, cy), (x1, y1) = points[-1], segment[1], segment[2]
            for i in range(1, steps + 1):
                t = i / steps
                u = 1 - t
                points.append((u * u * x0 + 2 * u * t * cx + t * t * x1,
                               u * u * y0 + 2 * u * t * cy + t * t * y1))
    return points


def inside(point, polygon):
    x, y = point
    hit = False
    for (x0, y0), (x1, y1) in zip(polygon, polygon[1:] + polygon[:1]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0:
            hit = not hit
    return hit


def spans_at(polygons, y):
    xs = []
    for polygon in polygons:
        for (x0, y0), (x1, y1) in zip(polygon, polygon[1:] + polygon[:1]):
            if (y0 > y) != (y1 > y):
                xs.append(x0 + (x1 - x0) * (y - y0) / (y1 - y0))
    xs.sort()
    return [(a, b) for a, b in zip(xs[::2], xs[1::2]) if b - a > 12]


def boxes_of(polygons, y_min, y_max):
    """Scan the letter in rows, then join rows whose spans barely change."""
    count = max(1, round((y_max - y_min) / ROW))
    step = (y_max - y_min) / count
    open_boxes, done = [], []
    for i in range(count):
        low = y_min + i * step
        still_open = []
        for a, b in spans_at(polygons, low + step / 2):
            for box in open_boxes:
                if abs(box[0] - a) < 16 and abs(box[2] - b) < 16 and box not in still_open:
                    box[3] = low + step
                    still_open.append(box)
                    break
            else:
                still_open.append([a, low, b, low + step])
        done += [box for box in open_boxes if box not in still_open]
        open_boxes = still_open
    return done + open_boxes


def path_text(contour):
    parts = []
    for segment in contour:
        numbers = " ".join(f"{round(x)} {round(y)}" for x, y in segment[1:])
        parts.append(segment[0] + numbers)
    return "".join(parts)


letters = {}
for char in sorted(set(NAMES.replace(" ", ""))):
    contours = contours_of(char)
    flat = [flatten(c) for c in contours]
    depth = [sum(inside(p[0], q) for q in flat if q is not p) for p in flat]
    shapes = []
    for i, contour in enumerate(contours):
        if depth[i] % 2:
            continue
        holes = [path_text(contours[k]) for k in range(len(contours))
                 if depth[k] == depth[i] + 1 and inside(flat[k][0], flat[i])]
        shapes.append([path_text(contour), *holes])
    xs = [x for p in flat for x, _ in p]
    ys = [y for p in flat for _, y in p]
    letters[char] = {
        "box": [round(v) for v in (min(xs), min(ys), max(xs), max(ys))],
        "shapes": shapes,
        "solid": [[round(v) for v in box] for box in boxes_of(flat, min(ys), max(ys))],
    }

rows = ",\n".join(f"  {json.dumps(c)}: {json.dumps(v, separators=(',', ':'))}" for c, v in letters.items())
(ROOT / "play/letters.js").write_text(
    "// Made by tools/make-letters.py from assets/fonts/archivo-latin-var.woff2.\n"
    "// Units are 1000 per em. `shapes` is the outline, `solid` the physics boxes.\n"
    "export const LETTERS = {\n" + rows + "\n};\n"
)
print(len(letters), "letters,", sum(len(v["solid"]) for v in letters.values()), "boxes")
