#!/usr/bin/env python3
"""Draw the seven pixel-art forest animals (the level mascots), the badge icons, the path scenery and the logo.

    python3 scripts/build-mascots.py            # writes public/art/{mascots,badges,scenery}/*.svg and public/art/logo.svg;
                                                # with Pillow installed also src/app/icon.png, src/app/apple-icon.png
                                                # and public/art/app-192.png, app-512.png (home-screen icons)
    python3 scripts/build-mascots.py sheet.png  # also renders a contact sheet to look at (needs Pillow)

Each animal is a 32x32 pixel figure, drawn the same way as the avatars (scripts/build-avatars.py):
a few shapes per body part, markings painted on, then a one-pixel outline and a shaded lower rim.
Unlike an avatar a mascot has several parts (tail, body, head, the thing it carries). Each part is a
layer with its own outline, stacked back to front, so the head stands off the body and so on.

A badge icon or a piece of scenery (tree, mushroom ...) is a 16x16 picture typed out below as a grid of
letters, one letter per colour.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "public/art/mascots"
N = 32

INK = "#3a2c33"
EYE = "#2e2430"
MOUTH = "#6b4a4f"
WHITE = "#ffffff"
PINK = "#ffb3c1"
NOSE = "#ff8fa3"
BLUSH = "#ff9aa8"
CREAM = "#fff3dc"
LEAF = "#5fc27e"
LEAF_DARK = "#3f9e62"


def rgb(colour):
    return tuple(int(colour[i:i + 2], 16) for i in (1, 3, 5))


def mix(a, b, t):
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(rgb(a), rgb(b)))


# ---- shapes: sets of (x, y) pixels ----

def ell(cx, cy, rx, ry, p=2.0):
    return {(x, y) for y in range(N) for x in range(N)
            if abs((x + .5 - cx) / rx) ** p + abs((y + .5 - cy) / ry) ** p <= 1}


def poly(*points):
    def inside(px, py):
        hit = False
        for (x1, y1), (x2, y2) in zip(points, points[1:] + points[:1]):
            if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:
                hit = not hit
        return hit
    return {(x, y) for y in range(N) for x in range(N) if inside(x + .5, y + .5)}


def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def dots(*points):
    return set(points)


def mir(mask):
    return {(N - 1 - x, y) for x, y in mask}


def sym(mask):
    return mask | mir(mask)


class Layer:
    def __init__(self, line=INK, rim=.2, dx=0, dy=0):
        self.body = {}
        self.over = {}
        self.line = line
        self.rim = rim
        self.dx, self.dy = dx, dy

    def fill(self, mask, colour):
        for x, y in mask:
            if 1 <= x <= N - 2 and 1 <= y <= N - 2:
                self.body[(x, y)] = colour
        return self

    def paint(self, mask, colour):
        """Colour the part of the mask that is already inside this layer's shape."""
        for point in mask:
            if point in self.body:
                self.body[point] = colour
        return self

    def put(self, mask, colour):
        """Drawn on top as it is: no outline, no shading (eyes, noses, small details)."""
        for point in mask:
            self.over[point] = colour
        return self

    def pixels(self):
        shape = set(self.body)
        out = {}
        for (x, y), colour in self.body.items():
            out[(x, y)] = mix(colour, self.line, self.rim) if self.line and (x, y + 1) not in shape else colour
        if self.line:
            for x, y in shape:
                for near in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if near not in shape and 0 <= near[0] < N and 0 <= near[1] < N:
                        out[near] = self.line
        out.update(self.over)
        return {(x + self.dx, y + self.dy): colour for (x, y), colour in out.items()
                if 0 <= x + self.dx < N and 0 <= y + self.dy < N}


class Figure:
    def __init__(self, line=INK):
        self.line = line
        self.layers = []

    def layer(self, line="same", rim=.2, dx=0, dy=0):
        made = Layer(self.line if line == "same" else line, rim, dx, dy)
        self.layers.append(made)
        return made

    def pixels(self):
        out = {}
        for layer in self.layers:
            out.update(layer.pixels())
        return out


