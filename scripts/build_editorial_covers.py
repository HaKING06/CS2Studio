import hashlib
import json
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\GitHub\CS2Studio")
ARTIFACT_DIR = Path(r"C:\Users\halit\.gemini\antigravity\brain\48ef1436-455e-4deb-a20a-4449a5f99302")
OUT_EDITORIAL = ROOT / "public" / "assets" / "editorial"
OUT_PLAYERS = OUT_EDITORIAL / "players"
PRO_JSON = ROOT / "src" / "data" / "proCrosshairs.json"
META_JSON = ROOT / "src" / "data" / "proPlayersMeta.json"

SOURCES = {
    "pro-directory-arena": ARTIFACT_DIR / "banana_directory_arena_1797167050367.jpg",
    "pro-guides-stage": ARTIFACT_DIR / "banana_featured_stage_1797167057079.jpg",
    "pro-maps-tactical": ARTIFACT_DIR / "banana_map_tactical_1797167049907.jpg",
    "pro-archive-heritage": ARTIFACT_DIR / "banana_era_archive_1797167052395.jpg",
}

FONT_BOLD_CANDIDATES = [
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
]
FONT_REG_CANDIDATES = [
    r"C:\Windows\Fonts\segoeui.ttf",
    r"C:\Windows\Fonts\arial.ttf",
]
FONT_MONO_CANDIDATES = [
    r"C:\Windows\Fonts\consolab.ttf",
    r"C:\Windows\Fonts\consola.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
]


def load_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def crop_to_size(img, target_w, target_h):
    src_w, src_h = img.size
    target_ratio = target_w / target_h
    src_ratio = src_w / src_h
    if src_ratio > target_ratio:
        new_w = int(round(src_h * target_ratio))
        left = (src_w - new_w) // 2
        img = img.crop((left, 0, left + new_w, src_h))
    else:
        new_h = int(round(src_w / target_ratio))
        top = (src_h - new_h) // 2
        img = img.crop((0, top, src_w, top + new_h))
    return img.resize((target_w, target_h), Image.Resampling.LANCZOS)


def choose_theme(meta_entry, primary_record):
    if meta_entry.get("status") == "retired" or primary_record.get("gameVersion") == "CS:GO":
        return "pro-archive-heritage"
    slug = meta_entry.get("slug", "")
    explicit = {
        "donk": "pro-guides-stage",
        "m0nesy": "pro-directory-arena",
        "zywoo": "pro-maps-tactical",
        "s1mple": "pro-archive-heritage",
        "niko": "pro-guides-stage",
        "xantares": "pro-maps-tactical",
        "ropz": "pro-directory-arena",
    }
    if slug in explicit:
        return explicit[slug]
    themes = ["pro-guides-stage", "pro-directory-arena", "pro-maps-tactical"]
    idx = int(hashlib.md5(slug.encode("utf-8")).hexdigest(), 16) % len(themes)
    return themes[idx]


def draw_crosshair_reticle(draw, cx, cy, settings, scale=4.2):
    """Draw mathematically accurate CS2 crosshair reticle matching crosshairCanvas.js."""
    s = settings or {}
    r = max(0, min(255, int(round(float(s.get("red", 0))))))
    g = max(0, min(255, int(round(float(s.get("green", 255))))))
    b = max(0, min(255, int(round(float(s.get("blue", 0))))))
    a = max(60, min(255, int(round(float(s.get("alpha", 255))))))

    length = max(0.0, min(14.0, float(s.get("length", 2)))) * scale
    thickness = max(0.5, min(6.0, float(s.get("thickness", 1)))) * scale
    gap = (float(s.get("gap", -1)) + 4.0) * (scale * 0.65)
    gap = max(0.0, min(42.0, gap))

    outline_on = int(s.get("outlineMode", 0) or 0) > 0
    outline_w = max(1.0, float(s.get("outlineThickness", 1) or 1)) * (scale * 0.45) if outline_on else 0.0
    dot = bool(s.get("centerDotEnabled", False))
    t_style = bool(s.get("tStyleEnabled", False))

    fill = (r, g, b, a)
    outline_col = (0, 0, 0, min(255, int(a * 0.92)))

    def rect_with_outline(x0, y0, x1, y1):
        if outline_w > 0:
            draw.rectangle(
                [x0 - outline_w, y0 - outline_w, x1 + outline_w, y1 + outline_w],
                fill=outline_col,
            )
        draw.rectangle([x0, y0, x1, y1], fill=fill)

    half_t = thickness / 2.0
    if length > 0.5:
        # Left arm
        rect_with_outline(cx - gap - length, cy - half_t, cx - gap, cy + half_t)
        # Right arm
        rect_with_outline(cx + gap, cy - half_t, cx + gap + length, cy + half_t)
        # Bottom arm
        rect_with_outline(cx - half_t, cy + gap, cx + half_t, cy + gap + length)
        # Top arm (omitted for T-style)
        if not t_style:
            rect_with_outline(cx - half_t, cy - gap - length, cx + half_t, cy - gap)

    if dot:
        rect_with_outline(cx - half_t, cy - half_t, cx + half_t, cy + half_t)


