"""갈림길 섬의 모델. 앞은 -y. 흰 석회 절벽, 푸른 바위, 지붕 색이 저마다 다른 집."""
from kit import *
from houses import INK, INK_TOP, WALL, WALL_TOP, WOOD, WOOD_TOP, disc, done, shine, slab

LIME, LIME_TOP = '#9FB2BA', '#EDEBDF'
SLATE, SLATE_TOP = '#50636F', '#A3B7BB'
MOSS = '#7FB39A'
CREAM, CREAM_TOP = '#DDE3DA', '#FBFAEF'
# 지붕 색. 문패 테두리와 같은 색이라 집을 색으로도 찾습니다(src/view/town.ts의 ROOFS와 맞춥니다).
ROOFS = [('#17696F', '#45B3AC'), ('#6B3F78', '#B181BC'), ('#24477A', '#6A97CC'), ('#3F7340', '#8DBE72'), ('#A33F5C', '#E98A9B')]


def base(w, d, at=(0, 0)):
    """길보다 높은 땅에 걸쳐 서므로 주춧돌이 깊습니다."""
    return slab(w, d, 0.75, (*at, -0.24), SLATE, SLATE_TOP, soft=0.07)


def eaves(w, h, d, z, color, at=(0, 0), rows=3):
    """널을 세 단으로 겹친 맞배지붕"""
    parts, ang = [], math.atan2(h, w / 2)
    long = math.hypot(w / 2, h)
    for s in (-1, 1):
        for i in range(rows):
            t = (i + 0.5) / rows
            parts.append(paint(box(long / rows + 0.1, d - 0.03 * i, 0.11, (at[0] + s * w / 2 * t, at[1], z + h * (1 - t) + 0.05), (0, s * (ang - 0.1), 0), 0.04, 1), *color))
    parts.append(slab(0.17, d + 0.08, 0.13, (*at, z + h + 0.1), *color, soft=0.05))
    return parts


def door(x, y, z=0.4, color=(INK, INK_TOP)):
    return [slab(0.36, 0.09, 0.5, (x, y, z), *color), disc(0.18, 0.09, (x, y, z + 0.25), color[1]), paint(ball(0.035, (x + 0.1, y - 0.06, z + 0.06), detail=1), '#F3F6E9')]


def frame(x, y, z, w=0.36, h=0.36):
    return slab(w, 0.08, h, (x, y, z), WOOD, WOOD_TOP, soft=0.03)


def pane(x, y, z, w=0.24, h=0.24):
    return box(w, 0.05, h, (x, y - 0.04, z), soft=0.02, steps=1)


def home1():
    """뾰족집: 좁고 높다."""
    return done('home1', base(1.34, 1.24), slab(1.12, 1.05, 1.2, (0, 0, 0.7), CREAM, CREAM_TOP, soft=0.07), paint(prism(1.1, 1.03, 1.0, (0, 0, 1.26)), CREAM_TOP),
                *eaves(1.5, 1.2, 1.36, 1.16, ROOFS[0]), *door(-0.2, -0.53), frame(0.3, -0.52, 0.72), disc(0.17, 0.08, (0, -0.52, 1.5), WOOD, WOOD_TOP))


def home1_glow():
    return done('home1_glow', shine(pane(0.3, -0.52, 0.72), disc(0.11, 0.05, (0, -0.56, 1.5), WALL)), ao=False)


def home2():
    """둥근 집: 고깔 지붕을 썼다."""
    roof = [paint(lathe([(0.98 - i * 0.3, 1.02 + i * 0.4), (1.02 - i * 0.3, 1.08 + i * 0.4), (0.62 - i * 0.29, 1.56 + i * 0.4)], 18), *ROOFS[1]) for i in range(3)]
    return done('home2', paint(lathe([(0.84, -0.6), (0.86, 0.06), (0.8, 0.14)], 18), SLATE, SLATE_TOP), paint(lathe([(0.75, 0.05), (0.73, 0.6), (0.7, 1.15)], 18), WALL, WALL_TOP), *roof,
                paint(ball(0.09, (0, 0, 2.42), detail=1), '#F3F6E9'), *door(0, -0.72), frame(-0.47, -0.55, 0.72, 0.3, 0.34), frame(0.47, -0.55, 0.72, 0.3, 0.34))


