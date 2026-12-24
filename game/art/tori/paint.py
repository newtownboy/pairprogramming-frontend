"""텍스처. 위치와 구석 그늘을 구운 뒤, 위치마다 색을 계산해 한 장(1024)에 칠합니다."""
import bpy, os, math, numpy as np
from mathutils import Matrix
import shape
from shape import WHO
N = 1024
def hexc(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
C = {k: hexc(v) for k, v in dict(털='#83533D', 털밝='#A97A5F', 털짙='#472A1D', 얼굴='#FBE4C0', 주둥이='#FFFBF3', 바지='#FFC63F', 바지밝='#FFEAA6', 바지짙='#D08A1E', 목수건='#E4573B', 유리='#86D8DA', 유리밝='#D5F7F4', 유리짙='#2F7F88', 마개='#B87544', 새싹='#86C440', 줄기='#2F8F88', 발바닥='#D98F7C', 잉크='#2B2A33', 볼='#F7937B', 상자='#F2A03A', 화면='#173E48', 종이='#FFFBEE').items()}
if WHO == 'nari': C.update({k: hexc(v) for k, v in dict(털='#D9713D', 털밝='#F39A5E', 털짙='#5A3529', 얼굴='#FFF1D8', 목수건='#F7BE45', 겉옷='#2F8F88', 겉옷밝='#7ED0BC', 띠='#F6C79A').items()})
if WHO == 'bori': C.update({k: hexc(v) for k, v in dict(털='#87705F', 털밝='#BBA48F', 털짙='#4A3A34', 얼굴='#FFF0DC', 목수건='#F0887A', 겉옷='#3E9CA0', 겉옷밝='#9ADAD2').items()})
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def poly(x, y, pts):
    """다각형까지 거리. 안쪽이 음수"""
    d = np.full(x.shape, 9.0); ins = np.zeros(x.shape, bool)
    for i in range(len(pts)):
        (ax, ay), (bx, by) = pts[i - 1], pts[i]; ex, ey = bx - ax, by - ay; t = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, np.hypot(x - ax - t * ex, y - ay - t * ey))
        if ay != by: ins ^= ((ay > y) != (by > y)) & (x < ex * (y - ay) / ey + ax)
    return np.where(ins, -d, d)
def seg(x, y, pts):
    d = np.full(x.shape, 9.0); s = np.zeros(x.shape); run = 0
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        ex, ey = bx - ax, by - ay; L = math.hypot(ex, ey); t = np.clip(((x - ax) * ex + (y - ay) * ey) / (L * L), 0, 1); q = np.hypot(x - ax - t * ex, y - ay - t * ey)
        s = np.where(q < d, run + t * L, s); d = np.minimum(d, q); run += L
    return d, s
