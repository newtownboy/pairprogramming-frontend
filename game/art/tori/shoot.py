"""시트와 같은 방향으로 찍습니다. ... -- <blend> <나올 폴더> [이름,이름]"""
import bpy, sys, os, math
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import rig
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.open_mainfile(filepath=a[0]); sc = bpy.context.scene; arm = sc.objects['rig']
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = sc.render.resolution_y = 460
w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.86, .93, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .72
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.type = 'ORTHO'; cd.ortho_scale = 4.4
sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(sun); sun.data.energy = 1.7; sun.data.angle = .5; sun.data.color = (1, .95, .86)
M = Vector((0, 0, 1.85)); up = Vector((0, 0, 1))
V = {'front': ((0, -1, 0), up, '안기'), 'side': ((-1, 0, 0), up, '안기'), 'back': ((0, 1, 0), up, '안기'), 'q': ((-.58, -.81, .0), up, '안기'), 'top': ((0, 0, 1), Vector((0, 1, 0)), '벌림'), 'under': ((0, 0, -1), Vector((0, -1, 0)), '벌림'), 'open': ((0, -1, 0), up, '벌림'), 'game': ((-.5, -.75, .62), up, '게임')}
for n in (a[2].split(',') if len(a) > 2 else V):
    d, u, p = V[n]; d = Vector(d).normalized(); rig.pose(arm, p); hide = p == '벌림'
    for o in ('bottle', 'cork'): sc.objects[o].hide_render = hide
    z = d; x = u.cross(z).normalized(); y = z.cross(x); R = Matrix((x, y, z)).transposed(); mid = M if abs(d.z) < .9 else Vector((0, .15 if d.z > 0 else .15, 1.8))
    cam.matrix_world = Matrix.Translation(mid + d * 12) @ R.to_4x4(); L = (x * -.45 + y * .75 + z * .8).normalized(); sun.rotation_euler = L.to_track_quat('Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(a[1], f'r-{n}.png'); bpy.ops.render.render(write_still=True)
