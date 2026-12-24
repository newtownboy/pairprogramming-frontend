"""게임에 넣을 glb. 표정은 face 재질의 텍스처 자리를 (0.5, 1/3)씩 옮겨 바꿉니다."""
import bpy, os
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def run(out, here):
    to = os.path.join(here, '..', '..', 'src', 'view'); os.makedirs(to, exist_ok=True); bpy.ops.object.select_all(action='DESELECT')
    sc = bpy.context.scene; objs = [o for o in sc.objects if o.type == 'MESH']; n = {}
    for o in objs:
        o.data.validate(); n[o.name] = tris(o)
    # 같은 재질은 한 물체로 합쳐 그리는 횟수를 줄입니다. 병은 따로 둡니다.
    main = [o for o in objs if o.name not in ('face', 'bottle', 'cork')]
    def merge(names, name):
        bpy.ops.object.select_all(action='DESELECT')
        for o in names: o.select_set(True)
        bpy.context.view_layer.objects.active = names[0]; bpy.ops.object.join(); names[0].name = name
    merge(main, 'tori'); merge([sc.objects['bottle'], sc.objects['cork']], 'note-bottle')
    # 작게 보일 때 쓰는 가벼운 몸
    o = sc.objects['tori']; far = o.copy(); far.data = o.data.copy(); far.name = far.data.name = 'tori-far'; bpy.context.collection.objects.link(far)
    bpy.ops.object.select_all(action='DESELECT'); far.select_set(True); bpy.context.view_layer.objects.active = far
    d = far.modifiers.new('d', 'DECIMATE'); d.ratio = 1500 / tris(o); bpy.ops.object.modifier_move_to_index(modifier='d', index=0); bpy.ops.object.modifier_apply(modifier='d')
    for q in [q for q in sc.objects if q.type == 'MESH']: q.data.name = q.name; print('합', q.name, tris(q))
    p = os.path.join(to, os.environ.get('WHO', 'tori') + '.glb')
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_image_format='WEBP', export_image_quality=88, export_animations=False, export_skins=True, export_yup=True, export_rest_position_armature=False, export_current_frame=True)
    print('합', sum(n.values()), 'glb', os.path.getsize(p) // 1024, 'KB')
