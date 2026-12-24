"""건물과 소품. 앞은 -y이고, 이름 뒤에 _glow가 붙은 것은 밤에 켜지고 _spin은 돕니다."""
from kit import *

WALL, WALL_TOP = '#E9DDC0', '#FFF8E6'
ROOF, ROOF_TOP = '#CF4A33', '#FA8260'
WOOD, WOOD_TOP = '#7B5138', '#BC8659'
INK, INK_TOP = '#1D4650', '#35808A'
STONE, STONE_TOP = '#94827A', '#D3C0A6'

dice = random.Random(21)


def slab(w, d, h, at, low, high=None, turn=(0, 0, 0), soft=0.04, steps=1):
    return paint(box(w, d, h, at, turn, soft, steps), low, high)


def disc(r, deep, at, low, high=None, around=14):
    """앞을 보는 둥근 판"""
    line = [(r * 0.85, -deep / 2), (r, -deep * 0.2), (r, deep * 0.2), (r * 0.85, deep / 2)]
    return paint(lathe(line, around, at, (math.pi / 2, 0, 0)), low, high)


def shine(*parts):
    ob = join(*parts)
    return paint(ob, '#FFFFFF')


def done(name, *parts, **options):
    ob = finish(join(*parts), name, sharp=options.pop('sharp', 50), **{'deep': 0.45, 'reach': 0.45, **options})
    return ob


def roof(w, h, d, z, low=ROOF, high=ROOF_TOP, at=(0, 0), rows=4, tiles=5):
    """도톰한 기와를 겹친 지붕"""
    parts, long, ang = [], math.hypot(w / 2, h), math.atan2(h, w / 2)
    for s in (-1, 1):
        for i in range(rows):
            t = (i + 0.5) / rows
            for j in range(tiles):
                y = at[1] + (j + 0.5) / tiles * d - d / 2
                k = dice.uniform(0.93, 1.05)
                tile = box(long / rows + 0.09, d / tiles + 0.012, 0.1, (at[0] + s * (w / 2) * t, y, z + h * (1 - t) + 0.05), (0, s * (ang - 0.12), 0), 0.045, 1)
                paint(tile, low, high)
                for each in tile.data.color_attributes['Color'].data:
                    each.color = (*(c * k for c in each.color[:3]), 1)
                parts.append(tile)
    parts.append(paint(place(lathe([(0.03, -d / 2 - 0.06), (0.09, -d / 2 - 0.03), (0.09, d / 2 + 0.03), (0.03, d / 2 + 0.06)], 9), (at[0], at[1], z + h + 0.1), (math.pi / 2, 0, 0)), low, high))
    return parts


def house(level):
    parts = [slab(1.76, 1.52, 0.24, (0, 0, 0.04), STONE, STONE_TOP, soft=0.09, steps=2),
             slab(1.5, 1.25, 1.05, (0, 0, 0.58), WALL, WALL_TOP, soft=0.09, steps=2),
             paint(prism(1.46, 1.21, 0.76, (0, 0, 1.04)), WALL_TOP), *roof(1.98, 0.88, 1.62, 1.0),
             # 위가 둥근 문
             slab(0.4, 0.09, 0.5, (-0.32, -0.64, 0.38), INK, INK_TOP), disc(0.2, 0.09, (-0.32, -0.64, 0.63), INK_TOP),
             paint(ball(0.036, (-0.2, -0.7, 0.45), detail=1), '#FFC82E'),
             slab(0.52, 0.09, 0.44, (0.35, -0.63, 0.68), WOOD, WOOD_TOP), slab(0.58, 0.13, 0.07, (0.35, -0.66, 0.45), WOOD, WOOD_TOP, soft=0.02),
             slab(0.035, 0.05, 0.32, (0.35, -0.7, 0.68), WOOD_TOP, soft=0.01),
             slab(0.09, 0.52, 0.44, (0.75, 0, 0.68), WOOD, WOOD_TOP),
             disc(0.18, 0.07, (0, -0.615, 1.36), WOOD, WOOD_TOP),
             slab(0.28, 0.28, 0.72, (-0.45, 0.3, 1.76), '#96705E', '#CBA088'), slab(0.38, 0.38, 0.13, (-0.45, 0.3, 2.12), '#86756F', '#A99A90')]
    # 창가 꽃
    for i in range(4):
        parts.append(paint(ball(0.055, (0.17 + i * 0.12, -0.72, 0.51), detail=1), '#E8425E' if i % 2 else '#FFE9CF', '#FF9C86' if i % 2 else '#FFFBEF'))
    if level > 1:
        parts += [slab(0.86, 0.96, 0.8, (1.1, 0.1, 0.38), WALL, WALL_TOP, soft=0.08, steps=2), paint(prism(0.84, 0.92, 0.36, (1.13, 0.1, 0.72)), WALL_TOP),
                  *roof(1.17, 0.42, 1.2, 0.74, '#2B6F74', '#63B9AD', (1.15, 0.1), rows=3, tiles=4)]
    return done(f'house{level}', *parts)