def home2_glow():
    return done('home2_glow', shine(pane(-0.47, -0.55, 0.72, 0.2, 0.24), pane(0.47, -0.55, 0.72, 0.2, 0.24)), ao=False)


def home3():
    """배 지붕집: 뒤집은 배를 지붕으로 얹었다."""
    n, verts, faces = 9, [], []
    for j, (y, k) in enumerate(((-0.86, 0.72), (-0.78, 0.9), (-0.3, 1), (0.3, 1), (0.78, 0.9), (0.86, 0.72))):
        for i in range(n):
            a = math.pi * i / (n - 1)
            verts.append((math.cos(a) * 0.98 * k, y, 0.86 + math.sin(a) ** 0.8 * 0.82 * k))
    for j in range(5):
        for i in range(n - 1):
            a = j * n + i
            faces.append((a, a + 1, a + n + 1, a + n))
    faces += [tuple(range(n)), tuple(reversed(range(5 * n, 6 * n))), tuple(i for j in range(6) for i in ([j * n] if j else [0])) + tuple(j * n + n - 1 for j in reversed(range(6)))]
    mesh = bpy.data.meshes.new('hull')
    mesh.from_pydata(verts, [], faces)
    hull = bpy.data.objects.new('hull', mesh)
    bpy.context.collection.objects.link(hull)
    return done('home3', base(1.72, 1.3), slab(1.5, 1.12, 0.9, (0, 0, 0.5), CREAM, CREAM_TOP, soft=0.07), paint(hull, *ROOFS[2]),
                slab(0.12, 1.78, 0.12, (0, 0, 1.7), WOOD, WOOD_TOP), slab(1.94, 0.1, 0.1, (0, -0.8, 0.88), WALL_TOP, soft=0.03), disc(0.19, 0.08, (0, -0.85, 1.28), WOOD, WOOD_TOP),
                *door(-0.34, -0.57), frame(0.33, -0.56, 0.6, 0.5, 0.36))


def home3_glow():
    return done('home3_glow', shine(pane(0.33, -0.56, 0.6, 0.38, 0.24), disc(0.12, 0.05, (0, -0.9, 1.28), WALL)), ao=False)


def home4():
    """두 지붕집: 낮은 칸이 옆에 붙었다."""
    return done('home4', base(1.8, 1.24), slab(0.98, 1.08, 1.0, (-0.34, 0, 0.6), WALL, WALL_TOP, soft=0.07), paint(prism(0.96, 1.06, 0.66, (-0.34, 0, 1.06)), WALL_TOP), *eaves(1.3, 0.78, 1.38, 1.0, ROOFS[3], (-0.34, 0)),
                slab(0.72, 0.92, 0.64, (0.5, 0.02, 0.42), WALL, WALL_TOP, soft=0.06), paint(box(0.92, 1.14, 0.11, (0.56, 0.02, 0.86), (0, 0.32, 0), 0.04, 1), *ROOFS[3]),
                *door(-0.34, -0.55), frame(0.5, -0.45, 0.5, 0.36, 0.3), disc(0.15, 0.08, (-0.34, -0.55, 1.22), WOOD, WOOD_TOP), slab(0.22, 0.22, 0.6, (-0.62, 0.28, 1.6), SLATE, SLATE_TOP))


def home4_glow():
    return done('home4_glow', shine(pane(0.5, -0.45, 0.5, 0.25, 0.2), disc(0.1, 0.05, (-0.34, -0.59, 1.22), WALL)), ao=False)


def home5():
    """차양집: 납작한 지붕과 화분"""
    parts = [base(1.5, 1.26), slab(1.3, 1.08, 1.16, (0, 0, 0.68), CREAM, CREAM_TOP, soft=0.08), slab(1.52, 1.3, 0.16, (0, 0, 1.3), *ROOFS[4], soft=0.06), slab(1.3, 1.08, 0.16, (0, 0, 1.42), *ROOFS[4], soft=0.06), slab(0.6, 0.56, 0.36, (0.2, 0.12, 1.62), CREAM, CREAM_TOP, soft=0.06), slab(0.76, 0.72, 0.12, (0.2, 0.12, 1.84), *ROOFS[4], soft=0.05)]
    for i in range(5):
        parts.append(slab(0.27, 0.46, 0.06, (-0.52 + i * 0.26, -0.72, 0.98), *(ROOFS[4] if i % 2 else (CREAM, CREAM_TOP)), turn=(0.42, 0, 0), soft=0.02))
    return done('home5', *parts, *door(-0.28, -0.55, 0.36), frame(0.32, -0.54, 0.58, 0.42, 0.34))


