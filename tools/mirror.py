#!/usr/bin/env python3
"""Mirror the static shell of play.bymrevamped.com into assets/mirror.

Run from anywhere:  python3 tools/mirror.py [--force]

It walks the Vite output (index.html -> /static/*.js|css -> fonts, ui skins, art) starting
from the entry bundle and saves everything under assets/mirror, so the APK can serve the
game UI without a connection. Server-backed endpoints (api.bymrevamped.com) are never
touched.
"""
import concurrent.futures as cf
import os, re, sys, urllib.request, urllib.error

BASE = "https://play.bymrevamped.com"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "assets", "mirror"))
FORCE = "--force" in sys.argv
UA = ("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/130 Mobile Safari/537.36")

seen, files = set(), {}

RE_ABS = re.compile(r'["\'`(](\/[A-Za-z0-9_@.\-/]{2,120}?\.(?:js|css|woff2?|ttf|webp|png|jpe?g|svg|mp3|ogg|json|webmanifest|vert|frag))["\'`)?]')
RE_REL = re.compile(r'["\'`]\.\/([A-Za-z0-9_@.\-/]{2,120}?\.(?:js|css))["\'`]')
RE_STATIC = re.compile(r'static\/[A-Za-z0-9_@.\-/]{2,120}?\.(?:js|css)')
RE_CSSURL = re.compile(r'url\((\/[^)"\']{2,120})\)')


def get(path, timeout=45):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), (r.headers.get("content-type") or "")


def is_text(ct, path):
    return path.endswith((".js", ".css", ".html", ".json", ".svg", ".txt")) \
        or ct.startswith("text/") or "javascript" in ct or "json" in ct


def discover(path, body, ct):
    if not is_text(ct, path):
        return set()
    text = body.decode("utf-8", "ignore")
    out = set()
    for rx in (RE_ABS, RE_CSSURL):
        for m in rx.finditer(text):
            p = m.group(1)
            if p.startswith("/") and not p.startswith("//"):
                out.add(p)
    out.update("/" + m.group(0) for m in RE_STATIC.finditer(text))
    out.update("/static/" + m.group(1) for m in RE_REL.finditer(text))
    return {p for p in out if " " not in p}


def target(path):
    rel = "index.html" if path in ("/", "/index.html") else path.lstrip("/")
    return os.path.join(OUT, rel)


def work(path):
    dst = target(path)
    if not FORCE and os.path.isfile(dst) and os.path.getsize(dst) > 0:
        return path, None, "cached"
    try:
        body, ct = get(path)
    except urllib.error.HTTPError as e:
        return path, None, ("404" if e.code == 404 else f"http {e.code}")
    except Exception as e:
        return path, None, repr(e)
    if ct.startswith("text/html") and not path.endswith((".html", "/")):
        return path, None, "html fallback, skipped"
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, "wb") as f:
        f.write(body)
    return path, (body, ct), None


def main():
    seeds = ["/", "/static/index-DnpPUOOE.js", "/static/index-CC0-Siff.css"]
    queue = list(seeds)
    rounds = 0
    while queue and rounds < 14:
        rounds += 1
        batch = [p for p in dict.fromkeys(queue) if p not in seen]
        queue = []
        if not batch:
            break
        print(f"round {rounds}: {len(batch)} urls", flush=True)
        with cf.ThreadPoolExecutor(max_workers=8) as ex:
            for path, payload, err in ex.map(work, batch):
                seen.add(path)
                if err == "cached":
                    files[path] = os.path.getsize(target(path))
                    if path.endswith((".js", ".css")) or path == "/":
                        with open(target(path), "rb") as f:
                            queue.extend(discover(path, f.read(), "text/plain"))
                    continue
                if err:
                    if err not in ("404", "html fallback, skipped"):
                        print("  ERR", path, err)
                    continue
                body, ct = payload
                files[path] = len(body)
                if path.endswith((".js", ".css")) or path == "/" or "html" in ct:
                    queue.extend(discover(path, body, ct))

    total = sum(files.values())
    print(f"\n{len(files)} files, {total / 1e6:.2f} MB -> {OUT}")


if __name__ == "__main__":
    main()