def color(name, p):
    x, y, z = p.T; c = np.empty((len(x), 3)); front = ss(.05, -.15, y)
    def put(a, col): c[:] = c + (col - c) * np.clip(a, 0, 1)[:, None]
    def oval(px, py, a, b, soft): return ss(1 + soft, 1 - soft, np.hypot(px / a, py / b))
    if name in ('head', 'body'):
        c[:] = C['털']; tuft = np.sin(x * 23 + np.sin(z * 9 + y * 7) * 1.6) * np.sin(z * 11 + y * 13 + x * 5); put(.08 + .045 * tuft, C['털밝'])
    if name == 'head' and WHO != 'tori': friend_head(x, y, z, front, put, oval)
    elif name == 'body' and WHO != 'tori': friend_body(x, y, z, front, put, oval)
    elif name in ('cape', 'vest'):
        c[:] = C['겉옷']; low = 1.05 if name == 'cape' else .755; a = np.arctan2(x, -y)
        put(ss(1.0, 1.5, z) * .2, C['겉옷밝']); put(ss(.022, .012, np.abs(z - low)) * (np.mod(a * 9, 1) < .6), C['겉옷밝'])
        if name == 'vest':
            put(ss(.03, .02, np.abs(x)) * (y < 0), hexc('#F7E3B4')); put(ss(.012, .006, np.abs(x)) * (y < 0) * (np.mod(z * 14, 1) < .5), C['잉크'])
            d, s = seg(np.abs(x), z, [(.24, 1.02), (.56, 1.02), (.54, .82), (.26, .82), (.24, 1.02)]); put(ss(.02, .01, d) * (np.mod(s / .1, 1) < .6) * (y < 0), C['겉옷밝'])
        else: put(oval(x, z - 1.22, .085, .085, .15) * (y < 0), C['바지']); put(ss(.016, .006, np.abs(x)) * (y < 0) * (z < 1.14) * .6, C['잉크'])
    elif name == 'bag': c[:] = C['마개']; put(ss(.02, 0, np.abs(z - .66)) * .5, hexc('#74411F')); put(ss(.78, .9, z) * .35, hexc('#E3AC74'))
    elif name == 'note': c[:] = C['종이']; put((np.mod(z * 11, 1) < .4) * .9, C['줄기'])
    elif name == 'band': c[:] = hexc('#5B4038')
    elif name == 'lens':
        u, w = (np.abs(x) - .33) / .285, (z - 2.90) / .235; r = np.hypot(u, w * 1.05); c[:] = hexc('#F2A65A'); put(ss(.80, .74, r) * (y < -.95), hexc('#8FDCE2')); put(oval(u + .25, w - .28, .28, .16, .3) * (y < -.95), hexc('#FFFFFF'))
    elif name == 'head':
        put(ss(2.9, 3.6, z) * .35, C['털밝'])
        half = shape.spline([(0, 3.12), (.60, 3.07), (1.0, 2.80), (1.22, 2.34), (1.23, 1.88), (.92, 1.60), (0, 1.47)], 5)
        d = poly(x, z, half + [(-a, b) for a, b in reversed(half[1:-1])]); put(ss(.07, -.07, d) * front, C['얼굴'])
        put(oval(np.abs(x) - .97, z - 1.80, .24, .15, .45) * front * .72, C['볼'])
        put(oval(x, z - 1.86, .47, .31, .08) * (y < -.95), C['주둥이'])
        put(oval(np.abs(x) - shape.EAR[0] - .01, z - shape.EAR[2] + .01, .125, .12, .2) * (y < shape.EAR[1] - .04) * (y > shape.EAR[1] - .16), hexc('#E3BC8E'))
    elif name == 'body':
        put(oval(x, z - 1.30, .42, .34, .15) * front, C['얼굴'])
        sole = ss(.075, .04, z); u = np.abs(x) - .40; put(oval(u, y + .12, .18, .15, .1) * sole, C['발바닥'])
        for a in (-.17, 0, .17): put(oval(u - a, y + .42 + (.05 if a == 0 else 0), .062, .072, .12) * sole, C['발바닥'])
        for a in (-.095, .095): put(ss(.026, .012, np.abs(u - a)) * ss(-.50, -.56, y) * ss(.23, .17, z) * ss(.03, .06, z) * .8, C['털짙'])
    elif name == 'pants':
        c[:] = C['바지']; put(ss(.75, .2, z) * .35, C['바지짙']); put(ss(.7, 1.1, z) * .15, C['바지밝'])
        a = np.arctan2(x, -y); put(ss(.022, .012, np.abs(z - 1.07)) * (np.mod(a * 9, 1) < .6), C['바지밝'])
        d, s = seg(x, z, [(-.22, .86), (.22, .86), (.21, .60), (0, .52), (-.21, .60), (-.22, .86)]); put(ss(.02, .010, d) * (np.mod(s / .1, 1) < .6) * (y < 0), C['바지짙'])
        put(ss(.014, .004, np.abs(x)) * (z < .5) * .5, C['바지짙'])
    elif name == 'strap': c[:] = C['바지']; put(np.full(len(x), .15), C['바지짙'])
    elif name in ('scarf', 'tie', 'button'):
        c[:] = C['목수건']
        if name == 'scarf': put(ss(.02, .01, np.abs(z - 1.325)) * .7, hexc('#FFD9B8'))
    elif name == 'nose': c[:] = C['잉크']; put(oval(x + .05, z - 2.03, .06, .025, .3) * .75, hexc('#FFFFFF'))
    elif name == 'radio':
        m = np.array(shape.RADIO.inverted()); q = p @ m[:3, :3].T + m[:3, 3]; u, w, f = q[:, 0], q[:, 2], q[:, 1] < -.05
        c[:] = C['상자']; put((ss(.004, -.004, poly(u, w, [(-.10, -.015), (.10, -.015), (.10, .09), (-.10, .09)]))) * f, C['화면'])
        put(ss(.014, .007, np.minimum(seg(u, w, [(-.07, .065), (-.035, .038), (-.07, .011)])[0], seg(u, w, [(-.01, .011), (.05, .011)])[0])) * f, hexc('#8FF0DC'))
        put(oval(u + .06, w + .065, .024, .024, .2) * f, C['목수건']); put(oval(u - .04, w + .065, .045, .012, .3) * f, C['바지짙'])
    elif name == 'sprout': c[:] = C['새싹']; m = np.array(shape.RADIO.inverted()); q = p @ m[:3, :3].T + m[:3, 3]; put(ss(.03, .018, np.hypot(q[:, 0] - .05, q[:, 1])) * (q[:, 2] < .25), C['줄기'])
    elif name == 'bottle':
        c[:] = C['유리']; put(ss(.35, .8, z) * .5, C['유리밝']); put(ss(.10, .02, z) * .6, C['유리짙']); put(ss(.025, .01, np.abs(z - .82)) * .5, C['유리짙'])
        u, w = x * .99 + (z - .33) * .10, (z - .33) * .99 - x * .10
        d = poly(u, w, [(-.165, -.19), (.165, -.19), (.165, .19), (-.165, .19)]); put(ss(.03, .0, d) * (y < 0) * .45, C['유리짙']); put(ss(.006, -.006, d) * (y < 0), C['종이'])
        l = np.minimum.reduce([seg(u, w, q)[0] for q in ([(-.10, .10), (.03, .10)], [(-.05, 0), (.10, 0)], [(-.05, -.10), (.06, -.10)])]); put(ss(.027, .016, l) * (y < 0), C['줄기'])
        put(oval(x + .245, z - .40, .028, .13, .25) * (y < 0) * .9, hexc('#FFFFFF')); put(oval(x, z - .33, .10, .15, .4) * (y > .1) * .35, C['유리밝'])
    elif name == 'cork': c[:] = C['마개']; put(ss(.97, 1.0, z) * .4, hexc('#E3AC74'))
    return c