def eyes(a, x=10, y=13, w=3, h=3, shine=WHITE, colour=EYE):
    """Two glossy eyes, mirrored about the middle."""
    for x0 in (x, N - x - w):
        for r in range(h):
            for c in range(w):
                a.put({(x0 + c, y + r)}, mix(colour, WHITE, .22) if (c, r) == (w - 1, h - 1) else colour)
        a.put({(x0, y)}, shine)


def smile(a, y=17, colour=MOUTH, nose=NOSE, wide=False):
    if nose:
        a.put({(15, y - 1), (16, y - 1)}, nose)
    if wide:
        a.put({(13, y), (18, y), (14, y + 1), (15, y + 1), (16, y + 1), (17, y + 1)}, colour)
    else:
        a.put({(13, y), (15, y), (16, y), (18, y), (14, y + 1), (17, y + 1)}, colour)


def blush(a, x=7, y=17, colour=BLUSH):
    a.put(sym({(x, y), (x + 1, y)}), colour)


def ground(f, cx=16, w=9):
    """A soft shadow under the feet."""
    f.layer(line=None, rim=0).fill(ell(cx, 30.2, w, 1.3), "#e9e2d2")


# ---- the seven animals ----

def squirrel():
    fur, deep, light = "#e8934a", "#c9702d", "#f8c07f"
    f = Figure("#5a3320")
    ground(f, 16, 12)
    tail = f.layer()
    tail.fill(ell(25, 19.5, 5.4, 9) | ell(23.6, 8.4, 5.4, 4.8) | ell(27.4, 12, 3.2, 4), deep)
    tail.paint(ell(25.6, 19, 2.8, 6.6) | ell(24.4, 8.8, 3, 2.4) | ell(27, 13, 1.6, 3), light)
    body = f.layer(dx=-3)
    body.fill(ell(16, 24.8, 6, 5) | sym(ell(12.8, 29.2, 2.6, 1.5)), fur)
    body.paint(ell(16, 25.4, 4, 4), CREAM)
    head = f.layer(dx=-3)
    head.fill(sym(poly((7.5, 8.5), (8.6, 2.6), (10.4, 2.2), (13.5, 6.5))), fur)
    head.fill(sym(rect(8, 1, 9, 2)), deep)
    head.paint(sym(poly((9.2, 7.5), (9.6, 4.6), (11.6, 6.8))), PINK)
    head.fill(ell(16, 12.6, 9.4, 7.8, 2.3), fur)
    head.paint(ell(16, 16.6, 6, 4) | sym(ell(9.6, 16.4, 2.8, 2.4)), CREAM)
    eyes(head, 10, 12)
    smile(head, 17)
    blush(head, 7, 16)
    nut = f.layer(dx=-3)
    nut.fill(ell(16, 25, 2.9, 3), "#f4c877")
    nut.fill(rect(13, 21, 18, 22), "#8a5a34")
    nut.put({(15, 20), (16, 20), (16, 19)}, "#5a3320")
    nut.put({(14, 21), (16, 21), (18, 21), (15, 22), (17, 22)}, "#6f4526")
    nut.put({(14, 24), (14, 25)}, "#fde7b5")
    paws = f.layer(dx=-3)
    paws.fill(sym(ell(12.2, 24.6, 1.7, 1.5)), fur)
    return f


