#!/usr/bin/env python3
"""Generate the launcher icon (no PIL): dark tile, orange octagon, two eyes."""
import math, os, struct, zlib

SIZE = 192
SS = 3  # supersampling
BG = (14, 15, 18, 255)
ORANGE = (240, 161, 46, 255)
DARK = (18, 20, 26, 255)

def octagon(cx, cy, r, rot=math.pi / 8):
    return [(cx + r * math.cos(rot + i * math.pi / 4),
             cy + r * math.sin(rot + i * math.pi / 4)) for i in range(8)]

OCT = octagon(SIZE / 2, SIZE / 2, 90)
EYE_L = (68, 84, 15)
EYE_R = (124, 84, 15)

def inside_poly(x, y, poly):
    hit = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit

def inside_circle(x, y, c):
    return (x - c[0]) ** 2 + (y - c[1]) ** 2 <= c[2] ** 2

def sample(x, y):
    if inside_poly(x, y, OCT):
        if inside_circle(x, y, EYE_L) or inside_circle(x, y, EYE_R):
            return DARK
        return ORANGE
    return BG

rows = []
for py in range(SIZE):
    row = bytearray([0])  # filter type 0
    for px in range(SIZE):
        r = g = b = a = 0
        for sy in range(SS):
            for sx in range(SS):
                c = sample(px + (sx + 0.5) / SS, py + (sy + 0.5) / SS)
                r += c[0]; g += c[1]; b += c[2]; a += c[3]
        n = SS * SS
        row += bytes((r // n, g // n, b // n, a // n))
    rows.append(bytes(row))

raw = b"".join(rows)

def chunk(tag, data):
    return (struct.pack(">I", len(data)) + tag + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF))

png = (b"\x89PNG\r\n\x1a\n"
       + chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0))
       + chunk(b"IDAT", zlib.compress(raw, 9))
       + chunk(b"IEND", b""))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                   "..", "res", "mipmap-xxhdpi", "ic_launcher.png")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "wb") as f:
    f.write(png)
print(f"wrote {out} ({len(png)} bytes)")
