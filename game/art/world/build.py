"""섬 모델을 모두 만들어 world.glb 하나로 내보냅니다.

blender -b --factory-startup -noaudio -P art/world/build.py -- src/view/world.glb
"""
import pathlib
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).parent))

from kit import export, fresh, triangles
from crops import CROPS
from houses import HOUSES
from nature import NATURE

fresh()
made = [make() for make in NATURE + CROPS + HOUSES]
for ob in made:
    print(f'모델 {ob.name}: 삼각형 {triangles(ob)}, 꼭짓점 {len(ob.data.vertices)}')
out = pathlib.Path(sys.argv[sys.argv.index('--') + 1]).resolve()
export(str(out), made)
print('크기', out.stat().st_size)