def fox():
    fur, deep, dark = "#f5893b", "#d96a22", "#4a342e"
    f = Figure("#5a2f1c")
    ground(f, 17, 10)
    tail = f.layer()
    tail.fill(ell(25, 23, 4.8, 6.2) | ell(26.5, 17.5, 3.2, 3.6), fur)
    tail.paint(ell(26.6, 16.6, 3.2, 3.1), WHITE)
    body = f.layer()
    body.fill(ell(16, 24.8, 6, 5) | sym(ell(12.8, 29.2, 2.6, 1.5)), fur)
    body.paint(ell(16, 26, 3.4, 3.6), CREAM)
    body.paint(sym(ell(12.8, 29.2, 2.6, 1.5)), dark)
    cape = f.layer("#2f7a4a")
    cape.fill(poly((9.5, 20.2), (22.5, 20.2), (24.5, 23.5), (21, 22.6), (19, 25), (16, 22.8), (13, 25), (11, 22.6), (7.5, 23.5)), LEAF)
    cape.put({(16, 21), (16, 22), (12, 22), (20, 22)}, LEAF_DARK)
    head = f.layer()
    head.fill(sym(poly((6.5, 9.5), (6.8, 0.8), (8, 0.8), (13.8, 6))), fur)
    head.paint(sym(poly((8.2, 7.8), (8.2, 3.6), (11.6, 6.6))), CREAM)
    head.paint(sym(rect(6, 1, 8, 2)), dark)
    head.fill(ell(16, 12.8, 10, 7.6, 2.2), fur)
    head.paint(sym(poly((4, 13), (13.5, 15.2), (16, 14.6), (16, 22), (4, 22))), WHITE)
    eyes(head, 10, 11)
    head.put({(15, 15), (16, 15)}, dark)
    head.put({(13, 16), (15, 16), (16, 16), (18, 16), (14, 17), (17, 17)}, MOUTH)
    blush(head, 7, 15)
    return f


def owl():
    fur, deep, light = "#b9865a", "#96673f", "#f6e3c4"
    f = Figure("#4f3423")
    ground(f, 16, 9)
    feet = f.layer()
    feet.fill(sym(rect(11, 28, 14, 29)), "#f4a640")
    body = f.layer()
    body.fill(sym(poly((6.5, 9), (7.2, 3.2), (12.5, 6.5))), fur)
    body.fill(ell(16, 16.6, 10.2, 11.6, 2.5), fur)
    body.paint(ell(16, 22.4, 6.6, 5.6), light)
    for x, y in ((13, 20), (18, 20), (15, 22), (16, 22), (11, 22), (20, 22), (13, 24), (18, 24), (15, 26), (16, 26)):
        body.paint({(x, y)}, "#d9b98c")
    body.paint(sym(ell(11, 12, 5, 4.9)), light)
    wings = f.layer()
    wings.fill(sym(ell(6.2, 20, 2.6, 5.4)), deep)
    face = f.layer(line=None, rim=0)
    eyes(face, 10, 11)
    face.put({(15, 15), (16, 15), (15, 16), (16, 16)}, "#f4a640")
    face.put({(15, 17), (16, 17)}, "#d98a2b")
    blush(face, 7, 16)
    # round glasses
    rim = "#3f6fb5"
    for cx in (11.5, 20.5):
        ring = ell(cx, 12.5, 4.6, 4.6) - ell(cx, 12.5, 3.6, 3.6)
        face.put(ring, rim)
    face.put({(15, 12), (16, 12)}, rim)
    eyes(face, 10, 11)
    return f


def badger():
    fur, dark = "#9aa0aa", "#3d3a44"
    f = Figure("#34313a")
    ground(f, 16, 10)
    pack = f.layer("#2f6d45")
    pack.fill(ell(16, 22.6, 9.4, 4.6, 3), "#57b174")
    body = f.layer()
    body.fill(ell(16, 24.8, 6.2, 5) | sym(ell(12.6, 29.2, 2.8, 1.5)), fur)
    body.paint(sym(ell(12.6, 29.2, 2.8, 1.5)), dark)
    body.paint(ell(16, 26.2, 3.2, 3.2), "#d5d8de")
    straps = f.layer(line=None, rim=0)
    straps.put(sym(rect(11, 20, 12, 27)), "#57b174")
    straps.put(sym({(11, 27), (12, 27)}), "#3f9e62")
    straps.put(sym({(11, 23), (12, 23)}), "#f4c64e")
    head = f.layer()
    head.fill(sym(ell(8, 6.6, 2.8, 2.6)), dark)
    head.paint(sym(ell(8, 7, 1.2, 1.1)), "#6a6672")
    head.fill(ell(16, 12.8, 10, 7.8, 2.3), WHITE)
    head.paint(sym(poly((8.6, 4), (13.2, 4), (12.6, 12), (13.6, 17.5), (8.8, 17.5), (7.8, 12))), dark)
    head.paint(sym(ell(5, 15.5, 3, 4)), "#eceef1")
    eyes(head, 10, 12, colour="#17151b")
    head.put({(15, 15), (16, 15), (14, 15), (17, 15), (15, 16), (16, 16)}, dark)
    head.put({(14, 15)}, "#6a6672")
    head.put({(13, 17), (18, 17), (14, 18), (15, 18), (16, 18), (17, 18)}, MOUTH)
    blush(head, 5, 16)
    return f


