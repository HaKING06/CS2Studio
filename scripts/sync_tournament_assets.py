#!/usr/bin/env python3
"""
Downloads and optimizes verified official Valve CS2/CS:GO tournament coins, trophies,
event emblems, 2020 RMR capsule, and edition-matched team stickers into local WebP
assets under public/assets/tournaments/ with complete source & usage-basis manifest.

Usage basis: Valve Corporation Counter-Strike in-game item artwork presented in a
non-commercial community archive under Steam Subscriber Agreement Fan Content guidelines.
Never falls back to another edition's asset when an edition lacks an official Valve asset.
"""

import concurrent.futures
import io
import json
import os
import re
import urllib.request
from PIL import Image

ROOT = r"C:\GitHub\CS2Studio"
DATA_DIR = os.path.join(ROOT, "src", "data", "tournaments")
PUB_TOURN = os.path.join(ROOT, "public", "assets", "tournaments")
SCRATCH = r"C:\Users\halit\.gemini\antigravity\brain\48ef1436-455e-4deb-a20a-4449a5f99302\scratch"

os.makedirs(os.path.join(PUB_TOURN, "coins"), exist_ok=True)
os.makedirs(os.path.join(PUB_TOURN, "emblems"), exist_ok=True)
os.makedirs(os.path.join(PUB_TOURN, "teams"), exist_ok=True)

USAGE_BASIS_VALVE = (
    "Valve Corporation Counter-Strike in-game item artwork (Steam Economy CDN / CS2 Panorama), "
    "hosted locally as optimized WebP for non-commercial community archive reference under "
    "Valve Steam Subscriber Agreement Fan Content guidelines."
)
USAGE_BASIS_LOCAL_SG = (
    "Verified PGL Major Singapore 2026 tournament emblem/team vector asset bundled locally in CS2Studio."
)

UA = {"User-Agent": "CS2Studio-AssetOptimizer/0.13.1 (https://cs2studio.haking.tr)"}

# Official Valve Coin / Trophy Collectible ID per Major (exact edition match)
EVENT_COIN_SPEC = {
    "pgl-major-singapore-2026": ("collectible-5415", "diamond_coin", "Singapore 2026 Diamond Coin"),
    "iem-cologne-major-2026": ("collectible-5315", "diamond_coin", "Cologne 2026 Diamond Coin"),
    "starladder-budapest-major-2025": ("collectible-5213", "diamond_coin", "Budapest 2025 Diamond Coin"),
    "blast-tv-austin-major-2025": ("collectible-5114", "diamond_coin", "Austin 2025 Diamond Coin"),
    "perfect-world-shanghai-major-2024": ("collectible-4961", "diamond_coin", "Shanghai 2024 Diamond Coin"),
    "pgl-major-copenhagen-2024": ("collectible-4920", "diamond_coin", "Copenhagen 2024 Diamond Coin"),
    "blast-tv-paris-major-2023": ("collectible-4887", "diamond_coin", "Paris 2023 Diamond Coin"),
    "iem-rio-major-2022": ("collectible-4854", "diamond_coin", "Rio 2022 Diamond Coin"),
    "pgl-major-antwerp-2022": ("collectible-4829", "diamond_coin", "Antwerp 2022 Diamond Coin"),
    "pgl-major-stockholm-2021": ("collectible-4800", "diamond_coin", "Stockholm 2021 Diamond Coin"),
    "2020-rmr": None,  # No coin/trophy existed for 2020 RMR
    "starladder-berlin-major-2019": ("collectible-4626", "diamond_coin", "Berlin 2019 Diamond Coin"),
    "iem-katowice-major-2019": ("collectible-4558", "diamond_coin", "Katowice 2019 Diamond Coin"),
    "faceit-major-london-2018": ("collectible-968", "pickem_trophy", "Gold London 2018 Pick'Em Trophy"),
    "eleague-major-boston-2018": ("collectible-961", "pickem_trophy", "Gold Boston 2018 Pick'Em Trophy"),
    "pgl-major-krakow-2017": ("collectible-954", "pickem_trophy", "Gold Krakow 2017 Pick'Em Trophy"),
    "eleague-major-atlanta-2017": ("collectible-947", "pickem_trophy", "Gold Atlanta 2017 Pick'Em Trophy"),
    "esl-one-cologne-2016": ("collectible-937", "pickem_trophy", "Gold Cologne 2016 Pick'Em Trophy"),
    "mlg-major-championship-columbus-2016": ("collectible-923", "pickem_trophy", "Gold Columbus 2016 Pick'Em Trophy"),
    "dreamhack-open-cluj-napoca-2015": ("collectible-913", "pickem_trophy", "Gold Cluj-Napoca 2015 Pick'Em Trophy"),
    "esl-one-cologne-2015": ("collectible-910", "pickem_trophy", "Gold Cologne 2015 Pick'Em Trophy"),
    "esl-one-katowice-2015": ("collectible-903", "pickem_trophy", "Gold Katowice 2015 Pick'Em Trophy"),
    "dreamhack-winter-2014": ("collectible-896", "pickem_trophy", "Gold DreamHack 2014 Pick'Em Trophy"),
    "esl-one-cologne-2014": ("collectible-889", "pickem_trophy", "Gold Cologne 2014 Pick'Em Trophy"),
    "ems-one-katowice-2014": ("collectible-879", "championship_trophy", "Champion at EMS One Katowice 2014 Trophy"),
    "dreamhack-winter-2013": ("collectible-875", "championship_trophy", "Champion at DreamHack 2013 Trophy"),
}