def outside(x, y, z):
    """머리 덩어리 밖(귀와 털)인가"""
    h = sorted(shape.spline(shape.HEAD, 6)); zs = [q[0] for q in h]; w = np.interp(z, zs, [q[1] for q in h]) + .02; d = np.where(y < 0, np.interp(z, zs, [q[2] for q in h]), np.interp(z, zs, [q[3] for q in h])) + .02
    return ((np.abs(x) / w) ** 2.15 + (np.abs(y) / d) ** 2.15 > 1.16) | (z > 3.42)
def friend_head(x, y, z, front, put, oval):
    a = np.abs(x); mirror = lambda h: h + [(-p, q) for p, q in reversed(h[1:-1])]
    if WHO == 'nari':
        ear = outside(x, y, z) & (z > 2.75) & (a > .58 + np.maximum(0, z - 3.05) * .6) & (np.abs(y - .04) < .24); u, w = a - .97 - (z - 3.1) * .32, z - 3.10
        put(ear * 1.0, C['얼굴']); put(oval(u, w, .17, .27, .15) * ear * (y < -.02), C['털짙'])
        # 흰 눈썹 점, 흰 볼, 눈 아래로 내려오는 줄
        put(oval(a - .50, z - 2.62, .24, .13, .25) * front, C['얼굴'])
        put(oval(a - .98, z - 1.96, .33, .33, .25) * front, C['얼굴']); put(oval(x, z - 1.80, .66, .34, .22) * front, C['얼굴'])
        put(ss(.10, .03, seg(a, z, [(.60, 2.12), (.76, 1.86), (.80, 1.62)])[0]) * front * .92, hexc('#B34E2B'))
        put(oval(a - 1.0, z - 1.80, .2, .12, .5) * front * .55, C['볼'])
        put(oval(x, z - 1.85, .45, .30, .08) * (y < -.95), C['주둥이'])
    else:
        half = shape.spline([(0, 2.60), (.30, 2.64), (.62, 2.64), (.96, 2.54), (1.18, 2.25), (1.23, 1.88), (.92, 1.60), (0, 1.47)], 5)
        put(ss(.07, -.07, poly(x, z, mirror(half))) * front, C['얼굴'])
        # 하늘다람쥐의 짙은 눈테
        put(oval(a - .56, z - 2.17, .245, .275, .08) * front, C['털짙'])
        put(oval(a - .98, z - 1.80, .23, .14, .45) * front * .75, C['볼']); put(oval(x, z - 1.85, .37, .27, .08) * (y < -.95), C['주둥이'])
        put(oval(a - shape.EAR[0], z - shape.EAR[2] + .01, .12, .13, .2) * (y < shape.EAR[1] - .04) * (y > -.12), hexc('#F2B5A5'))
        put(ss(.16, .05, a) * ss(2.55, 2.8, z) * .55, C['털짙'])
