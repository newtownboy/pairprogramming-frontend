"""나무, 덤불, 바위. Blender의 위는 z이고 내보낼 때 y로 바뀝니다."""
from kit import *

LEAF, LEAF_TOP = '#3E8B41', '#A9D452'


def crown(name, spots, low, high, trunk, faces=400, seed=0, grain=0.055):
    """뭉게뭉게한 잎 덩어리를 한 껍질로 붙이고 줄기를 세웁니다."""
    leaves = melt(*[ball(r, (x, y, z), detail=2) for x, y, z, r in spots], grain=grain, faces=faces, smooth=3, wobble=0.035, seed=seed)
    paint(leaves, low, high, spots=0.12, seed=seed)
    return finish(join(leaves, trunk), name, sharp=75, deep=0.62, reach=0.55)


def trunk(tall, thick, lean=0.05):
    ob = rod([(0, 0, -0.12), (0, 0, 0.05), (lean * 0.4, 0, tall * 0.45), (lean, 0, tall)], [thick * 1.55, thick * 1.15, thick * 0.82, thick * 0.75], 8)
    return paint(ob, '#6B4733', '#9A6E4E')


def round_tree():
    spots = [(0, 0, 1.22, 0.5), (0.38, 0.08, 1.02, 0.34), (-0.36, 0.12, 1.06, 0.35), (0.06, -0.36, 1.02, 0.36), (-0.05, 0.36, 1.1, 0.34),
             (0.2, -0.12, 1.55, 0.33), (-0.22, 0.05, 1.5, 0.3), (0.3, 0.3, 1.3, 0.28), (-0.3, -0.26, 1.22, 0.29)]
    return crown('round', spots, LEAF, LEAF_TOP, trunk(0.9, 0.11), seed=1)


def blossom():
    spots = [(0, 0, 1.12, 0.44), (0.36, -0.1, 0.96, 0.31), (-0.36, 0.05, 1.0, 0.33), (0.02, 0.3, 1.02, 0.32), (0.0, -0.32, 0.98, 0.3), (0.12, 0, 1.4, 0.27)]
    return crown('blossom', spots, '#E08A80', '#FFE3D4', trunk(0.85, 0.1, 0.09), faces=330, seed=2)


def pine():
    """둥근 치마를 세 겹 겹친 바늘잎나무"""
    tiers = []
    for i, (r, z, h) in enumerate(((0.6, 0.42, 0.78), (0.47, 0.9, 0.72), (0.32, 1.36, 0.68))):
        tiers.append(lathe([(r * 0.55, z + 0.02), (r * 0.93, z), (r, z + 0.07), (r * 0.86, z + h * 0.3), (r * 0.5, z + h * 0.68), (r * 0.16, z + h * 0.97), (0.01, z + h)], 14, (0.015 * i, 0, 0)))
    leaves = melt(*tiers, grain=0.055, faces=330, smooth=2, wobble=0.05, seed=4)
    paint(leaves, '#1F6350', '#74B563', spots=0.12, seed=3)
    return finish(join(leaves, trunk(0.55, 0.1, 0)), 'pine', sharp=75, deep=0.6, reach=0.5)


def bush():
    ob = melt(ball(0.28, (0, 0, 0.17)), ball(0.21, (0.25, -0.08, 0.13)), ball(0.2, (-0.23, 0.04, 0.12)), ball(0.17, (0.05, -0.2, 0.11)), ball(0.17, (0.04, 0.08, 0.32)),
              grain=0.035, faces=170, smooth=3, wobble=0.02, seed=5)
    return finish(paint(ob, LEAF, LEAF_TOP, 0.12), 'bush', sharp=75, deep=0.55, reach=0.35)


def tuft():
    """폭신한 풀 다발. 많이 심으므로 가볍게"""
    parts = []
    for i in range(5):
        a = i * TAU / 5 + 0.4
        parts.append(blade(0.085, 0.24 + 0.05 * (i % 2), 0.55, (math.sin(a) * -0.03, math.cos(a) * 0.03, -0.02), a))
    return finish(paint(join(*parts), '#6AA63F', '#CBE46C'), 'tuft', sharp=80, ao=False)


def petals(r, at, low, high):
    """다섯 갈래로 둥근 꽃 한 송이"""
    rim = []
    for i in range(15):
        k, a = (0.5 if i % 3 == 0 else 1) * r, (i + (0, -0.2, 0.2)[i % 3]) * TAU / 15
        rim.append((math.sin(a) * k, math.cos(a) * k, 0.016 if i % 3 else 0))
    mesh = bpy.data.meshes.new('petals')
    mesh.from_pydata([(0, 0, 0.02), *rim], [], [(0, (i + 1) % 15 + 1, i + 1) for i in range(15)])
    ob = bpy.data.objects.new('petals', mesh)
    bpy.context.collection.objects.link(ob)
    thin(ob)
    return paint(place(ob, at), low, high)


def flower():
    parts = []
    for i, (x, y) in enumerate(((-0.12, -0.05), (0.12, -0.1), (0.02, 0.13))):
        parts.append(paint(blade(0.032, 0.27, 0, (x, y, -0.02), 0.6, 2), '#5D9A3B', '#8CC04C'))
        parts.append(petals(0.085, (x, y, 0.25), ('#FFE9CF', '#FF9C86', '#FFE9CF')[i], ('#FFFBEF', '#FFC0AE', '#FFFBEF')[i]))
        parts.append(paint(trim(ball(0.036, (x, y, 0.262), detail=1), 0.262), '#F0A62A', '#FFC94F'))
    return finish(join(*parts), 'flower', sharp=80, ao=False)


