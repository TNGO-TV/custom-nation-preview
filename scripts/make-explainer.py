#!/usr/bin/env python3
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

W, H = 1920, 1080
CREAM = (249, 248, 245, 255)
INK = (26, 32, 29, 255)
RED = (173, 50, 44, 255)
QUIET = (116, 121, 112, 255)
OUT = Path("/tmp/explainer-frames")
OUT.mkdir(parents=True, exist_ok=True)
IMG = Path("/workspace/public/images")
FONT_D = "/workspace/public/fonts/display-bold.otf"
FONT_B = "/workspace/public/fonts/sans-bold.otf"
FONT_R = "/workspace/public/fonts/sans-regular.otf"


def font(path, size):
    return ImageFont.truetype(path, size)


def cream():
    return Image.new("RGBA", (W, H), CREAM)


def load(path):
    return Image.open(path).convert("RGBA")


def contain(im, box):
    bw, bh = box
    im = im.copy()
    im.thumbnail((bw, bh), Image.LANCZOS)
    canvas = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((bw - im.width) // 2, (bh - im.height) // 2))
    return canvas


def cover(im, size=(W, H)):
    tw, th = size
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale), int(im.height * scale)
    im = im.resize((nw, nh), Image.LANCZOS)
    x, y = (tw - nw) // 2, (th - nh) // 2
    canvas = Image.new("RGBA", (tw, th), CREAM)
    canvas.alpha_composite(im, (x, y))
    return canvas


def darken(im, amount=0.45):
    shade = Image.new("RGBA", im.size, (26, 32, 29, int(255 * amount)))
    out = im.copy()
    out.alpha_composite(shade)
    return out


def text(draw, xy, s, fnt, fill=INK, anchor="lt"):
    draw.text(xy, s, font=fnt, fill=fill, anchor=anchor)


def brand_bar(base):
    logo = contain(load(IMG / "custom-nation-logo.png"), (220, 70))
    base.alpha_composite(logo, (64, 36))
    return base


def step_badge(base, n, title):
    d = ImageDraw.Draw(base)
    text(d, (64, 140), f"{n:02d} / 07", font(FONT_B, 28), RED)
    text(d, (64, 188), title, font(FONT_D, 72), (255, 255, 255, 255) if base.getpixel((80, 220))[0] < 180 else INK)
    return base


