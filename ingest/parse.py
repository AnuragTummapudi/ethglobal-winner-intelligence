"""Parsers for public ETHGlobal pages.

ETHGlobal pages are Next.js App Router pages. Besides rendered HTML they embed
the React Server Component ("flight") payload via `self.__next_f.push(...)`.
We decode that payload and read the same structured props the page renders
(project, prizes, events). If the flight payload cannot be read we fall back
to the rendered HTML "Winner of" block so a DOM change degrades gracefully.
"""
from __future__ import annotations

import html as htmllib
import json
import re

_PUSH_RE = re.compile(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)</script>', re.S)


class ParseError(Exception):
    pass


def decode_flight(page_html: str) -> str:
    parts = _PUSH_RE.findall(page_html)
    if not parts:
        raise ParseError("no RSC flight payload found")
    return "".join(json.loads('"' + p + '"') for p in parts)


def _raw_decode_at(flight: str, marker: str) -> dict | None:
    i = flight.find(marker)
    if i < 0:
        return None
    start = flight.find("{", i)
    try:
        obj, _ = json.JSONDecoder().raw_decode(flight[start:])
        return obj
    except json.JSONDecodeError:
        return None


def resolve_text_ref(flight: str, ref: str | None) -> str | None:
    """Resolve a flight text reference like "$28" to its `28:T<hexlen>,<text>` row."""
    if not isinstance(ref, str):
        return ref
    if not re.fullmatch(r"\$[0-9a-f]+", ref):
        return ref
    return text_rows(flight).get(ref[1:])


_ROWS_CACHE: dict[int, dict[str, str]] = {}


def text_rows(flight: str) -> dict[str, str]:
    """Sequentially scan flight rows and return {row_id: text} for `T` (text) rows.

    Rows are `<hexid>:<json>\\n` or `<hexid>:T<hexbytelen>,<text>`; text rows are
    length-prefixed and NOT newline-terminated, so a regex can't find their
    boundaries reliably.
    """
    key = hash(flight)
    if key in _ROWS_CACHE:
        return _ROWS_CACHE[key]
    b = flight.encode("utf-8")
    out: dict[str, str] = {}
    i, n = 0, len(b)
    while i < n:
        while i < n and b[i:i + 1] in (b"\n", b"\r"):
            i += 1
        m = re.compile(rb"([0-9a-f]+):").match(b, i)
        if not m:
            nl = b.find(b"\n", i)  # unknown row shape; skip line
            if nl < 0:
                break
            i = nl + 1
            continue
        rid = m.group(1).decode()
        j = m.end()
        t = re.compile(rb"T([0-9a-f]+),").match(b, j)
        if t:
            ln = int(t.group(1), 16)
            out[rid] = b[t.end(): t.end() + ln].decode("utf-8", "replace")
            i = t.end() + ln
        else:
            nl = b.find(b"\n", j)
            i = n if nl < 0 else nl + 1
    _ROWS_CACHE.clear()
    _ROWS_CACHE[key] = out
    return out


# ---------------------------------------------------------------- listing

def parse_listing(page_html: str) -> dict:
    """Return {"events": [...], "projects": [...]} from a /showcase page."""
    flight = decode_flight(page_html)
    obj = _raw_decode_at(flight, '{"currentPage"')
    if obj is None:
        raise ParseError("showcase props not found")
    projects = []
    for p in obj.get("projects", []):
        orgs = []
        for pr in p.get("prizes") or []:
            org = (((pr or {}).get("prize") or {}).get("sponsor") or {}).get("organization") or {}
            if org.get("uuid"):
                orgs.append(org["uuid"])
        projects.append({
            "uuid": p["uuid"],
            "slug": p["slug"],
            "name": p.get("name"),
            "tagline": p.get("tagline"),
            "event_name": (p.get("event") or {}).get("name"),
            "prize_org_uuids": orgs,
        })
    events = []
    for e in obj.get("events", []):
        events.append({
            "id": e.get("id"),
            "slug": e["slug"],
            "name": e.get("name"),
            "type": e.get("type"),
            "medium": e.get("medium"),
            "status": e.get("status"),
            "start_time": e.get("startTime"),
            "end_time": e.get("endTime"),
            "city": ((e.get("city") or {}).get("name")),
            "country": (((e.get("city") or {}).get("country") or {}).get("name")),
        })
    return {"current_page": obj.get("currentPage"), "events": events, "projects": projects}