def deer():
    fur, deep, light, horn = "#dda468", "#b97e45", "#fff3dc", "#8a5c3a"
    f = Figure("#5c3b25")
    ground(f, 16, 9)
    horns = f.layer("#5c3b25", rim=0)
    horns.fill(sym(rect(10, 2, 11, 6) | rect(7, 3, 9, 4) | rect(7, 1, 8, 2) | rect(12, 1, 13, 2) | rect(11, 1, 11, 1)), horn)
    body = f.layer()
    body.fill(ell(16, 24.6, 5.8, 5.2) | sym(ell(13, 29.2, 2.3, 1.5)), fur)
    body.paint(ell(16, 26, 3.2, 3.6), light)
    body.paint(sym(ell(13, 29.4, 2.3, 1.2)), "#6b4630")
    body.paint({(11, 22), (20, 23), (12, 25), (21, 21)}, WHITE)
    head = f.layer()
    head.fill(sym(poly((1.6, 6.6), (4.4, 5.6), (9.6, 9), (8.6, 12.4), (4.6, 11))), fur)
    head.paint(sym(poly((3.6, 7.6), (7.6, 9.6), (7.2, 10.8), (5, 10))), PINK)
    head.fill(ell(16, 12.8, 8.8, 7.8, 2.3), fur)
    head.paint(ell(16, 17.2, 5.2, 3.6), light)
    head.paint({(13, 6), (18, 7), (15, 8), (20, 9), (11, 8)}, WHITE)
    eyes(head, 10, 12)
    head.put({(15, 15), (16, 15), (14, 15), (17, 15), (15, 16), (16, 16)}, "#5c3b25")
    head.put({(14, 15)}, "#9c7355")
    head.put({(13, 17), (18, 17), (14, 18), (15, 18), (16, 18), (17, 18)}, MOUTH)
    blush(head, 7, 16)
    return f


def ant():
    shell, deep, light, ink = "#cf5b43", "#a94330", "#ee8f73", "#57271f"
    f = Figure(ink)
    ground(f, 16, 10)
    legs = f.layer(line=None, rim=0)
    legs.put(sym({(11, 23), (10, 23), (9, 24), (8, 25), (8, 26), (11, 25), (10, 26), (9, 27), (8, 28), (8, 29), (7, 29),
                  (12, 28), (11, 29), (10, 29)}), ink)
    legs.put({(20, 23), (21, 22), (22, 21), (23, 20), (24, 19), (25, 19)}, ink)
    stem = f.layer(line=None, rim=0)
    stem.put({(25, 11), (25, 12), (25, 13), (25, 14), (25, 15), (25, 16), (25, 17), (25, 18)}, LEAF_DARK)
    belly = f.layer()
    belly.fill(ell(16, 26.4, 5, 3.4), shell)
    belly.paint(rect(10, 25, 21, 25) | rect(11, 27, 20, 27), deep)
    chest = f.layer()
    chest.fill(ell(16, 22.4, 3.4, 2.4), shell)
    chest.paint(ell(16, 22.6, 2, 1.2), light)
    head = f.layer()
    head.fill(ell(16, 14.4, 8.4, 7, 2.3), shell)
    head.paint(ell(16, 17.4, 5, 3), light)
    eyes(head, 10, 13)
    head.put({(14, 18), (17, 18), (15, 19), (16, 19)}, MOUTH)
    blush(head, 7, 17)
    leaf = f.layer("#2f7a4a")
    leaf.fill(poly((20.5, 9), (21.5, 4.5), (25.5, 1.2), (30.6, 1.2), (30.6, 5.5), (28.5, 9.5), (24, 11.6)), LEAF)
    leaf.put({(23, 9), (24, 8), (25, 7), (26, 6), (27, 5), (28, 4), (29, 3)}, LEAF_DARK)
    leaf.put({(23, 6), (24, 5), (26, 9), (27, 8), (28, 6)}, "#8fdba6")
    antennae = f.layer(line=None, rim=0)
    antennae.put(sym({(12, 7), (11, 6), (10, 5), (9, 4), (8, 3), (7, 3), (6, 4)}), ink)
    return f


