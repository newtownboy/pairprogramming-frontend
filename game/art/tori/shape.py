"""토리 덩어리와 면 정리. 시트(art/sheets/otter.mjs)의 숫자를 100으로 나눈 크기입니다. 앞은 -Y, 위는 Z."""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

WHO = os.environ.get('WHO', 'tori')  # tori 해달, bori 하늘다람쥐, nari 레서판다

def spline(p, n):
    """점을 지나는 부드러운 곡선"""
    q = [p[0]] + list(p) + [p[-1]]; out = []
    for i in range(1, len(q) - 2):
        for k in range(n):
            t = k / n; a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
            out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(len(b))))
    return out + [tuple(p[-1])]

def obj(name, verts, faces):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts], [], faces); m.validate(); m.update()
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o

def loft(name, rows, seg, power=2.0, cap0=True, cap1=True, at=(0, 0, 0), step=6):
    """(높이, 반너비, 앞 깊이, 뒤 깊이) 줄을 이어 만든 덩어리"""
    rows = spline(rows, step) if step else rows; v, f = [], []
    for z, w, df, db in rows:
        for i in range(seg):
            a = i / seg * 2 * math.pi; c, s = math.cos(a), math.sin(a)
            x = math.copysign(abs(c) ** (2 / power), c) * max(w, .002); d = (df if s < 0 else db)
            v.append((at[0] + x, at[1] + math.copysign(abs(s) ** (2 / power), s) * max(d, .002), at[2] + z))
    n = len(rows)
    for r in range(n - 1):
        for i in range(seg):
            j = (i + 1) % seg; f.append((r * seg + i, (r + 1) * seg + i, (r + 1) * seg + j, r * seg + j))
    if cap0: f.append(tuple(range(seg)))
    if cap1: f.append(tuple(reversed(range((n - 1) * seg, n * seg))))
    o = obj(name, v, f); fix(o); return o

def fix(o):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=.004); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free()

def ball(at, r, rot=(0, 0, 0), seg=24, rings=16, name='ball'):
    b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=rings, radius=1)
    from mathutils import Euler
    r = (r, r, r) if isinstance(r, (int, float)) else r
    b.transform(Matrix.Translation(at) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*r, 1)))
    m = bpy.data.meshes.new(name); b.to_mesh(m); b.free(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o

def chain(points, n=8):
    """(x, y, z, 가로, 세로, 두께) 공을 촘촘히 이어 살덩어리를 만듭니다. 뒤의 복셀 합치기에서 한 몸이 됩니다."""
    return [ball(p[:3], p[3:6], seg=16, rings=10) for p in spline(points, n)]

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o

def melt(objs, name, voxel, smooth):
    """겹친 덩어리를 복셀로 합치고 이음매를 풀어 한 덩어리로 만듭니다."""
    o = join(objs, name)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = smooth
    bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s'); return o

def retopo(o, faces):
    """Quadriflow로 고른 사각형 면을 만들고, 원래 덩어리 표면에 다시 붙입니다."""
    hi = o.copy(); hi.data = o.data.copy(); bpy.context.collection.objects.link(hi); hi.name = o.name + '_hi'
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    # 왼쪽을 오른쪽의 거울로 바꿔 좌우를 꼭 맞춥니다. 가운데 점은 x=0으로 모읍니다.
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.triangulate(b, faces=b.faces)
    bmesh.ops.symmetrize(b, input=b.verts[:] + b.edges[:] + b.faces[:], direction='X', dist=.004)
    bmesh.ops.dissolve_degenerate(b, dist=.002, edges=b.edges[:]); bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary]); bmesh.ops.triangulate(b, faces=b.faces)
    bmesh.ops.recalc_face_normals(b, faces=b.faces); print('구멍', o.name, sum(not e.is_manifold for e in b.edges)); b.to_mesh(o.data); b.free()
    res = bpy.ops.object.quadriflow_remesh(mode='FACES', target_faces=faces, use_mesh_symmetry=True, smooth_normals=True, seed=3)
    s = o.modifiers.new('w', 'SHRINKWRAP'); s.target = hi; s.wrap_method = 'NEAREST_SURFACEPOINT'; bpy.ops.object.modifier_apply(modifier='w')
    quads = sum(len(p.vertices) == 4 for p in o.data.polygons)
    print(f'면정리 {o.name}: {len(hi.data.polygons)} -> {len(o.data.polygons)}면, 사각형 {quads}, {res}')
    bpy.data.objects.remove(hi); fix(o); return o