def home5_glow():
    return done('home5_glow', shine(pane(0.32, -0.54, 0.58, 0.3, 0.22)), ao=False)


def crate(x, y, z, k=1.0, turn=0.0):
    ob = join(slab(0.34, 0.34, 0.3, (0, 0, 0.15), '#A4703F', '#DDAE72', soft=0.03), slab(0.09, 0.36, 0.32, (0, 0, 0.15), '#EFE3C4', '#FBF6E4', soft=0.02))
    return place(ob, (x, y, z), (0, 0, turn), k)


def depot():
    """소포를 쌓아 두는 부두 창고. 줄무늬 천막이라 집과 다르게 보입니다."""
    parts = [base(1.9, 1.3), slab(1.8, 1.2, 0.1, (0, 0, 0.16), WOOD, WOOD_TOP, soft=0.03)]
    for x in (-0.8, 0.8):
        for y, tall in ((-0.5, 1.28), (0.5, 1.6)):
            parts.append(paint(rod([(x, y, 0.1), (x, y, tall)], [0.055, 0.05], 7), WOOD, WOOD_TOP))
    for i in range(6):
        color = ('#D8513B', '#F4806A') if i % 2 else ('#EFE9D6', '#FFFDF2')
        parts.append(slab(0.32, 1.42, 0.08, (-0.8 + i * 0.32, 0, 1.5), *color, turn=(0.31, 0, 0), soft=0.03))
    parts += [crate(-0.52, 0.2, 0.2, 1.1, 0.1), crate(-0.08, 0.26, 0.2, 1, -0.15), crate(-0.32, 0.22, 0.53, 0.95, 0.3), crate(0.5, 0.18, 0.2, 1.25, 0.2), crate(0.48, -0.26, 0.2, 0.8, -0.3)]
    return done('depot', *parts)


def pier():
    """절벽에서 바다로 나가는 나무 다리. 앞(-y)이 바다"""
    parts = []
    for i in range(15):
        parts.append(slab(0.98 + (i * 7 % 5) * 0.02, 0.29, 0.1, ((i * 5 % 3 - 1) * 0.02, -i * 0.31, 0), WOOD, '#D3A672' if i % 3 else WOOD_TOP, soft=0.03))
    for y in (-1.4, -2.8, -4.2):
        for x in (-0.52, 0.52):
            parts.append(paint(rod([(x, y, -1.9), (x, y, 0.42)], [0.08, 0.07], 8), '#5B3C2B', '#A87A55'))
    for x in (-0.52, 0.52):
        parts.append(paint(rod([(x, -1.4, 0.34), (x, -2.1, 0.22), (x, -2.8, 0.34), (x, -3.5, 0.22), (x, -4.2, 0.34)], [0.025] * 5, 5), '#EFE3C4'))
    return done('pier', *parts, floor=False)


def slate(name, blobs, faces, seed):
    ob = melt(*[ball(1, at, size, turn, detail=2) for at, size, turn in blobs], grain=0.05, faces=faces, smooth=1, wobble=0.12, seed=seed)
    paint(ob, SLATE, SLATE_TOP, 0.12, seed)
    recolor(ob, lambda at, way: MOSS if way.z > 0.86 and at.z > 0.3 else None)
    trim(ob, -0.12)
    return finish(ob, name, sharp=32, deep=0.55, reach=0.4)


def rock1():
    return slate('rock1', [((-0.08, 0.05, 0.18), (0.36, 0.31, 0.46), (0, 0.15, 0.2)), ((0.24, -0.14, 0.08), (0.23, 0.24, 0.28), (0, 0, 0))], 150, 31)