def house_glow():
    return done('house_glow', shine(box(0.38, 0.05, 0.3, (0.35, -0.66, 0.68), soft=0.02, steps=1), box(0.05, 0.38, 0.3, (0.775, 0, 0.68), soft=0.02, steps=1), disc(0.125, 0.05, (0, -0.645, 1.36), WALL)), ao=False)


def barn():
    h = 1.12
    parts = [slab(1.7, 1.35, h + 0.1, (0, 0, h / 2 - 0.05), '#B23F30', '#E36A4B', soft=0.08, steps=2), paint(prism(1.66, 1.31, 0.72, (0, 0, h - 0.02)), '#E36A4B'),
             *roof(2.1, 0.85, 1.67, h - 0.07, '#6A5552', '#AD988A'),
             slab(0.9, 0.08, 0.86, (0, -0.68, 0.42), WALL_TOP), slab(0.74, 0.08, 0.72, (0, -0.7, 0.38), '#8E2E24', '#B04234'), disc(0.2, 0.07, (0, -0.665, h + 0.27), WALL_TOP)]
    for s in (-1, 1):
        parts.append(slab(0.08, 0.05, 0.92, (0, -0.745, 0.38), WALL_TOP, turn=(0, s * 0.78, 0), soft=0.02))
    for x, y, r in ((1.14, -0.3, 0.3), (1.17, 0.32, 0.28)):
        hay = lathe([(r * 0.8, -0.21), (r, -0.15), (r, 0.15), (r * 0.8, 0.21)], 14, (x, y, r - 0.05), (math.pi / 2, 0, 0.5))
        parts.append(paint(hay, '#CE9834', '#F7D272', 0.15))
    return done('barn', *parts)


def barn_glow():
    return done('barn_glow', shine(disc(0.145, 0.06, (0, -0.695, 1.39), WALL)), ao=False)


def windmill():
    parts = [paint(lathe([(0.8, -0.08), (0.86, 0), (0.84, 0.2), (0.74, 0.29)], 22), STONE, STONE_TOP),
             paint(lathe([(0.69, 0.2), (0.66, 0.6), (0.57, 1.15), (0.5, 1.65), (0.49, 2.02)], 22), WALL, WALL_TOP),
             paint(lathe([(0.5, 1.98), (0.67, 1.97), (0.7, 2.03), (0.6, 2.22), (0.4, 2.48), (0.17, 2.68), (0.03, 2.73)], 22), ROOF, ROOF_TOP),
             paint(ball(0.07, (0, 0, 2.76), detail=2), '#FFF8E6'),
             slab(0.38, 0.14, 0.46, (0, -0.63, 0.5), INK, INK_TOP, turn=(-0.1, 0, 0)), disc(0.19, 0.14, (0, -0.605, 0.72), INK_TOP),
             disc(0.17, 0.12, (0, -0.55, 1.28), WOOD, WOOD_TOP),
             paint(lathe([(0.09, 0), (0.08, 0.42)], 10, (0, -0.4, 1.88), (math.pi / 2, 0, 0)), WOOD, WOOD_TOP)]
    return done('windmill', *parts)


def windmill_glow():
    return done('windmill_glow', shine(disc(0.12, 0.07, (0, -0.595, 1.28), WALL)), ao=False)


def windmill_spin():
    parts = [paint(ball(0.13, (0, -0.02, 0)), ROOF, ROOF_TOP)]
    for i in range(4):
        arm = join(slab(0.075, 0.06, 1.32, (0, 0, 0.68), WOOD, WOOD_TOP, soft=0.025), slab(0.36, 0.045, 0.98, (0.2, -0.02, 0.84), '#F0E3C0', '#FFFBEC', soft=0.022),
                   *[slab(0.38, 0.06, 0.045, (0.2, -0.035, z), WOOD_TOP, soft=0.015) for z in (0.6, 0.84, 1.08)])
        parts.append(place(arm, turn=(0, i * TAU / 4, 0)))
    return done('windmill_spin', *parts, ao=False)