HEAD = [(3.38, 0, 0, 0), (3.31, .64, .56, .56), (2.93, 1.16, 1.01, 1.03), (2.40, 1.385, 1.17, 1.22), (1.90, 1.39, 1.12, 1.12), (1.54, 1.0, .80, .72), (1.43, 0, 0, 0)]
TORSO = [(1.74, 0, 0, 0), (1.64, .50, .42, .42), (1.22, .73, .62, .60), (.76, .81, .70, .66), (.36, .64, .56, .52), (.24, 0, 0, 0)]

def make_head():
    p = [loft('head', HEAD, 48, 2.15), ball(*{'tori': ((0, -1.09, 1.85), (.44, .37, .29)), 'nari': ((0, -1.08, 1.85), (.42, .36, .28)), 'bori': ((0, -1.08, 1.84), (.35, .33, .25))}[WHO])]
    head = retopo(melt(p, 'head', .042, 5), 780)
    # 귀와 삐친 털은 작아서 면 정리 때 뭉개집니다. 따로 만들어 머리에 꽂습니다.
    if WHO == 'nari':
        more = [tube([(s * .74, .04, 2.72, .40, .17), (s * .93, .04, 3.08, .36, .15), (s * 1.06, .04, 3.36, .24, .11), (s * 1.12, .04, 3.52, .11, .06), (s * 1.135, .04, 3.56, .02, .02)], 12) for s in (1, -1)]
        more.append(tube([(0, .02, 3.22, .15, .12), (.02, .02, 3.38, .10, .08), (.05, .02, 3.47, .02, .02)]))
        return join([head] + more, 'head')
    if WHO == 'bori':
        more = [ball((s * EAR[0], EAR[1], EAR[2]), (.21, .12, .22), (0, 0, s * .3), 12, 8) for s in (1, -1)]
        more += [tube([(s * .03, .02, 3.22, .13, .11), (s * .08, .02, 3.42, .10, .08), (s * .17, .02, 3.53, .02, .02)]) for s in (1, -1)]
        return join([head] + more, 'head')
    more = [ball((s * EAR[0], EAR[1], EAR[2]), (.235, .13, .225), (0, 0, s * .25), 12, 8) for s in (1, -1)]
    more.append(tube([(0, .02, 3.20, .21, .15), (0, .02, 3.42, .165, .12), (.03, .02, 3.57, .125, .10), (.05, .02, 3.655, .075, .06), (.055, .02, 3.685, .02, .02)]))
    for s in (1, -1): more.append(tube([(s * .10, .02, 3.20, .15, .13), (s * .22, .02, 3.37, .115, .10), (s * .32, .02, 3.46, .09, .08), (s * .385, .02, 3.50, .055, .05), (s * .405, .02, 3.512, .015, .015)]))
    return join([head] + more, 'head')