def rock2():
    return slate('rock2', [((0, 0.1, 0.1), (0.44, 0.27, 0.33), (0, 0, 0.4)), ((-0.16, -0.2, 0.05), (0.24, 0.2, 0.22), (0, 0, 0))], 130, 32)


def rock3():
    return slate('rock3', [((-0.2, 0.1, 0.14), (0.21, 0.23, 0.5), (0, -0.2, 0)), ((0.13, 0.05, 0.12), (0.24, 0.23, 0.36), (0, 0.2, 0)), ((0.02, -0.24, 0.03), (0.2, 0.17, 0.2), (0, 0, 0))], 170, 33)


def stack():
    """바다에 선 흰 돌기둥"""
    ob = melt(ball(1, (0, 0, 0.5), (0.5, 0.46, 1.1), detail=2), ball(1, (0.45, -0.2, 0), (0.42, 0.4, 0.55), detail=2), ball(1, (0, 0, 1.4), (0.52, 0.46, 0.22), detail=2), grain=0.09, faces=300, wobble=0.12, seed=35, smooth=2)
    paint(ob, LIME, LIME_TOP, 0.08, 35)
    recolor(ob, lambda at, way: MOSS if way.z > 0.7 and at.z > 1.3 else None)
    return finish(ob, 'stack', sharp=40, deep=0.4, reach=0.5)


def cypress():
    """바람에 살짝 기운 가는 나무"""
    crown = paint(melt(ball(1, (0, 0, 0.75), (0.27, 0.27, 0.55), detail=2), ball(1, (0.05, 0, 1.3), (0.2, 0.2, 0.55), detail=2), ball(1, (0.13, 0, 1.8), (0.1, 0.1, 0.34), detail=2), grain=0.06, faces=230, wobble=0.09, seed=36), '#1F5A55', '#5FA58A')
    return finish(join(crown, paint(rod([(0, 0, -0.1), (0, 0, 0.4)], [0.07, 0.06], 6), WOOD, WOOD_TOP)), 'cypress', sharp=75, deep=0.4, reach=0.4)


def heather():
    """보랏빛 꽃 덤불"""
    parts = [paint(melt(ball(1, (0, 0, 0.05), (0.2, 0.18, 0.13), detail=2), grain=0.05, faces=50), '#3E7A6A', '#6FA98B')]
    for i in range(9):
        a, r = i * 2.4, 0.05 + 0.1 * (i % 3) / 2
        x, y = math.sin(a) * r, math.cos(a) * r
        parts.append(paint(rod([(x, y, 0.08), (x * 1.5, y * 1.5, 0.24), (x * 1.8, y * 1.8, 0.36)], [0.035, 0.045, 0.012], 4), '#8A62A8', '#D7B0E6'))
    return finish(join(*parts), 'heather', sharp=75, deep=0.35, reach=0.2)


def reed():
    parts = []
    for i in range(7):
        a = i * 2.4
        parts.append(paint(blade(0.05, 0.42 + (i % 3) * 0.12, 0.35, (math.sin(a) * 0.08, math.cos(a) * 0.08, 0), a), '#6E9A7B', '#C7D9A4'))
    return finish(join(*parts), 'reed', sharp=75, ao=False)


def rope():
    """기둥 하나와 다음 기둥까지 늘어진 밧줄. 한 칸 길이"""
    return done('rope', paint(rod([(-0.5, 0, -0.1), (-0.5, 0, 0.4)], [0.055, 0.045], 6), '#8C7B6C', '#D9CDB8'),
                paint(rod([(-0.5, 0, 0.33), (-0.25, 0, 0.23), (0, 0, 0.2), (0.25, 0, 0.23), (0.5, 0, 0.33)], [0.02] * 5, 4), '#C9B083', '#EFE0B8'), deep=0.2)


def shell():
    """이 섬의 돈인 부채꼴 조개"""
    parts = []
    for i in range(7):
        a = (i - 3) * 0.36
        x, z = math.sin(a), math.cos(a)
        parts.append(rod([(0, 0, 0), (x * 0.1, -0.035, z * 0.1), (x * 0.2, -0.02, z * 0.2)], [0.014, 0.036, 0.03], 5))
    return finish(join(paint(join(*parts), '#E8735E', '#FFE0CB'), paint(box(0.13, 0.05, 0.05, (0, 0, 0.0), soft=0.02, steps=1), '#FFF1E0')), 'shell', sharp=60, deep=0.3, reach=0.1)


