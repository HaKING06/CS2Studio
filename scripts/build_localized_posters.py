import base64
import concurrent.futures
import io
import json
import os
import sys
import time
from pathlib import Path
from PIL import Image

ROOT = Path(r"C:\GitHub\CS2Studio")
ARTIFACT_DIR = Path(r"C:\Users\halit\.gemini\antigravity\brain\48ef1436-455e-4deb-a20a-4449a5f99302")
MANIFEST_PATH = ARTIFACT_DIR / "scratch" / "poster_manifest.json"
MASTERS_DIR = ROOT / "public" / "assets" / "posters" / "masters"

# 12 brand-new text-free Nano Banana master artworks generated for CS2Studio
NEW_BANANA_SOURCES = {
    "home": ARTIFACT_DIR / "cs2_studio_command_center_cover_v2_1797847652050.jpg",
    "spray-arena": ARTIFACT_DIR / "cs2_spray_arena_cover_1797847637557.jpg",
    "weapons": ARTIFACT_DIR / "cs2_ballistics_economy_cover_1797847638551.jpg",
    "sensitivity": ARTIFACT_DIR / "cs2_edpi_studio_cover_1797847660283.jpg",
    "binds": ARTIFACT_DIR / "cs2_binds_studio_cover_1797847653701.jpg",
    "trade-up": ARTIFACT_DIR / "cs2_tradeup_cover_artwork_1797847581883.jpg",
    "calculators": ARTIFACT_DIR / "cs2_calculators_cover_1797847591171.jpg",
    "servers": ARTIFACT_DIR / "cs2_community_servers_cover_1797847582962.jpg",
    "commands": ARTIFACT_DIR / "cs2_console_autoexec_lab_cover_1797847585717.jpg",
    "performance": ARTIFACT_DIR / "cs2_performance_telemetry_cover_1797847591384.jpg",
    "chickens": ARTIFACT_DIR / "cs2_chicken_update_cover_1797847586183.jpg",
    "about": ARTIFACT_DIR / "cs2studio_editorial_about_cover_1797847584491.jpg",
}

EXISTING_MASTERS = {
    "pro-directory": ROOT / "public" / "assets" / "editorial" / "pro-directory-arena.webp",
    "pro-guides": ROOT / "public" / "assets" / "editorial" / "pro-guides-stage.webp",
    "callouts": ROOT / "public" / "assets" / "editorial" / "pro-maps-tactical.webp",
    "pro-archive": ROOT / "public" / "assets" / "editorial" / "pro-archive-heritage.webp",
    "viewmodel": ROOT / "public" / "assets" / "editorial" / "pro-crosshair-arena.webp",
    "aim-test": ROOT / "public" / "assets" / "maps" / "de_dust2_long.webp",
    "tournaments-hub": ROOT / "public" / "assets" / "editorial" / "tournaments" / "tournaments-hub.webp",
    "era-cs2": ROOT / "public" / "assets" / "editorial" / "tournaments" / "era-cs2.webp",
    "era-csgo-modern": ROOT / "public" / "assets" / "editorial" / "tournaments" / "era-csgo-modern.webp",
    "era-csgo-classic": ROOT / "public" / "assets" / "editorial" / "tournaments" / "era-csgo-classic.webp",
}


def crop_1200_630(img: Image.Image) -> Image.Image:
    tw, th = 1200, 630
    sw, sh = img.size
    tr = tw / th
    sr = sw / sh
    if sr > tr:
        nw = int(round(sh * tr))
        left = (sw - nw) // 2
        img = img.crop((left, 0, left + nw, sh))
    else:
        nh = int(round(sw / tr))
        top = (sh - nh) // 2
        img = img.crop((0, top, sw, top + nh))
    return img.resize((tw, th), Image.Resampling.LANCZOS)