# ---------------------------------------------------------------- project

_PLACE_RE = re.compile(r"^(\d+)(?:st|nd|rd|th) place$", re.I)


def placement_from_item(item_name: str | None, prize_name: str | None, prize_type: str | None) -> tuple[str | None, int | None]:
    """Return (placement label, rank). Placement only when ETHGlobal states it."""
    if not item_name:
        return None, None
    m = _PLACE_RE.match(item_name.strip())
    if m:
        return item_name.strip(), int(m.group(1))
    if prize_name and item_name.strip() == prize_name.strip():
        return None, None  # track-style prize: winner, no rank published
    return item_name.strip(), None  # e.g. "Best build on real hardware", "Honorable mention"


def parse_project(page_html: str, url: str) -> dict:
    errors: list[str] = []
    data: dict = {"errors": errors}
    try:
        flight = decode_flight(page_html)
        obj = _raw_decode_at(flight, '{"project":{"uuid"')
        if not obj:
            raise ParseError("project props not found in flight")
        p = obj["project"]
        data.update({
            "uuid": p.get("uuid"),
            "slug": p.get("slug"),
            "name": p.get("name"),
            "tagline": p.get("tagline"),
            "description": resolve_text_ref(flight, p.get("description")),
            "how_its_made": resolve_text_ref(flight, p.get("howItsMade")),
            "source_code_url": p.get("sourceCodeUrl") or ((p.get("primaryRepository") or {}).get("url")),
            "demo_url": p.get("url"),
            "video_mux": ((p.get("video") or {}).get("muxUrl")),
            "youtube_id": ((p.get("video") or {}).get("youtubeId")),
            "event_slug": (p.get("event") or {}).get("slug"),
            "event_name": (p.get("event") or {}).get("name"),
            "auto_summary": ((p.get("meta") or {}).get("autoSummary")),
            "screenshot_count": len(p.get("screenshots") or []),
        })
        if p.get("description", "").startswith("$") and data["description"] is None:
            errors.append("description reference unresolved")
        if p.get("howItsMade", "") and str(p.get("howItsMade")).startswith("$") and data["how_its_made"] is None:
            errors.append("howItsMade reference unresolved")
        awards = []
        for pr in p.get("prizes") or []:
            prize = pr.get("prize") or {}
            sponsor = prize.get("sponsor") or {}
            org = sponsor.get("organization") or {}
            awards.append({
                "award_uuid": pr.get("uuid"),
                "item_name": (pr.get("name") or "").strip() or None,
                "prize_name": (prize.get("name") or "").strip() or None,
                "prize_type": prize.get("type"),
                "pool_prize": bool(pr.get("poolPrize")),
                "sponsor_name": sponsor.get("name"),
                "org_uuid": org.get("uuid"),
                "org_name": org.get("name"),
            })
        data["awards"] = awards
        data["source"] = "flight"
    except (ParseError, KeyError, TypeError) as e:
        errors.append(f"flight parse failed: {e}")
        data.update(parse_project_html_fallback(page_html))
        data["source"] = "html-fallback"
    # Rendered "Winner of" text, kept as human-readable evidence.
    data["winner_text_lines"] = winner_lines_from_html(page_html)
    return data


def _strip_tags(s: str) -> str:
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"\s+", " ", htmllib.unescape(s)).strip()