def tower(z):
    """등대 몸통의 반지름"""
    return 0.57 - 0.105 * (z - 0.28) + 0.03 * max(0, 0.7 - z)


def rings(count, colors):
    parts = []
    for i in range(count):
        a, b = 0.26 + i * 0.46, 0.26 + (i + 1) * 0.46
        parts.append(paint(lathe([(tower(a), a), (tower((a + b) / 2) + 0.008, (a + b) / 2), (tower(b), b)], 22), *colors[i % 2]))
    return parts


def lighthouse():
    parts = [paint(lathe([(0.8, -0.08), (0.86, 0), (0.84, 0.22), (0.74, 0.32)], 22), STONE, STONE_TOP), *rings(5, ((WALL, WALL_TOP), ('#CF4A33', '#F0664A'))),
             paint(lathe([(0.34, 2.5), (0.47, 2.56), (0.5, 2.62), (0.46, 2.68)], 22), INK, INK_TOP),
             paint(lathe([(0.28, 3.06), (0.42, 3.07), (0.45, 3.12), (0.38, 3.24), (0.2, 3.42), (0.03, 3.48)], 22), ROOF, ROOF_TOP), paint(ball(0.065, (0, 0, 3.52)), '#FFF8E6'),
             slab(0.34, 0.14, 0.42, (0, -0.55, 0.5), INK, INK_TOP), disc(0.17, 0.14, (0, -0.55, 0.7), INK_TOP), disc(0.1, 0.08, (0, -0.45, 1.65), INK, INK_TOP)]
    for i in range(8):
        a = i * TAU / 8
        parts.append(paint(rod([(math.sin(a) * 0.44, math.cos(a) * 0.44, 2.64), (math.sin(a) * 0.44, math.cos(a) * 0.44, 2.84)], [0.018, 0.018], 5), INK, INK_TOP))
    parts.append(paint(lathe([(0.425, 2.83), (0.455, 2.83), (0.455, 2.865), (0.425, 2.865)], 22), INK_TOP))
    return done('lighthouse1', *parts)


def lighthouse_glow():
    return done('lighthouse_glow', shine(lathe([(0.2, 2.66), (0.25, 2.72), (0.25, 3.02), (0.2, 3.08)], 16)), ao=False)


def ruin():
    """아직 고치지 않은 등대: 색이 바래고 위가 무너져 있습니다."""
    parts = [paint(lathe([(0.8, -0.08), (0.86, 0), (0.84, 0.22), (0.74, 0.32)], 22), '#7D706B', '#B8A893'), *rings(3, (('#A59F8E', '#D8D1BC'), ('#94685C', '#BD8878')))]
    for i in range(6):
        a = i * TAU / 6
        parts.append(slab(0.25, 0.15, 0.24 + dice.random() * 0.36, (math.sin(a) * 0.35, math.cos(a) * 0.35, 1.68), '#A59F8E', '#D8D1BC', turn=(0, 0, -a), soft=0.05))
    parts += [slab(0.34, 0.14, 0.42, (0, -0.55, 0.5), INK, '#2C5D66'), disc(0.17, 0.14, (0, -0.55, 0.7), '#2C5D66'),
              paint(ball(0.23, (0.88, -0.4, 0.1), (1, 0.9, 0.8)), '#7D706B', '#CDBFA8'), paint(ball(0.16, (0.62, -0.78, 0.07), (1.1, 0.9, 0.8)), '#94685C', '#BD8878'),
              paint(melt(ball(0.2, (-0.6, -0.5, 0.26)), ball(0.15, (-0.42, -0.68, 0.2)), grain=0.04, faces=160), '#3E8B41', '#A9D452')]
    return done('lighthouse0', *parts)


