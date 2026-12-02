#!/usr/bin/env python3
"""Draw the pixel-animal avatars.

    python3 scripts/build-avatars.py            # writes public/art/avatars/*.svg and the list below
    python3 scripts/build-avatars.py sheet.png  # also renders a contact sheet to look at (needs Pillow)

Every avatar is a 24x24 pixel head. A head is put together from a few shapes (ears, skull, cheeks),
painted with the breed's markings, then given a face, a one-pixel outline and a shaded lower rim.
The same script writes src/lib/profile/avatars.generated.ts, the list the app reads, so a new animal
or breed is one entry in AVATARS at the bottom of this file.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "public/art/avatars"
LIST = ROOT / "src/lib/profile/avatars.generated.ts"
N = 24

INK = "#3a2c33"
EYE = "#2e2430"
MOUTH = "#6b4a4f"
WHITE = "#ffffff"
PINK = "#ffb3c1"
NOSE = "#ff8fa3"
BLUSH = "#ff9aa8"
PLATES = ["#62b6f7", "#ffc93c", "#4cc48a", "#b59cf4", "#ff9d5c", "#ff7b7b"]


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


def mir(mask):
    return {(N - 1 - x, y) for x, y in mask}


def sym(mask):
    return mask | mir(mask)


class Art:
    def __init__(self):
        self.body = {}  # the silhouette: gets an outline and a shaded rim
        self.face = {}  # eyes, nose, mouth: drawn on top as they are

    def fill(self, mask, colour):
        for x, y in mask:
            if 1 <= x <= N - 2 and 1 <= y <= N - 2:
                self.body[(x, y)] = colour

    def paint(self, mask, colour):
        """Colour the part of the mask that is already inside the silhouette."""
        for point in mask:
            if point in self.body:
                self.body[point] = colour

    def put(self, mask, colour):
        for point in mask:
            self.face[point] = colour

    def pixels(self, line):
        shape = set(self.body)
        out = {}
        for (x, y), colour in self.body.items():
            out[(x, y)] = mix(colour, line, .22) if (x, y + 1) not in shape else colour
        for x, y in shape:
            for near in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if near not in shape and 0 <= near[0] < N and 0 <= near[1] < N:
                    out[near] = line
        out.update(self.face)
        return out


# ---- faces ----

def face(a, *, iris=None, iris_right=None, ex=5, ey=14, ew=3, eh=3, dy=0, nose=NOSE, snout="small", mouth="w",
         mouth_colour=MOUTH, blush=BLUSH, bx=3, by=18, tongue=False, shine=WHITE):
    """Big glossy eyes (dark, or a coloured iris around a dark pupil), a nose, a mouth and two blushing cheeks."""
    for x0, colour in ((ex, iris), (N - ex - ew, iris_right or iris)):
        for r in range(eh):
            for c in range(ew):
                if colour is None:
                    shade = mix(EYE, WHITE, .22) if (c, r) == (ew - 1, eh - 1) else EYE
                elif r == 0:
                    shade = EYE
                elif c == ew // 2 and r < eh - 1:
                    shade = EYE
                else:
                    shade = colour if r < eh - 1 else mix(colour, WHITE, .35)
                a.put({(x0 + c, ey + dy + r)}, shade)
        a.put({(x0, ey + dy)}, shine)
    ny = 16 + dy
    if snout == "small":
        a.put({(11, ny), (12, ny)}, nose)
        my = ny + 1
    elif snout == "big":
        a.put({(10, ny), (11, ny), (12, ny), (13, ny), (11, ny + 1), (12, ny + 1)}, nose)
        a.put({(10, ny)}, mix(nose, WHITE, .45))
        my = ny + 2
    else:
        my = ny + 1
    if mouth == "w":
        a.put({(9, my), (11, my), (12, my), (14, my), (10, my + 1), (13, my + 1)}, mouth_colour)
    elif mouth == "u":
        a.put({(10, my), (13, my), (11, my + 1), (12, my + 1)}, mouth_colour)
    elif mouth == "dog":
        a.put({(9, my), (14, my), (10, my + 1), (11, my + 1), (12, my + 1), (13, my + 1)}, mouth_colour)
        if tongue:
            a.put({(11, my + 1), (12, my + 1), (11, my + 2), (12, my + 2)}, "#ff7f93")
    if blush:
        a.put(sym({(bx, by + dy), (bx + 1, by + dy)}), blush)


# ---- cats ----

HEAD = ell(12, 15, 10, 7.7, 2.35)
CAT_EAR = poly((2.0, 10.5), (3.4, 1.4), (10.6, 7.2))
CAT_INNER = poly((3.9, 8.6), (4.5, 4.0), (8.3, 7.3))
TABBY = rect(11, 8, 12, 11) | sym(rect(8, 8, 8, 10)) | sym({(2, 13), (3, 13), (2, 16), (3, 16)})


def cat(fur, *, ears=None, inner=PINK, paint=(), stripes=None, **features):
    a = Art()
    left, right = ears if isinstance(ears, tuple) else (ears or fur, ears or fur)
    a.fill(CAT_EAR, left)
    a.fill(mir(CAT_EAR), right)
    a.fill(HEAD, fur)
    for mask, colour in paint:
        a.paint(mask - (sym(CAT_EAR) - HEAD), colour)
    if stripes:
        a.paint(TABBY, stripes)
    a.fill(sym(CAT_INNER) - HEAD, inner)
    face(a, **features)
    return a


LOWER = ell(12, 21, 8.5, 5.5)          # chin and cheeks
BLAZE = poly((12, 8.5), (8.6, 24), (15.4, 24))
WHITE_FACE = LOWER | BLAZE

AVATARS = []
SPECIES = {"cat": "猫", "dog": "狗", "rabbit": "兔子", "bear": "熊", "fox": "狐狸", "hamster": "仓鼠", "bird": "小鸟", "more": "更多"}


def add(key, label, fur, art, line=None):
    AVATARS.append((key, label, fur, art, line or mix(fur, INK, .7)))


add("cat-orange", "橘猫", "#f7a85b", cat("#f7a85b", stripes="#e2853a", paint=[(ell(12, 19.5, 4.6, 3.4), "#fff1dc")]))
add("cat-orange-white", "橘白猫", "#f7a85b", cat("#f7a85b", stripes="#e2853a", paint=[(WHITE_FACE, "#fffaf2")]))
add("cat-tabby", "狸花猫", "#b59877", cat("#b59877", stripes="#6f5a45", paint=[(ell(12, 19.5, 4.6, 3.4), "#f3e6d3")], iris="#7fae3f"))
add("cat-black", "黑猫", "#4b4652", cat("#4b4652", iris="#ffd447", mouth_colour="#8a8293", inner="#e58fa3"))
add("cat-white", "白猫", "#fdfaf4", cat("#fdfaf4", iris="#58b4e6", iris_right="#f2b52e"), line="#8c7f86")
add("cat-blue", "蓝猫", "#98a6ba", cat("#98a6ba", iris="#f2a13a", paint=[(ell(12, 19.5, 4.6, 3.2), "#b9c4d3")]))
add("cat-cow", "奶牛猫", "#fdfaf4", cat("#fdfaf4", ears=("#45414c", "#45414c"),
    paint=[(ell(5.5, 10.5, 6.5, 5.5), "#45414c"), (ell(20.5, 9, 4.5, 4), "#45414c"), (ell(17, 22.5, 3, 2), "#45414c")]), line="#5d525a")
add("cat-calico", "三花猫", "#fdfaf4", cat("#fdfaf4", ears=("#f2a04e", "#4f4750"),
    paint=[(ell(5, 10.5, 6.5, 5.5), "#f2a04e"), (ell(19.5, 10, 5.5, 5), "#4f4750"), (ell(8, 22.5, 3, 2), "#4f4750")]), line="#75605f")
add("cat-siamese", "暹罗猫", "#f6ead7", cat("#f6ead7", ears="#7a5a48", inner="#a9806b",
    paint=[(ell(12, 17.6, 5.2, 4.2), "#7a5a48")], iris="#5fb8ee", mouth_colour="#3f2e28", nose="#d99a9a"), line="#6b5146")
add("cat-ragdoll", "布偶猫", "#fdfaf4", cat("#fdfaf4", ears="#9a8478", inner="#d9b3a8",
    paint=[(ell(12, 11.5, 10, 5.5), "#b9a497"), (BLAZE | ell(12, 12, 2.6, 4), "#fdfaf4")], iris="#5fb8ee"), line="#7d6c68")
add("cat-silver", "银渐层", "#e9ecef", cat("#e9ecef", ears="#c5cbd3", paint=[(ell(12, 8, 10, 3.6), "#c5cbd3")], stripes="#aab2bd", iris="#4fbf8f"), line="#7f858f")


# ---- dogs ----

DOG_NOSE = "#3b2f35"
DOG_EARS = {
    "pointy": (poly((2.6, 10), (4.6, 2.2), (10, 7.4)), poly((4.4, 8.4), (5.2, 4.8), (8, 7.4))),
    "tall": (poly((2.0, 10.5), (4.0, 0.8), (10.8, 7.2)), poly((3.8, 8.6), (4.6, 3.4), (8.6, 7.2))),
    "bat": (ell(4.8, 6.8, 3.3, 4.4), ell(4.8, 7.2, 1.7, 2.8)),
}
FLOP = ell(2.8, 13.6, 2.6, 6.0)
MUZZLE = ell(12, 19, 5.2, 3.8)


def dog(fur, *, ears="pointy", ear=None, inner=None, muzzle=None, paint=(), fluff=None, curls=None, **features):
    a = Art()
    ear = ear or fur
    if ears in DOG_EARS:
        a.fill(sym(DOG_EARS[ears][0]), ear)
    if fluff:
        a.fill(fluff, fur)
    a.fill(HEAD, fur)
    for mask, colour in paint:
        a.paint(mask, colour)
    if ears in DOG_EARS:
        a.fill(sym(DOG_EARS[ears][1]) - HEAD, inner or mix(ear, WHITE, .55))
    if ears == "floppy":
        a.fill(sym(FLOP), ear)
    if muzzle:
        a.paint(MUZZLE, muzzle)
    if curls:
        a.paint({(x, y) for x, y in a.body if (x * 3 + y * 5) % 7 == 0 and (y < 12 or x < 5 or x > 18)}, curls)
    face(a, **{"snout": "big", "nose": DOG_NOSE, "mouth": "dog", **features})
    return a


BROWS = sym({(6, 12), (7, 12)})
SHIBA_WHITE = ell(12, 21, 9, 5.2) | sym(ell(4.6, 18.4, 3.2, 3.2)) | ell(12, 18.6, 4.6, 3.4)
SPOTS = {(8, 9), (9, 9), (9, 10), (15, 8), (16, 12), (17, 12), (20, 15), (3, 17), (9, 21), (10, 21), (15, 21), (19, 19), (12, 12)}
CHEEK_FLUFF = sym(ell(3.6, 18, 3.4, 3.6))

add("dog-shiba", "柴犬", "#eba658", dog("#eba658", inner="#fff1dc", paint=[(SHIBA_WHITE, "#fff6e8"), (BROWS, "#fff1dc")]))
add("dog-shiba-black", "黑柴", "#4f4850", dog("#4f4850", inner="#f3d9b5", paint=[(SHIBA_WHITE, "#fff6e8"), (BROWS, "#f0b56a")]))
add("dog-corgi", "柯基", "#f2a654", dog("#f2a654", ears="tall", inner="#ffe6c9", paint=[(WHITE_FACE, "#fffaf2")], tongue=True))
add("dog-husky", "哈士奇", "#7f8a9b", dog("#7f8a9b", inner="#f4f6f9",
    paint=[(ell(12, 20, 9.4, 6.2) | sym(ell(6.6, 14.8, 3.4, 3.4)) | BROWS, "#fbfcfd"), (rect(11, 8, 12, 13), "#7f8a9b")], iris="#5fb8ee"))
add("dog-samoyed", "萨摩耶", "#fdfbf6", dog("#fdfbf6", inner="#ffd9d2", fluff=CHEEK_FLUFF, tongue=True), line="#8c8087")
add("dog-golden", "金毛", "#f3c678", dog("#f3c678", ears="floppy", ear="#dfa75a", muzzle="#fbe6bb", tongue=True))
add("dog-labrador", "拉布拉多", "#8a6249", dog("#8a6249", ears="floppy", ear="#74503b", muzzle="#a27a5f", mouth_colour="#4a332a"))
add("dog-collie", "边牧", "#48434d", dog("#48434d", inner="#6a6470", paint=[(WHITE_FACE | ell(12, 19, 5.4, 4), "#fdfbf6")], iris="#c98a45"))
add("dog-dalmatian", "斑点狗", "#fdfbf6", dog("#fdfbf6", ears="floppy", ear="#4a454e", paint=[(SPOTS, "#4a454e")]), line="#7b7078")
add("dog-poodle", "泰迪", "#b9825a", dog("#b9825a", ears="floppy", ear="#a36f49",
    fluff=ell(12, 7.6, 7, 3.8), curls="#cf9a72", muzzle="#c99672"))
add("dog-frenchie", "法斗", "#f0dcc2", dog("#f0dcc2", ears="bat", inner="#f7c3b8", muzzle="#8f756c", mouth_colour="#4f3c38"))
add("dog-bichon", "比熊", "#fdfbf6", dog("#fdfbf6", ears=None, fluff=ell(12, 12.5, 10.6, 9.4, 2.2), curls="#ece7df"), line="#8c8087")


# ---- rabbits ----

RHEAD = ell(12, 16.5, 9.2, 6.3, 2.3)
R_EAR = ell(7.6, 6.6, 2.5, 6.4)
R_INNER = ell(7.6, 7.4, 1.1, 4.2)
R_LOP = ell(2.8, 15.6, 2.4, 6.6)
R_LOP_HEAD = ell(12, 15.2, 9.4, 7.6, 2.3)
DUTCH = poly((12, 9), (7.2, 24), (16.8, 24)) | ell(12, 21, 7.5, 4.5)


def rabbit(fur, *, ears="up", ear=None, inner=PINK, paint=(), **features):
    a = Art()
    ear = ear or fur
    if ears == "up":
        a.fill(sym(R_EAR), ear)
    a.fill(RHEAD if ears == "up" else R_LOP_HEAD, fur)
    for mask, colour in paint:
        a.paint(mask - (sym(R_EAR) - RHEAD), colour)
    if ears == "up":
        a.fill(sym(R_INNER) - RHEAD, inner)
    else:
        a.fill(sym(R_LOP), ear)
    face(a, **{"dy": 1 if ears == "up" else 0, **features})
    return a


add("rabbit-white", "白兔", "#fdfbf6", rabbit("#fdfbf6", iris="#f0728a"), line="#8c8087")
add("rabbit-grey", "灰兔", "#aab0bb", rabbit("#aab0bb", paint=[(ell(12, 20.5, 4.4, 3), "#d9dde3")]))
add("rabbit-brown", "棕兔", "#c69a6b", rabbit("#c69a6b", paint=[(ell(12, 20.5, 4.4, 3), "#f1ddc0")]))
add("rabbit-dutch", "荷兰兔", "#fdfbf6", rabbit("#4b4650", inner="#e58fa3", paint=[(DUTCH, "#fdfbf6")]), line="#4a4048")
add("rabbit-lop", "垂耳兔", "#f6e3c5", rabbit("#f6e3c5", ears="lop", ear="#e0bf93"))
add("rabbit-lop-grey", "灰垂耳兔", "#fdfbf6", rabbit("#fdfbf6", ears="lop", ear="#9aa1ad", paint=[(ell(12, 8.5, 7, 3.4), "#9aa1ad")]), line="#7f7780")


# ---- bears ----

BHEAD = ell(12, 15, 10, 7.8, 2.4)


def bear(fur, *, ear=None, inner=None, muzzle=None, paint=(), ear_r=3.4, ear_x=4.2, ear_y=7.4, **features):
    a = Art()
    a.fill(sym(ell(ear_x, ear_y, ear_r, ear_r)), ear or fur)
    a.fill(BHEAD, fur)
    for mask, colour in paint:
        a.paint(mask, colour)
    if inner:
        a.fill(sym(ell(ear_x, ear_y, ear_r * .55, ear_r * .55)) - BHEAD, inner)
    if muzzle:
        a.paint(ell(12, 18.6, 4.4, 3.4), muzzle)
    face(a, **{"snout": "big", "nose": DOG_NOSE, "mouth": "u", **features})
    return a


add("bear-brown", "棕熊", "#b07c52", bear("#b07c52", inner="#e2b98c", muzzle="#ecd0a8"))
add("bear-polar", "北极熊", "#fdfcfa", bear("#fdfcfa", inner="#dfe6ee", ear_r=2.9), line="#868a96")
add("bear-moon", "月熊", "#4a454f", bear("#4a454f", inner="#6a6470", muzzle="#e8cba5", iris="#b9783c"))
add("bear-panda", "大熊猫", "#fdfcfa", bear("#fdfcfa", ear="#45414c",
    paint=[(sym(ell(6.4, 15.6, 3.1, 3.4)), "#5a5560")]), line="#5d555d")


# ---- foxes ----

FOX_EAR = poly((1.6, 11), (3.6, 0.8), (11, 7.4))
FOX_INNER = poly((3.6, 9), (4.4, 3.8), (8.6, 7.4))
FENNEC_EAR = poly((0.6, 12.5), (2.4, 0.4), (11.4, 8))
FENNEC_INNER = poly((2.6, 10), (3.4, 3.4), (8.8, 8))
FOX_CHEEKS = sym(ell(4.4, 19.6, 5.4, 4.2)) | ell(12, 20.6, 4.6, 3.6)


def fox(fur, *, tip=None, inner="#fff1dc", cheeks="#fffaf2", big=False, **features):
    a = Art()
    ear, inside = (FENNEC_EAR, FENNEC_INNER) if big else (FOX_EAR, FOX_INNER)
    a.fill(sym(ear), fur)
    if tip:
        a.paint({(x, y) for x, y in sym(ear) if y <= 4}, tip)
    a.fill(HEAD, fur)
    a.paint(FOX_CHEEKS, cheeks)
    a.fill(sym(inside) - HEAD, inner)
    face(a, **{"nose": DOG_NOSE, "mouth": "u", **features})
    return a


add("fox-red", "赤狐", "#f08a45", fox("#f08a45", tip="#5a3a30"))
add("fox-arctic", "北极狐", "#fdfcfa", fox("#fdfcfa", inner="#dfe6ee", cheeks="#eef2f6"), line="#868a96")
add("fox-silver", "银狐", "#565160", fox("#565160", tip="#3a3542", inner="#8b8696", cheeks="#c9c6d1", iris="#f2b52e"))
add("fox-fennec", "耳廓狐", "#f3d9ac", fox("#f3d9ac", big=True, inner="#ffd5c2", cheeks="#fff6e6"))


# ---- hamsters ----

HHEAD = ell(12, 15.2, 9.6, 7.4, 2.3) | sym(ell(5, 18.4, 4.6, 4.2))
H_BELLY = ell(12, 21, 8.6, 5) | sym(ell(4.6, 19.4, 3.6, 3))


def hamster(fur, *, belly="#fffaf2", inner=PINK, paint=(), **features):
    a = Art()
    a.fill(sym(ell(5.4, 8.2, 2.7, 2.7)), fur)
    a.fill(HHEAD, fur)
    a.paint(H_BELLY, belly)
    for mask, colour in paint:
        a.paint(mask, colour)
    a.fill(sym(ell(5.4, 8.4, 1.3, 1.3)) - HHEAD, inner)
    face(a, **{"ew": 2, "ex": 6, "by": 19, "bx": 2, **features})
    return a


add("hamster-golden", "金丝熊", "#f0b05e", hamster("#f0b05e", paint=[(ell(12, 12.5, 2.4, 5), "#fffaf2")]))
add("hamster-pudding", "布丁仓鼠", "#ffe2a3", hamster("#ffe2a3"))
add("hamster-striped", "三线仓鼠", "#a99b8f", hamster("#a99b8f", paint=[(rect(11, 8, 12, 12), "#5f544d")]))
add("hamster-white", "银狐仓鼠", "#fdfcfa", hamster("#fdfcfa", belly="#fdfcfa", paint=[(rect(11, 8, 12, 11), "#c9cdd4")], iris="#f0728a"), line="#8c8087")
add("hamster-lilac", "紫仓", "#b9aecb", hamster("#b9aecb"))


# ---- birds ----

BIRD = ell(12, 14.6, 9.6, 8.4, 2.2)
BEAK = {(10, 17), (11, 17), (12, 17), (13, 17), (11, 18), (12, 18)}
BILL = rect(8, 17, 15, 17) | rect(9, 18, 14, 18)
TUFT = {(11, 4), (12, 3), (12, 4), (12, 5), (13, 4), (11, 5), (13, 5)}
PLUME = rect(11, 3, 12, 6) | {(13, 1), (13, 2), (13, 3), (14, 1), (12, 2), (10, 4), (10, 5)}
CHEEK = sym(ell(4.6, 18, 2.1, 1.9))
BARS = sym({(5, 10), (6, 10), (8, 9), (9, 9), (7, 12), (8, 12), (10, 11), (11, 11)})
OWL_TUFT = poly((2.6, 9.6), (3.6, 3.6), (8.6, 7.2))


def bird(fur, *, beak="#ff9a3c", bill=BEAK, crest=None, crest_colour=None, paint=(), **features):
    a = Art()
    if crest:
        a.fill(crest, crest_colour or fur)
    a.fill(BIRD, fur)
    for mask, colour in paint:
        a.paint(mask, colour)
    face(a, **{"ey": 13, "snout": None, "mouth": None, "by": 18, **features})
    a.put(bill, beak)
    a.put({(x, y) for x, y in bill if y == max(row for _, row in bill)}, mix(beak, INK, .18))
    return a


add("bird-chick", "小鸡", "#ffd95c", bird("#ffd95c", crest=TUFT))
add("bird-duck", "小鸭", "#fff0a8", bird("#fff0a8", beak="#ffa53c", bill=BILL, crest=TUFT))
add("bird-cockatiel", "玄凤鹦鹉", "#ffe873", bird("#ffe873", crest=PLUME, beak="#c9b9a6",
    paint=[(ell(12, 24, 10, 3.6), "#c2c6ce"), (CHEEK, "#ff8a3d")], blush=None))
add("bird-budgie-blue", "虎皮鹦鹉", "#74c5f2", bird("#74c5f2", beak="#f2b84a",
    paint=[(ell(12, 8, 9.6, 5.2), "#fffbe6"), (BARS, "#4b5563"), (rect(10, 16, 13, 16), "#4a7fd6")]))
add("bird-budgie-green", "绿虎皮", "#93d45f", bird("#93d45f", beak="#f2b84a",
    paint=[(ell(12, 8, 9.6, 5.2), "#ffe873"), (BARS, "#4b5563"), (rect(10, 16, 13, 16), "#4a7fd6")]))
add("bird-java", "文鸟", "#fdfcfa", bird("#fdfcfa", beak="#ff7389", bill=BEAK | {(10, 16), (11, 16), (12, 16), (13, 16)}), line="#8c8087")
add("bird-sparrow", "麻雀", "#b9855a", bird("#e9dccb", beak="#5b5058",
    paint=[(ell(12, 8, 9.6, 5.4), "#a86c3f"), (sym({(3, 18), (4, 18), (3, 19), (4, 19)}), "#5b4a47"), (ell(12, 22.6, 2.6, 1.6), "#5b4a47")], blush=None), line="#6b4b3a")
add("bird-penguin", "企鹅", "#414b5e", bird("#414b5e",
    paint=[(sym(ell(7.6, 15.4, 4.7, 4.9)) | ell(12, 20, 7.4, 4.4), "#fdfcfa")]))
add("bird-owl", "猫头鹰", "#a37a57", bird("#a37a57", crest=sym(OWL_TUFT), beak="#f2b84a",
    paint=[(sym(ell(7.4, 14.8, 4.6, 4.8)), "#f1ddc0"), (ell(12, 22, 6, 2.6), "#c9a27c")], iris="#ffd447", blush=None))


# ---- more friends ----

def red_panda():
    a = cat("#dd7440", ears="#fff6ea", inner="#8a4526", nose=DOG_NOSE, mouth="u",
            paint=[(ell(12, 19.6, 5, 3.6), "#fff6ea"), (sym(ell(3.2, 16.6, 2.6, 3)), "#fff6ea"), (BROWS, "#fff6ea"),
                   (sym(rect(8, 17, 8, 20)), "#a04e24")])
    return a


def koala():
    a = bear("#a9afbb", ear_r=4.3, ear_x=4.2, ear_y=9, inner="#f4f5f7", snout=None, mouth=None, ex=6, ew=2)
    a.put(rect(11, 15, 12, 18) | {(10, 16), (10, 17), (13, 16), (13, 17)}, DOG_NOSE)
    a.put({(11, 15)}, mix(DOG_NOSE, WHITE, .4))
    a.put({(11, 20), (12, 20)}, MOUTH)
    return a


def pig():
    a = Art()
    a.fill(sym(poly((2.6, 9.6), (4.4, 3.4), (9.8, 7.4))), "#ff9db3")
    a.fill(HEAD, "#ffc2cf")
    a.fill(sym(poly((4.4, 8.4), (5.2, 5.2), (8, 7.4))) - HEAD, "#ff7f9b")
    a.paint(ell(12, 18.4, 4.2, 2.9), "#ff9db3")
    face(a, ey=13, snout=None, mouth=None)
    a.put({(10, 18), (10, 19), (13, 18), (13, 19)}, "#d9597a")
    return a


def frog():
    a = Art()
    a.fill(sym(ell(6.4, 8.6, 3.8, 3.8)), "#8fd46a")
    a.fill(ell(12, 16.2, 10, 6.6, 2.4), "#8fd46a")
    a.paint(ell(12, 21.5, 7, 3), "#d8f2b4")
    a.put(sym(ell(6.4, 8.8, 2.3, 2.3)), WHITE)
    a.put(sym(rect(6, 8, 7, 9)), EYE)
    a.put(sym({(6, 8)}) & {(6, 8)}, WHITE)
    a.put({(17, 8)}, WHITE)
    a.put(rect(7, 18, 16, 18) | {(6, 17), (17, 17)}, "#4f8a3f")
    a.put(sym({(3, 17), (4, 17)}), BLUSH)
    return a


def capybara():
    a = bear("#b98c62", ear_r=2.2, ear_x=5.4, ear_y=8.4, inner="#8a6344", muzzle="#a17750", snout=None, mouth=None, blush=None, eh=1, ey=14)
    a.put(sym(rect(5, 14, 7, 14)), EYE)
    a.put(rect(10, 16, 13, 17), "#6f4d38")
    a.put({(11, 19), (12, 19)}, "#6f4d38")
    a.put(ell(12, 5.6, 2.6, 2.4), "#ff9a3c")
    a.put({(12, 2), (13, 2)}, "#4cc48a")
    a.put(sym({(3, 18), (4, 18)}), BLUSH)
    return a


add("more-red-panda", "小熊猫", "#dd7440", red_panda())
add("more-koala", "考拉", "#a9afbb", koala())
add("more-pig", "小猪", "#ffc2cf", pig())
add("more-frog", "青蛙", "#8fd46a", frog())
add("more-capybara", "水豚", "#b98c62", capybara())




# ---- output ----

def runs(pixels):
    by_colour = {}
    for y in range(N):
        x = 0
        while x < N:
            colour = pixels.get((x, y))
            start = x
            while x < N and pixels.get((x, y)) == colour:
                x += 1
            if colour:
                by_colour.setdefault(colour, []).append(f"M{start} {y}h{x - start}v1h-{x - start}z")
    return by_colour


def svg(pixels):
    paths = "".join(f'<path fill="{colour}" d="{"".join(d)}"/>' for colour, d in runs(pixels).items())
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}" shape-rendering="crispEdges">{paths}</svg>\n'


def plate_for(fur, index):
    """A background that stands apart from the fur; neighbours in the list get different ones."""
    def far(plate):
        return sum((a - b) ** 2 for a, b in zip(rgb(fur), rgb(mix(plate, WHITE, .54))))
    ranked = sorted(PLATES, key=far, reverse=True)[:3]
    return ranked[index % 3]


def sheet(path, scale=7, columns=8, only=""):
    from PIL import Image, ImageDraw
    global AVATARS
    AVATARS = [item for item in AVATARS if item[0].startswith(only)]
    cell = N * scale + 28
    rows = -(-len(AVATARS) // columns)
    image = Image.new("RGB", (columns * cell + 12, rows * cell + 12), "#fffdf8")
    draw = ImageDraw.Draw(image)
    for i, (key, label, fur, art, line) in enumerate(AVATARS):
        x0, y0 = 12 + (i % columns) * cell, 12 + (i // columns) * cell
        size = N * scale + 16
        draw.rounded_rectangle([x0, y0, x0 + size, y0 + size], radius=size // 4, fill=mix(plate_for(fur, i), WHITE, .54))
        for (x, y), colour in art.pixels(line).items():
            draw.rectangle([x0 + 8 + x * scale, y0 + 8 + y * scale, x0 + 8 + (x + 1) * scale - 1, y0 + 8 + (y + 1) * scale - 1], fill=colour)
    image.save(path)
    small = Image.new("RGB", (len(AVATARS) * 44 + 8, 52), "#fffdf8")
    draw = ImageDraw.Draw(small)
    for i, (key, label, fur, art, line) in enumerate(AVATARS):
        tile = Image.new("RGB", (N * 4, N * 4), mix(plate_for(fur, i), WHITE, .54))
        tile_draw = ImageDraw.Draw(tile)
        for (x, y), colour in art.pixels(line).items():
            tile_draw.rectangle([x * 4, y * 4, x * 4 + 3, y * 4 + 3], fill=colour)
        small.paste(tile.resize((36, 36), Image.LANCZOS), (8 + i * 44, 8))
    small.save(str(path).replace(".png", "-small.png"))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    keys = [key for key, *_ in AVATARS]
    assert len(keys) == len(set(keys)), "duplicate avatar key"
    for old in OUT.glob("*.svg"):
        old.unlink()
    total = 0
    for key, label, fur, art, line in AVATARS:
        text = svg(art.pixels(line))
        (OUT / f"{key}.svg").write_text(text)
        total += len(text)
    species = [key for key in SPECIES if any(item[0].startswith(key + "-") for item in AVATARS)]
    assert all(key.split("-")[0] in SPECIES for key in keys), "avatar key must start with a species"
    lines = ["// 由 scripts/build-avatars.py 生成，不要手改：要加动物或品种，改那个脚本再运行它。", "",
             "export const AVATAR_SPECIES = ["]
    lines += [f"  {{ key: '{key}', label: '{SPECIES[key]}' }}," for key in species]
    lines += ["] as const", "", "export const AVATAR_LIST = ["]
    lines += [f"  {{ key: '{key}', species: '{key.split('-')[0]}', label: '{label}', plate: '{plate_for(fur, i)}' }},"
              for i, (key, label, fur, art, line) in enumerate(AVATARS)]
    lines += ["] as const", ""]
    LIST.write_text("\n".join(lines), encoding="utf-8")
    print(f"{len(AVATARS)} avatars in {len(species)} groups, {total // 1024} KB")
    if len(sys.argv) > 1:
        sheet(sys.argv[1], only=sys.argv[2] if len(sys.argv) > 2 else "")


if __name__ == "__main__":
    main()
