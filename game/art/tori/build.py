"""토리 모델 만들기. blender -b --factory-startup -noaudio -P art/tori/build.py -- <단계> <출력 폴더>
단계: mesh(덩어리와 면 정리) -> uv -> paint -> rig -> export. 앞 단계 결과는 출력 폴더의 tori.blend로 넘깁니다."""
import bpy, sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
stage, out = sys.argv[sys.argv.index('--') + 1:][:2]
sys.dont_write_bytecode = True
if stage == 'mesh':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import shape
    head, body = shape.make_head(), shape.make_body()
    parts = {'head': head, 'body': body, **shape.make_clothes(body)}
    n = 0
    for k, o in parts.items():
        o.name = o.data.name = k; t = sum(len(p.vertices) - 2 for p in o.data.polygons); n += t; print('삼각형', k, t)
        for p in o.data.polygons: p.use_smooth = True
    print('삼각형 합', n)
else:
    bpy.ops.wm.open_mainfile(filepath=os.path.join(out, 'tori.blend'))
    __import__(stage).run(out, HERE)
if stage != 'export': bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'tori.blend'))
