"""작물. 이름은 종류와 단계(1 새싹, 2 자라는 중, 3 다 자람)이고 한 칸은 1×1입니다."""
from kit import *

dice = random.Random(11)


def near(value, part=0.15):
    return value * dice.uniform(1 - part, 1 + part)


def bunch(n, r, w, h, low, high, bend=0.6, at=(0, 0, 0), start=0.0):
    """가운데에서 바깥으로 휘는 잎 다발"""
    parts = []
    for i in range(n):
        a = start + i * TAU / n + dice.uniform(-0.25, 0.25)
        parts.append(blade(w, near(h), bend, (at[0] - math.sin(a) * r * -1, at[1] - math.cos(a) * r, at[2]), a))
    return paint(join(*parts), low, high)


def sprout():
    parts = []
    for x, y in ((-0.2, 0.17), (0.2, 0.19), (0.02, -0.2)):
        for side in (0, math.pi):
            parts.append(blade(0.15, 0.2, 0.9, (x, y, 0), x * 9 + side))
    return finish(paint(join(*parts), '#5FA63A', '#BDE365'), 'sprout', ao=False)


def wheat(s):
    h = (0, 0.36, 0.56, 0.62)[s]
    low = ('', '#6DAA3E', '#8DB23F', '#DB9C2C')[s]
    high = ('', '#B0D85C', '#CFD35B', '#F2C552')[s]
    parts = []
    for i in range(9):
        x, y = (i % 3 - 1) * 0.29 + dice.uniform(-0.04, 0.04), (i // 3 - 1) * 0.29 + dice.uniform(-0.05, 0.05)
        l, a = near(h, 0.1), dice.uniform(0, TAU)
        parts.append(paint(join(blade(0.1, l, 0.12, (x, y, 0), a, 2), blade(0.1, l * 0.72, 0.7, (x, y, 0), a + 2, 2)), low, high))
        if s > 1:
            ear = [(0.07, 0), (0.096, 0.18), (0.022, 0.38)]
            tilt = (dice.uniform(-0.16, 0.16), dice.uniform(-0.16, 0.16), a)
            parts.append(paint(lathe(ear, 5, (x, y, l - 0.08), tilt, 1 if s == 3 else 0.75), '#EFA72B' if s == 3 else '#A9BC4B', '#FFE28A' if s == 3 else '#E1E27E'))
    return finish(join(*parts), f'wheat{s}', deep=0.35, reach=0.3)


def carrot(s):
    parts = []
    for i, (x, y) in enumerate(((-0.22, 0.2), (0.22, 0.2), (-0.22, -0.2), (0.22, -0.2))):
        lift = 0.13 if s == 3 else 0
        parts.append(bunch(5, 0.02, 0.1, (0, 0.24, 0.35, 0.38)[s], '#439441', '#9ED957', 0.55, (x, y, lift), i))
        if s == 3:
            parts.append(paint(lathe([(0.11, 0.0), (0.125, 0.1), (0.1, 0.16), (0.03, 0.175)], 7, (x, y, 0)), '#E8641F', '#FF9A45'))
    return finish(join(*parts), f'carrot{s}', deep=0.35, reach=0.25)


def pumpkin(s):
    parts = [bunch(6, 0.16, 0.26, (0, 0.24, 0.3, 0.26)[s], '#3E8A3D', '#8CCB50', 1.2)]
    if s > 1:
        r = 0.37 if s == 3 else 0.19
        around, line = 21, [(0.72, 0.1), (1, 0.5), (0.95, 0.88), (0.68, 1.22), (0.32, 1.34), (0.06, 1.24)]
        body = lathe(line, around)
        for v in body.data.vertices:
            a = math.atan2(v.co.x, v.co.y)
            k = 0.84 + 0.17 * abs(math.sin(a * 3.5))
            v.co.x, v.co.y = v.co.x * k, v.co.y * k
        place(body, size=(r, r, r * 1.02))
        layer = paint(body, '#DC5F20' if s == 3 else '#7FA63E', '#FFAA48' if s == 3 else '#C2D965')
        parts.append(layer)
        parts.append(paint(rod([(0, 0, r * 1.2), (0.01, 0, r * 1.45), (0.05, 0.02, r * 1.68)], [r * 0.17, r * 0.11, r * 0.13], 6), '#4F7F35', '#86AF4C'))
    return finish(join(*parts), f'pumpkin{s}', sharp=70, deep=0.5, reach=0.25)


def sunflower(s):
    h = (0, 0.42, 0.7, 0.86)[s]
    parts = [paint(rod([(0, 0, -0.03), (0.02, 0, h * 0.5), (0, 0, h)], [0.045, 0.036, 0.034], 6), '#4C8F3A', '#8CC64D'),
             bunch(5, 0.03, 0.2, 0.4, '#3F8B3B', '#93CF52', 0.8)]
    if s == 2:
        parts.append(paint(ball(0.13, (0, 0, h), (1, 0.85, 1)), '#6FA03E', '#C2DC66'))
    if s == 3:
        face = []
        for i in range(12):
            a = i * TAU / 12
            petal = place(ball(1, size=(0.062, 0.02, 0.12), detail=1), (math.sin(a) * 0.235, 0, math.cos(a) * 0.235), (0, a, 0))
            face.append(paint(petal, '#F6B026', '#FFE066'))
        face.append(paint(ball(1, (0, -0.02, 0), (0.18, 0.07, 0.18)), '#5E3620', '#8A5433'))
        head = join(*face)
        place(head, turn=(-0.35, 0, 0))
        place(head, turn=(0, 0, 0.6))
        parts.append(place(head, (0, 0, h + 0.05)))
    return finish(join(*parts), f'sunflower{s}', sharp=70, deep=0.35, reach=0.25)


def berry(s):
    r = (0, 0.2, 0.28, 0.33)[s]
    bush = melt(ball(r, (0, 0, r * 0.8), (1.05, 1.05, 0.95)), ball(r * 0.62, (r * 0.6, -r * 0.3, r * 0.65)), ball(r * 0.6, (-r * 0.6, r * 0.2, r * 0.7)), ball(r * 0.55, (r * 0.05, r * 0.5, r * 1.15)),
                grain=0.04, faces=160, smooth=3)
    parts = [paint(bush, '#2F7F45', '#8CCB54', 0.1)]
    if s > 1:
        tree = BVHTree.FromObject(bush, bpy.context.evaluated_depsgraph_get())
        for i in range(12):
            a, z = i * 2.4, 0.05 + (i / 12) * 0.8
            way = Vector((math.sin(a) * math.sqrt(1 - z * z), math.cos(a) * math.sqrt(1 - z * z), z))
            hit = tree.ray_cast(Vector((0, 0, r * 0.75)) + way * 2, -way)[0]
            if hit:
                parts.append(paint(ball(0.068 if s == 3 else 0.045, hit, detail=1), '#D42C4C' if s == 3 else '#B8CB62', '#FF7F8C' if s == 3 else '#EDF2B0'))
    return finish(join(*parts), f'berry{s}', sharp=70, deep=0.45, reach=0.25)


def grape(s):
    h = (0, 0.4, 0.75, 0.85)[s]
    wood = [box(0.07, 0.07, 0.95, (x, 0, 0.42), soft=0) for x in (-0.34, 0.34)] + [box(0.82, 0.055, 0.055, (0, 0, 0.82), soft=0)]
    parts = [paint(join(*wood), '#A9845C', '#E3C892')]
    vines = melt(*[ball(0.16, ((i - 2) * 0.16, (0.5 - i % 2) * 0.1, h * (0.77 + (i % 2) * 0.22)), (1.1, 0.95, 0.85)) for i in range(5)], grain=0.045, faces=150, smooth=2)
    parts.append(paint(vines, '#3C8746', '#A9D956', 0.1))
    if s > 1:
        for x, z in ((-0.2, 0.52), (0.06, 0.44), (0.27, 0.55)):
            for i in range(6):
                row = 0 if i < 3 else 1 if i < 5 else 2
                parts.append(paint(ball(0.072 if s == 3 else 0.046, (x + (0, 0.075, -0.075, 0.04, -0.04, 0)[i], -0.17 - (0.04 if i == 0 else 0), z - row * 0.085), detail=1), '#5F2E78' if s == 3 else '#A9BF58', '#B377C4' if s == 3 else '#DDE796'))
    return finish(join(*parts), f'grape{s}', sharp=70, deep=0.4, reach=0.25)


def corn(s):
    h = (0, 0.45, 0.8, 1.0)[s]
    parts = []
    for i, (x, y) in enumerate(((-0.18, 0.12), (0.2, -0.14))):
        parts.append(paint(rod([(x, y, -0.03), (x, y, h * 0.5), (x, y, h)], [0.045, 0.035, 0.025], 5), '#5C9A3B', '#9ACB52'))
        parts.append(paint(join(*[blade(0.11, 0.42, 1, (x, y, h * (0.12 + j * 0.16)), j * 2.4 + i) for j in range(5)]), '#478F3B', '#A6D95A'))
        if s == 3:
            parts.append(paint(place(ball(1, size=(0.075, 0.075, 0.17)), (x + 0.07, y - 0.06, h * 0.62), (0.2, 0.35, 0)), '#F0B429', '#FFE98A'))
    return finish(join(*parts), f'corn{s}', sharp=70, deep=0.3, reach=0.25)


def square(w, h, low, high, soft):
    return trim(paint(box(w, w, h, (0, 0, h / 2 - 0.04), soft=soft, steps=1), low, high), -0.03 + soft)


def soil():
    ob = [square(1.0, 0.1, '#5F3B2A', '#80533A', 0.045)]
    for x in (-0.29, 0, 0.29):
        ob.append(trim(paint(place(ball(1, size=(0.13, 0.46, 0.075)), (x, 0, 0.06)), '#744831', '#B07A53'), 0.055))
    return finish(join(*ob), 'soil', sharp=70, deep=0.4, reach=0.15, floor=False)


def grass():
    ob = [square(1.0, 0.08, '#6BA53C', '#A3D052', 0.035)]
    for i in range(4):
        ob.append(paint(blade(0.07, 0.14, 0.6, (0.05 * math.sin(i * 1.6), 0.05 * math.cos(i * 1.6), 0.02), i * 1.6), '#6FAE3E', '#CBE46C'))
    return finish(join(*ob), 'grass', sharp=70, ao=False)


def boulder():
    ob = square(1.0, 0.08, '#6BA53C', '#98C64D', 0.035)
    lump = melt(ball(0.34, (-0.06, 0.05, 0.2), (1, 0.95, 1.1)), ball(0.19, (0.24, -0.2, 0.08)), ball(0.2, (-0.22, -0.16, 0.1)), grain=0.045, faces=260, wobble=0.06, seed=12)
    return finish(join(ob, paint(lump, '#8C7A72', '#E6D6BA', 0.12)), 'boulder', sharp=70, deep=0.5, reach=0.3)


def water():
    ob = [square(1.0, 0.1, '#A8937F', '#DCCBAE', 0.045), paint(box(0.76, 0.76, 0.04, (0, 0, 0.055), soft=0.015, steps=1), '#2BB0AB', '#63D5C6')]
    return finish(join(*ob), 'water', sharp=70, ao=False)


KINDS = [wheat, carrot, pumpkin, sunflower, berry, grape, corn]
CROPS = [sprout, soil, grass, boulder, water] + [lambda kind=kind, s=s: kind(s) for kind in KINDS for s in (1, 2, 3)]