def friend_body(x, y, z, front, put, oval):
    a = np.abs(x); arm = ss(.98, 1.10, a) * (z > .55); limb = ss(.42, .34, z) * (y < .55)
    if WHO == 'nari':
        put(oval(x, z - .78, .52, .50, .2) * front, C['털짙']); put(np.maximum(arm, limb), C['털짙'])
        t = (y > .55); put(t * ss(.35, .5, np.abs(np.mod((y - .62) / .30, 1) - .5) * 2 - .1) * .95, C['띠']); put(ss(1.76, 1.84, y), C['털짙'])
    else:
        put(oval(x, z - .84, .52, .50, .15) * front, C['얼굴']); put(ss(.06, .02, np.abs(a - (1.02 - (1.02 - z) * .42))) * (z < 1.0) * (z > .5) * (a > .84) * (np.abs(y) < .15) * .8, C['얼굴'])
        put((y > .7) * ss(.26, .50, a) * .8, C['털밝']); put((y > .7) * ss(.10, .03, a) * .5, C['털짙'])
    sole = ss(.075, .04, z) * (y < .4); u = a - .40; put(oval(u, y + .12, .18, .15, .1) * sole, C['발바닥'])
    for q in (-.17, 0, .17): put(oval(u - q, y + .42 + (.05 if q == 0 else 0), .062, .072, .12) * sole, C['발바닥'])
def bake(objs, kind, im, samples, margin):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.render.bake.margin = margin; sc.render.bake.use_clear = False
    for o in objs:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        o.data.materials[0].node_tree.nodes['t'].image = im[o.name] if isinstance(im, dict) else im; bpy.ops.object.bake(type=kind)
