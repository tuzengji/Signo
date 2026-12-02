#!/usr/bin/env python3
"""Draw the pixel-cat avatars into public/art/avatars/cat-<key>.svg.

Each avatar is a 16x16 grid. Letters in GRID name a colour slot; every cat fills the slots with its
own palette, and PATCHES repaints single cells for markings. Run again after changing a cat:

    python3 scripts/build-avatars.py

The keys must match src/lib/profile/avatars.ts.
"""
import pathlib

OUT = pathlib.Path(__file__).resolve().parents[1] / "public/art/avatars"
INK = "#1f352b"

# o outline, f fur, s stripes, l muzzle, p pink (ears and nose), c cheeks, e eyes, w eye highlight
GRID = [
    "................",
    "..oo........oo..",
    ".ofpo......opfo.",
    ".ofppo....oppfo.",
    ".offfoooooofffo.",
    ".offfsfssfsfffo.",
    "offffffffffffffo",
    "offffffffffffffo",
    "offewffffffewffo",
    "offeeffffffeeffo",
    "ofcffllppllffcfo",
    ".offllolloollfo.",
    "..offlloollffo..",
    "...offffffffo...",
    "....oooooooo....",
    "................",
]

CATS = {
    "orange": dict(f="#f6a55c", s="#dd7f33", l="#fff4e3", p="#f59bb0", c="#fbc3a6", e=INK, w="#ffffff"),
    "black": dict(f="#4a4750", s="#4a4750", l="#6a6672", p="#f59bb0", c="#5c5863", e="#f6cf52", w="#fff6cf"),
    "white": dict(f="#fdfbf5", s="#fdfbf5", l="#ffffff", p="#f7aebf", c="#fbd3cf", e="#5aa7c7", w="#ffffff"),
    "grey": dict(f="#a9b4bf", s="#8794a1", l="#eef1f4", p="#f59bb0", c="#c9bfc6", e=INK, w="#ffffff"),
    "cow": dict(f="#fdfbf5", s="#fdfbf5", l="#ffffff", p="#f59bb0", c="#fbd3cf", e=INK, w="#ffffff", k="#3d3a42"),
    "siamese": dict(f="#f3e6d2", s="#f3e6d2", l="#8a6650", p="#e58aa0", c="#f3d2c2", e="#4f9fd0", w="#ffffff", k="#8a6650"),
}

# (column, row) cells repainted with the cat's "k" colour
PATCHES = {
    "cow": [(2, 2), (2, 3), (2, 4), (3, 4), (4, 4), (2, 5), (3, 5), (4, 5), (5, 5), (1, 6), (2, 6), (3, 6), (4, 6), (1, 7), (2, 7),
            (12, 12), (11, 13), (10, 13)],
    "siamese": [(2, 2), (2, 3), (2, 4), (3, 4), (13, 2), (13, 3), (13, 4), (12, 4)],
}


def cells(key):
    palette = CATS[key]
    rows = [list(row) for row in GRID]
    for x, y in PATCHES.get(key, []):
        assert rows[y][x] in "fsl", (key, x, y, rows[y][x])
        rows[y][x] = "k"
    for y, row in enumerate(rows):
        x = 0
        while x < 16:
            ch = row[x]
            start = x
            while x < 16 and row[x] == ch:
                x += 1
            if ch != ".":
                yield start, y, x - start, INK if ch == "o" else palette[ch]


def main():
    assert all(len(row) == 16 for row in GRID) and len(GRID) == 16
    OUT.mkdir(parents=True, exist_ok=True)
    for key in CATS:
        rects = "".join(f'<rect x="{x}" y="{y}" width="{w}" height="1" fill="{fill}"/>' for x, y, w, fill in cells(key))
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">{rects}</svg>\n'
        (OUT / f"cat-{key}.svg").write_text(svg)
        print(f"cat-{key}.svg", len(svg), "bytes")


if __name__ == "__main__":
    main()