def firefly():
    shell, red, glow = "#4b4560", "#ee5d57", "#ffd84a"
    f = Figure("#2e2a3d")
    halo = f.layer(line=None, rim=0)
    halo.fill(ell(16, 25.5, 10.5, 5.6), "#fff3b8")
    halo.fill(ell(16, 25.5, 8.4, 4.4), "#ffe98a")
    for x, y in ((4, 9), (27, 6), (28, 17), (3, 20)):
        halo.put({(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)}, "#ffe98a")
        halo.put({(x, y)}, glow)
    wings = f.layer("#7fa9d6")
    wings.fill(sym(ell(7.4, 20.2, 4.4, 5.6)), "#e3f2ff")
    wings.put(sym({(6, 18), (7, 19), (8, 21), (6, 22)}), "#bcdcf7")
    body = f.layer()
    body.fill(ell(16, 24.4, 5.2, 5), glow)
    body.paint(rect(10, 19, 21, 21), red)
    body.paint(ell(16, 26, 3, 2.4), "#fff2a6")
    body.put({(12, 24), (13, 24), (18, 24), (19, 24), (12, 27), (19, 27)}, "#f0b62a")
    head = f.layer()
    head.fill(ell(16, 12.6, 8.8, 7.6, 2.3), shell)
    head.paint(ell(16, 16, 5.4, 3.4), "#6a6384")
    antennae = f.layer(line=None, rim=0)
    antennae.put(sym({(11, 5), (10, 4), (9, 3), (8, 3)}), "#2e2a3d")
    antennae.put(sym({(7, 2), (7, 3)}), glow)
    eyes(head, 10, 11, colour="#15131d")
    head.put(sym({(10, 11), (11, 11), (12, 11), (10, 12), (11, 12), (12, 12), (10, 13), (11, 13), (12, 13)}), WHITE)
    eyes(head, 10, 11, colour="#15131d")
    head.put({(14, 16), (17, 16), (15, 17), (16, 17)}, "#f3d6dc")
    blush(head, 7, 15, "#ff8fa8")
    return f


MASCOTS = [("ant", ant), ("firefly", firefly), ("squirrel", squirrel), ("fox", fox), ("owl", owl), ("badger", badger), ("deer", deer)]


# ---- badge icons: 16x16, one letter per colour ----

INKS = {
    "o": INK, "W": WHITE, "w": "#fff3b8",
    "G": LEAF, "g": LEAF_DARK, "L": "#a5e3b7",
    "Y": "#ffd84a", "y": "#f0a92a",
    "R": "#ff7b4a", "r": "#e8472f",
    "B": "#c98a4b", "b": "#8a5530", "t": "#eab877",
    "D": "#2f7a4a", "P": "#ff9ab0", "S": "#c3c6cd", "s": "#989ca6", "M": "#f06a5a", "m": "#c94a40", "c": "#fff3dc",
}

