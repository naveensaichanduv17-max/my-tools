#!/usr/bin/env python3
"""Rebuild the published site from src/.

    python3 build.py

Writes index.html and the four tool folders at the repository root, which is
what GitHub Pages serves. Never edit those output files by hand: edit src/
and run this script. Uses only the Python standard library.
"""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

TOOLS = {
    # folder: (home-screen name, theme colour)
    "panchangam": ("Panchangam", "#b0122a"),
    "birth-sky": ("Birth Sky", "#0b1024"),
    "life-in-weeks": ("Life in Weeks", "#e6e5e0"),
    "time-capsule": ("Time Capsule", "#0b3034"),
}


def read(p):
    return Path(p).read_text(encoding="utf-8")


def home_screen_meta(html, name, colour):
    """Add the icon and app-name tags that make 'Add to Home Screen' look like an app."""
    tags = (f'<link rel="apple-touch-icon" href="icon.png"><link rel="icon" href="icon.png">'
            f'<meta name="apple-mobile-web-app-title" content="{name}">'
            f'<meta name="apple-mobile-web-app-capable" content="yes">'
            f'<meta name="theme-color" content="{colour}">')
    marker = '<meta name="viewport"'
    assert html.count(marker) >= 1, "page needs a viewport meta tag"
    return html.replace(marker, tags + "\n" + marker, 1)


def build_panchangam():
    astro = read(SRC / "astro/astro.js")
    panch = read(SRC / "panchangam/panchang.js")
    engine = ("window.ASTRO = (() => {\n" + astro +
              "\nreturn {rev, sd, cd, sunLon, moonLon, planetLon, sunEq, ayanamsa, jdOf, msOf, sunEvent};\n})();\n" + panch)
    assert "</script" not in engine
    page = read(SRC / "panchangam/page.html")
    assert page.count("/*__ENGINE__*/") == 1
    return page.replace("/*__ENGINE__*/", engine)


def build_birth_sky():
    data = json.loads(read(SRC / "birth-sky/skydata.json"))
    js = json.dumps(data, separators=(",", ":")).replace("</", "<\\/")
    page = read(SRC / "birth-sky/template.html")
    assert page.count('"__SKYDATA__"') == 1
    return page.replace('"__SKYDATA__"', js)


def main():
    pages = {
        "panchangam": build_panchangam(),
        "birth-sky": build_birth_sky(),
        "life-in-weeks": read(SRC / "life-in-weeks/page.html"),
        "time-capsule": read(SRC / "time-capsule/page.html"),
    }
    for folder, html in pages.items():
        name, colour = TOOLS[folder]
        out = ROOT / folder
        out.mkdir(exist_ok=True)
        (out / "index.html").write_text(home_screen_meta(html, name, colour), encoding="utf-8")
        shutil.copyfile(SRC / folder / "icon.png", out / "icon.png")
        print(f"built {folder}/index.html")
    shutil.copyfile(SRC / "home.html", ROOT / "index.html")
    print("built index.html")


if __name__ == "__main__":
    main()
