#!/usr/bin/env python3
"""Cinematic 7-step explainer from real Hardy + Custom Nation photos."""
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

W, H = 1920, 1080
SRC_W, SRC_H = 2560, 1440
FPS = 30
CREAM = (249, 248, 245, 255)
INK = (26, 32, 29, 255)
RED = (173, 50, 44, 255)
IMG = Path("/workspace/public/images")
HARDY = IMG / "hardy-media"
WORK = Path("/tmp/explainer-film")
WORK.mkdir(parents=True, exist_ok=True)
FONT_D = "/workspace/public/fonts/display-bold.otf"
FONT_B = "/workspace/public/fonts/sans-bold.otf"


def font(path, size):
    return ImageFont.truetype(path, size)


def load(p):
    return Image.open(p).convert("RGBA")


def cover(im, size):
    tw, th = size
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (tw, th), CREAM)
    canvas.alpha_composite(im, ((tw - nw) // 2, (th - nh) // 2))
    return canvas


def contain(im, box):
    im = im.copy()
    im.thumbnail(box, Image.LANCZOS)
    canvas = Image.new("RGBA", box, (0, 0, 0, 0))
    canvas.alpha_composite(im, ((box[0] - im.width) // 2, (box[1] - im.height) // 2))
    return canvas


def vignette(im, strength=0.35):
    overlay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    w, h = im.size
    for i in range(180):
        a = int(strength * 255 * (i / 180) ** 1.6)
        d.rectangle((i, i, w - 1 - i, h - 1 - i), outline=(20, 24, 22, a))
    overlay = overlay.filter(ImageFilter.GaussianBlur(24))
    out = im.copy()
    out.alpha_composite(overlay)
    return out


def save_src(im, name):
    path = WORK / name
    im.convert("RGB").save(path, "JPEG", quality=93)
    print("src", path)
    return path


# --- source stills (no type, camera will move) ---
title = Image.new("RGBA", (SRC_W, SRC_H), CREAM)
rifle = contain(load(HARDY / "hybrid-cutout.png"), (2100, 620))
title.alpha_composite(rifle, ((SRC_W - rifle.width) // 2, 410))
save_src(title, "src-00.jpg")

save_src(vignette(cover(load(HARDY / "8b10a8_8b594573f82142d09f3b42fb01c5a7f0~mv2.jpg"), (SRC_W, SRC_H)), 0.28), "src-01.jpg")
save_src(vignette(cover(load(HARDY / "8b10a8_dff50031aadb4aa0b65acb7a4e745791~mv2.jpg"), (SRC_W, SRC_H)), 0.22), "src-02.jpg")
# barrel: tighter crop of the swap photo
barrel = load(HARDY / "8b10a8_dff50031aadb4aa0b65acb7a4e745791~mv2.jpg")
bw, bh = barrel.size
barrel = barrel.crop((int(bw * 0.08), int(bh * 0.12), int(bw * 0.95), int(bh * 0.88)))
save_src(vignette(cover(barrel, (SRC_W, SRC_H)), 0.25), "src-03.jpg")
save_src(vignette(cover(load(HARDY / "b25d29_8d43e40d38784f9fb85990452d0b1957~mv2.jpg"), (SRC_W, SRC_H)), 0.3), "src-04.jpg")
save_src(vignette(cover(load(HARDY / "8b10a8_8767662b916444a982c271e26e02e730~mv2.jpg"), (SRC_W, SRC_H)), 0.22), "src-05.jpg")
save_src(vignette(cover(load(HARDY / "8b10a8_c8dd55f2c598407aa0b46bc55563f4cb~mv2.jpg"), (SRC_W, SRC_H)), 0.28), "src-06.jpg")
save_src(vignette(cover(load(HARDY / "8b10a8_58db20db245a4d6db53ab2d2f3b5e2b4~mv2.jpg"), (SRC_W, SRC_H)), 0.12), "src-07.jpg")


def ken(src, dest, seconds, zoom_end=1.14, y_shift=0):
    frames = int(seconds * FPS)
    vf = (
        f"zoompan=z='1+({zoom_end}-1)*on/{frames}':"
        f"x='iw/2-(iw/zoom/2)':"
        f"y='ih/2-(ih/zoom/2)+{y_shift}':"
        f"d={frames}:s={W}x{H}:fps={FPS},format=yuv420p"
    )
    subprocess.check_call(
        [
            "ffmpeg", "-y", "-loop", "1", "-i", str(src),
            "-vf", vf, "-frames:v", str(frames), "-an",
            str(dest),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    print("clip", dest)


clips = [
    ("src-00.jpg", "c00.mp4", 3.0, 1.08, 0),
    ("src-01.jpg", "c01.mp4", 2.5, 1.16, 20),
    ("src-02.jpg", "c02.mp4", 2.5, 1.18, -10),
    ("src-03.jpg", "c03.mp4", 2.3, 1.16, 0),
    ("src-04.jpg", "c04.mp4", 2.3, 1.14, 15),
    ("src-05.jpg", "c05.mp4", 2.5, 1.15, -15),
    ("src-06.jpg", "c06.mp4", 2.3, 1.12, 0),
    ("src-07.jpg", "c07.mp4", 2.3, 1.10, 0),
]
for src, dest, sec, z, ys in clips:
    ken(WORK / src, WORK / dest, sec, z, ys)

# --- animated end card ---
END_SEC = 4.2
END_FRAMES = int(END_SEC * FPS)
rifle_end = contain(load(HARDY / "hybrid-cutout.png"), (1080, 300))
parts = [
    (load(IMG / "configurator/flagstaff-timber.png"), "Grayboe", (250, 220)),
    (load(IMG / "configurator/arc-coup-de-grace.png"), "ARC", (250, 860)),
    (load(IMG / "configurator/ibi-carbon-barrels.png"), "IBI", (1670, 220)),
    (load(IMG / "configurator/triggertech-diamond.png"), "TriggerTech", (1670, 860)),
    (load(IMG / "configurator/falcon-s40i.png"), "Falcon", (960, 930)),
]
thumbs = [(contain(im, (200, 120)), label, pos) for im, label, pos in parts]
rx, ry = (W - rifle_end.width) // 2, 390
cx, cy = W // 2, ry + rifle_end.height // 2
fd = font(FONT_D, 42)
fb = font(FONT_B, 18)
fsmall = font(FONT_B, 22)

end_dir = WORK / "end"
end_dir.mkdir(exist_ok=True)
for i in range(END_FRAMES):
    t = i / FPS
    line_p = min(1.0, max(0.0, (t - 0.35) / 0.9))
    thumb_p = min(1.0, max(0.0, (t - 1.1) / 0.7))
    deliv_p = min(1.0, max(0.0, (t - 2.4) / 0.5))
    frame = Image.new("RGBA", (W, H), CREAM)
    d = ImageDraw.Draw(frame)
    d.text((W // 2, 88), "YOUR BUILD", font=fd, fill=INK, anchor="mt")
    for _, _, (px, py) in thumbs:
        x2 = cx + (px - cx) * line_p
        y2 = cy + (py - cy) * line_p
        d.line((cx, cy, x2, y2), fill=RED, width=2)
    frame.alpha_composite(rifle_end, (rx, ry))
    if thumb_p > 0:
        for thumb, label, (px, py) in thumbs:
            card = Image.new("RGBA", (230, 168), (249, 248, 245, int(255 * thumb_p)))
            cd = ImageDraw.Draw(card)
            cd.rectangle((0, 0, 229, 167), outline=(224, 229, 216, int(255 * thumb_p)))
            tcopy = thumb.copy()
            tcopy.putalpha(int(255 * thumb_p))
            card.alpha_composite(tcopy, ((230 - tcopy.width) // 2, 10))
            cd.text((115, 142), label, font=fb, fill=(*INK[:3], int(255 * thumb_p)), anchor="mt")
            frame.alpha_composite(card, (px - 115, py - 84))
    if deliv_p > 0:
        d.text((W // 2, 160), "DELIVERED", font=fsmall, fill=(*RED[:3], int(255 * deliv_p)), anchor="mt")
    frame.convert("RGB").save(end_dir / f"{i:04d}.jpg", quality=90)

subprocess.check_call(
    [
        "ffmpeg", "-y", "-framerate", str(FPS), "-i", str(end_dir / "%04d.jpg"),
        "-pix_fmt", "yuv420p", "-an", str(WORK / "c08.mp4"),
    ],
    stdout=subprocess.DEVNULL,
    stderr=subprocess.DEVNULL,
)
print("end clip")

# overlays: static labels after ken burns
labels = [
    ("c00.mp4", "l00.mp4", "ORDER YOUR DREAM RIFLE IN 7 STEPS", ""),
    ("c01.mp4", "l01.mp4", "01  STOCK OR CHASSIS", "Grayboe  ·  Hardy  ·  Xylo  ·  Warrior"),
    ("c02.mp4", "l02.mp4", "02  CHOOSE ACTION", "ARC  ·  IBI HMB  ·  HST  ·  Lone Peak  ·  Terminus"),
    ("c03.mp4", "l03.mp4", "03  CHOOSE BARREL", "IBI  ·  Lothar Walther  ·  PROOF  ·  Bartlein  ·  Krieger"),
    ("c04.mp4", "l04.mp4", "04  CHOOSE TRIGGER", "TriggerTech Diamond"),
    ("c05.mp4", "l05.mp4", "05  ADD ACCESSORIES", "Falcon  ·  Hardy  ·  POF  ·  or skip"),
    ("c06.mp4", "l06.mp4", "06  REVIEW YOUR BUILD", "Every line. Quoted later."),
    ("c07.mp4", "l07.mp4", "07  SUBMIT FOR QUOTE", "Staff review first."),
    ("c08.mp4", "l08.mp4", "", ""),
]


def overlay(src, dest, title, sub, cream=False):
    if not title:
        subprocess.check_call(["cp", str(src), str(dest)])
        return
    color = "0x1A201D" if cream else "0xF9F8F5"
    sub_color = "0xAD322C" if cream else "0xF0D0C8"
    vf = (
        f"drawtext=fontfile={FONT_B}:text='{title}':x=64:y=h-108:fontsize=34:"
        f"fontcolor={color}:shadowcolor=0x00000080:shadowx=1:shadowy=1"
    )
    if sub:
        vf += (
            f",drawtext=fontfile={FONT_B}:text='{sub}':x=64:y=h-64:fontsize=20:"
            f"fontcolor={sub_color}:shadowcolor=0x00000080:shadowx=1:shadowy=1"
        )
    subprocess.check_call(
        ["ffmpeg", "-y", "-i", str(src), "-vf", vf, "-c:a", "copy", str(dest)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


for src, dest, title, sub in labels:
    overlay(WORK / src, WORK / dest, title, sub, cream=src == "c00.mp4")
    print("label", dest)

# xfade chain
files = [WORK / f"l{i:02d}.mp4" for i in range(9)]
durs = [3.0, 2.5, 2.5, 2.3, 2.3, 2.5, 2.3, 2.3, 4.2]
fade = 0.45
inputs = []
for f in files:
    inputs += ["-i", str(f)]
# build filter
parts = []
cur = "[0]"
offset = durs[0] - fade
for i in range(1, 9):
    out = f"[v{i}]" if i < 8 else "[vout]"
    parts.append(f"{cur}[{i}]xfade=transition=fade:duration={fade}:offset={offset:.3f}{out}")
    cur = out
    offset += durs[i] - fade
filt = ";".join(parts)
out_path = Path("/workspace/public/videos/dream-rifle-7-steps.mp4")
cmd = ["ffmpeg", "-y", *inputs, "-filter_complex", filt, "-map", "[vout]", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out_path)]
print("xfade…")
subprocess.check_call(cmd)
print("wrote", out_path, out_path.stat().st_size)
