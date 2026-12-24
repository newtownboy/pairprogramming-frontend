"""여러 방향으로 빠르게 찍어 보는 확인용. ... -- <blend> <나올 폴더> [wire]"""
import bpy, sys, math, os
a = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.open_mainfile(filepath=a[0]); sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x, sc.render.resolution_y = 460, 460; s = sc.display.shading; s.light = 'STUDIO'; s.show_cavity = True; s.color_type = 'TEXTURE' if 'tex' in a else 'OBJECT'
if 'wire' in a:
    for o in list(sc.objects):
        if o.type == 'MESH':
            c = o.copy(); bpy.context.collection.objects.link(c); m = c.modifiers.new('w', 'WIREFRAME'); m.thickness = .012; c.color = (.05, .1, .12, 1)
cols = {'head': (.5, .3, .2, 1), 'body': (.45, .28, .2, 1), 'pants': (1, .75, .2, 1), 'scarf': (.9, .3, .2, 1), 'tie': (.9, .3, .2, 1), 'strap': (1, .7, .2, 1), 'nose': (.1, .1, .1, 1), 'bottle': (.5, .85, .85, 1)}
for o in sc.objects:
    if o.name in cols: o.color = cols[o.name]
    if o.name in ('bottle', 'cork') and 'pose' not in a: o.location = (2.1, 0, 0)
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.type = 'ORTHO'; cd.ortho_scale = 4.7
for n, (x, y, z), r in (('front', (0, -9, 1.8), (90, 0, 0)), ('side', (9, 0, 1.8), (90, 0, 90)), ('back', (0, 9, 1.8), (90, 0, 180)), ('q', (5, -7, 4), (72, 0, 35.5))):
    cam.location = (x, y, z); cam.rotation_euler = [math.radians(v) for v in r]; sc.render.filepath = os.path.join(a[1], f'l-{n}.png'); bpy.ops.render.render(write_still=True)
import numpy as np
def rd(n):
    i = bpy.data.images.load(os.path.join(a[1], f'l-{n}.png')); w, h = i.size; q = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(q); return q.reshape(h, w, 4)
q = np.concatenate([rd(n) for n in ('front', 'side', 'back', 'q')], 1); q[..., :3] = q[..., :3] * q[..., 3:] + .82 * (1 - q[..., 3:]); q[..., 3] = 1
i = bpy.data.images.new('all', q.shape[1], q.shape[0]); i.pixels.foreach_set(q.ravel()); i.filepath_raw = os.path.join(a[1], 'all.png'); i.file_format = 'PNG'; i.save()