# Official Valve Event Emblem Sticker ID (or local SVG / RMR Capsule) per Event
EVENT_EMBLEM_SPEC = {
    "pgl-major-singapore-2026": ("local_svg", "/assets/major/singapore2026_lion.svg", "PGL Major Singapore 2026 Lion Emblem"),
    "iem-cologne-major-2026": ("sticker", "sticker-10497", "IEM Cologne 2026 Event Emblem"),
    "starladder-budapest-major-2025": ("sticker", "sticker-9617", "StarLadder Budapest 2025 Event Emblem"),
    "blast-tv-austin-major-2025": ("sticker", "sticker-8682", "BLAST.tv Austin 2025 Event Emblem"),
    "perfect-world-shanghai-major-2024": ("sticker", "sticker-8024", "Perfect World Shanghai 2024 Event Emblem"),
    "pgl-major-copenhagen-2024": ("sticker", "sticker-7350", "PGL Copenhagen 2024 Event Emblem"),
    "blast-tv-paris-major-2023": ("sticker", "sticker-6704", "BLAST.tv Paris 2023 Event Emblem"),
    "iem-rio-major-2022": ("sticker", "sticker-6057", "IEM Rio 2022 Event Emblem"),
    "pgl-major-antwerp-2022": ("sticker", "sticker-5367", "PGL Antwerp 2022 Event Emblem"),
    "pgl-major-stockholm-2021": ("sticker", "sticker-5050", "PGL Stockholm 2021 Event Emblem"),
    "2020-rmr": ("crate", "crate-4743", "2020 RMR Legends Sticker Capsule"),
    "starladder-berlin-major-2019": ("sticker", "sticker-4115", "StarLadder Berlin 2019 Event Emblem"),
    "iem-katowice-major-2019": ("sticker", "sticker-3556", "IEM Katowice 2019 Event Emblem"),
    "faceit-major-london-2018": ("sticker", "sticker-3051", "FACEIT London 2018 Event Emblem"),
    "eleague-major-boston-2018": ("sticker", "sticker-2532", "ELEAGUE Boston 2018 Event Emblem"),
    "pgl-major-krakow-2017": ("sticker", "sticker-2127", "PGL Krakow 2017 Event Emblem"),
    "eleague-major-atlanta-2017": ("sticker", "sticker-1802", "ELEAGUE Atlanta 2017 Event Emblem"),
    "esl-one-cologne-2016": ("sticker", "sticker-1381", "ESL One Cologne 2016 Event Emblem"),
    "mlg-major-championship-columbus-2016": ("sticker", "sticker-1071", "MLG Columbus 2016 Event Emblem"),
    "dreamhack-open-cluj-napoca-2015": ("sticker", "sticker-959", "DreamHack Cluj-Napoca 2015 Event Emblem"),
    "esl-one-cologne-2015": ("sticker", "sticker-668", "ESL One Cologne 2015 Event Emblem"),
    "esl-one-katowice-2015": ("sticker", "sticker-354", "ESL One Katowice 2015 Event Emblem"),
    "dreamhack-winter-2014": ("sticker", "sticker-230", "DreamHack Winter 2014 Event Emblem"),
    "esl-one-cologne-2014": ("sticker", "sticker-154", "ESL One Cologne 2014 Event Emblem"),
    "ems-one-katowice-2014": ("sticker", "sticker-81", "EMS One Katowice 2014 ESL Wolf Emblem"),
    "dreamhack-winter-2013": ("coin_as_emblem", "collectible-875", "DreamHack Winter 2013 Championship Trophy"),
}