def raft():
    parts = []
    for i in range(6):
        parts.append(paint(rod([(-0.55 + i * 0.22, -0.72 - (i % 2) * 0.06, 0), (-0.55 + i * 0.22, 0.72 + (i % 3) * 0.04, 0)], [0.115, 0.115], 8), WOOD, '#D3A672' if i % 2 else WOOD_TOP))
    for y in (-0.42, 0.42):
        parts.append(slab(1.36, 0.12, 0.07, (0, y, 0.12), '#EFE3C4', '#FBF6E4', soft=0.02))
    parts.append(paint(rod([(0.5, 0.55, 0), (0.5, 0.55, 1.5)], [0.045, 0.035], 6), WOOD, WOOD_TOP))
    flag = slab(0.52, 0.03, 0.36, (0.25, 0.55, 1.28), '#D8513B', '#F4806A', soft=0.01)
    return done('raft', *parts, flag, floor=False)


def postbox():
    return done('postbox', paint(lathe([(0.3, -0.3), (0.32, 0.08), (0.24, 0.14)], 14), SLATE, SLATE_TOP), paint(lathe([(0.21, 0.1), (0.21, 0.95), (0.27, 0.97), (0.27, 1.04), (0.2, 1.16), (0.05, 1.24)], 16), '#B8322B', '#F2604A'),
                slab(0.24, 0.06, 0.05, (0, -0.2, 0.82), INK), slab(0.2, 0.04, 0.24, (0, -0.2, 0.52), CREAM_TOP, soft=0.02), slab(0.05, 0.05, 0.3, (0.25, 0, 0.9), '#EFE3C4', soft=0.015))


def bridge():
    """꽃다리. 앞(-y) 끝이 작은 돌섬에 닿습니다."""
    parts, n = [], 12
    lift = lambda t: 0.55 * math.sin(math.pi * t) + 0.05
    for i in range(n):
        t = (i + 0.5) / n
        parts.append(slab(0.92, 0.3, 0.09, (0, -t * 3.3, lift(t)), WOOD, '#D9AE7C' if i % 2 else WOOD_TOP, turn=(-0.45 * math.cos(math.pi * t), 0, 0), soft=0.03))
    for s in (-0.46, 0.46):
        parts.append(paint(rod([(s, -t / 8 * 3.3, lift(t / 8) + 0.42) for t in range(9)], [0.04] * 9, 6), '#EFE3C4', '#FFFDF2'))
        for i in range(5):
            t = i / 4
            parts.append(paint(rod([(s, -t * 3.3, lift(t) - 0.1), (s, -t * 3.3, lift(t) + 0.44)], [0.045, 0.04], 6), '#EFE3C4', '#FFFDF2'))
        for i in range(17):
            t = (i + 0.5) / 17
            c = (('#E8708A', '#FFC1CC'), ('#F6EBCD', '#FFFFFF'), ('#8A62A8', '#D7B0E6'), ('#4F8F6A', '#8FC79A'))[i * 3 % 4]
            parts.append(paint(ball(0.085 + (i % 3) * 0.02, (s + dice_at(i, s) * 0.05, -t * 3.3, lift(t) + 0.4 + dice_at(i, 2) * 0.06), detail=1), *c))
    rock = paint(melt(ball(1, (0, -3.75, -0.75), (0.85, 0.75, 0.85), detail=2), grain=0.12, faces=220, wobble=0.16, seed=41), LIME, LIME_TOP)
    recolor(rock, lambda at, way: MOSS if way.z > 0.6 and at.z > -0.15 else None)
    for i in range(9):
        a = i * 2.4
        parts.append(paint(ball(0.09, (math.sin(a) * 0.4, -3.8 + math.cos(a) * 0.36, 0.1), detail=1), *(('#8A62A8', '#D7B0E6') if i % 2 else ('#E8708A', '#FFC1CC'))))
    return done('bridge', *parts, rock, floor=False)


