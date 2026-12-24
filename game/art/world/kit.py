"""섬 모델을 만드는 도구. 둥근 덩어리를 하나로 이어 붙이고, 색과 구석 그늘을 꼭짓점에 굽습니다."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

TAU = math.tau


def rgb(code):
    """#RRGGBB를 선형 색으로"""
    parts = [int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return Vector([c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in parts])


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def active(ob):
    for other in bpy.context.selected_objects:
        other.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    return ob


def apply(ob, kind, **options):
    mod = ob.modifiers.new(kind, kind)
    for key, value in options.items():
        setattr(mod, key, value)
    active(ob)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return ob


def bake(ob):
    """자리, 회전, 크기를 꼭짓점에 옮깁니다."""
    ob.data.transform(ob.matrix_world)
    ob.matrix_world = Matrix.Identity(4)
    return ob


def place(ob, at=(0, 0, 0), turn=(0, 0, 0), size=1):
    s = (size,) * 3 if isinstance(size, (int, float)) else size
    ob.location, ob.rotation_euler, ob.scale = at, turn, s
    bpy.context.view_layer.update()
    return bake(ob)


def ball(r=1, at=(0, 0, 0), size=1, turn=(0, 0, 0), detail=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=r)
    return place(bpy.context.object, at, turn, size)


def box(w, d, h, at=(0, 0, 0), turn=(0, 0, 0), soft=0.05, steps=2):
    """모서리를 둥글린 상자. 가운데가 at"""
    bpy.ops.mesh.primitive_cube_add(size=1)
    ob = place(bpy.context.object, size=(w, d, h))
    if soft:
        apply(ob, 'BEVEL', width=min(soft, min(w, d, h) * 0.49), segments=steps, limit_method='NONE')
    return place(ob, at, turn)


def lathe(line, around=20, at=(0, 0, 0), turn=(0, 0, 0), size=1):
    """(반지름, 높이) 줄을 돌려 만든 모양"""
    verts, faces = [], []
    for r, z in line:
        for i in range(around):
            a = TAU * i / around
            verts.append((math.sin(a) * r, math.cos(a) * r, z))
    for j in range(len(line) - 1):
        for i in range(around):
            a, b = j * around + i, j * around + (i + 1) % around
            faces.append((b, a, a + around, b + around))
    faces.append(tuple(range(around)))
    faces.append(tuple(reversed(range((len(line) - 1) * around, len(line) * around))))
    mesh = bpy.data.meshes.new('lathe')
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    ob = bpy.data.objects.new('lathe', mesh)
    bpy.context.collection.objects.link(ob)
    return place(ob, at, turn, size)


def rod(points, radii, around=7):
    """점들을 따라가는 굵기가 변하는 줄기"""
    points = [Vector(p) for p in points]
    verts, faces = [], []
    for j, p in enumerate(points):
        way = (points[min(j + 1, len(points) - 1)] - points[max(j - 1, 0)]).normalized()
        side = way.cross(Vector((0.13, 1, 0.07))).normalized()
        up = side.cross(way)
        for i in range(around):
            a = TAU * i / around
            verts.append(p + (side * math.cos(a) + up * math.sin(a)) * radii[j])
    for j in range(len(points) - 1):
        for i in range(around):
            a, b = j * around + i, j * around + (i + 1) % around
            faces.append((a, b, b + around, a + around))
    faces.append(tuple(reversed(range(around))))
    faces.append(tuple(range((len(points) - 1) * around, len(points) * around)))
    mesh = bpy.data.meshes.new('rod')
    mesh.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new('rod', mesh)
    bpy.context.collection.objects.link(ob)
    active(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent()
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def leaf(w, h, bend=0.3, at=(0, 0, 0), turn=0, thick=0.02, lean=0.0):
    """끝이 둥근 도톰한 잎. 아래가 at"""
    rows, verts, faces = 5, [], []
    for j in range(rows + 1):
        t = j / rows
        half = w / 2 * (math.sin(math.pi * min(1, t * 0.86 + 0.13)) ** 0.8)
        y, z = bend * h * t * t, h * t
        for x, lift in ((-half, half * 0.25), (0, -thick), (half, half * 0.25)):
            verts.append((x, y + lift, z))
        verts.append((0, y + thick * 1.4, z))
    for j in range(rows):
        a, b = j * 4, j * 4 + 4
        for p, q in ((0, 1), (1, 2), (2, 3), (3, 0)):
            faces.append((a + p, a + q, b + q, b + p))
    faces += [(3, 2, 1, 0), tuple(rows * 4 + i for i in range(4))]
    mesh = bpy.data.meshes.new('leaf')
    mesh.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new('leaf', mesh)
    bpy.context.collection.objects.link(ob)
    place(ob, turn=(-lean, 0, 0))
    return place(ob, at, (0, 0, turn))


def thin(ob):
    """얇은 잎이라는 표시. 마지막에 이 점들의 방향을 위로 돌려 얼룩지지 않게 합니다."""
    ob.vertex_groups.new(name='thin').add(range(len(ob.data.vertices)), 1, 'REPLACE')
    return ob


def blade(w, h, bend=0.3, at=(0, 0, 0), turn=0, rows=3):
    """얇은 풀잎 한 장. 뒷면은 게임에서 양면으로 그립니다. 방향은 늘 위쪽 빛을 받습니다."""
    verts, faces = [], []
    for j in range(rows + 1):
        t = j / rows
        half = w / 2 * (1 - t ** 2.4) * (0.75 + 0.6 * t)
        y, z = -bend * h * t * t, h * t
        verts += [(-half, y, z), (half, y, z)] if j < rows else [(0, y, z)]
    for j in range(rows):
        a = j * 2
        faces.append((a, a + 1, a + 3, a + 2) if j < rows - 1 else (a, a + 1, a + 2))
    mesh = bpy.data.meshes.new('blade')
    mesh.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new('blade', mesh)
    bpy.context.collection.objects.link(ob)
    thin(ob)
    return place(ob, at, (0, 0, turn))


def prism(w, d, h, at=(0, 0, 0), soft=0.05, tip=0.0):
    """지붕 밑 벽처럼 위가 모이는 기둥. 아랫면 가운데가 at, 앞은 -y"""
    k = max(tip, 0.02) / 2
    side = [(-w / 2, 0), (w / 2, 0), (k, h), (-k, h)]
    verts = [(x, y, z) for y in (-d / 2, d / 2) for x, z in side]
    faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    mesh = bpy.data.meshes.new('prism')
    mesh.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new('prism', mesh)
    bpy.context.collection.objects.link(ob)
    if soft:
        apply(ob, 'BEVEL', width=soft, segments=1, limit_method='NONE')
    return place(ob, at)


def trim(ob, z):
    """땅속처럼 보이지 않는 높이의 면을 지웁니다."""
    mesh = bmesh.new()
    mesh.from_mesh(ob.data)
    bmesh.ops.delete(mesh, geom=[f for f in mesh.faces if all(v.co.z < z for v in f.verts)], context='FACES')
    mesh.to_mesh(ob.data)
    mesh.free()
    return ob


def join(*parts):
    parts = [p for p in parts if p]
    if len(parts) > 1:
        active(parts[0])
        for p in parts:
            p.select_set(True)
        bpy.ops.object.join()
    return parts[0]


def melt(*parts, grain=0.05, faces=600, smooth=4, wobble=0.0, seed=0):
    """겹친 덩어리를 한 껍질로 녹여 붙이고 이음매를 부드럽게 폅니다."""
    ob = join(*parts)
    apply(ob, 'REMESH', mode='VOXEL', voxel_size=grain)
    if wobble:
        shift = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
        for v in ob.data.vertices:
            v.co += v.normal * noise.noise(v.co * 2.2 + shift) * wobble
    apply(ob, 'SMOOTH', iterations=smooth, factor=0.5)
    count = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if count > faces:
        apply(ob, 'DECIMATE', ratio=faces / count)
    return ob


def paint(ob, low, high=None, spots=None, seed=0):
    """아래에서 위로 이어지는 색. spots는 옅은 얼룩의 세기"""
    a, b = rgb(low), rgb(high or low)
    zs = [v.co.z for v in ob.data.vertices]
    bottom, tall = min(zs), max(1e-5, max(zs) - min(zs))
    layer = ob.data.color_attributes.get('Color') or ob.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for v in ob.data.vertices:
        c = a.lerp(b, (v.co.z - bottom) / tall)
        if spots:
            c = c * (1 + noise.noise(v.co * 3 + Vector((seed, seed, 0))) * spots)
        layer.data[v.index].color = (*c, 1)
    ob.data.color_attributes.active_color = layer
    return ob


def recolor(ob, pick):
    """pick(자리, 방향)이 색을 주면 그 꼭짓점만 바꿉니다."""
    layer = ob.data.color_attributes['Color']
    for v in ob.data.vertices:
        c = pick(v.co, v.normal)
        if c:
            layer.data[v.index].color = (*rgb(c), 1)
    return ob


def shade(ob, deep=0.45, reach=0.5, floor=True, rays=28):
    """구석 그늘을 꼭짓점 색에 굽습니다. 실시간으로 계산할 것이 없습니다."""
    tree = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())
    dice = random.Random(3)
    ways = []
    while len(ways) < rays:
        w = Vector([dice.uniform(-1, 1) for _ in range(3)])
        if 0.05 < w.length < 1:
            ways.append(w.normalized())
    layer = ob.data.color_attributes['Color']
    for v in ob.data.vertices:
        start, dark, total = v.co + v.normal * 0.012, 0.0, 0.0
        for w in ways:
            facing = w.dot(v.normal)
            if facing <= 0.05:
                continue
            total += facing
            hit = tree.ray_cast(start, w, reach)
            far = hit[3] if hit[0] else None
            if floor and w.z < -0.05 and start.z > 0:
                ground = start.z / -w.z
                if ground < reach:
                    far = min(far, ground) if far is not None else ground
            if far is not None:
                dark += facing * (1 - far / reach) ** 0.7
        k = 1 - deep * dark / max(total, 1e-5)
        c = layer.data[v.index].color
        # 그늘은 조금 푸르게
        layer.data[v.index].color = (c[0] * k, c[1] * (k * 0.96 + 0.04), c[2] * (k * 0.86 + 0.14), 1)
    return ob


def finish(ob, name, sharp=40, **shading):
    """이름을 붙이고 매끈하게 한 뒤 그늘을 굽습니다."""
    bake(ob)
    active(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent()
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(sharp))
    if shading.pop('ao', True):
        shade(ob, **shading)
    group = ob.vertex_groups.get('thin')
    if group:
        up = Vector((0, -0.43, 0.9)).normalized()
        flags = [any(g.group == group.index for g in v.groups) for v in ob.data.vertices]
        ob.data.normals_split_custom_set([up if flags[c.vertex_index] else ob.data.corner_normals[c.index].vector for c in ob.data.loops])
    colors = ob.data.color_attributes
    colors.active_color = colors['Color']
    colors.render_color_index = colors.active_color_index
    ob.name = ob.data.name = name
    return ob


def triangles(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def export(path, objects):
    for ob in bpy.data.objects:
        ob.select_set(ob in objects)
    # 재질이 없으면 꼭짓점 색이 빠져서 빈 재질 하나를 모두 함께 씁니다.
    plain = bpy.data.materials.new('plain')
    for ob in objects:
        ob.data.materials.clear()
        ob.data.materials.append(plain)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_texcoords=False, export_materials='NONE', export_vertex_color='ACTIVE',
                              export_all_vertex_colors=False, export_animations=False)