EAR = (1.10, .06, 3.02) if WHO == 'bori' else (1.20, .06, 2.86)
def tube(points, seg=8):
    """(x, y, z, 가로, 두께)를 잇는 휘어진 뿔"""
    rows = spline(points, 2); v, f = [], []; n = len(rows)
    for i, (x, y, z, w, t) in enumerate(rows):
        a, b = rows[max(i - 1, 0)], rows[min(i + 1, n - 1)]; d = Vector((b[0] - a[0], 0, b[2] - a[2])).normalized(); side = Vector((d.z, 0, -d.x))
        for k in range(seg):
            q = k / seg * 2 * math.pi; v.append(Vector((x, y, z)) + side * w * math.cos(q) + Vector((0, 1, 0)) * t * 1.35 * math.sin(q))
        if i: f += [((i - 1) * seg + k, (i - 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg, i * seg + k) for k in range(seg)]
    f.append(tuple(range((n - 1) * seg, n * seg))); o = obj('tuft', v, f); fix(o); return o

SHOULDER, ELBOW, HAND = Vector((.60, -.02, 1.42)), Vector((.93, -.05, 1.12)), Vector((1.24, -.09, .84))
def make_body():
    p = [loft('body', TORSO, 40)]
    for s in (1, -1):
        p += chain([(s * .50, 0, 1.46, .20, .20, .20), (s * .93, -.05, 1.12, .19, .19, .19), (s * 1.18, -.08, .90, .17, .17, .17)], 7)
        p += [ball((s * 1.245, -.09, .83), (.19, .175, .185)), ball((s * 1.13, -.24, .86), (.075, .085, .08))]
        p += [ball((s * .40, -.20, .19), (.335, .43, .20)), ball((s * .40, 0, .34), (.28, .28, .24))]
        p += [ball((s * .40 + d, -.55, .15), (.105, .10, .13)) for d in (-.19, 0, .19)]
    if WHO == 'nari': p += chain([(0, .42, .62, .30, .26, .28), (0, .85, .50, .40, .28, .35), (0, 1.35, .45, .46, .30, .41), (0, 1.75, .47, .40, .28, .36), (0, 2.0, .50, .22, .16, .2)], 7)
    elif WHO == 'bori':
        p += chain([(0, .42, .55, .30, .24, .22), (0, .80, .46, .44, .2, .2), (0, 1.16, .66, .60, .2, .22), (0, 1.38, .98, .60, .17, .24), (0, 1.46, 1.24, .38, .12, .14)], 7)
        # 날개막: 위팔에서 허리까지
        for s in (1, -1): p += chain([(s * .92, 0, 1.02, .14, .075, .14), (s * .84, 0, .80, .14, .07, .16), (s * .72, 0, .56, .14, .075, .14)], 7)
    else: p += chain([(0, .42, .62, .30, .24, .24), (0, .85, .40, .34, .24, .19), (0, 1.28, .22, .37, .24, .135), (0, 1.58, .13, .27, .16, .09)], 7)
    o = join(p, 'body')
    # 발바닥을 평평하게
    r = melt([o], 'body', .038, 6)
    for v in r.data.vertices: v.co.z = max(v.co.z, .012)
    r = retopo(r, 860)
    # 바지에 늘 가려지는 면은 지웁니다.
    if WHO != 'tori': return r
    b = bmesh.new(); b.from_mesh(r.data); bmesh.ops.delete(b, geom=[f for f in b.faces if all(.52 < v.co.z < 1.06 and abs(v.co.x) < .74 and abs(v.co.y) < .60 for v in f.verts)], context='FACES')
    b.to_mesh(r.data); b.free(); return r

def surf(o):
    return BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())

def ribbon(name, path, normals, w, t):
    """납작한 끈"""
    v, f = [], []; n = len(path)
    for i, p in enumerate(path):
        d = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized(); side = d.cross(normals[i]).normalized()
        for a, b in ((-w, 0), (-w * .7, t), (w * .7, t), (w, 0)): v.append(p + side * a + normals[i] * b)
        if i: f += [(4 * i - 4 + k, 4 * i - 3 + k, 4 * i + 1 + k, 4 * i + k) for k in range(3)]
    o = obj(name, v, f); return o

RADIO = Matrix.Translation((-.66, -.57, .60)) @ Matrix.Rotation(-.80, 4, 'Z') @ Matrix.Rotation(-.06, 4, 'X')
def make_clothes(body):
    if WHO != 'tori': return friend_clothes()
    out = {}
    PANTS = [(1.185, .735, .63, .61), (1.20, .795, .685, .665), (1.10, .80, .70, .675), (.76, .875, .765, .72), (.38, .72, .64, .60), (.25, .47, .42, .38), (.21, .02, .02, .02)]
    out['pants'] = loft('pants', PANTS, 26, 2.1, cap0=False, step=2)
    out['scarf'] = loft('scarf', [(1.60, .44, .38, .38), (1.56, .62, .55, .53), (1.43, .705, .63, .60), (1.30, .655, .58, .56), (1.26, .55, .48, .46)], 18, 2.1, False, False, step=2)
    k = [ball((0, .66, 1.36), (.10, .085, .10), seg=8, rings=6)]
    for s in (1, -1): k.append(loft('tie', [(0, .05, .035, .035), (-.12, .12, .04, .04), (-.30, .15, .035, .035), (-.40, .02, .02, .02)], 8, at=(0, 0, 0), step=0)); k[-1].data.transform(Matrix.Translation((s * .03, .69, 1.36)) @ Matrix.Rotation(-s * .62, 4, 'Y') @ Matrix.Rotation(.12, 4, 'X'))
    out['tie'] = join(k, 'tie')
    tree = surf(body); st = []
    for s in (1, -1):
        for fb in (1, -1):
            pts, ns = [], []
            for i in range(6):
                z = 1.13 + i / 5 * .34; h = tree.ray_cast(Vector((s * (.44 - i * .008), -fb * 2, z)), Vector((0, fb, 0)))
                pts.append(h[0] + h[1] * (.075 - i * .009)); ns.append(h[1])
            st.append(ribbon('strap', pts, ns, .055, .025))
    out['strap'] = join(st, 'strap')
    out['button'] = join([ball((s * .44, -.655, 1.11), (.062, .035, .062), seg=8, rings=4) for s in (1, -1)], 'button')
    return finish(out)

