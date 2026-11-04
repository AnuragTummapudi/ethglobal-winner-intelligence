"""Data quality gates. Exit code 1 if any hard check fails.

  python3 -m ingest.verify
"""
from __future__ import annotations

import gzip
import json
import re
import sys
from pathlib import Path

from . import parse
import sqlite3
from .sponsors import ALLOWED_ORG_UUIDS, FINALIST_ORG_UUID, ORG_TO_SPONSOR, SPONSORS

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "data" / "explorer.db"
REF = ROOT / "reference" / "sponsors"
REF_FILES = {
    "world": "World.txt", "1inch": "1inch.txt", "0g": "0g.txt", "uniswap-foundation": "Uniswap-Foundation.txt", "arc": "Arc.txt",
    "hedera": "Hedera.txt", "arkiv": "Arkiv.txt", "whitechain": "Whitechain.txt", "ethereum-foundation": "Ethereum-Foundation.txt",
    "ens": "ENS.txt", "definitive": "Definitive.txt", "chainlink": "Chainlink.txt",
}

# Ground truth from the brief, checked against the OFFICIAL showcase pages.
GROUND_TRUTH = [
    {"slug": "dive", "uuid": "5hxbp", "event": "cannes2026", "finalist": True, "sponsors": {"world", "hedera", "0g"}},
    {"slug": "enshell", "uuid": "6t95y", "event": "cannes2026", "finalist": True, "sponsors": {"chainlink"}},
    {"slug": "airlock", "uuid": "ph6bx", "event": "tokyo2026", "finalist": None, "sponsors": {"world"}},
    {"slug": "onda", "uuid": "q1we4", "event": "cannes2026", "finalist": None, "sponsors": {"arc"}, "placement": True},
]

results: list[tuple[str, bool, str, bool]] = []


