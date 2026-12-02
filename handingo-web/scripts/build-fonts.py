#!/usr/bin/env python3
"""Subset the display fonts for Handingo into src/app/fonts/.

Headings use Noto Serif SC SemiBold (SIL OFL 1.1). The app shows dictionary words nobody can list by
hand, so the font is cut into three slices by where a character comes from, and the browser fetches a
slice only when a heading on the page needs it (unicode-range):

  song-ui       characters in the interface text and in unit and lesson titles
  song-content  the rest of the lesson content (prompts, choices, explanations, scenes)
  song-dict     the rest of the sign dictionary

The Latin wordmark and numerals use Cormorant Garamond Medium Italic (SIL OFL 1.1).
Body text uses the system sans-serif, so nothing is downloaded for it.

    python3 scripts/build-fonts.py <folder with NotoSerifSC[wght].ttf and CormorantGaramond-Italic[wght].ttf>

Run it again after changing interface text or lesson content; it prints the @font-face rules to paste
into src/app/globals.css when the ranges change.
"""
import pathlib
import sqlite3
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "src/app/fonts"
SOURCES = pathlib.Path(sys.argv[1])


def cjk(text):
    return {c for c in text if "⺀" <= c <= "鿿" or "＀" <= c <= "￯" or c in "“”‘’…—·"}


def collect():
    ui, content, words = set(), set(), set()
    for path in (ROOT / "src").rglob("*"):
        if path.suffix in (".ts", ".tsx") and "generated" not in path.parts:
            ui |= cjk(path.read_text(encoding="utf-8"))
    for path in [*(ROOT / "src").rglob("*.json"), *(ROOT / "prisma/seed-data").glob("*")]:
        content |= cjk(path.read_text(encoding="utf-8"))
    app = ROOT / "dev.db"
    if app.is_file():
        db = sqlite3.connect(f"file:{app}?mode=ro", uri=True)
        for table, columns in (("Unit", "title"), ("Lesson", "title")):
            for row in db.execute(f'select {columns} from "{table}"'):
                ui |= cjk(row[0] or "")
        for row in db.execute('select description from "Unit" union all select title || description from "Badge" '
                              'union all select coalesce(promptText, \'\') || choicesJson || coalesce(explanation, \'\') || coalesce(contextText, \'\') from "Question"'):
            content |= cjk(row[0] or "")
    signs = ROOT / "data/sign-database/sign_themed.db"
    if signs.is_file():
        db = sqlite3.connect(f"file:{signs}?mode=ro", uri=True)
        for query in ("select text from meanings", "select coalesce(source_entry, '') from signs", "select title from source_entries"):
            for row in db.execute(query):
                words |= cjk(row[0] or "")
    content -= ui
    words -= ui | content
    return {"ui": ui, "content": content, "dict": words}


def ranges(characters):
    codes = sorted(map(ord, characters))
    out, start, last = [], codes[0], codes[0]
    for code in codes[1:]:
        if code != last + 1:
            out.append((start, last))
            start = code
        last = code
    out.append((start, last))
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)


def cut(font, characters, name, features=("kern", "palt", "liga")):
    options = subset.Options(flavor="woff2", layout_features=list(features), notdef_outline=True, name_IDs=[1, 2], drop_tables=["DSIG", "STAT"])
    subsetter = subset.Subsetter(options)
    subsetter.populate(text="".join(sorted(characters)))
    subsetter.subset(font)
    path = OUT / name
    font.flavor = "woff2"
    font.save(path)
    return path.stat().st_size


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    slices = collect()
    rules = []
    for key, characters in slices.items():
        font = instancer.instantiateVariableFont(TTFont(SOURCES / "NotoSerifSC[wght].ttf"), {"wght": 600})
        size = cut(font, characters, f"song-{key}.woff2")
        print(f"song-{key}.woff2  {len(characters)} characters  {size // 1024} KB")
        rules.append(f'@font-face {{ font-family: HandingoSong; font-weight: 600; font-display: swap; src: url("./song-{key}.woff2") format("woff2"); unicode-range: {ranges(characters)}; }}')
    latin = instancer.instantiateVariableFont(TTFont(SOURCES / "CormorantGaramond-Italic[wght].ttf"), {"wght": 500})
    # lining figures (lnum) so numbers stand as tall as the Chinese text beside them
    size = cut(latin, set(map(chr, range(0x20, 0x7f))) | set("·×→←↑↓—–’“”…"), "latin.woff2", ("kern", "liga", "lnum", "pnum", "tnum"))
    print(f"latin.woff2  {size // 1024} KB")
    (OUT / "ranges.css").write_text("\n".join(rules) + "\n", encoding="utf-8")
    print("wrote", OUT / "ranges.css")


if __name__ == "__main__":
    main()