BADGES = {
    # 第一片叶子
    "first-clear": """
................
..........oooo..
.......oooGGLo..
......oGGGGgLo..
.....oGGGGgGGo..
....oGGGGgGGGo..
...oGGGLgGGGGo..
...oGGGgGGGGo...
..oGGGgGGLGGo...
..oGGgGGGGGo....
..oGgGGGGGo.....
..ogGGGGoo......
..ogGooo........
.oboo...........
.oo.............
................""",
    # 三叶齐光
    "first-perfect": """
................
.W.....oo.......
......oWYo......
......oWYo......
.....oWWYYo.....
...ooWWYYYYoo...
.ooWWWYYYYYYyoo.
oWWWYYYYYYYYYyyo
.ooYYYYYYYYyyoo.
...ooYYYYyyoo...
.....oYYyyo.....
......oYyo...W..
......oYyo..WWW.
.......oo....W..
................
................""",
    # 三日不辍
    "streak-3": """
................
.......o........
......oRo.......
......oRRo......
.....oRRRo..o...
....oRRRRRooRo..
....oRRyRRRRRo..
...oRRyyRRRRRRo.
...oRyyyyRRyRRo.
...oRyYYyyyyyRo.
...oRyYYYYYYyRo.
...oRyYYWWYYyRo.
....oRyYWWYyRo..
.....oRyyyyRo...
......oooooo....
................""",
    # 百叶入怀
    "xp-100": """
................
.......oo.......
......oGGo......
.....oGGGGo.....
.ooo.oGgGGo.ooo.
oLLLooGgGGooYYYo
oLLLLoGgGGoYYYYo
oLLgLLoggoYYyYYo
.oLLgLLooYYyYYo.
.oLLLgLooYyYYYo.
..oLLLgoyYYYYo..
...oooLoyYooo...
......obo.......
......obo.......
.......o........
................""",
    # 拾叶者
    "reviewer": """
................
.....oooooo.....
....obbbbbbo....
...obo....obo...
..obo.oo...obo..
..obooGGo.oobo..
..oboGGGGoYYoo..
.obbbbbbbbbbbbo.
..oBtBtBtBtBBo..
..oBBtBtBtBtBo..
..oBtBtBtBtBBo..
...oBtBtBtBBo...
...oBBBBBBBBo...
....oooooooo....
................
................""",
}


# ---- things that grow along the forest path: 16x16 as well ----

SCENERY = {
    "tree": """
................
.....oooooo.....
...ooGGLLGGoo...
..oGGLLGGGGGGo..
.oGGLGGGGGGGGGo.
.oGGGGGGGgGGGGo.
.oGGGGGGGGGGgGo.
.oGGgGGGGGGGGGo.
..oGGGGGgGGGGo..
..oggGGGGGGggo..
...oogggggoo....
.....oobbo......
......obbo......
......obbo......
.....oobboo.....
................""",
    "pine": """
................
.......oo.......
......oGGo......
.....oGLGGo.....
.....oGGGgo.....
....oGLGGGGo....
...oGGGGGGgGo...
....ooGGGgoo....
...oGLGGGGGGo...
..oGGGGGGGGgGo..
.oGGGGgGGGGGggo.
..ooooobbooooo..
......obbo......
......obbo......
......oooo......
................""",
    "bush": """
................
................
................
................
.....ooo..oo....
...ooGGGooGGo...
..oGGLGGGGLGGo..
.oGGGGGrGGGGGGo.
.oGLGGGGGGGrGGo.
oGGGGrGGGGGGGGGo
oGGGGGGGGgGGGGgo
oGgGGGGGGGGGgGGo
.oggGGGggGGGggo.
..oooooooooooo..
................
................""",
    "mushroom": """
................
................
................
.....oooooo.....
...ooMMMMMMoo...
..oMMWWMMMMMMo..
.oMMMWWMMMWMMMo.
.oMMMMMMMMMMMMo.
.oMWMMMMMWWMMmo.
.ommMMMMMWWmmmo.
..ooooccccoooo..
.....occcco.....
.....occcco.....
.....occcto.....
......oooo......
................""",
    "flower": """
................
................
................
......oooo......
.....oPPPPo.....
....oPPYYPPo....
....oPYYYYPo....
....oPPYYPPo....
.....oPPPPo.....
......oogo......
..oo...og.......
.oGGo..og..oo...
.oGGGo.ogooGGo..
..oGGGoggGGGo...
...oooggggoo....
.....oooooo.....""",
    "grass": """
................
................
................
................
................
................
................
......o.........
..o..oGo...o....
.oGo.oGo..oGo...
.oGo.oGgo.oGo.o.
.oGgooGgo.oGgoGo
..oGgoGGgooGgoGo
..oGGgGGGgGGgGgo
...oooooooooooo.
................""",
    "stone": """
................
................
................
................
................
................
................
.....ooooo......
....oSSSSSoo....
...oSSWSSSSSo...
..oSSWSSSSSSso..
..oSSSSSSSSsso..
..oSSSSSSsssso..
...oooooooooo...
................
................""",
}


