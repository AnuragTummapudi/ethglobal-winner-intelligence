"""Polite, cached HTTP fetcher (stdlib only).

- Single-threaded, rate limited (default 1 request / 1.2 s, with jitter).
- Exponential backoff on 429 / 5xx / network errors; honours Retry-After.
- Gzipped on-disk cache of every public page fetched (data/cache/), with
  ETag / Last-Modified conditional revalidation when a cached copy is stale.
- Never sends cookies or credentials; never touches login-gated URLs.
"""
from __future__ import annotations

import gzip
import hashlib
import json
import os
import random
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path

USER_AGENT = "ETHGlobalWinnerIntelligence/0.1 (local, non-commercial hackathon research; rate-limited)"
BASE = "https://ethglobal.com"


@dataclass
class Response:
    url: str
    status: int
    text: str
    from_cache: bool
    fetched_at: float
    cache_path: str
    sha256: str


class Fetcher:
    def __init__(self, cache_dir: Path, min_interval: float = 1.2, max_age: float = 6 * 3600, offline: bool = False):
        self.cache_dir = cache_dir
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.min_interval = min_interval
        self.max_age = max_age
        self.offline = offline
        self._last = 0.0
        self.network_requests = 0
        self.cache_hits = 0

    def _paths(self, url: str) -> tuple[Path, Path]:
        h = hashlib.sha256(url.encode()).hexdigest()[:24]
        return self.cache_dir / f"{h}.html.gz", self.cache_dir / f"{h}.meta.json"

    def _throttle(self) -> None:
        wait = self.min_interval - (time.time() - self._last)
        if wait > 0:
            time.sleep(wait + random.uniform(0, 0.3))
        self._last = time.time()

    def invalidate(self, path_or_url: str) -> None:
        """Drop a cached copy (e.g. a truncated body that failed to parse)."""
        url = path_or_url if path_or_url.startswith("http") else BASE + path_or_url
        for p in self._paths(url):
            p.unlink(missing_ok=True)

    def get(self, path_or_url: str, max_age: float | None = None) -> Response:
        url = path_or_url if path_or_url.startswith("http") else BASE + path_or_url
        body_path, meta_path = self._paths(url)
        max_age = self.max_age if max_age is None else max_age
        meta = {}
        if meta_path.exists() and body_path.exists():
            meta = json.loads(meta_path.read_text())
            fresh = (time.time() - meta.get("fetched_at", 0)) < max_age
            if fresh or self.offline:
                self.cache_hits += 1
                text = gzip.decompress(body_path.read_bytes()).decode("utf-8", "replace")
                return Response(url, meta.get("status", 200), text, True, meta["fetched_at"], str(body_path), meta.get("sha256", ""))
        if self.offline:
            raise RuntimeError(f"offline mode and no cache for {url}")

        headers = {"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml", "Accept-Encoding": "gzip"}
        if meta.get("etag"):
            headers["If-None-Match"] = meta["etag"]
        if meta.get("last_modified"):
            headers["If-Modified-Since"] = meta["last_modified"]

        delay = 5.0
        last_err: Exception | None = None
        for attempt in range(6):
            self._throttle()
            self.network_requests += 1
            req = urllib.request.Request(url, headers=headers)
            try:
                with urllib.request.urlopen(req, timeout=45) as r:
                    raw = r.read()
                    if r.headers.get("Content-Encoding") == "gzip":
                        raw = gzip.decompress(raw)
                    status = r.status
                    etag = r.headers.get("ETag")
                    lm = r.headers.get("Last-Modified")
                text = raw.decode("utf-8", "replace")
                sha = hashlib.sha256(raw).hexdigest()
                body_path.write_bytes(gzip.compress(raw))
                now = time.time()
                meta_path.write_text(json.dumps({"url": url, "status": status, "fetched_at": now, "etag": etag, "last_modified": lm, "sha256": sha}))
                return Response(url, status, text, False, now, str(body_path), sha)
            except urllib.error.HTTPError as e:
                if e.code == 304 and body_path.exists():
                    meta["fetched_at"] = time.time()
                    meta_path.write_text(json.dumps(meta))
                    text = gzip.decompress(body_path.read_bytes()).decode("utf-8", "replace")
                    return Response(url, 200, text, True, meta["fetched_at"], str(body_path), meta.get("sha256", ""))
                if e.code == 404:
                    return Response(url, 404, "", False, time.time(), "", "")
                if e.code in (429, 500, 502, 503, 504):
                    ra = e.headers.get("Retry-After") if e.headers else None
                    sleep_for = float(ra) if ra and ra.isdigit() else delay
                    print(f"  ! HTTP {e.code} on {url}; backing off {sleep_for:.0f}s", flush=True)
                    time.sleep(sleep_for)
                    delay = min(delay * 2, 300)
                    last_err = e
                    continue
                raise
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                print(f"  ! network error on {url}: {e}; retry in {delay:.0f}s", flush=True)
                time.sleep(delay)
                delay = min(delay * 2, 300)
                last_err = e
        raise RuntimeError(f"giving up on {url}: {last_err}")