def prepare_masters() -> dict[str, str]:
    MASTERS_DIR.mkdir(parents=True, exist_ok=True)
    paths = {}
    for key, src in NEW_BANANA_SOURCES.items():
        dst = MASTERS_DIR / f"{key}.webp"
        if src.exists():
            im = Image.open(src).convert("RGB")
            crop_1200_630(im).save(dst, "WEBP", quality=85, method=6)
        elif not dst.exists():
            raise FileNotFoundError(f"Missing master source for {key}: {src}")
        paths[key] = str(dst)
    for key, p in EXISTING_MASTERS.items():
        if not p.exists():
            raise FileNotFoundError(f"Missing existing master for {key}: {p}")
        paths[key] = str(p)
    return paths


def file_to_data_uri(file_path: str | Path) -> str:
    p = Path(file_path)
    ext = p.suffix.lower().lstrip(".")
    mime = {
        "webp": "image/webp",
        "png": "image/png",
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
        "svg": "image/svg+xml",
        "ttf": "font/ttf",
    }.get(ext, "application/octet-stream")
    b64 = base64.b64encode(p.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{b64}"


TEMPLATE_HTML = """<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'DMSans';
    src: url('__FONT_BOLD__') format('truetype');
    font-weight: 700;
  }
  @font-face {
    font-family: 'DMSans';
    src: url('__FONT_MED__') format('truetype');
    font-weight: 500;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #09090b;
    color: #fafafa;
    -webkit-font-smoothing: antialiased;
  }
  #poster {
    position: relative;
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #09090b;
    font-family: 'DMSans', 'Segoe UI', system-ui, sans-serif;
  }
  #poster.lang-ar { font-family: 'Segoe UI', 'Tahoma', sans-serif; }
  #poster.lang-ja { font-family: 'Yu Gothic UI', 'Yu Gothic', 'Meiryo', sans-serif; }
  #poster.lang-zh { font-family: 'Microsoft YaHei UI', 'Microsoft YaHei', sans-serif; }
  #poster.lang-ko { font-family: 'Malgun Gothic', sans-serif; }
  #poster.lang-ru, #poster.lang-uk { font-family: 'Segoe UI', 'Arial', sans-serif; }

  #bg {
    position: absolute;
    inset: 0;
    width: 1200px;
    height: 630px;
    object-fit: cover;
    transform-origin: center;
  }
  #poster[dir="rtl"] #bg {
    transform: scaleX(-1);
  }
  #scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      rgba(9, 9, 11, 0.96) 0%,
      rgba(9, 9, 11, 0.88) 44%,
      rgba(9, 9, 11, 0.42) 72%,
      rgba(9, 9, 11, 0.14) 100%
    );
  }
  #poster[dir="rtl"] #scrim {
    background: linear-gradient(
      270deg,
      rgba(9, 9, 11, 0.96) 0%,
      rgba(9, 9, 11, 0.88) 44%,
      rgba(9, 9, 11, 0.42) 72%,
      rgba(9, 9, 11, 0.14) 100%
    );
  }
  #vignette {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(9,9,11,0.32) 0%, rgba(9,9,11,0) 24%, rgba(9,9,11,0) 76%, rgba(9,9,11,0.72) 100%);
  }
  #frame {
    position: absolute;
    inset: 18px;
    border-radius: 18px;
    border: 1px solid rgba(255, 255, 255, 0.11);
    pointer-events: none;
  }
  #accent-line {
    position: absolute;
    top: 18px;
    inset-inline-start: 62px;
    width: 112px;
    height: 3px;
    border-radius: 2px;
    background: linear-gradient(90deg, #f59e0b, #fbbf24);
  }
  #content {
    position: relative;
    z-index: 5;
    width: 100%;
    height: 100%;
    padding: 50px 62px 44px 62px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .top-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .brand-pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 6px 14px 6px 8px;
    border-radius: 999px;
    background: rgba(17, 17, 19, 0.84);
    border: 1px solid rgba(255, 255, 255, 0.14);
  }
  .brand-pill img {
    width: 28px;
    height: 28px;
    border-radius: 6px;
  }
  .brand-name {
    font-weight: 700;
    font-size: 15px;
    letter-spacing: 0.08em;
    color: #ffffff;
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(245, 158, 11, 0.14);
    border: 1px solid rgba(245, 158, 11, 0.36);
    color: #fcd34d;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.03em;
    max-width: 560px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .eyebrow.emerald {
    background: rgba(16, 185, 129, 0.14);
    border-color: rgba(16, 185, 129, 0.4);
    color: #6ee7b7;
  }
  .eyebrow.sky {
    background: rgba(14, 165, 233, 0.14);
    border-color: rgba(14, 165, 233, 0.4);
    color: #7dd3fc;
  }
  .main-grid {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 36px;
    flex: 1;
    padding: 12px 0;
  }
  .text-col {
    width: 690px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  #title {
    font-weight: 700;
    line-height: 1.12;
    letter-spacing: -0.02em;
    color: #ffffff;
    text-shadow: 0 4px 24px rgba(0, 0, 0, 0.55);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    word-break: break-word;
  }
  #poster.lang-ar #title {
    line-height: 1.32;
    letter-spacing: 0;
  }
  #poster.lang-ja #title, #poster.lang-zh #title, #poster.lang-ko #title {
    line-height: 1.24;
    letter-spacing: 0;
  }
  #sub {
    font-size: 21px;
    line-height: 1.44;
    font-weight: 500;
    color: rgba(228, 228, 231, 0.9);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  #chips {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 4px;
  }
  .chip {
    padding: 7px 14px;
    border-radius: 10px;
    background: rgba(24, 24, 27, 0.86);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #e4e4e7;
    font-family: 'Consolas', 'Segoe UI', monospace;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  .chip.hi {
    background: rgba(245, 158, 11, 0.18);
    border-color: rgba(245, 158, 11, 0.48);
    color: #fde68a;
  }
  #focal-card {
    display: none;
    width: 248px;
    height: 248px;
    border-radius: 24px;
    background: rgba(9, 9, 11, 0.78);
    border: 1.5px solid rgba(245, 158, 11, 0.42);
    box-shadow: 0 18px 48px rgba(0, 0, 0, 0.6);
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    position: relative;
    overflow: hidden;
  }
  #focal-card.show { display: flex; }
  #focal-card img {
    width: 176px;
    height: 176px;
    object-fit: contain;
    filter: drop-shadow(0 8px 22px rgba(245, 158, 11, 0.25));
  }
  .bottom-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 14px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
  #url-text {
    font-family: 'Consolas', monospace;
    font-size: 16px;
    color: rgba(212, 212, 216, 0.85);
    direction: ltr;
    unicode-bidi: isolate;
  }
  .lang-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-family: 'Consolas', monospace;
    font-size: 14px;
    font-weight: 700;
    color: #fbbf24;
    padding: 5px 12px;
    border-radius: 8px;
    background: rgba(245, 158, 11, 0.12);
    border: 1px solid rgba(245, 158, 11, 0.3);
    direction: ltr;
  }
</style>
</head>
<body>
<div id="poster" dir="ltr">
  <img id="bg" src="" alt="" />
  <div id="scrim"></div>
  <div id="vignette"></div>
  <div id="frame"></div>
  <div id="accent-line"></div>
  <div id="content">
    <div class="top-row">
      <div class="brand-pill" dir="ltr">
        <img src="__LOGO_URI__" alt="" />
        <span id="brand-name" class="brand-name">CS2 STUDIO</span>
      </div>
      <div id="eyebrow" class="eyebrow"></div>
    </div>
    <div class="main-grid">
      <div class="text-col">
        <h1 id="title"></h1>
        <p id="sub"></p>
        <div id="chips"></div>
      </div>
      <div id="focal-card"></div>
    </div>
    <div class="bottom-row">
      <div id="url-text"></div>
      <div id="lang-badge" class="lang-badge"></div>
    </div>
  </div>
</div>
<script>
  window.__MASTERS__ = {};
  window.__BADGES__ = {};

  function buildReticleSvg(s) {
    s = s || {};
    var r = Math.max(0, Math.min(255, Math.round(Number(s.red ?? 0))));
    var g = Math.max(0, Math.min(255, Math.round(Number(s.green ?? 255))));
    var b = Math.max(0, Math.min(255, Math.round(Number(s.blue ?? 180))));
    var len = Math.max(0, Math.min(14, Number(s.length ?? 2))) * 4.4;
    var th = Math.max(1.2, Math.min(6, Number(s.thickness ?? 1.2))) * 4.2;
    var gap = Math.max(0, Math.min(34, (Number(s.gap ?? -2) + 4) * 2.8));
    var outOn = Number(s.outlineMode ?? 1) > 0;
    var stroke = outOn ? ' stroke="#000" stroke-width="2.2"' : '';
    var col = 'rgb(' + r + ',' + g + ',' + b + ')';
    var cx = 124, cy = 124, ht = th / 2;
    var parts = [
      '<line x1="124" y1="20" x2="124" y2="228" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>',
      '<line x1="20" y1="124" x2="228" y2="124" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>',
      '<circle cx="124" cy="124" r="76" fill="none" stroke="rgba(255,255,255,0.11)" stroke-width="1"/>'
    ];
    if (len > 0.5) {
      parts.push('<rect x="'+(cx-gap-len)+'" y="'+(cy-ht)+'" width="'+len+'" height="'+th+'" fill="'+col+'"'+stroke+'/>');
      parts.push('<rect x="'+(cx+gap)+'" y="'+(cy-ht)+'" width="'+len+'" height="'+th+'" fill="'+col+'"'+stroke+'/>');
      parts.push('<rect x="'+(cx-ht)+'" y="'+(cy+gap)+'" width="'+th+'" height="'+len+'" fill="'+col+'"'+stroke+'/>');
      if (!s.tStyleEnabled) {
        parts.push('<rect x="'+(cx-ht)+'" y="'+(cy-gap-len)+'" width="'+th+'" height="'+len+'" fill="'+col+'"'+stroke+'/>');
      }
    }
    if (s.centerDotEnabled || len <= 0.5) {
      parts.push('<rect x="'+(cx-ht)+'" y="'+(cy-ht)+'" width="'+th+'" height="'+th+'" fill="'+col+'"'+stroke+'/>');
    }
    return '<svg width="248" height="248" viewBox="0 0 248 248" xmlns="http://www.w3.org/2000/svg">' + parts.join('') + '</svg>';
  }

  function buildAimScopeSvg() {
    return '<svg width="248" height="248" viewBox="0 0 248 248" xmlns="http://www.w3.org/2000/svg">'
      + '<circle cx="124" cy="124" r="96" fill="none" stroke="rgba(245,158,11,0.55)" stroke-width="2"/>'
      + '<circle cx="124" cy="124" r="52" fill="none" stroke="rgba(16,185,129,0.55)" stroke-width="1.5" stroke-dasharray="6 5"/>'
      + '<line x1="20" y1="124" x2="228" y2="124" stroke="rgba(255,255,255,0.45)" stroke-width="1.3"/>'
      + '<line x1="124" y1="20" x2="124" y2="228" stroke="rgba(255,255,255,0.45)" stroke-width="1.3"/>'
      + '<circle cx="124" cy="124" r="4" fill="#f59e0b"/>'
      + '</svg>';
  }

  window.renderJob = async function (job) {
    var root = document.getElementById('poster');
    root.dir = job.dir || 'ltr';
    root.className = 'lang-' + (job.lang || 'en');

    var bg = document.getElementById('bg');
    var src = window.__MASTERS__[job.master] || '';
    if (bg.getAttribute('data-m') !== job.master) {
      bg.src = src;
      bg.setAttribute('data-m', job.master);
      try { await bg.decode(); } catch (e) {}
    }

    document.getElementById('brand-name').textContent = job.lang === 'tr' ? 'CS2 STUDIO · STÜDYO' : 'CS2 STUDIO';
    var eb = document.getElementById('eyebrow');
    eb.textContent = job.eyebrow || '';
    eb.className = 'eyebrow ' + (job.accent || 'amber');

    var titleEl = document.getElementById('title');
    var ttl = job.title || '';
    titleEl.textContent = ttl;
    var isCjk = ['ja', 'zh', 'ko'].indexOf(job.lang) !== -1;
    var n = ttl.length;
    var fs = isCjk
      ? (n <= 15 ? 52 : n <= 24 ? 44 : n <= 34 ? 38 : 33)
      : (n <= 24 ? 56 : n <= 40 ? 46 : n <= 56 ? 40 : 34);
    titleEl.style.fontSize = fs + 'px';

    var subEl = document.getElementById('sub');
    subEl.textContent = job.sub || '';

    var chipsEl = document.getElementById('chips');
    chipsEl.innerHTML = '';
    (job.chips || []).slice(0, 3).forEach(function (ch, idx) {
      var sp = document.createElement('span');
      sp.className = idx === 0 ? 'chip hi' : 'chip';
      sp.dir = 'ltr';
      sp.textContent = ch;
      chipsEl.appendChild(sp);
    });

    var focal = document.getElementById('focal-card');
    focal.innerHTML = '';
    if (job.badgeImage && window.__BADGES__[job.badgeImage]) {
      focal.className = 'show';
      var im = document.createElement('img');
      im.src = window.__BADGES__[job.badgeImage];
      focal.appendChild(im);
      try { await im.decode(); } catch (e) {}
    } else if (job.overlayType === 'reticle' && job.reticle) {
      focal.className = 'show';
      focal.innerHTML = buildReticleSvg(job.reticle);
    } else if (job.overlayType === 'aim-scope') {
      focal.className = 'show';
      focal.innerHTML = buildAimScopeSvg();
    } else {
      focal.className = '';
    }

    document.getElementById('url-text').textContent = job.pathHint || 'cs2studio.haking.tr';
    document.getElementById('lang-badge').textContent = (job.lang || 'en').toUpperCase() + ' · 2026';
  };
</script>
</body>
</html>
"""


def worker_render(args):
    worker_id, jobs_chunk, master_uris, badge_uris, logo_uri, font_bold_uri, font_med_uri = args
    from playwright.sync_api import sync_playwright

    html = (
        TEMPLATE_HTML
        .replace("__LOGO_URI__", logo_uri)
        .replace("__FONT_BOLD__", font_bold_uri)
        .replace("__FONT_MED__", font_med_uri)
    )

    count = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        page.set_content(html, wait_until="load")
        page.evaluate(
            "([m, b]) => { window.__MASTERS__ = m; window.__BADGES__ = b; }",
            [master_uris, badge_uris],
        )

        # Group by master so the <img> src updates minimally
        jobs_chunk.sort(key=lambda j: (j.get("master", ""), j.get("lang", "")))

        for job in jobs_chunk:
            out_path = ROOT / job["outRel"]
            out_path.parent.mkdir(parents=True, exist_ok=True)
            page.evaluate("job => window.renderJob(job)", job)
            # Capture as fast JPEG quality=92 in Chromium -> transcode to compact WebP via Pillow
            raw = page.screenshot(type="jpeg", quality=92)
            im = Image.open(io.BytesIO(raw))
            im.save(out_path, "WEBP", quality=80, method=4)
            count += 1
        browser.close()
    return worker_id, count


def main():
    t0 = time.time()
    master_paths = prepare_masters()
    print(f"Prepared {len(master_paths)} clean 1200x630 masters in {time.time() - t0:.1f}s")

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    jobs = manifest["jobs"]
    sample_mode = "--sample" in sys.argv
    batch_arg = next((a for a in sys.argv[1:] if a.startswith("--batch=")), None)
    only_arg = next((a for a in sys.argv[1:] if a.startswith("--only=")), None)
    if only_arg:
        keys = set(only_arg.split("=", 1)[1].split(","))
        jobs = [j for j in jobs if any(k in j["outRel"] for k in keys)]
        print(f"ONLY MODE: Rendering {len(jobs)} targeted posters")
    elif sample_mode:
        wanted = {
            "public/assets/posters/tr/core-home.webp",
            "public/assets/posters/en/core-spray-arena.webp",
            "public/assets/posters/ar/core-weapons.webp",
            "public/assets/posters/ar/core-aim-test.webp",
            "public/assets/posters/ja/art-cs2-chicken-update-egg-feed-tier-list.webp",
            "public/assets/posters/zh/core-trade-up.webp",
            "public/assets/posters/ru/tourn-iem-cologne-major-2026.webp",
            "public/assets/posters/tr/pro-donk.webp",
            "public/assets/posters/ar/pro-xantares.webp",
            "public/assets/posters/ko/core-singapore-major.webp",
        }
        jobs = [j for j in jobs if j["outRel"] in wanted]
        print(f"SAMPLE MODE: Selected {len(jobs)} representative posters across TR/EN/AR/JA/ZH/RU/KO")
    elif batch_arg:
        idx_s, tot_s = batch_arg.split("=", 1)[1].split("/")
        b_idx, b_tot = int(idx_s), int(tot_s)
        per = (len(jobs) + b_tot - 1) // b_tot
        jobs = jobs[(b_idx - 1) * per : b_idx * per]
        print(f"BATCH {b_idx}/{b_tot}: Rendering {len(jobs)} localized posters")
    else:
        print(f"Loaded {len(jobs)} localized poster jobs across 20 languages")

    master_uris = {k: file_to_data_uri(v) for k, v in master_paths.items()}
    logo_uri = file_to_data_uri(ROOT / "public" / "assets" / "logo.png")
    font_bold_uri = file_to_data_uri(ROOT / "public" / "fonts" / "dm-sans" / "DMSans-Bold.ttf")
    font_med_uri = file_to_data_uri(ROOT / "public" / "fonts" / "dm-sans" / "DMSans-Medium.ttf")

    # Pre-encode all referenced badge images (Valve coins/emblems + Singapore lion)
    badge_uris = {}
    for j in jobs:
        bi = j.get("badgeImage")
        if bi and bi not in badge_uris:
            disk = ROOT / "public" / bi.lstrip("/")
            if disk.exists():
                badge_uris[bi] = file_to_data_uri(disk)

    num_workers = 1 if sample_mode else 6
    chunks = [[] for _ in range(num_workers)]
    for idx, j in enumerate(jobs):
        chunks[idx % num_workers].append(j)
    chunks = [c for c in chunks if c]
    num_workers = len(chunks)

    t1 = time.time()
    tasks = [
        (i, chunks[i], master_uris, badge_uris, logo_uri, font_bold_uri, font_med_uri)
        for i in range(num_workers)
    ]
    total_done = 0
    with concurrent.futures.ProcessPoolExecutor(max_workers=num_workers) as ex:
        for wid, cnt in ex.map(worker_render, tasks):
            total_done += cnt
            print(f"  Worker {wid} finished {cnt} posters ({total_done}/{len(jobs)})")

    print(f"DONE: Rendered {total_done} localized 1200x630 WebP posters in {time.time() - t1:.1f}s (total {time.time() - t0:.1f}s)")


if __name__ == "__main__":
    main()
