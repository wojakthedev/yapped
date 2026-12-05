"""Adds soft film grain to the generated share images and saves them as JPEG. Run after `npm run assets`."""
import sys
from pathlib import Path
from PIL import Image, ImageChops

root = Path(__file__).resolve().parent.parent
for rel in ["src/app/opengraph-image.png", "src/app/twitter-image.png"]:
    p = root / rel
    base = Image.open(p).convert("RGB")
    noise = Image.effect_noise(base.size, 40).convert("RGB")
    grained = Image.blend(base, ImageChops.overlay(base, noise), 0.38)
    jpg = p.with_suffix(".jpg")
    grained.save(jpg, quality=88, optimize=True, progressive=True)
    p.unlink()
    print("grain ->", jpg.relative_to(root), f"{jpg.stat().st_size // 1024} KB")