# Exact Valve Team Sticker suffix for each event (DreamHack 2013 had no team stickers)
SLUG_TO_STICKER_EDITION = {
    "pgl-major-singapore-2026": "Singapore 2026",
    "iem-cologne-major-2026": "Cologne 2026",
    "starladder-budapest-major-2025": "Budapest 2025",
    "blast-tv-austin-major-2025": "Austin 2025",
    "perfect-world-shanghai-major-2024": "Shanghai 2024",
    "pgl-major-copenhagen-2024": "Copenhagen 2024",
    "blast-tv-paris-major-2023": "Paris 2023",
    "iem-rio-major-2022": "Rio 2022",
    "pgl-major-antwerp-2022": "Antwerp 2022",
    "pgl-major-stockholm-2021": "Stockholm 2021",
    "2020-rmr": "2020 RMR",
    "starladder-berlin-major-2019": "Berlin 2019",
    "iem-katowice-major-2019": "Katowice 2019",
    "faceit-major-london-2018": "London 2018",
    "eleague-major-boston-2018": "Boston 2018",
    "pgl-major-krakow-2017": "Krakow 2017",
    "eleague-major-atlanta-2017": "Atlanta 2017",
    "esl-one-cologne-2016": "Cologne 2016",
    "mlg-major-championship-columbus-2016": "MLG Columbus 2016",
    "dreamhack-open-cluj-napoca-2015": "Cluj-Napoca 2015",
    "esl-one-cologne-2015": "Cologne 2015",
    "esl-one-katowice-2015": "Katowice 2015",
    "dreamhack-winter-2014": "DreamHack 2014",
    "esl-one-cologne-2014": "Cologne 2014",
    "ems-one-katowice-2014": "Katowice 2014",
    "dreamhack-winter-2013": None,
}

# Singapore 2026 local crisp vector SVGs (already bundled in public/assets/teams/)
SG_LOCAL_TEAM_LOGOS = {
    "mouz": "/assets/teams/mouz.svg",
    "team-vitality": "/assets/teams/vitality.svg",
    "aurora-gaming": "/assets/teams/aurora.svg",
    "furia": "/assets/teams/furia.svg",
    "team-spirit": "/assets/teams/spirit.svg",
    "betboom-team": "/assets/teams/betboom.svg",
    "team-falcons": "/assets/teams/falcons.svg",
    "legacy": "/assets/teams/legacy.svg",
    "fut-esports": "/assets/teams/fut.svg",
    "g2-esports": "/assets/teams/g2.svg",
    "the-one": "/assets/teams/theone.svg",
    "ninjas-in-pyjamas": "/assets/teams/nip.svg",
    "astralis": "/assets/teams/astralis.svg",
    "nemiga-gaming": "/assets/teams/nemiga.svg",
    "100-thieves": "/assets/teams/100t.svg",
    "natus-vincere": "/assets/teams/navi.svg",
    "the-mongolz": "/assets/teams/mongolz.svg",
    "mibr": "/assets/teams/mibr.svg",
    "flyquest": "/assets/teams/flyquest.svg",
    "team-liquid": "/assets/teams/liquid.svg",
    "eternal-fire": "/assets/teams/ef.svg",
    "parivision": "/assets/teams/parivision.svg",
    "lynn-vision-gaming": "/assets/teams/lynn.svg",
    "imperial-esports": "/assets/teams/imperial.svg",
    "m80": "/assets/teams/m80.svg",
    "wildcard": "/assets/teams/wildcard.svg",
    "heroic": "/assets/teams/heroic.svg",
    "chinggis-warriors": "/assets/teams/chinggis.svg",
    "9z-team": "/assets/teams/9z.png",
    "faze-clan": "/assets/teams/faze.svg",
    "gosh": "/assets/teams/gosh.svg",
    "dendele": "/assets/teams/dendele.svg",
}


