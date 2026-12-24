"""UV 펴기. 부위마다 앞뒤(또는 위아래)로 잘라 이음선을 옆선, 팔 안쪽, 꼬리 밑, 발바닥 둘레에 둡니다."""
import bpy, os
def region(name, c, n):
    if name == 'head':
        if c.z > 3.3 and abs(c.x) < .5 or abs(c.x) > 1.0 and c.z > 2.6 and abs(c.y) < .25: return 'bits' + ('f' if n.y < 0 else 'b')
        return 'f' if c.y < .30 else 'b'
    if name == 'body':
        s = 'L' if c.x > 0 else 'R'
        if abs(c.x) > .70 and c.z > .60: return 'arm' + s + ('f' if n.y < 0 else 'b')
        if c.y > .62 and c.z < (1.0 if c.y < .8 else 1.5): return 'tail' + ('t' if n.z > 0 else 'b')
        if c.z < .42 and c.y < .5: return ('sole' if n.z < -.6 and c.z < .12 else 'foot') + s
        return 'f' if c.y < 0 else 'b'
    if name in ('pants', 'cape', 'vest', 'band', 'scarf', 'bottle', 'cork'): return ('f' if c.y < .02 else 'b')
    if name in ('nose', 'button', 'lens'): return 'f' if n.y < 0 else 'b'
    return None
SCALE = {'head': 1.25, 'bottle': 1.3, 'radio': 1.9, 'sprout': 1.2, 'button': 1.0, 'tie': .8, 'cork': .8}
def run(out, here):
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        me = o.data; [me.uv_layers.remove(l) for l in list(me.uv_layers)]; me.uv_layers.new(name='uv')
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        reg = [region(o.name, p.center, p.normal) for p in me.polygons]; ed = {}
        for p in me.polygons:
            for k in p.edge_keys: ed.setdefault(k, set()).add(reg[p.index])
        for e in me.edges: e.use_seam = len(ed.get(e.key, ())) > 1
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        if reg[0] is None: bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.01)
        else: bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.01)
        bpy.ops.object.mode_set(mode='OBJECT')
    for o in objs: o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for o in objs:
        for d in o.data.uv_layers[0].data: d.uv *= SCALE.get(o.name, 1)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.006, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    area = 0
    for o in objs:
        uv = o.data.uv_layers[0].data
        for p in o.data.polygons:
            q = [uv[i].uv for i in p.loop_indices]; area += abs(sum(q[i - 1].x * q[i].y - q[i].x * q[i - 1].y for i in range(len(q)))) / 2
    print(f'UV 채움 {area:.0%}')
    # 확인용 체크 무늬
    im = bpy.data.images.new('check', 1024, 1024); im.generated_type = 'COLOR_GRID'; m = bpy.data.materials.new('check'); m.use_nodes = True
    t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
    for o in objs: o.data.materials.clear(); o.data.materials.append(m)