ROCK, ROCK_TOP = '#8C7A72', '#E6D6BA'


def rock(name, blobs, faces, seed, grain=0.05, moss=None):
    ob = melt(*[ball(1, at, size, detail=2) for at, size in blobs], grain=grain, faces=faces, smooth=3, wobble=0.09, seed=seed)
    paint(ob, ROCK, ROCK_TOP, 0.14, seed)
    if moss:
        recolor(ob, lambda at, way: '#A3CB55' if way.z > 0.75 and at.z > moss else None)
    return finish(ob, name, sharp=75, deep=0.5, reach=0.5)


def stone():
    return rock('stone', [((0, 0, 0.09), (0.32, 0.27, 0.22)), ((0.16, 0.1, 0.05), (0.17, 0.16, 0.14))], 130, 6, 0.04)


def crag():
    return rock('crag', [((0, 0, 0.3), (0.5, 0.47, 0.78)), ((0.46, -0.24, 0.1), (0.36, 0.34, 0.4)), ((-0.2, 0.2, 0.15), (0.4, 0.36, 0.5))], 340, 7, 0.075)


def arch():
    return rock('arch', [((-1.15, 0, 0.6), (0.62, 0.72, 1.5)), ((1.15, -0.1, 0.5), (0.56, 0.64, 1.45)), ((0, 0, 2.02), (1.5, 0.72, 0.42)), ((-0.9, 0, 1.7), (0.6, 0.66, 0.6)), ((0.95, 0, 1.7), (0.55, 0.6, 0.55)), ((2.1, -0.4, 0.05), (0.36, 0.34, 0.3))], 900, 8, 0.12, moss=1.9)


def islet():
    sand = paint(melt(ball(1.5, (0, 0, 0), (1.25, 1, 0.33), detail=3), grain=0.14, faces=260, wobble=0.1, seed=9), '#CDB083', '#F3E5C1')
    grass = paint(melt(ball(1, (-0.1, 0.1, 0.27), (1.2, 0.95, 0.34), detail=3), grain=0.1, faces=240, wobble=0.1, seed=10), LEAF, '#ADD355')
    parts = [sand, grass]
    for x, y, lean, tall in ((-0.35, 0.15, -0.5, 1.9), (0.3, -0.1, 0.42, 1.65)):
        points = [(x + lean * (t / 6) ** 2, y, 0.35 + tall * t / 6) for t in range(7)]
        parts.append(paint(rod(points, [0.1 - 0.006 * t for t in range(7)], 8), '#8A6248', '#CDA377'))
        tx, _, tz = points[-1]
        for i in range(7):
            a = i * TAU / 7
            palm = leaf(0.34, 0.95, 0.4, thick=0.025, lean=0.75)
            for v in palm.data.vertices:
                out = max(0, -v.co.y)
                v.co.z -= 0.75 * v.co.y ** 2
            parts.append(paint(place(palm, (tx, y, tz), (0, 0, a)), '#3F8F48', '#A9D65C'))
        for i in range(3):
            parts.append(paint(ball(0.1, (tx + math.sin(i * 2.1) * 0.13, y + math.cos(i * 2.1) * 0.13, tz - 0.06), detail=1), '#7B4C32', '#A06A48'))
    return finish(join(*parts), 'islet', sharp=75, deep=0.45, reach=0.6)


def sheep():
    wool = melt(*[ball(r, at, detail=2) for at, r in (((0, 0, 0.42), 0.27), ((0, 0.2, 0.43), 0.24), ((0, -0.2, 0.44), 0.24), ((0.16, 0.05, 0.42), 0.21), ((-0.16, 0.05, 0.42), 0.21), ((0.1, 0.15, 0.56), 0.17), ((-0.1, -0.1, 0.57), 0.17), ((0, -0.36, 0.66), 0.13))],
                grain=0.04, faces=460, smooth=2)
    paint(wool, '#D9D0BC', '#FFFDF2')
    dark, light = '#3B4A4E', '#647779'
    parts = [wool, paint(ball(0.16, (0, -0.46, 0.54), (0.82, 1.1, 0.95)), dark, light)]
    for s in (-1, 1):
        parts.append(paint(ball(0.07, (s * 0.17, -0.42, 0.58), (1.2, 0.6, 0.5), (0, s * 0.5, 0), detail=1), dark, light))
        parts.append(paint(ball(0.022, (s * 0.075, -0.61, 0.58), detail=1), '#F3F6E9'))
        for y in (-0.2, 0.2):
            parts.append(paint(rod([(s * 0.13, y, 0), (s * 0.13, y, 0.3)], [0.05, 0.045], 6), dark))
    return finish(join(*parts), 'sheep', sharp=75, deep=0.4, reach=0.3)


def gull():
    parts = [paint(ball(1, size=(0.075, 0.2, 0.065)), '#DDE5DE', '#FFFFFF')]
    for s in (-1, 1):
        parts.append(paint(ball(1, (s * 0.2, 0, 0.055), (0.22, 0.075, 0.018), (0, -s * 0.33, 0)), '#F3F6E9', '#FFFFFF'))
        parts.append(paint(ball(1, (s * 0.44, 0.03, 0.085), (0.13, 0.05, 0.014), (0, s * 0.12, 0), detail=1), '#6F7F80', '#93A3A3'))
    parts.append(paint(lathe([(0.02, 0), (0.004, 0.07)], 5, (0, -0.19, 0), (math.pi / 2, 0, 0)), '#F0A62A'))
    return finish(join(*parts), 'gull', sharp=75, ao=False)


NATURE = [round_tree, blossom, pine, bush, tuft, flower, stone, crag, arch, islet, sheep, gull]