def lookout():
    parts = []
    for x in (-1, 1):
        for y in (-1, 1):
            parts.append(paint(rod([(x * 0.54, y * 0.54, -0.05), (x * 0.4, y * 0.4, 2.0)], [0.075, 0.06], 8), WOOD, WOOD_TOP))
    for z in (0.55, 1.2):
        for i in range(4):
            parts.append(place(slab(1.12 - z * 0.14, 0.06, 0.08, (0, 0.5 - z * 0.05, z), WOOD_TOP, soft=0.025, turn=(0, 0.3, 0)), turn=(0, 0, i * TAU / 4)))
    for i in range(5):
        parts.append(slab(0.27, 1.34, 0.11, ((i - 2) * 0.265, 0, 2.03), WOOD, '#D9AC78', soft=0.035))
    for i in range(4):
        parts.append(place(slab(1.2, 0.07, 0.08, (0, 0.6, 2.4), WOOD_TOP, soft=0.025), turn=(0, 0, i * TAU / 4)))
        parts.append(paint(rod([(0.6 * (1 if i % 2 else -1), 0.6 * (1 if i > 1 else -1), 2.05), (0.6 * (1 if i % 2 else -1), 0.6 * (1 if i > 1 else -1), 3.18)], [0.055, 0.05], 8), WOOD, WOOD_TOP))
    top = lathe([(0.9, 3.12), (1.1, 3.1), (1.13, 3.16), (0.95, 3.32), (0.55, 3.58), (0.2, 3.76), (0.04, 3.8)], 24)
    parts += [paint(top, '#1F7A7A', '#6CCBBB'), paint(ball(0.08, (0, 0, 3.84)), '#FFF8E6')]
    return done('lookout', *parts)


def lookout_glow():
    return done('lookout_glow', shine(ball(0.13, (0, 0, 2.95))), ao=False)


def market():
    parts = [slab(1.72, 0.52, 0.58, (0, -0.3, 0.28), WOOD, WOOD_TOP, soft=0.06, steps=2), slab(1.84, 0.62, 0.08, (0, -0.3, 0.59), '#C4925F', '#DDB07C', soft=0.03)]
    for x in (-0.8, 0.8):
        for y in (-0.45, 0.45):
            parts.append(paint(rod([(x, y, 0), (x, y, 1.3)], [0.05, 0.045], 8), WOOD, WOOD_TOP))
    for i in range(6):
        colors = ('#F6EBCD', '#FFFBEB') if i % 2 else ('#1E8583', '#55C4B6')
        x = -0.825 + i * 0.33
        parts.append(slab(0.34, 1.36, 0.09, (x, -0.05, 1.34), *colors, turn=(0.3, 0, 0), soft=0.04))
        # 앞으로 늘어진 둥근 차양 끝
        parts.append(paint(ball(0.165, (x, -0.72, 1.12), (1, 0.28, 0.8)), *colors))
    for i in range(9):
        c = (('#EE7426', '#FFA658'), ('#D42C4C', '#FF7F8C'), ('#EFAE28', '#FFE07A'))[i % 3]
        parts.append(paint(ball(0.1, (-0.62 + i * 0.155, -0.3 - (i % 2) * 0.12, 0.69)), *c))
    return done('market', *parts)


def market_glow():
    return done('market_glow', shine(ball(0.095, (0.8, -0.54, 1.05))), ao=False)


def post():
    parts = [slab(1.2, 1, 1.05, (0, 0, 0.47), '#23807F', '#56BBAF', soft=0.08, steps=2), paint(prism(1.16, 0.96, 0.52, (0, 0, 0.94)), '#56BBAF'), *roof(1.6, 0.62, 1.32, 0.92, '#DB9428', '#FBCB62', rows=3),
             slab(0.4, 0.08, 0.5, (-0.25, -0.51, 0.35), WALL_TOP), disc(0.2, 0.08, (-0.25, -0.51, 0.6), WALL_TOP),
             slab(0.52, 0.07, 0.36, (0, -0.55, 1.13), WALL_TOP), slab(0.3, 0.03, 0.035, (-0.115, -0.59, 1.17), ROOF, turn=(0, 0.6, 0), soft=0.01), slab(0.3, 0.03, 0.035, (0.115, -0.59, 1.17), ROOF, turn=(0, -0.6, 0), soft=0.01),
             slab(0.42, 0.08, 0.4, (0.3, -0.5, 0.6), WOOD, WOOD_TOP),
             paint(rod([(0.95, -0.4, -0.05), (0.95, -0.4, 0.6)], [0.06, 0.05], 8), WOOD, WOOD_TOP), slab(0.28, 0.38, 0.28, (0.95, -0.4, 0.7), ROOF, ROOF_TOP, soft=0.1, steps=2)]
    return done('post', *parts)


