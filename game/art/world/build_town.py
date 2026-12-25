"""갈림길 섬 모델을 town.glb로 내보냅니다. 처음 화면에 필요 없어 따로 둡니다.

blender -b --factory-startup -noaudio -P art/world/build_town.py -- src/view/town.glb
"""
import pathlib
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).parent))

from kit import export, fresh, triangles
from town import TOWN

fresh()
made = [make() for make in TOWN]
print(' '.join(f'{ob.name}:{triangles(ob)}' for ob in made))
out = pathlib.Path(sys.argv[sys.argv.index('--') + 1]).resolve()
export(str(out), made)
print('크기', out.stat().st_size)