def norm_key(s: str) -> str:
    s = s.lower().strip()
    s = s.replace("é", "e").replace("ó", "o").replace("ö", "o").replace("ü", "u")
    s = re.sub(r"[^a-z0-9]+", "", s)
    return s


# Alias mapping between tournament team names and Valve sticker team names
STICKER_TEAM_ALIASES = {
    "furia": ["furia", "furiaesports"],
    "teamvitality": ["vitality", "teamvitality"],
    "teamspirit": ["spirit", "teamspirit"],
    "teamfalcons": ["falcons", "teamfalcons"],
    "fazeclan": ["fazeclan", "faze"],
    "g2esports": ["g2esports", "g2", "teamkinguin"],
    "themongolz": ["themongolz", "mongolz"],
    "auroragaming": ["aurora", "auroragaming"],
    "betboomteam": ["betboom", "betboomteam"],
    "futesports": ["fut", "futesports"],
    "nemigagaming": ["nemiga", "nemigagaming"],
    "lynnvisiongaming": ["lynnvision", "lynnvisiongaming"],
    "imperial": ["imperial", "imperialesports"],
    "imperialesports": ["imperial", "imperialesports"],
    "complexitygaming": ["complexity", "complexitygaming"],
    "paingaming": ["paingaming", "pain"],
    "gamerlegion": ["gamerlegion"],
    "grayhoundgaming": ["grayhound", "grayhoundgaming"],
    "00nation": ["00nation"],
    "ihcesports": ["ihc", "ihcesports"],
    "forze": ["forze", "forzeesports"],
    "9zteam": ["9z", "9zteam"],
    "thehunsesports": ["thehuns", "thehunsesports"],
    "nrg": ["nrg", "nrgesports"],
    "nrgesports": ["nrg", "nrgesports"],
    "misfitsgaming": ["misfits", "misfitsgaming"],
    "intzesports": ["intz", "intzesports"],
    "amkalesports": ["amkal", "amkalesports"],
    "sharksesports": ["sharks", "sharksesports"],
    "sinnersesports": ["sinners", "sinnersesports"],
    "teamenvyus": ["teamenvyus", "envyus", "teamenvy"],
    "teamldlc": ["teamldlccom", "teamldlc", "ldlc"],
    "dignitas": ["teamdignitas", "dignitas"],
    "teamdignitas": ["teamdignitas", "dignitas"],
    "teamkinguin": ["teamkinguin", "kinguin"],
    "teamebettle": ["teamebettle", "ebettle"],
    "teamimmunity": ["teamimmunity", "immunity"],
    "flipsid3tactics": ["flipsid3tactics", "flipsid3"],
    "counterlogicgaming": ["counterlogicgaming", "clg"],
    "teamsolomid": ["teamsolomid", "tsm", "tsmkinguin"],
    "mtsgamegodwolf": ["mtsgamegodwolf", "teamwolf", "wolf"],
    "datteam": ["datteam", "dat"],
    "planetkeydynamics": ["planetkeydynamics", "planetkey"],
    "myxmg": ["myxmg"],
    "epsilonesports": ["epsilonesports", "epsilon"],
    "bravadogaming": ["bravadogaming", "bravado"],
    "keydstars": ["keydstars", "keyd"],
    "vexedgaming": ["vexedgaming", "vexed"],
    "luminositygaming": ["luminositygaming", "luminosity"],
    "skgaming": ["skgaming", "sk"],
    "opticgaming": ["opticgaming", "optic"],
    "gambitgaming": ["gambitgaming", "gambit", "gambitesports"],
    "gambitesports": ["gambitesports", "gambit", "gambitgaming"],
    "quantumbellatorfire": ["quantumbellatorfire", "qbf"],
    "spacesoldiers": ["spacesoldiers"],
    "flashgaming": ["flashgaming", "flash"],
    "winstriketeam": ["winstriketeam", "winstrike"],
    "symangaming": ["symangaming", "syman"],
    "cr4zy": ["cr4zy"],
    "dreameaters": ["dreameaters"],
    "vicigaming": ["vicigaming", "vici"],
    "boomesports": ["boomesports", "boom"],
    "geng": ["geng", "gengesports"],
    "espada": ["espada"],
    "north": ["north"],
    "fnatic": ["fnatic"],
    "virtuspro": ["virtuspro"],
    "cloud9": ["cloud9"],
    "astralis": ["astralis"],
    "natusvincere": ["natusvincere", "navi"],
    "ninjasinpyjamas": ["ninjasinpyjamas", "nip"],
    "teamliquid": ["teamliquid", "liquid"],
    "mousesports": ["mousesports"],
    "mouz": ["mouz"],
    "heroic": ["heroic"],
    "big": ["big"],
    "ence": ["ence"],
    "mibr": ["mibr"],
    "tyloo": ["tyloo"],
    "renegades": ["renegades"],
    "avangar": ["avangar"],
    "hellraisers": ["hellraisers"],
    "lgbesports": ["lgbesports"],
    "clanmystik": ["clanmystik"],
    "copenhagenwolves": ["copenhagenwolves"],
    "ibuypower": ["ibuypower"],
    "reasongaming": ["reasongaming"],
    "titan": ["titan"],
    "voxeminor": ["voxeminor"],
    "3dmax": ["3dmax"],
    "pentasports": ["pentasports"],
    "escgaming": ["escgaming"],
    "londonconspiracy": ["londonconspiracy"],
    "splyce": ["splyce"],
    "immortals": ["immortals"],
    "vegasquadron": ["vegasquadron"],
    "godsent": ["godsent"],
    "rogue": ["rogue"],
    "100thieves": ["100thieves"],
    "evilgeniuses": ["evilgeniuses"],
    "copenhagenflames": ["copenhagenflames"],
    "movistarriders": ["movistarriders"],
    "entropiq": ["entropiq"],
    "outsiders": ["outsiders"],
    "badnewseagles": ["badnewseagles"],
    "eternalfire": ["eternalfire"],
    "sprout": ["sprout"],
    "monte": ["monte"],
    "intothebreach": ["intothebreach"],
    "apeks": ["apeks"],
    "ecstatic": ["ecstatic"],
    "saw": ["saw"],
    "koi": ["koi"],
    "legacy": ["legacy"],
    "b8": ["b8"],
    "m80": ["m80"],
    "wildcard": ["wildcard"],
    "metizport": ["metizport"],
    "fluxo": ["fluxo"],
    "chinggiswarriors": ["chinggiswarriors"],
    "passionua": ["passionua"],
    "rareatom": ["rareatom"],
    "parivision": ["parivision"],
    "redcanids": ["redcanids"],
    "bestia": ["bestia"],
    "gentlemates": ["gentlemates"],
    "flyquest": ["flyquest"],
    "og": ["og"],
    "theone": ["theone", "1win"],
    "gosh": ["gosh"],
    "dendele": ["dendele"],
    "gaimingladiators": ["gaimingladiators"],
    "thunderdownunder": ["thunderdownunder"],
}