def post_glow():
    return done('post_glow', shine(box(0.3, 0.05, 0.28, (0.3, -0.53, 0.6), soft=0.02, steps=1)), ao=False)


def dock():
    parts = []
    for i in range(9):
        parts.append(slab(0.95 + dice.uniform(-0.03, 0.05), 0.275, 0.1, (dice.uniform(-0.03, 0.03), -i * 0.3, 0), WOOD, WOOD_TOP if i % 3 else '#D09E6C', turn=(0, 0, dice.uniform(-0.025, 0.025)), soft=0.035))
    for y in (-0.1, -1.3, -2.4):
        for x in (-0.5, 0.5):
            parts.append(paint(lathe([(0.075, -0.95), (0.07, 0.3), (0.075, 0.36), (0.045, 0.41)], 9, (x, y, 0)), '#5B3C2B', '#A87A55'))
    return done('dock', *parts, floor=False)


def hull(wide, long, deep, low, high, inside, rim):
    """앞뒤가 모이는 둥근 배. 앞은 -y"""
    n, verts, faces = 24, [], []
    levels = [(0.0, 0.05), (0.6, 0.0), (0.88, 0.35), (0.99, 0.78), (1.02, 0.84), (1.02, 1.0), (0.88, 1.0), (0.84, 0.6), (0.0, 0.6)]
    for k, z in levels:
        for i in range(n):
            a = i * TAU / n
            tip = abs(math.cos(a)) ** 4
            verts.append((math.sin(a) * wide * k * (1 - 0.18 * tip), -math.cos(a) * long * k, (z + 0.22 * tip * max(0, z - 0.5) * 2) * deep))
    for j in range(len(levels) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    mesh = bpy.data.meshes.new('hull')
    mesh.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new('hull', mesh)
    bpy.context.collection.objects.link(ob)
    apply(ob, 'WELD', merge_threshold=0.001)
    paint(ob, low, high)
    wood, edge = rgb(inside), rgb(rim)
    layer = ob.data.color_attributes['Color']
    for v in ob.data.vertices:
        r = math.hypot(v.co.x / wide, v.co.y / long)
        if v.co.z > deep * 0.5 and r < 0.8 or v.co.z > deep * 0.55 and r < 0.86:
            layer.data[v.index].color = (*wood, 1)
        elif v.co.z > deep * 0.82:
            layer.data[v.index].color = (*edge, 1)
    return ob


def vessel(name, low, high, cargo):
    parts = [hull(0.5, 1.12, 0.5, low, high, '#B07C52', '#FFF8E6'), paint(rod([(0, -0.15, 0.2), (0, -0.15, 2.32)], [0.055, 0.038], 8), WOOD, WOOD_TOP),
             paint(ball(0.06, (0, -0.15, 2.36)), '#FFC82E'), cargo]
    for ob in parts:
        ob.data.transform(Matrix.Translation((0, 0, -0.1)))
    return done(name, *parts, floor=False)


def boat():
    crate = join(slab(0.42, 0.42, 0.32, (0, -0.62, 0.6), WOOD, '#D9A46E', turn=(0, 0, -0.3), soft=0.05, steps=2), slab(0.45, 0.45, 0.05, (0, -0.62, 0.62), WOOD, turn=(0, 0, -0.3), soft=0.02))
    return vessel('boat', '#8E2E24', '#F0664A', crate)


def ship():
    return vessel('ship', '#1D5F6B', '#5CC2B4', slab(0.6, 0.5, 0.16, (0, -0.62, 0.54), WOOD, '#D9A46E', soft=0.05))


def sail():
    """바람을 안은 돛. 색은 게임에서 정합니다."""
    rows, cols, verts, faces = 7, 6, [], []
    for j in range(rows + 1):
        t = j / rows
        for i in range(cols + 1):
            u = i / cols
            wide = 1.12 * (1 - t) ** 0.8 + 0.02
            belly = 0.36 * math.sin(math.pi * u) ** 0.8 * math.sin(math.pi * min(1, 0.15 + t * 0.85)) ** 0.7
            verts.append((belly, -0.08 + wide * u, 0.62 + 1.55 * t + 0.08 * u))
    for j in range(rows):
        for i in range(cols):
            a = j * (cols + 1) + i
            faces.append((a, a + 1, a + cols + 2, a + cols + 1))
    mesh = bpy.data.meshes.new('sail')
    mesh.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new('sail', mesh)
    bpy.context.collection.objects.link(ob)
    apply(ob, 'SOLIDIFY', thickness=0.035)
    return done('sail', paint(ob, '#FFFFFF'), sharp=60, ao=False)


def rowboat():
    parts = [hull(0.36, 0.78, 0.32, '#1F7A7A', '#5CC8BA', '#8A5C40', '#FFF8E6'), slab(0.56, 0.17, 0.06, (0, -0.15, 0.25), WOOD_TOP, '#D9AC78', soft=0.02),
             paint(rod([(-0.05, 0.62, 0.36), (0.17, -0.5, 0.36)], [0.028, 0.028], 6), '#E3C892'), paint(ball(0.1, (0.19, -0.6, 0.36), (0.8, 1.5, 0.25)), '#E3C892', '#FFF1CC')]
    return done('rowboat', *parts, floor=False)


def fence():
    parts = [slab(1, 0.05, 0.075, (0, -0.03, z), '#EFE5C8', '#FFF8E6', soft=0.022) for z in (0.16, 0.32)]
    for x in (-0.42, 0, 0.42):
        parts.append(paint(lathe([(0.062, -0.03), (0.062, 0.37), (0.02, 0.455)], 6, (x, 0, 0), size=(1, 0.75, 1)), '#D8CBAA', '#FFFDF0'))
    return done('fence', *parts, ao=False)


def lamp():
    parts = [paint(lathe([(0.1, -0.03), (0.1, 0.05), (0.05, 0.1), (0.036, 0.5), (0.036, 0.9), (0.08, 0.94)], 9), INK, INK_TOP), paint(lathe([(0.05, 1.12), (0.19, 1.14), (0.18, 1.19), (0.09, 1.27), (0.02, 1.32)], 12), INK, INK_TOP)]
    return done('lamp', *parts, ao=False)


def lamp_glow():
    return done('lamp_glow', shine(ball(0.115, (0, 0, 1.05))), ao=False)


def flag():
    """펄럭이는 세모 깃발"""
    cols, verts, faces = 7, [], []
    for i in range(cols + 1):
        t = i / cols
        half, y = 0.25 * (1 - t) ** 0.9 + 0.012, math.sin(t * 5) * 0.06 * t
        for side in (-1, 1):
            verts += [(0.02 + 0.75 * t, y - 0.012, 1.6 + side * half), (0.02 + 0.75 * t, y + 0.012, 1.6 + side * half)]
    for i in range(cols):
        a, b = i * 4, i * 4 + 4
        faces += [(a, b, b + 2, a + 2), (a + 1, a + 3, b + 3, b + 1), (a, a + 1, b + 1, b), (a + 2, b + 2, b + 3, a + 3)]
    mesh = bpy.data.meshes.new('flag')
    mesh.from_pydata(verts, [], faces)
    cloth = bpy.data.objects.new('cloth', mesh)
    bpy.context.collection.objects.link(cloth)
    return done('flag', paint(cloth, '#E0492F', '#FF7A58'), paint(rod([(0, 0, -0.05), (0, 0, 1.88)], [0.045, 0.034], 8), WOOD, WOOD_TOP), paint(ball(0.06, (0, 0, 1.92)), '#FFF8E6'), ao=False)


def bench():
    parts = [slab(0.94, 0.15, 0.07, (0, y, 0.27), WOOD, WOOD_TOP, soft=0.028) for y in (-0.08, 0.09)] + [slab(0.94, 0.06, 0.12, (0, 0.17 + z * 0.12, 0.4 + z), WOOD, WOOD_TOP, soft=0.028, turn=(-0.15, 0, 0)) for z in (0, 0.16)]
    for x in (-0.36, 0.36):
        parts.append(slab(0.08, 0.3, 0.27, (x, 0, 0.12), INK, INK_TOP, soft=0.035))
        parts.append(slab(0.06, 0.05, 0.4, (x, 0.2, 0.4), INK, INK_TOP, soft=0.02, turn=(-0.15, 0, 0)))
    return done('bench', *parts, deep=0.3)


HOUSES = [lambda: house(1), lambda: house(2), house_glow, barn, barn_glow, windmill, windmill_glow, windmill_spin, ruin, lighthouse, lighthouse_glow, lookout, lookout_glow,
          market, market_glow, post, post_glow, dock, boat, ship, sail, rowboat, fence, lamp, lamp_glow, flag, bench]