def px(im): a = np.empty(N * N * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(-1, 4)
def run(out, here):
    sc = bpy.context.scene; old = sc.objects.get('face')
    if old: bpy.data.objects.remove(old)
    objs = [o for o in sc.objects if o.type == 'MESH']; far = {'bottle': 5, 'cork': 5}
    m = bpy.data.materials.new('bake'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.name = 't'; m.node_tree.nodes.active = t
    for o in objs: o.data.materials.clear(); o.data.materials.append(m); o.location = (far.get(o.name, 0), 0, 0)
    w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .9
    ao = bpy.data.images.new('ao', N, N, float_buffer=True); pos = bpy.data.images.new('pos', N, N, float_buffer=True, alpha=True)
    # 옷은 몸을 숨기고 굽습니다. 팔이 움직이므로 팔 그림자를 바지에 남기지 않습니다.
    body = sc.objects['body']; cloth = [o for o in objs if o.name in ('pants', 'strap', 'scarf', 'tie', 'cape', 'vest')]
    bake([o for o in objs if o not in cloth], 'AO', ao, 40, 5); body.hide_render = True; bake(cloth, 'AO', ao, 40, 5); body.hide_render = False; shade = px(ao)[:, 0].copy()
    img = np.zeros((N * N, 3)); img[:] = C['털']; done = np.zeros(N * N, bool)
    for o in objs:
        pos.pixels.foreach_set(np.full(N * N * 4, -99, np.float32)); bake([o], 'POSITION', pos, 1, 5); a = px(pos); hit = (a[:, 0] > -50) & ~done; p = a[hit, :3].astype(float); p[:, 0] -= o.location.x
        img[hit] = color(o.name, p); done |= hit
    s = np.where(done, np.clip(shade, 0, 1), 1); s = s.reshape(N, N); s = (s + np.roll(s, 1, 0) + np.roll(s, -1, 0) + np.roll(s, 1, 1) + np.roll(s, -1, 1)) / 5
    k = (.52 + .48 * s.reshape(-1) ** .8)[:, None]; tint = np.array([1.0, .93, .90]); img = img * (k * (1 - (1 - k) * (1 - tint)))
    old = bpy.data.images.get('tori'); 
    if old: bpy.data.images.remove(old)
    im = bpy.data.images.new('tori', N, N); im.pixels.foreach_set(np.concatenate([np.clip(img, 0, 1), np.ones((N * N, 1))], 1).astype(np.float32).ravel()); im.filepath_raw = os.path.join(out, 'tori.png'); im.file_format = 'PNG'; im.save(); im.pack()
    def mat(name, image, alpha):
        m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85; b.inputs['Specular IOR Level'].default_value = .2
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); m.node_tree.nodes.active = t
        if alpha: m.node_tree.links.new(t.outputs[1], b.inputs['Alpha']); m.surface_render_method = 'BLENDED'
        return m
    a = mat('tori', im, False)
    for o in objs: o.data.materials.clear(); o.data.materials.append(a); o.location = (0, 0, 0)
    # 얼굴 판: 머리 앞면을 살짝 띄워 복사하고 표정 여섯 칸 가운데 하나를 비춥니다.
    h = bpy.data.objects['head'].data; keep = [p for p in h.polygons if all(abs(h.vertices[i].co.x) < 1.02 and 1.5 < h.vertices[i].co.z < 2.86 and h.vertices[i].co.y < -.3 for i in p.vertices)]
    ids = sorted({i for p in keep for i in p.vertices}); at = {i: n for n, i in enumerate(ids)}
    f = shape.obj('face', [h.vertices[i].co + h.vertices[i].normal * .008 for i in ids], [[at[i] for i in p.vertices] for p in keep]); uv = f.data.uv_layers.new(name='uv')
    for l in f.data.loops: v = f.data.vertices[l.vertex_index].co; uv.data[l.index].uv = ((v.x + 1.02) / 2.04 / 2, 1 - (2.86 - v.z) / 1.36 / 3 * 341 * 3 / 1024)
    for p in f.data.polygons: p.use_smooth = True
    fi = bpy.data.images.load(os.path.join(here, 'faces.png')); fi.pack(); f.data.materials.append(mat('face', fi, True)); print('칠함', done.mean())