def dice_at(i, k):
    return math.sin(i * 12.9 + k * 7.3)


def vane():
    return done('vane', paint(lathe([(0.34, -0.3), (0.36, 0.1), (0.24, 0.2)], 12), SLATE, SLATE_TOP), paint(rod([(0, 0, 0.1), (0, 0, 2.1)], [0.07, 0.045], 8), WOOD, WOOD_TOP),
                slab(0.6, 0.05, 0.05, (0, 0, 1.5), INK, INK_TOP, soft=0.015), slab(0.05, 0.6, 0.05, (0, 0, 1.5), INK, INK_TOP, soft=0.015), paint(ball(0.08, (0, 0, 2.12), detail=1), '#F3F6E9'))


def vane_spin():
    """물고기 모양 바람개비. 가운데가 축"""
    fish = paint(ball(1, (0, 0, 0), (0.42, 0.05, 0.19), detail=2), '#D8513B', '#F4806A')
    tail = [slab(0.3, 0.05, 0.13, (0.5, 0, s * 0.09), '#D8513B', '#F4806A', turn=(0, -s * 0.6, 0), soft=0.02) for s in (-1, 1)]
    return done('vane_spin', fish, *tail, slab(0.12, 0.06, 0.2, (0.02, 0, 0.17), '#FFFDF2', soft=0.02), paint(ball(0.04, (-0.24, -0.04, 0.04), detail=1), INK), ao=False)


def belltower():
    """종탑. 위가 트인 흰 탑에 큰 종이 걸린다."""
    parts = [slab(1.7, 1.7, 0.9, (0, 0, -0.18), SLATE, SLATE_TOP, soft=0.1), slab(1.42, 1.42, 0.16, (0, 0, 0.32), LIME, LIME_TOP, soft=0.05),
             slab(1.16, 1.16, 1.9, (0, 0, 1.3), CREAM, CREAM_TOP, soft=0.09, steps=2), slab(1.36, 1.36, 0.14, (0, 0, 2.28), LIME, LIME_TOP, soft=0.04), *door(0, -0.58, 0.66), disc(0.2, 0.09, (0, -0.58, 1.66), WOOD, WOOD_TOP)]
    for x in (-0.46, 0.46):
        for y in (-0.46, 0.46):
            parts.append(slab(0.2, 0.2, 1.0, (x, y, 2.82), CREAM, CREAM_TOP, soft=0.04))
    parts += [slab(1.3, 1.3, 0.14, (0, 0, 3.36), LIME, LIME_TOP, soft=0.04), paint(lathe([(0.86, 3.4), (0.9, 3.46), (0.62, 3.8), (0.3, 4.24), (0.05, 4.62)], 4, turn=(0, 0, math.pi / 4)), '#24477A', '#6A97CC'), paint(ball(0.09, (0, 0, 4.66), detail=2), '#FFF8E6'),
              slab(1.0, 0.09, 0.09, (0, 0, 3.2), WOOD, WOOD_TOP, soft=0.02)]
    return done('belltower', *parts)


def belltower_glow():
    return done('belltower_glow', shine(disc(0.14, 0.05, (0, -0.63, 1.66), WALL), box(1.0, 1.0, 0.05, (0, 0, 2.37), soft=0.01, steps=1)), ao=False)


def bell():
    """매달린 점이 원점"""
    return done('bell', paint(lathe([(0.03, -0.02), (0.13, -0.06), (0.2, -0.2), (0.24, -0.42), (0.34, -0.6), (0.36, -0.66), (0.28, -0.66)], 18), '#A9702A', '#F0C26A'), paint(ball(0.08, (0, 0, -0.68), detail=1), '#7B5138'), ao=False)


def lantern():
    return done('lantern', shine(paint(lathe([(0.08, 0), (0.16, 0.06), (0.17, 0.26), (0.1, 0.36), (0.02, 0.38)], 9), WALL)), ao=False)


TOWN = [home1, home1_glow, home2, home2_glow, home3, home3_glow, home4, home4_glow, home5, home5_glow, depot, pier, rock1, rock2, rock3, stack, cypress, heather, reed, rope, shell, raft, postbox, bridge, vane, vane_spin, belltower, belltower_glow, bell, lantern]
