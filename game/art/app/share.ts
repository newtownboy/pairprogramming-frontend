import * as THREE from 'three'
import { Tori, isReady } from '../../src/view/tori.ts'
import '../../src/ui/index.ts'

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))
const solid = new THREE.MeshLambertMaterial({ vertexColors: true })
solid.onBeforeCompile = (s) => { s.uniforms.uSunny = { value: 1 } }
while (!isReady(0)) await pause(100)
const canvas = document.querySelector('canvas')!, renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true })
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, canvas.width / canvas.height, 0.1, 50), tori = new Tori(solid, new THREE.MeshBasicMaterial({ vertexColors: true }))
const sun = new THREE.DirectionalLight('#FFF0D2', 3.4)
sun.position.set(-3, 5, 5)
scene.add(new THREE.HemisphereLight('#EAF7FF', '#C39A78', 2), sun, tori.root)
tori.place(0, 0, 's', true)
tori.do('cheer', 0, 1200)
for (let t = 0; t <= 520; t += 20) tori.update(t, 0.02, false)
tori.root.rotation.y = 0.3
const box = new THREE.Box3().setFromObject(tori.root), middle = box.getCenter(new THREE.Vector3()), tall = box.max.y - box.min.y
camera.position.set(middle.x, middle.y + tall * 0.25, middle.z + tall * 3.1)
camera.lookAt(middle)
renderer.render(scene, camera)

const pages = [...document.querySelectorAll('iframe')].map((frame) => frame.contentWindow as Window & { art?: { view: { setInsets(i: object): void }; freeze(): void } })
while (pages.some((page) => !page.art)) await pause(200)
pages[0].art!.view.setInsets({ left: 660, top: 130, bottom: 0 })
pages[1].art!.view.setInsets({ left: 36, right: 36, top: 56, bottom: 20 })
// 떠오르는 숫자가 찍히지 않게 놀이를 먼저 멈춥니다.
setTimeout(() => pages[0].art!.freeze(), 3500)
await Promise.all([document.fonts.load("20px 'Bagel Fat One'", '토리의 섬'), document.fonts.load("600 20px 'IBM Plex Sans KR'", '파이썬')])
await pause(7000)
document.title = 'ready'
