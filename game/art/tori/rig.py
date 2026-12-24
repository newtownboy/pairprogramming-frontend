"""뼈대와 붙임값, 병을 안은 자세. 붙임값은 위치로 계산해 좌우가 꼭 같습니다."""
import bpy, math
from mathutils import Vector, Matrix
import shape
S, E, H, T = Vector((.56, -.02, 1.44)), Vector((.93, -.05, 1.12)), Vector((1.15, -.08, .92)), Vector((1.36, -.10, .73))
# 팔은 마디마다 가슴에 바로 붙입니다. 늘어난 마디가 다음 마디를 일그러뜨리지 않습니다.
BONES = {'root': ((0, 0, 0), (0, 0, .3), None), 'hips': ((0, 0, .35), (0, 0, .9), 'root'), 'chest': ((0, 0, .9), (0, 0, 1.45), 'hips'), 'head': ((0, 0, 1.45), (0, 0, 3.3), 'chest'),
         'tail1': ((0, .5, .62), (0, .95, .37), 'hips'), 'tail2': ((0, .95, .37), (0, 1.65, .12), 'tail1'), 'bottle': ((0, -.95, .3), (0, -.95, 1.1), 'chest'), 'cork': ((0, -.95, 1.15), (0, -.95, 1.35), 'bottle')}
for s, k in ((1, 'L'), (-1, 'R')):
    q = lambda v: (v[0] * s, v[1], v[2])
    BONES |= {f'arm.{k}': (q(S), q(E), 'chest'), f'fore.{k}': (q(E), q(H), 'chest'), f'hand.{k}': (q(H), q(T), 'chest'), f'foot.{k}': (q((.40, 0, .42)), q((.40, -.35, .08)), 'root')}
def ss(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def weights(name, c):
    k = 'L' if c.x > 0 else 'R'; a = Vector((abs(c.x), c.y, c.z))
    if name in ('head', 'nose', 'face', 'band', 'lens'): return {'head': 1}
    if name in ('scarf', 'cape', 'tie', 'strap', 'button'): return {'chest': 1}
    if name in ('bottle', 'cork'): return {name: 1}
    if name in ('radio', 'sprout', 'bag', 'note'): return {'hips': 1}
    up = ss(.6, 1.15, c.z); base = {'hips': 1 - up, 'chest': up}
    if name in ('pants', 'vest'): return base
    d = (T - S).normalized(); t = (a - S).dot(d); off = (a - S - d * t).length
    arm = ss(.02, .30, t) * ss(.36, .26, off) * (a.x > .5)
    tail = ss(.42, .75, c.y) * (1 if c.y > .85 else ss(1.1, .9, c.z)); foot = ss(.46, .30, c.z) * ss(.62, .45, c.y) * ss(.02, .10, a.x) * (1 - tail)
    w = {b: v * (1 - arm) * (1 - tail) * (1 - foot) for b, v in base.items()}
    el, wr = ss(.40, .60, t), ss(.72, .84, t); w[f'arm.{k}'] = arm * (1 - el); w[f'fore.{k}'] = arm * el * (1 - wr); w[f'hand.{k}'] = arm * el * wr
    t2 = ss(.8, 1.15, c.y); w['tail1'] = tail * (1 - t2); w['tail2'] = tail * t2; w[f'foot.{k}'] = foot
    return w
def aim(rest, a, b, stretch=True):
    """뼈의 머리를 a, 끝을 b 쪽에 둡니다."""
    old = (rest.to_3x3() @ Vector((0, 1, 0))).normalized(); new = b - a; q = old.rotation_difference(new)
    return Matrix.Translation(a) @ q.to_matrix().to_4x4() @ rest.to_3x3().to_4x4()
def pose(arm, name):
    """안기: 병을 두 손으로 안음. 벌림: 시트의 기본 자세, 게임: 안고 고개를 듦"""
    for p in arm.pose.bones: p.matrix_basis = Matrix()
    if name == '벌림': return
    # 게임 카메라는 위에서 내려다보므로 고개를 들어 눈이 보이게 합니다.
    if name == '게임': h = arm.pose.bones['head']; h.matrix = h.bone.matrix_local @ Matrix.Rotation(-.3, 4, 'X')
    for s, k in ((1, 'L'), (-1, 'R')):
        q = lambda x, y, z: Vector((x * s, y, z)); j = [q(.55, -.08, 1.42), q(.88, -.52, 1.14), q(.56, -.93, .90), q(.36, -1.13, .80)]
        for i, b in enumerate(('arm', 'fore', 'hand')):
            p = arm.pose.bones[f'{b}.{k}']; p.matrix = aim(p.bone.matrix_local, j[i], j[i + 1])
            if i < 2: p.scale = (1, (j[i + 1] - j[i]).length / p.bone.length, 1)
            else: p.scale = (1, 1, 1)
            bpy.context.view_layer.update()
def run(out, here):
    sc = bpy.context.scene
    for o in [o for o in sc.objects if o.type == 'ARMATURE']: bpy.data.objects.remove(o)
    ad = bpy.data.armatures.new('rig'); arm = bpy.data.objects.new('rig', ad); sc.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for n, (a, b, p) in BONES.items():
        e = ad.edit_bones.new(n); e.head, e.tail = a, b
        if p: e.parent = ad.edit_bones[p]
        e.inherit_scale = 'NONE'
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in [o for o in sc.objects if o.type == 'MESH']:
        if o.name in ('bottle', 'cork') and not o.data.get('held'):
            o.data.transform(Matrix.Translation((0, -.95, .30)) @ Matrix.Rotation(math.radians(7), 4, 'Y')); o.data['held'] = 1
        o.vertex_groups.clear(); o.modifiers.clear(); g = {}
        for v in o.data.vertices:
            w = {b: x for b, x in weights(o.name, v.co).items() if x > .004}; t = sum(w.values())
            for b, x in w.items(): g.setdefault(b, o.vertex_groups.new(name=b) if b not in g else None) if b not in g else None; g[b].add([v.index], x / t, 'REPLACE')
        o.modifiers.new('rig', 'ARMATURE').object = arm; o.parent = arm
    pose(arm, '게임')
