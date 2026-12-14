#!/usr/bin/env python3
"""PDF Editor — modern red document + pencil icon (procedural)."""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / "icons"
STORE = ROOT.parent / "store-assets" / "pdf-editor" / "icons"

RED_TOP = np.array([248, 113, 113], dtype=np.float32)  # #F87171
RED_MID = np.array([220, 38, 38], dtype=np.float32)  # #DC2626
RED_BOT = np.array([153, 27, 27], dtype=np.float32)  # #991B1B
DOC_WHITE = (255, 255, 255, 255)
DOC_SHADOW = (0, 0, 0, 38)
PENCIL_BODY = (254, 242, 242, 255)
PENCIL_TIP = (254, 226, 226, 255)
ACCENT_DARK = (127, 29, 29, 200)


def rounded_mask(size: int, radius: float) -> Image.Image:
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return m


def gradient_bg(size: int) -> Image.Image:
    y = np.linspace(0.0, 1.0, size, dtype=np.float32)
    x = np.linspace(0.0, 1.0, size, dtype=np.float32)
    yy, xx = np.meshgrid(y, x, indexing="ij")
    t = yy * 0.75 + xx * 0.25
    t = np.clip(t, 0, 1)
    t2 = np.sin(t * np.pi * 0.5)
    mid = (1 - t2)[..., None] * RED_TOP + t2[..., None] * RED_MID
    bot = t[..., None] * RED_BOT * 0.35
    rgb = np.clip(mid * (1 - t[..., None] * 0.15) + bot, 0, 255).astype(np.uint8)
    return Image.fromarray(rgb, mode="RGB")


def draw_gloss(img: Image.Image, size: int) -> None:
    gloss = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(gloss)
    d.ellipse((size * 0.08, size * 0.02, size * 0.62, size * 0.42), fill=(255, 255, 255, 42))
    img.alpha_composite(gloss)


def draw_icon(size: int) -> Image.Image:
    s = size / 512.0
    radius = size * 0.224

    bg = gradient_bg(size).convert("RGBA")
    mask = rounded_mask(size, radius)
    bg.putalpha(mask)
    draw_gloss(bg, size)
    draw = ImageDraw.Draw(bg)

    # Document
    pad = size * 0.22
    doc_w = size * 0.42
    doc_h = size * 0.52
    doc_x0 = (size - doc_w) / 2 - size * 0.04
    doc_y0 = pad
    doc_x1 = doc_x0 + doc_w
    doc_y1 = doc_y0 + doc_h
    doc_r = size * 0.045

    shadow_off = max(1, int(3 * s))
    draw.rounded_rectangle(
        (doc_x0 + shadow_off, doc_y0 + shadow_off, doc_x1 + shadow_off, doc_y1 + shadow_off),
        radius=doc_r,
        fill=DOC_SHADOW,
    )
    draw.rounded_rectangle((doc_x0, doc_y0, doc_x1, doc_y1), radius=doc_r, fill=DOC_WHITE)

    # Folded corner
    fold = size * 0.11
    fx1, fy0 = doc_x1 - fold, doc_y0
    fx1r, fy1 = doc_x1, doc_y0 + fold
    draw.polygon([(fx1, fy0), (doc_x1, fy0), (doc_x1, fy1)], fill=PENCIL_TIP)
    draw.line([(fx1, fy0), (doc_x1, fy1)], fill=ACCENT_DARK, width=max(1, int(2 * s)))

    # "PDF" label on doc (readable at 128+; tiny at 16)
    if size >= 48:
        try:
            font_size = max(11, int(size * 0.11))
            font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", font_size)
        except OSError:
            font = ImageFont.load_default()
        label = "PDF" if size >= 64 else "P"
        tw, th = draw.textbbox((0, 0), label, font=font)[2:]
        tx = doc_x0 + (doc_w - tw) / 2
        ty = doc_y0 + doc_h * 0.38 - th / 2
        draw.text((tx, ty), label, fill=(220, 38, 38, 255), font=font)

    # Pencil + edit stroke
    cx = doc_x0 + doc_w * 0.72
    cy = doc_y1 - doc_h * 0.18
    pen_len = size * 0.2
    angle = -0.55
    import math

    dx = math.cos(angle) * pen_len
    dy = math.sin(angle) * pen_len
    x0, y0 = cx - dx * 0.55, cy - dy * 0.55
    x1, y1 = cx + dx * 0.45, cy + dy * 0.45
    lw = max(2, int(7 * s))
    draw.line([(x0, y0), (x1, y1)], fill=PENCIL_BODY, width=lw, joint="curve")
    draw.line([(x0, y0), (x1, y1)], fill=(255, 255, 255, 230), width=max(1, lw - max(1, lw // 3)), joint="curve")
    # tip
    draw.ellipse(
        (x1 - lw, y1 - lw, x1 + lw, y1 + lw),
        fill=(254, 226, 226, 255),
    )
    draw.ellipse(
        (x1 - lw * 0.6, y1 - lw * 0.6, x1 + lw * 0.6, y1 + lw * 0.6),
        fill=(127, 29, 29, 255),
    )

    # Lines on document
    line_y = doc_y0 + doc_h * 0.58
    for i in range(3):
        ly = line_y + i * size * 0.05
        draw.line(
            (doc_x0 + doc_w * 0.14, ly, doc_x1 - doc_w * 0.14, ly),
            fill=(254, 226, 226, 255),
            width=max(1, int(3 * s)),
        )

    return bg


def export_sizes() -> None:
    master = draw_icon(512)
    ICONS.mkdir(parents=True, exist_ok=True)
    STORE.mkdir(parents=True, exist_ok=True)

    master.save(ICONS / "icon-master-512.png")
    master.save(ROOT / "pdf-editor-logo.png")
    master.save(STORE / "pdf-editor-store-512.png")

    sizes = {16: "icon16.png", 48: "icon48.png", 128: "icon128.png"}
    for px, name in sizes.items():
        img = master.resize((px, px), Image.Resampling.LANCZOS)
        img.save(ICONS / name)
        if px == 128:
            img.save(STORE / "pdf-editor-store-icon-128x128.png")

    print("Wrote icons:", ICONS)
    print("Wrote store:", STORE)
    print("Wrote logo:", ROOT / "pdf-editor-logo.png")


if __name__ == "__main__":
    export_sizes()