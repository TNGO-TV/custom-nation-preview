#!/usr/bin/env python3
from pathlib import Path
from PIL import Image
from rembg import remove

ROOT = Path("/workspace/public/images")
OUT = ROOT / "configurator"
OUT.mkdir(parents=True, exist_ok=True)

# Product shots only. Lifestyle field photos stay as they are.
jobs = []

for src in sorted((ROOT / "configurator").glob("*")):
    if src.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
        continue
    if src.name.startswith("cut-"):
        continue
    jobs.append((src, OUT / f"{src.stem}.png"))

extra = [
    ROOT / "collection/grayboe-core.png",
    ROOT / "collection/arc-xylo.png",
    ROOT / "collection/arc-coup-de-grace.png",
    ROOT / "collection/triggertech-diamond.png",
    ROOT / "collection/ibi-stainless-barrels.jpg",
    ROOT / "collection/ibi-carbon-barrels.jpg",
    ROOT / "collection/ibi-rimfire-barrels.png",
    ROOT / "collection/ibi-barrelled-actions.jpg",
    ROOT / "collection/hst-a30.png",
    ROOT / "collection/terminus-zeus-apollo.png",
    ROOT / "collection/lone-peak-fuzion-razor.jpg",
    ROOT / "collection/warrior-g7-comp.png",
    ROOT / "collection/falcon-t50i.jpg",
    ROOT / "collection/falcon-endura-s10i.jpg",
    ROOT / "falcon-s40i.jpg",
    ROOT / "hardy-hybrid.png",
    ROOT / "hardy-project-x.png",
    ROOT / "hardy-project-x-hunter.png",
]
for src in extra:
    if src.exists():
        jobs.append((src, OUT / f"{src.stem}.png"))


def cut(src: Path, dst: Path) -> None:
    img = Image.open(src).convert("RGBA")
    out = remove(img)
    bbox = out.getbbox()
    if bbox:
        pad = 12
        l, t, r, b = bbox
        out = out.crop((max(0, l - pad), max(0, t - pad), min(out.width, r + pad), min(out.height, b + pad)))
    w, h = out.size
    max_side = 1200
    if max(w, h) > max_side:
        scale = max_side / max(w, h)
        out = out.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.LANCZOS)
    tmp = dst.with_suffix(".tmp.png")
    out.save(tmp, "PNG", optimize=True)
    tmp.replace(dst)
    print(f"ok {src.name} -> {dst.name} {dst.stat().st_size // 1024}kb")


seen = set()
for src, dst in jobs:
    key = str(dst)
    if key in seen:
        continue
    seen.add(key)
    cut(src, dst)