def box(name, m, size, r):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); b.transform(Matrix.Diagonal((*size, 1))); bmesh.ops.bevel(b, geom=b.edges[:] + b.verts[:], offset=r, segments=2, profile=.6, affect='EDGES'); b.transform(m)
    me = bpy.data.meshes.new(name); b.to_mesh(me); b.free(); r = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(r); return r

BAG = Matrix.Translation((.80, -.30, .66)) @ Matrix.Rotation(1.15, 4, 'Z') @ Matrix.Rotation(-.10, 4, 'X')
def friend_clothes():
    out = {}
    out['scarf'] = loft('scarf', [(1.60, .44, .38, .38), (1.56, .62, .55, .53), (1.44, .80, .71, .70), (1.34, .89, .79, .78), (1.28, .55, .48, .46)], 18, 2.1, False, False, step=2)
    if WHO == 'nari':
        out['cape'] = loft('cape', [(1.50, .60, .52, .52), (1.42, .78, .68, .68), (1.20, .93, .82, .84), (1.00, 1.00, .90, .94), (.96, .96, .86, .90), (1.05, .80, .70, .70)], 24, 2.1, False, False, step=2)
        out['bag'] = join([box('bag', BAG, (.50, .20, .42), .06), box('flap', BAG @ Matrix.Translation((0, -.075, .10)), (.53, .12, .24), .05)], 'bag')
        out['note'] = box('note', BAG @ Matrix.Translation((.07, .02, .25)) @ Matrix.Rotation(.16, 4, 'Y'), (.26, .03, .26), .01)
    else:
        out['vest'] = loft('vest', [(1.50, .56, .48, .48), (1.42, .72, .63, .61), (1.15, .83, .72, .71), (.80, .895, .785, .75), (.70, .89, .78, .74), (.66, .84, .73, .69), (.70, .74, .62, .58)], 24, 2.1, False, False, step=2)
        out['band'] = loft('band', [(2.79, 1.20, 1.03, 1.06), (2.80, 1.275, 1.10, 1.13), (2.93, 1.195, 1.05, 1.07), (2.94, 1.12, .97, .99)], 28, 2.15, False, False, step=0)
        out['lens'] = join([ball((s * .33, -1.04, 2.90), (.285, .11, .235), (-.42, 0, s * .22), 14, 8) for s in (1, -1)], 'lens')
    return finish(out)

def finish(out):
    out['nose'] = ball((0, -1.40, 1.965), (.16, .085, .11), (.45, 0, 0), 12, 7, 'nose')
    # 수신기: 허리 오른쪽
    m = RADIO
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); b.transform(Matrix.Diagonal((.28, .13, .25, 1))); bmesh.ops.bevel(b, geom=b.edges[:] + b.verts[:], offset=.038, segments=2, profile=.6, affect='EDGES'); b.transform(m)
    me = bpy.data.meshes.new('radio'); b.to_mesh(me); b.free(); r = bpy.data.objects.new('radio', me); bpy.context.collection.objects.link(r); out['radio'] = r
    stem = loft('stem', [(0, .017, .017, .017), (.14, .014, .014, .014)], 6, step=0); stem.data.transform(m @ Matrix.Translation((.05, 0, .12)))
    lv = [stem]
    for s, k2 in ((1, 1), (-1, .8)):
        l = ball((0, 0, 0), (.055 * k2, .018, .105 * k2), seg=8, rings=6); l.data.transform(m @ Matrix.Translation((.05, 0, .245)) @ Matrix.Rotation(s * .95, 4, 'Y') @ Matrix.Translation((0, 0, .09 * k2))); lv.append(l)
    out['sprout'] = join(lv, 'sprout')
    BOT = [(0, .02, .02, .02), (.012, .24, .24, .24), (.05, .31, .31, .31), (.12, .325, .325, .325), (.44, .325, .325, .325), (.56, .29, .29, .29), (.67, .17, .17, .17), (.74, .125, .125, .125), (.82, .12, .12, .12), (.83, .145, .145, .145), (.87, .145, .145, .145)]
    out['bottle'] = loft('bottle', BOT, 16, step=0)
    out['cork'] = loft('cork', [(.85, .115, .115, .115), (.98, .13, .13, .13), (1.0, .10, .10, .10), (1.0, .01, .01, .01)], 12, step=0)
    return out