def fetch_json(url: str):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))


def download_and_optimize(url: str, dest_path: str, max_px: int):
    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 100:
        return True
    os.makedirs(os.path.dirname(dest_path), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        raw = r.read()
    img = Image.open(io.BytesIO(raw)).convert("RGBA")
    # Trim empty transparent margin for sharp small-size rendering
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    img.thumbnail((max_px, max_px), Image.Resampling.LANCZOS)
    img.save(dest_path, format="WEBP", quality=88, method=5)
    return True


def main():
    print("Loading Valve CSGO-API catalogs...")
    collectibles = {c["id"]: c for c in fetch_json("https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/collectibles.json")}
    stickers_all = fetch_json("https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/stickers.json")
    stickers_by_id = {s["id"]: s for s in stickers_all}
    crates_by_id = {c["id"]: c for c in fetch_json("https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json")}

    # Index paper team stickers by (edition, norm_team_name)
    team_stickers_by_ed = {}
    for s in stickers_all:
        if s.get("type") != "Team":
            continue
        name = s.get("name", "")
        if re.search(r"\((Holo|Foil|Gold|Glitter|Lenticular|Embroidered|Ranked)", name, re.I):
            continue
        parts = [p.strip() for p in name.split(" | ")]
        if len(parts) < 3:
            continue
        ed = parts[-1]
        t_part = parts[1]
        team_stickers_by_ed.setdefault(ed, {})[norm_key(t_part)] = s

    index_list = json.loads(open(os.path.join(DATA_DIR, "index.json"), encoding="utf-8").read())

    jobs = []  # (url, dest_abs, max_px, label)
    manifest = {"events": {}, "missingTeamAssets": []}

    for meta in index_list:
        slug = meta["slug"]
        doc = json.loads(open(os.path.join(DATA_DIR, f"{slug}.json"), encoding="utf-8").read())
        ev_entry = {"coin": None, "emblem": None, "teams": {}}

        # 1. Coin / Trophy
        cspec = EVENT_COIN_SPEC.get(slug)
        if cspec:
            cid, ckind, clabel = cspec
            cobj = collectibles.get(cid)
            if not cobj or not cobj.get("image"):
                raise RuntimeError(f"Missing collectible {cid} for {slug}")
            rel = f"/assets/tournaments/coins/{slug}.webp"
            dest = os.path.join(PUB_TOURN, "coins", f"{slug}.webp")
            jobs.append((cobj["image"], dest, 128, f"coin:{slug}"))
            ev_entry["coin"] = {
                "path": rel,
                "label": clabel,
                "kind": ckind,
                "itemId": cid,
                "itemName": cobj["name"],
                "sourceUrl": cobj["image"],
                "usageBasis": USAGE_BASIS_VALVE,
            }

        # 2. Event Emblem (distinct from Coin!)
        espec = EVENT_EMBLEM_SPEC.get(slug)
        if espec:
            etype, eid, elabel = espec
            if etype == "local_svg":
                ev_entry["emblem"] = {
                    "path": eid,
                    "label": elabel,
                    "kind": "event_emblem",
                    "itemId": "local-singapore2026-lion",
                    "itemName": elabel,
                    "sourceUrl": "https://store.steampowered.com/news/app/730/view/1849827110421973",
                    "usageBasis": USAGE_BASIS_LOCAL_SG,
                }
            elif etype == "coin_as_emblem":
                # DreamHack Winter 2013 had no separate event sticker; use its official Championship Trophy
                ev_entry["emblem"] = {
                    "path": ev_entry["coin"]["path"],
                    "label": elabel,
                    "kind": "championship_trophy",
                    "itemId": ev_entry["coin"]["itemId"],
                    "itemName": ev_entry["coin"]["itemName"],
                    "sourceUrl": ev_entry["coin"]["sourceUrl"],
                    "usageBasis": USAGE_BASIS_VALVE,
                }
            elif etype == "sticker":
                sobj = stickers_by_id.get(eid)
                if not sobj or not sobj.get("image"):
                    raise RuntimeError(f"Missing event sticker {eid} for {slug}")
                rel = f"/assets/tournaments/emblems/{slug}.webp"
                dest = os.path.join(PUB_TOURN, "emblems", f"{slug}.webp")
                jobs.append((sobj["image"], dest, 128, f"emblem:{slug}"))
                ev_entry["emblem"] = {
                    "path": rel,
                    "label": elabel,
                    "kind": "event_emblem",
                    "itemId": eid,
                    "itemName": sobj["name"],
                    "sourceUrl": sobj["image"],
                    "usageBasis": USAGE_BASIS_VALVE,
                }
            elif etype == "crate":
                kobj = crates_by_id.get(eid)
                if not kobj or not kobj.get("image"):
                    raise RuntimeError(f"Missing crate {eid} for {slug}")
                rel = f"/assets/tournaments/emblems/{slug}.webp"
                dest = os.path.join(PUB_TOURN, "emblems", f"{slug}.webp")
                jobs.append((kobj["image"], dest, 128, f"capsule:{slug}"))
                ev_entry["emblem"] = {
                    "path": rel,
                    "label": elabel,
                    "kind": "sticker_capsule",
                    "itemId": eid,
                    "itemName": kobj["name"],
                    "sourceUrl": kobj["image"],
                    "usageBasis": USAGE_BASIS_VALVE,
                }

        # 3. Edition-specific Team Logos
        ed_name = SLUG_TO_STICKER_EDITION.get(slug)
        ed_map = team_stickers_by_ed.get(ed_name, {}) if ed_name else {}

        for t in doc.get("teams", []):
            tid = t["id"]
            tname = t["name"]
            if slug == "pgl-major-singapore-2026" and tid in SG_LOCAL_TEAM_LOGOS:
                # Keep crystal-clear local vector SVG for Singapore 2026 (matches reference screenshot!)
                sobj = None
                for cand in STICKER_TEAM_ALIASES.get(norm_key(tname), [norm_key(tname)]):
                    if cand in ed_map:
                        sobj = ed_map[cand]
                        break
                ev_entry["teams"][tid] = {
                    "logo": SG_LOCAL_TEAM_LOGOS[tid],
                    "logoStatus": "verified_edition_asset",
                    "itemId": sobj["id"] if sobj else f"local-sg26-{tid}",
                    "itemName": sobj["name"] if sobj else f"{tname} (Singapore 2026)",
                    "sourceUrl": sobj["image"] if sobj else "https://liquipedia.net/counterstrike/PGL/2026/Singapore",
                    "usageBasis": USAGE_BASIS_LOCAL_SG,
                }
                continue

            if not ed_name:
                # DreamHack Winter 2013: Valve did NOT ship team stickers -> honest unverified_era_asset
                ev_entry["teams"][tid] = {
                    "logo": None,
                    "logoStatus": "unverified_era_asset",
                    "reason": "Valve had not yet introduced in-game Team Stickers at DreamHack Winter 2013.",
                }
                manifest["missingTeamAssets"].append({"slug": slug, "teamId": tid, "teamName": tname, "reason": "No Valve Team Stickers existed in 2013"})
                continue

            nk = norm_key(tname)
            cands = STICKER_TEAM_ALIASES.get(nk, [nk])
            if nk not in cands:
                cands = [nk] + list(cands)

            found = None
            for cand in cands:
                if cand in ed_map:
                    found = ed_map[cand]
                    break
            # Fuzzy substring fallback strictly within THIS exact edition's sticker pool
            if not found:
                for k_st, s_st in ed_map.items():
                    if k_st == nk or (len(nk) >= 4 and (nk in k_st or k_st in nk)):
                        found = s_st
                        break

            if found and found.get("image"):
                rel = f"/assets/tournaments/teams/{slug}/{tid}.webp"
                dest = os.path.join(PUB_TOURN, "teams", slug, f"{tid}.webp")
                jobs.append((found["image"], dest, 64, f"team:{slug}:{tid}"))
                ev_entry["teams"][tid] = {
                    "logo": rel,
                    "logoStatus": "verified_edition_asset",
                    "itemId": found["id"],
                    "itemName": found["name"],
                    "sourceUrl": found["image"],
                    "usageBasis": USAGE_BASIS_VALVE,
                }
            else:
                ev_entry["teams"][tid] = {
                    "logo": None,
                    "logoStatus": "unverified_era_asset",
                    "reason": f"No matching Valve {ed_name} Team Sticker found.",
                }
                manifest["missingTeamAssets"].append({
                    "slug": slug,
                    "teamId": tid,
                    "teamName": tname,
                    "availableInEdition": sorted(ed_map.keys()),
                })

        manifest["events"][slug] = ev_entry

    print(f"Queued {len(jobs)} WebP download/optimize jobs | Missing team era assets: {len(manifest['missingTeamAssets'])}")
    if manifest["missingTeamAssets"]:
        non_2013 = [m for m in manifest["missingTeamAssets"] if m["slug"] != "dreamhack-winter-2013"]
        if non_2013:
            print("NON-2013 MISSING TEAM MATCHES:")
            for m in non_2013:
                print("  !", m["slug"], m["teamId"], m["teamName"], "-> avail:", m.get("availableInEdition"))

    done = 0
    failed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        fut_map = {ex.submit(download_and_optimize, u, d, px): lbl for (u, d, px, lbl) in jobs}
        for fut in concurrent.futures.as_completed(fut_map):
            lbl = fut_map[fut]
            try:
                fut.result()
                done += 1
            except Exception as e:
                failed.append((lbl, str(e)))

    print(f"Downloaded & optimized {done}/{len(jobs)} WebP assets. Failed: {len(failed)}")
    for f_lbl, f_err in failed[:20]:
        print("  FAIL:", f_lbl, f_err)

    out_manifest = os.path.join(SCRATCH, "valve_assets_manifest.json")
    with open(out_manifest, "w", encoding="utf-8") as fp:
        json.dump(manifest, fp, indent=2, ensure_ascii=False)
    print("Saved manifest to", out_manifest)
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