def winner_lines_from_html(page_html: str) -> list[dict]:
    i = page_html.find(">Winner of<")
    if i < 0:
        return []
    seg = page_html[i: i + 20000]
    end = seg.find("Project Description")
    if end > 0:
        seg = seg[:end]
    out = []
    for m in re.finditer(r'<img[^>]+src="https://cdn\.ethglobal\.com/organizations/([a-z0-9]+)/[^"]*"[^>]*alt="([^"]*)"[^>]*/?>\s*<div[^>]*>\s*<h4[^>]*>(.*?)</h4>', seg, re.S):
        out.append({"org_uuid": m.group(1), "alt": htmllib.unescape(m.group(2)), "text": _strip_tags(m.group(3))})
    return out


def parse_project_html_fallback(page_html: str) -> dict:
    out: dict = {}
    m = re.search(r"<h1[^>]*>(.*?)</h1>", page_html, re.S)
    out["name"] = _strip_tags(m.group(1)) if m else None
    m = re.search(r'href="/events/([a-z0-9-]+)"><div[^>]*>([^<]+)</div>', page_html)
    if m:
        out["event_slug"], out["event_name"] = m.group(1), htmllib.unescape(m.group(2))
    m = re.search(r'href="([^"]+)"[^>]*>Live Demo<', page_html)
    out["demo_url"] = htmllib.unescape(m.group(1)) if m else None
    m = re.search(r'href="([^"]+)"[^>]*>Source Code<', page_html)
    out["source_code_url"] = htmllib.unescape(m.group(1)) if m else None
    awards = []
    for w in winner_lines_from_html(page_html):
        parts = w["text"].split(" - ", 1)
        sponsor_name = parts[0].strip()
        rest = parts[1].strip() if len(parts) > 1 else ""
        pm = re.search(r"(\d+(?:st|nd|rd|th) place)$", rest)
        item = pm.group(1) if pm else rest
        prize_name = rest[: pm.start()].strip() if pm else rest
        awards.append({
            "award_uuid": None, "item_name": item, "prize_name": prize_name,
            "prize_type": "finalist" if "Finalist" in rest and w["org_uuid"] == "xdat5" else None,
            "pool_prize": False, "sponsor_name": sponsor_name, "org_uuid": w["org_uuid"], "org_name": w["alt"],
        })
    out["awards"] = awards
    for label, key in (("Project Description", "description"), ("How it&#x27;s Made", "how_its_made")):
        m = re.search(re.escape(label) + r"</h3>\s*<div[^>]*>(.*?)</div>", page_html, re.S)
        out[key] = _strip_tags(m.group(1)) if m else None
    return out


# ---------------------------------------------------------------- event prizes

def parse_event_prizes(page_html: str) -> list[dict]:
    """Sponsor blocks with prizes from /events/<slug>/prizes."""
    flight = decode_flight(page_html)
    for m in re.finditer(r'"sponsors":\[', flight):
        try:
            arr, _ = json.JSONDecoder().raw_decode(flight[m.end() - 1:])
        except json.JSONDecodeError:
            continue
        if arr and isinstance(arr[0], dict) and "prizes" in arr[0]:
            out = []
            for sp in arr:
                org = sp.get("organization") or {}
                prizes = []
                for p in sp.get("prizes") or []:
                    prizes.append({
                        "uuid": p.get("uuid"), "name": (p.get("name") or "").strip(), "emoji": p.get("emoji"),
                        "type": p.get("type"), "amount": p.get("amount"),
                        "token": ((p.get("token") or {}).get("symbol")),
                        "description": resolve_text_ref(flight, p.get("description")),
                        "qualifications": resolve_text_ref(flight, p.get("qualifications")),
                        "optin": p.get("optin"), "category": p.get("category"),
                        "items": [{"name": (i.get("name") or "").strip(), "rank": i.get("rank"), "amount": i.get("amount"), "quantity": i.get("quantity")} for i in p.get("items") or []],
                        "links": [{"name": l.get("name"), "url": l.get("url")} for l in p.get("links") or []],
                    })
                out.append({
                    "sponsor_name": sp.get("name"), "prize_amount": sp.get("prizeAmount"), "about": sp.get("about"),
                    "org_uuid": org.get("uuid"), "org_name": org.get("name"), "org_website": org.get("website"),
                    "org_twitter": org.get("twitter"), "prizes": prizes,
                })
            return out
    return []
