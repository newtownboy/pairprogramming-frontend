// Blender로 만든 섬 모델. 만드는 법은 art/world/build.py. 파일 하나를 처음에 한 번 읽고, 그 뒤로는 이름으로 꺼내 씁니다.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { bytes } from '../again.ts'
import url from './world.glb?url'

const shapes = new Map<string, THREE.BufferGeometry>()
/** 모델 파일 하나를 읽어 둡니다. */
export async function readModels(from: string) {
  const { scene } = await new GLTFLoader().parseAsync(await bytes(from), '')
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const g = (o.geometry as THREE.BufferGeometry).clone(), from = g.getAttribute('color'), color = new Float32Array(from.count * 3)
    for (let i = 0; i < from.count; i++) color.set([from.getX(i), from.getY(i), from.getZ(i)], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(color, 3))
    shapes.set(o.name, g)
  })
}
await readModels(url)

/** 이름으로 모양을 꺼냅니다. 버려도(dispose) 되는 사본입니다. */
export function model(name: string): THREE.BufferGeometry {
  const g = shapes.get(name)
  if (!g) throw new Error(`섬 모델에 ${name}이(가) 없습니다.`)
  return g.clone()
}