def photo_step(bg_path, n, title, caption, product_path=None):
    base = darken(cover(load(bg_path)), 0.38)
    brand_bar(base)
    d = ImageDraw.Draw(base)
    text(d, (64, 140), f"{n:02d} / 07", font(FONT_B, 30), RED)
    # wrap title
    text(d, (64, 190), title, font(FONT_D, 78), (255, 255, 255, 255))
    text(d, (64, 980), caption, font(FONT_R, 28), (255, 255, 255, 230))
    if product_path:
        prod = contain(load(product_path), (520, 320))
        card = Image.new("RGBA", (560, 360), CREAM)
        card.alpha_composite(prod, ((560 - prod.width) // 2, (360 - prod.height) // 2))
        base.alpha_composite(card, (1280, 360))
    return base


def cream_step(product_path, n, title, caption):
    base = cream()
    brand_bar(base)
    d = ImageDraw.Draw(base)
    text(d, (64, 140), f"{n:02d} / 07", font(FONT_B, 30), RED)
    text(d, (64, 190), title, font(FONT_D, 78), INK)
    text(d, (64, 300), caption, font(FONT_R, 28), QUIET)
    prod = contain(load(product_path), (1500, 620))
    base.alpha_composite(prod, ((W - prod.width) // 2, 390))
    return base


def title_card():
    base = cream()
    brand_bar(base)
    rifle = contain(load(IMG / "hardy-media/hybrid-cutout.png"), (1600, 420))
    base.alpha_composite(rifle, ((W - rifle.width) // 2, 430))
    d = ImageDraw.Draw(base)
    text(d, (W // 2, 220), "ORDER YOUR DREAM RIFLE", font(FONT_D, 72), INK, "mt")
    text(d, (W // 2, 310), "IN 7 STEPS", font(FONT_D, 72), RED, "mt")
    text(d, (W // 2, 920), "The best in precision components  ·  DELIVERED", font(FONT_B, 28), QUIET, "mt")
    return base


def end_card():
    base = cream()
    brand_bar(base)
    d = ImageDraw.Draw(base)
    text(d, (W // 2, 120), "YOUR BUILD", font(FONT_D, 56), INK, "mt")
    text(d, (W // 2, 186), "DELIVERED", font(FONT_D, 36), RED, "mt")
    rifle = contain(load(IMG / "hardy-media/hybrid-cutout.png"), (1100, 300))
    rx, ry = (W - rifle.width) // 2, 360
    cx, cy = W // 2, ry + rifle.height // 2
    parts = [
        ("Stock", IMG / "configurator/flagstaff-timber.png", (260, 230), "Grayboe"),
        ("Action", IMG / "configurator/arc-coup-de-grace.png", (260, 860), "ARC"),
        ("Barrel", IMG / "configurator/ibi-carbon-barrels.png", (1660, 230), "IBI"),
        ("Trigger", IMG / "configurator/triggertech-diamond.png", (1660, 860), "TriggerTech"),
        ("Optic", IMG / "configurator/falcon-s40i.png", (960, 940), "Falcon"),
    ]
    # lines first
    for _, _, (px, py), _ in parts:
        d.line((cx, cy, px, py), fill=RED, width=2)
    base.alpha_composite(rifle, (rx, ry))
    for label, path, (px, py), brand in parts:
        thumb = contain(load(path), (220, 140))
        card_w, card_h = 250, 190
        card = Image.new("RGBA", (card_w, card_h), CREAM)
        ImageDraw.Draw(card).rectangle((0, 0, card_w - 1, card_h - 1), outline=(224, 229, 216, 255))
        card.alpha_composite(thumb, ((card_w - thumb.width) // 2, 8))
        cd = ImageDraw.Draw(card)
        cd.text((card_w // 2, card_h - 28), brand, font=font(FONT_B, 16), fill=INK, anchor="mt")
        base.alpha_composite(card, (px - card_w // 2, py - card_h // 2))
    return base


def save(im, name):
    path = OUT / name
    im.convert("RGB").save(path, "JPEG", quality=92)
    print("wrote", path)
    return path


save(title_card(), "00.jpg")
save(
    photo_step(
        IMG / "hardy-media/8b10a8_8b594573f82142d09f3b42fb01c5a7f0~mv2.jpg",
        1,
        "STOCK OR CHASSIS",
        "Grayboe  ·  Hardy carbon  ·  ARC Xylo  ·  Warrior Gen 6",
        IMG / "configurator/flagstaff-timber.png",
    ),
    "01.jpg",
)
save(
    photo_step(
        IMG / "hardy-media/8b10a8_dff50031aadb4aa0b65acb7a4e745791~mv2.jpg",
        2,
        "CHOOSE ACTION",
        "ARC Coup de Grâce  ·  IBI HMB  ·  HST  ·  Lone Peak  ·  Terminus",
        IMG / "configurator/arc-coup-de-grace.png",
    ),
    "02.jpg",
)
save(
    cream_step(
        IMG / "configurator/ibi-carbon-barrels.png",
        3,
        "CHOOSE BARREL",
        "IBI  ·  Lothar Walther  ·  PROOF  ·  Bartlein  ·  Krieger  ·  CRB",
    ),
    "03.jpg",
)
save(
    cream_step(
        IMG / "configurator/triggertech-diamond.png",
        4,
        "CHOOSE TRIGGER",
        "TriggerTech Diamond — flat or round lever",
    ),
    "04.jpg",
)
save(
    photo_step(
        IMG / "hardy-media/8b10a8_8767662b916444a982c271e26e02e730~mv2.jpg",
        5,
        "ADD ACCESSORIES",
        "Falcon scopes  ·  Hardy / POF suppressors  ·  MFT bags  ·  skip if you want",
        IMG / "configurator/falcon-s40i.png",
    ),
    "05.jpg",
)
save(
    photo_step(
        IMG / "hardy-media/8b10a8_c8dd55f2c598407aa0b46bc55563f4cb~mv2.jpg",
        6,
        "REVIEW YOUR BUILD",
        "Check every line. Quoted later. Nothing is an order yet.",
    ),
    "06.jpg",
)
save(
    cream_step(
        IMG / "hardy-media/hybrid-cutout.png",
        7,
        "SUBMIT FOR QUOTE",
        "Staff review first. A quote is not an order.",
    ),
    "07.jpg",
)
save(end_card(), "08.jpg")
print("done")