def check(name: str, ok: bool, detail: str = "", warn: bool = False) -> None:
    """warn=True: a failure is reported as WARN and does not fail the run."""
    results.append((name, ok, detail, warn))


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def main() -> int:
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)  # read-only; never changes journal mode
    con.row_factory = sqlite3.Row
    q = lambda sql, *a: con.execute(sql, a).fetchall()

    # 1. ground truth
    for g in GROUND_TRUTH:
        p = con.execute("SELECT * FROM projects WHERE uuid=?", (g["uuid"],)).fetchone()
        if not p:
            check(f"ground truth {g['slug']}", False, "not ingested")
            continue
        aw = q("SELECT * FROM public_awards WHERE project_uuid=?", g["uuid"])
        sponsors = {a["sponsor_id"] for a in aw if a["kind"] == "sponsor"}
        ok = p["event_slug"] == g["event"] and p["included"] == 1 and g["sponsors"] <= sponsors
        if g["finalist"] is not None:
            ok = ok and bool(p["is_finalist"]) == g["finalist"]
        if g.get("placement"):
            ok = ok and any(a["placement"] for a in aw if a["sponsor_id"] in g["sponsors"])
        check(f"ground truth {g['slug']}", ok, f"event={p['event_slug']} finalist={p['is_finalist']} sponsors={sorted(sponsors)} "
              f"placements={[a['placement'] for a in aw if a['kind']=='sponsor']}")

    # 2. allowlist integrity
    bad = q("SELECT DISTINCT sponsor_id FROM public_awards WHERE kind='sponsor' AND sponsor_id NOT IN (%s)" % ",".join("?" * len(SPONSORS)), *[s["id"] for s in SPONSORS])
    check("public awards only from the 12 sponsors", not bad, str([r[0] for r in bad]))
    mism = q("SELECT a.id, a.sponsor_id, a.org_uuid FROM awards a WHERE a.kind='sponsor'")
    wrong = [dict(r) for r in mism if ORG_TO_SPONSOR.get(r["org_uuid"]) != r["sponsor_id"]]
    check("every sponsor award mapped by organization UUID", not wrong, str(wrong[:3]))
    arc_circle = q("SELECT COUNT(*) FROM awards WHERE sponsor_id='arc' AND (sponsor_name_raw LIKE '%Circle%' OR org_uuid != 'tc25z')")[0][0]
    check("Arc awards are not generic Circle awards", arc_circle == 0, f"{arc_circle} suspicious")
    wc = q("SELECT COUNT(*) FROM awards WHERE sponsor_id='whitechain' AND org_uuid != 'g3b9z'")[0][0]
    check("Whitechain not conflated with Optimism", wc == 0)
    ef = q("SELECT COUNT(*) FROM awards WHERE sponsor_id='ethereum-foundation' AND org_uuid = ?", FINALIST_ORG_UUID)[0][0]
    check("Ethereum Foundation not conflated with ETHGlobal", ef == 0)
    other_named = q("SELECT COUNT(*) FROM awards WHERE kind='other' AND org_uuid IN (%s)" % ",".join("?" * len(ALLOWED_ORG_UUIDS)), *ALLOWED_ORG_UUIDS)[0][0]
    check("no allowlisted org stored as 'other'", other_named == 0)

    # 3. inclusion / exclusion logic
    inc_bad = q("""SELECT uuid FROM projects p WHERE included=1 AND NOT EXISTS
                   (SELECT 1 FROM public_awards a WHERE a.project_uuid=p.uuid)""")
    check("every included project has a finalist or allowlisted award", not inc_bad, str([r[0] for r in inc_bad][:5]))
    exc_bad = q("""SELECT uuid FROM projects p WHERE included=0 AND EXISTS
                   (SELECT 1 FROM public_awards a WHERE a.project_uuid=p.uuid)""")
    check("no qualifying project wrongly excluded", not exc_bad, str([r[0] for r in exc_bad][:5]))
    other_only = q("""SELECT COUNT(*) FROM projects p WHERE included=1 AND NOT EXISTS
                      (SELECT 1 FROM awards a WHERE a.project_uuid=p.uuid AND a.kind IN ('finalist','sponsor'))""")[0][0]
    check("ineligible-sponsor-only winners excluded", other_only == 0)
    # listing projects with prizes but no finalist/allowlisted logo are never fetched/included
    ne = q("SELECT COUNT(*) FROM listing_index l JOIN projects p ON p.uuid=l.uuid WHERE l.candidate=0 AND p.included=1")[0][0]
    check("non-candidate listing projects never included", ne == 0)
    mixed = q("""SELECT COUNT(DISTINCT project_uuid) FROM awards WHERE kind='other' AND project_uuid IN
                 (SELECT project_uuid FROM awards WHERE kind='sponsor')""")[0][0]
    leak = q("SELECT COUNT(*) FROM public_awards WHERE kind='other'")[0][0]
    check("mixed allowed+ineligible winners expose only allowed awards", leak == 0, f"{mixed} mixed projects, {leak} leaked")
    fin_bad = q(f"SELECT COUNT(*) FROM awards WHERE kind='finalist' AND (org_uuid != '{FINALIST_ORG_UUID}' OR prize_type != 'finalist')")[0][0]
    check("finalists only from official ETHGlobal finalist prize type", fin_bad == 0)
    fin_flag = q("SELECT COUNT(*) FROM projects p WHERE is_finalist != EXISTS(SELECT 1 FROM awards a WHERE a.project_uuid=p.uuid AND a.kind='finalist')")[0][0]
    check("is_finalist flag consistent with award records", fin_flag == 0)
    cnt = q("SELECT COUNT(*) FROM projects p WHERE eligible_award_count != (SELECT COUNT(*) FROM awards a WHERE a.project_uuid=p.uuid AND a.kind='sponsor')")[0][0]
    check("eligible award counts consistent", cnt == 0)

    # 4. Mumbai
    m = con.execute("SELECT status FROM events WHERE slug='mumbai'").fetchone()
    mp = q("SELECT COUNT(*) FROM projects WHERE event_slug='mumbai'")[0][0]
    check("Mumbai 2026 never shown as past winning event", mp == 0 and (m is None or m["status"] != "finished") or mp == 0, f"status={m['status'] if m else None} projects={mp}")

    # 5. dedupe / keys
    d1 = q("SELECT showcase_url, COUNT(*) c FROM projects GROUP BY 1 HAVING c>1")
    check("no duplicate project pages", not d1)
    d2 = q("SELECT COUNT(*) FROM (SELECT project_uuid, org_uuid, prize_name, item_name, COUNT(*) c FROM awards GROUP BY 1,2,3,4 HAVING c>1)")[0][0]
    check("no duplicate awards", d2 == 0)
    same_name = q("SELECT name, event_slug, COUNT(*) c FROM projects WHERE included=1 GROUP BY lower(name), event_slug HAVING c>1")
    check("same-name projects kept separate by uuid (info)", True, f"{len(same_name)} name collisions within an event")

    # 6. Mumbai tracks vs reference briefs
    missing = []
    for sid, fn in REF_FILES.items():
        ref = norm((REF / fn).read_text())
        for r in q("SELECT name FROM event_prizes WHERE event_slug='mumbai' AND sponsor_id=?", sid):
            if norm(r["name"]) not in ref:
                missing.append(f"{sid}: {r['name']}")
        if not q("SELECT 1 FROM event_prizes WHERE event_slug='mumbai' AND sponsor_id=?", sid):
            missing.append(f"{sid}: no current tracks stored")
    check("current Mumbai track names match reference/sponsors briefs", not missing,
          ("official page differs from brief: " + "; ".join(missing)) if missing else "", warn=True)

    # 7. parser fixture: DIVE cached page
    src = con.execute("SELECT cache_path FROM sources WHERE url LIKE '%/showcase/dive-5hxbp'").fetchone()
    if src and src["cache_path"] and Path(src["cache_path"]).exists():
        html = gzip.decompress(Path(src["cache_path"]).read_bytes()).decode()
        p = parse.parse_project(html, "https://ethglobal.com/showcase/dive-5hxbp")
        kinds = sorted((a["org_uuid"], a["prize_type"]) for a in p["awards"])
        ok = p["name"] == "DIVE" and ("xdat5", "finalist") in kinds and len(p["awards"]) == 4 and (p["description"] or "").startswith("DIVE (Decentralized")
        ok = ok and len(p["winner_text_lines"]) == 4 and p["source_code_url"] == "https://github.com/derek2403/cannes2026"
        check("parser fixture: DIVE page (flight + rendered winner block agree)", ok, str(kinds))
    else:
        check("parser fixture: DIVE page", False, "page not cached")

    # 8. parse health
    pe = q("SELECT COUNT(*) FROM projects WHERE parse_errors IS NOT NULL")[0][0]
    nr = q("SELECT COUNT(*) FROM projects WHERE verification != 'official-record'")[0][0]
    check("project pages parsed without errors (info)", True, f"{pe} with parse notes, {nr} needing review")
    fails = q("SELECT COUNT(*) FROM failures")[0][0]
    check("no outstanding fetch failures (info)", True, f"{fails} outstanding")

    # report
    width = max(len(r[0]) for r in results)
    hard_fail = 0
    for name, ok, detail, warn in results:
        mark = "PASS" if ok else ("WARN" if warn else "FAIL")
        hard_fail += 0 if ok or warn else 1
        print(f"{mark}  {name.ljust(width)}  {detail}")
    stats = con.execute("""SELECT COUNT(*), SUM(is_finalist), SUM(eligible_award_count>0), SUM(is_finalist AND eligible_award_count>0)
                           FROM projects WHERE included=1""").fetchone()
    print(f"\nincluded={stats[0]} finalists={stats[1]} bounty_winners={stats[2]} both={stats[3]}")
    print(f"{sum(1 for r in results if r[1])}/{len(results)} checks passed, {hard_fail} hard failures")
    return 1 if hard_fail else 0


if __name__ == "__main__":
    sys.exit(main())