def build_left_scrim(w, h):
    scrim = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = scrim.load()
    for x in range(w):
        t = x / float(w)
        if t < 0.48:
            alpha = int(218 - t * 60)
        elif t < 0.78:
            alpha = int(189 * (1.0 - (t - 0.48) / 0.30))
        else:
            alpha = 0
        alpha = max(0, min(230, alpha))
        for y in range(h):
            px[x, y] = (9, 9, 11, alpha)
    return scrim


def main():
    OUT_EDITORIAL.mkdir(parents=True, exist_ok=True)
    OUT_PLAYERS.mkdir(parents=True, exist_ok=True)

    # 1. Build 1200x630 WebP masters + 640x336 lightweight thumbnails
    master_images = {}
    for name, src_path in SOURCES.items():
        if not src_path.exists():
            raise FileNotFoundError(f"Missing Banana source image: {src_path}")
        im = Image.open(src_path).convert("RGB")
        full = crop_to_size(im, 1200, 630)
        small = crop_to_size(im, 640, 336)
        full_path = OUT_EDITORIAL / f"{name}.webp"
        small_path = OUT_EDITORIAL / f"{name}-sm.webp"
        full.save(full_path, "WEBP", quality=84, method=6)
        small.save(small_path, "WEBP", quality=80, method=6)
        master_images[name] = full.convert("RGBA")
        print(f"Saved {full_path.name} ({full_path.stat().st_size // 1024} KB) & {small_path.name} ({small_path.stat().st_size // 1024} KB)")

    # 2. Precompute scrim & fonts
    scrim = build_left_scrim(1200, 630)
    f_eyebrow = load_font(FONT_MONO_CANDIDATES, 20)
    f_name_lg = load_font(FONT_BOLD_CANDIDATES, 82)
    f_name_md = load_font(FONT_BOLD_CANDIDATES, 66)
    f_name_sm = load_font(FONT_BOLD_CANDIDATES, 52)
    f_sub = load_font(FONT_REG_CANDIDATES, 28)
    f_chip = load_font(FONT_MONO_CANDIDATES, 21)
    f_code = load_font(FONT_MONO_CANDIDATES, 22)
    f_small = load_font(FONT_MONO_CANDIDATES, 17)

    records = json.loads(PRO_JSON.read_text(encoding="utf-8"))
    meta = json.loads(META_JSON.read_text(encoding="utf-8"))

    by_slug = {}
    for rec in records:
        by_slug.setdefault(rec["slug"], []).append(rec)

    verified_players = [m for m in meta.values() if m.get("hasProfilePage")]
    print(f"Generating {len(verified_players)} data-driven 1200x630 WebP player OG covers...")

    theme_map = {}
    for idx, m in enumerate(verified_players):
        slug = m["slug"]
        recs = by_slug.get(slug, [])
        if not recs:
            continue
        primary = recs[0]
        theme = choose_theme(m, primary)
        theme_map[slug] = theme

        canvas = Image.alpha_composite(master_images[theme], scrim)
        overlay = Image.new("RGBA", (1200, 630), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)

        # Subtle outer frame border
        draw.rectangle([20, 20, 1180, 610], outline=(255, 255, 255, 22), width=1)

        # Top eyebrow badge
        draw.ellipse([64, 68, 76, 80], fill=(245, 158, 11, 255))
        draw.text((88, 61), "CS2 STUDIO  ·  VERIFIED PRO CROSSHAIR ARCHIVE", font=f_eyebrow, fill=(252, 211, 77, 240))

        # Player name (exact canonical casing, never translated)
        player_name = str(m.get("player") or primary.get("player") or slug)
        name_font = f_name_lg if len(player_name) <= 10 else (f_name_md if len(player_name) <= 14 else f_name_sm)
        draw.text((64, 128), player_name, font=name_font, fill=(250, 250, 250, 255))

        # Subtitle: real name + team (only factual non-empty parts)
        sub_parts = []
        if m.get("realName") and m["realName"].lower() != player_name.lower():
            sub_parts.append(str(m["realName"]))
        team_label = primary.get("team") or m.get("currentTeam")
        if team_label:
            sub_parts.append(str(team_label))
        sub_text = "  ·  ".join(sub_parts)[:52]
        if sub_text:
            draw.text((66, 232), sub_text, font=f_sub, fill=(212, 212, 216, 235))

        # Metadata pills: Game Version + Observed Date + Era Count
        chips = [
            (str(primary.get("gameVersion") or "CS2"), (245, 158, 11, 45), (245, 158, 11, 140), (253, 230, 138, 255)),
        ]
        if primary.get("observedDate"):
            chips.append((f"VERIFIED {primary['observedDate']}", (16, 185, 129, 40), (16, 185, 129, 130), (167, 243, 208, 255)))
        era_cnt = len(recs)
        chips.append((f"{era_cnt} ERA" if era_cnt == 1 else f"{era_cnt} ERAS", (39, 39, 42, 210), (255, 255, 255, 50), (228, 228, 231, 245)))

        cx_chip = 64
        cy_chip = 304
        for label, bg_c, bd_c, fg_c in chips:
            bbox = draw.textbbox((0, 0), label, font=f_chip)
            tw = bbox[2] - bbox[0]
            pw = tw + 28
            ph = 38
            draw.rounded_rectangle([cx_chip, cy_chip, cx_chip + pw, cy_chip + ph], radius=9, fill=bg_c, outline=bd_c, width=1)
            draw.text((cx_chip + 14, cy_chip + 7), label, font=f_chip, fill=fg_c)
            cx_chip += pw + 12

        # Share code pill
        code = str(primary.get("shareCode") or primary.get("cs2Code") or "")
        if code:
            draw.rounded_rectangle([64, 384, 710, 448], radius=12, fill=(9, 9, 11, 225), outline=(255, 255, 255, 38), width=1)
            draw.text((84, 403), code[:44], font=f_code, fill=(253, 230, 138, 250))

        # Bottom attribution line
        draw.text((64, 540), "cs2studio.haking.tr  ·  Liquipedia CC-BY-SA Verified Source", font=f_small, fill=(161, 161, 170, 220))

        # Right focal panel: data-driven reticle preview matching primary record's exact settings!
        box_x0, box_y0, box_x1, box_y1 = 830, 145, 1126, 441
        draw.rounded_rectangle([box_x0, box_y0, box_x1, box_y1], radius=22, fill=(9, 9, 11, 205), outline=(245, 158, 11, 110), width=2)
        # Subtle tactical grid inside reticle preview
        mid_x = (box_x0 + box_x1) // 2
        mid_y = (box_y0 + box_y1) // 2
        draw.line([(mid_x, box_y0 + 18), (mid_x, box_y1 - 18)], fill=(255, 255, 255, 18), width=1)
        draw.line([(box_x0 + 18, mid_y), (box_x1 - 18, mid_y)], fill=(255, 255, 255, 18), width=1)
        draw.ellipse([mid_x - 84, mid_y - 84, mid_x + 84, mid_y + 84], outline=(255, 255, 255, 24), width=1)

        # Draw exact data-driven player reticle
        draw_crosshair_reticle(draw, mid_x, mid_y, primary.get("settings"), scale=4.5)

        # Parameter caption below reticle box
        st = primary.get("settings") or {}
        spec_str = f"LEN {st.get('length', 0)}  ·  THK {st.get('thickness', 0)}  ·  GAP {st.get('gap', 0)}"
        sb = draw.textbbox((0, 0), spec_str, font=f_small)
        sw = sb[2] - sb[0]
        draw.text((mid_x - sw // 2, box_y1 + 18), spec_str, font=f_small, fill=(212, 212, 216, 235))

        final_im = Image.alpha_composite(canvas, overlay).convert("RGB")
        out_path = OUT_PLAYERS / f"{slug}-og.webp"
        final_im.save(out_path, "WEBP", quality=80, method=4)

        if (idx + 1) % 100 == 0 or (idx + 1) == len(verified_players):
            print(f"  Generated {idx + 1}/{len(verified_players)} player OG covers")

    # Save coverTheme assignment into proPlayersMeta.json so on-page Banana hero & OG match 100%!
    for slug, th in theme_map.items():
        if slug in meta:
            meta[slug]["coverTheme"] = th
            meta[slug]["ogImage"] = f"/assets/editorial/players/{slug}-og.webp"
            meta[slug]["coverImage"] = f"/assets/editorial/{th}.webp"
            meta[slug]["coverThumb"] = f"/assets/editorial/{th}-sm.webp"
    META_JSON.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Updated proPlayersMeta.json with Banana cover themes & OG image paths!")


if __name__ == "__main__":
    main()