# ---- the logo: the orange tabby (the default avatar) on a green block, 20x20 ----
# 20 cells so that the 40 px mark in the header is exactly 2 (or 4, or 6) screen pixels per cell.

LOGO_N = 20
LOGO_TILE, LOGO_DEEP, LOGO_LIGHT = "#4cc48a", "#2f9c69", "#86dfb1"
LOGO_INKS = {"o": "#6b3d1e", "F": "#f6a54c", "f": "#e0822d", "c": "#fff3dc", "p": PINK, "e": EYE, "W": WHITE,
             "n": NOSE, "m": MOUTH, "b": BLUSH, "t": "#ff7f93"}
LOGO_CAT = """
.oo..........oo.
oFFo........oFFo
oFpFo......oFpFo
oFpFFooooooFFpFo
oFFFFFFffFFFFFFo
oFFFFfFFFFfFFFFo
oFFFFFFFFFFFFFFo
oFFWeFFFFFFWeFFo
oFFeeFFFFFFeeFFo
oFFeeccnncceeFFo
oFbbcmccccmcbbFo
.oFcccmttmcccFo.
..oFFccttccFFo..
...oooooooooo..."""


def logo_pixels(rounded=True):
    """The block (a face two cells above a darker edge, like every button in the app) with the cat on it.
    rounded=False fills the whole square: phones cut their own corners out of a home-screen icon."""
    n, depth, cuts = LOGO_N, 2, (4, 2, 1, 1) if rounded else ()

    def block(y0, y1):
        out = set()
        for y in range(y0, y1 + 1):
            edge = min(y - y0, y1 - y)
            cut = cuts[edge] if edge < len(cuts) else 0
            out |= {(x, y) for x in range(cut, n - cut)}
        return out

    pixels = {point: LOGO_DEEP for point in block(depth, n - 1)}
    pixels.update({point: LOGO_TILE for point in block(0, n - 1 - depth)})
    if rounded:
        for point in ((3, 1), (4, 1), (2, 2), (2, 3)):
            pixels[point] = LOGO_LIGHT
    rows = LOGO_CAT.strip("\n").split("\n")
    assert all(len(row) == 16 for row in rows)
    pixels.update({(x + 2, y + 2): LOGO_INKS[letter] for y, row in enumerate(rows) for x, letter in enumerate(row) if letter != "."})
    return pixels


def write_icons():
    """icon.png (browser tab) and apple-icon.png (home screen). Needs Pillow; skipped without it."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return False
    for name, scale, rounded in (("icon.png", 12, True), ("apple-icon.png", 9, False)):
        image = Image.new("RGBA", (LOGO_N * scale, LOGO_N * scale), (0, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        for (x, y), colour in logo_pixels(rounded).items():
            draw.rectangle([x * scale, y * scale, (x + 1) * scale - 1, (y + 1) * scale - 1], fill=colour)
        image.save(ROOT / "src/app" / name)
    # 手机「添加到桌面」用的两张：整张铺满绿色，小猫留在中间八成以内（系统会把四周裁成圆角或圆形）
    for size, scale in ((192, 9), (512, 24)):
        image = Image.new("RGB", (size, size), LOGO_TILE)
        draw = ImageDraw.Draw(image)
        pad = (size - LOGO_N * scale) // 2
        for (x, y), colour in logo_pixels(False).items():
            draw.rectangle([pad + x * scale, pad + y * scale, pad + (x + 1) * scale - 1, pad + (y + 1) * scale - 1], fill=colour)
        draw.rectangle([0, pad + (LOGO_N - 2) * scale, size, size], fill=LOGO_DEEP)
        image.save(ROOT / "public/art" / f"app-{size}.png")
    return True


def badge_pixels(grid):
    rows = grid.strip("\n").split("\n")
    assert len(rows) == 16 and all(len(row) == 16 for row in rows), [len(row) for row in rows]
    return {(x, y): INKS[letter] for y, row in enumerate(rows) for x, letter in enumerate(row) if letter != "."}


def runs(pixels, n=N):
    by_colour = {}
    for y in range(n):
        x = 0
        while x < n:
            colour = pixels.get((x, y))
            start = x
            while x < n and pixels.get((x, y)) == colour:
                x += 1
            if colour:
                by_colour.setdefault(colour, []).append(f"M{start} {y}h{x - start}v1h-{x - start}z")
    return by_colour


def svg(pixels, n=N):
    paths = "".join(f'<path fill="{colour}" d="{"".join(d)}"/>' for colour, d in runs(pixels, n).items())
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">{paths}</svg>\n'


def sheet(path, scale=9):
    from PIL import Image, ImageDraw
    cell = N * scale + 16
    image = Image.new("RGB", (4 * cell + 16, 2 * cell + 16), "#fffdf8")
    draw = ImageDraw.Draw(image)
    for i, (name, make) in enumerate(MASCOTS):
        x0, y0 = 16 + (i % 4) * cell, 16 + (i // 4) * cell
        for (x, y), colour in make().pixels().items():
            draw.rectangle([x0 + x * scale, y0 + y * scale, x0 + (x + 1) * scale - 1, y0 + (y + 1) * scale - 1], fill=colour)
    # the sizes they are used at
    x = 16 + 3 * cell
    for i, (name, make) in enumerate(MASCOTS):
        for size, dx in ((40, 0), (96, 56)):
            tile = Image.new("RGB", (N * 4, N * 4), "#fffdf8")
            tile_draw = ImageDraw.Draw(tile)
            for (px, py), colour in make().pixels().items():
                tile_draw.rectangle([px * 4, py * 4, px * 4 + 3, py * 4 + 3], fill=colour)
            if dx == 0:
                image.paste(tile.resize((size, size), Image.NEAREST), (x + 8 + i * 44, 16 + cell + 8))
    image.save(path)
    small = list(BADGES.values()) + list(SCENERY.values())
    strip = Image.new("RGB", (len(small) * 140 + 12, 152), "#fffdf8")
    strip_draw = ImageDraw.Draw(strip)
    for i, grid in enumerate(small):
        for (px, py), colour in badge_pixels(grid).items():
            strip_draw.rectangle([12 + i * 140 + px * 8, 12 + py * 8, 12 + i * 140 + px * 8 + 7, 12 + py * 8 + 7], fill=colour)
    strip.save(str(path).replace(".png", "-badges.png"))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for name, make in MASCOTS:
        text = svg(make().pixels())
        (OUT / f"{name}.svg").write_text(text)
        total += len(text)
    badges = ROOT / "public/art/badges"
    badges.mkdir(parents=True, exist_ok=True)
    for slug, grid in BADGES.items():
        (badges / f"{slug}.svg").write_text(svg(badge_pixels(grid), 16))
    scenery = ROOT / "public/art/scenery"
    scenery.mkdir(parents=True, exist_ok=True)
    for name, grid in SCENERY.items():
        (scenery / f"{name}.svg").write_text(svg(badge_pixels(grid), 16))
    (ROOT / "public/art/logo.svg").write_text(svg(logo_pixels(), LOGO_N))
    icons = write_icons()
    print(f"{len(MASCOTS)} mascots, {total // 1024} KB; {len(BADGES)} badge icons; {len(SCENERY)} scenery; logo"
          + ("" if icons else " (no Pillow: icon.png and apple-icon.png not redrawn)"))
    if len(sys.argv) > 1:
        sheet(sys.argv[1])


if __name__ == "__main__":
    main()
