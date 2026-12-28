// 직접 그린 아이콘. 면마다 한 색만 씁니다. 24×24.
const leaf = '#86B943', deep = '#5E9A3C', shell = '#F3F6E9', coral = '#EE5B3B', dark = '#0E2F38'

const line = (d: string) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="bevel"/>`
const face = (color: string, ...shapes: string[]) => shapes.map((points) => `<path fill="${color}" d="${points}"/>`).join('')

// 얼굴은 64×64로 그립니다. 토리와 친구들이 눈과 주둥이를 함께 씁니다.
const eye = (x: number) => `<ellipse cx="${x}" cy="36" rx="4.6" ry="5.4" fill="#23262E"/><ellipse cx="${x}" cy="38.5" rx="3" ry="2.4" fill="#5B93A8"/><circle cx="${x - 1.5}" cy="33.5" r="1.7" fill="#fff"/>`
const stroke = (d: string, color = '#23262E', width = 2.6) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const head = (fur: string) => `<path d="M32 10c18 0 28 10 30 27 1.5 14-9 20-30 20S.5 51 2 37C4 20 14 10 32 10z" fill="${fur}"/>`
const pair = (shape: (side: 1 | -1) => string) => shape(-1) + shape(1)
const muzzle = '<ellipse cx="32" cy="46.5" rx="10.5" ry="7" fill="#FFFDF6"/>'
const smile = stroke('M28 47.5q2 2.5 4 0q2 2.5 4 0', '#4A3027', 1.6)
const nose = '<path d="M28.5 41.5q3.5-2 7 0 0 2.5-3.5 4.5-3.5-2-3.5-4.5z" fill="#3A2A28"/>'
const blush = pair((s) => `<ellipse cx="${32 + s * 19}" cy="43.5" rx="4.5" ry="3" fill="#F4A48F"/>`)
const small = (drawing: string) => `<g transform="translate(.5 .8) scale(.36)">${drawing}</g>`

/** 하늘다람쥐 보리: 회갈색 털, 분홍 귀, 이마에 올린 비행 안경 */
const bori = small('<path d="M31 12c-5-1-6-6-3-8l4 3 4-3c3 2 2 7-3 8z" fill="#6A5B51"/>'
  + pair((s) => `<circle cx="${32 + s * 25}" cy="17" r="6" fill="#83736A"/><circle cx="${32 + s * 25}" cy="17" r="3.2" fill="#EDA399"/>`)
  + head('#83736A') + '<path d="M32 30c5-4 12-5 17-2 6 4 8 10 6 17-2 7-11 9-23 9S11 52 9 45c-2-7 0-13 6-17 5-3 12-2 17 2z" fill="#FCEBD9"/>'
  + '<path d="M8 19q24-7 48 0l2.5 5q-26.5-7-53 0z" fill="#4A3430"/>'
  + pair((s) => `<ellipse cx="${32 + s * 9}" cy="19" rx="8" ry="6.5" fill="#E79A3C"/><ellipse cx="${32 + s * 9}" cy="19" rx="5.5" ry="4.3" fill="#8FE0E6"/>`)
  + blush + muzzle + eye(19) + eye(45) + smile + nose)

/** 레서판다 나리: 주황 털, 뾰족한 흰 귀, 흰 눈썹과 볼 */
const nari = small(pair((s) => `<path d="M${32 + s * 12} 14L${32 + s * 25} 1q3-1 3.5 2L${32 + s * 29} 24z" fill="#FFF4DE"/><path d="M${32 + s * 17} 14L${32 + s * 24.5} 6.5 ${32 + s * 26} 20z" fill="#5A3228"/>`)
  + head('#E0703A') + pair((s) => `<ellipse cx="${32 + s * 12}" cy="25" rx="5.5" ry="3" fill="#FFF0D6"/><ellipse cx="${32 + s * 21}" cy="43" rx="8" ry="7.5" fill="#FFF0D6"/>`)
  + pair((s) => stroke(`M${32 + s * 14} 41q${s * 2} 6 ${s * -1} 11`, '#A8431F', 4))
  + blush + muzzle + eye(19) + eye(45) + smile + nose)

const drawings = {
  // 자원과 작물
  coin: face('#8A5A3C', 'M7 3h10l5 6v7l-5 6H7l-5-6V9z') + face('#F0D9A0', 'M7 2h10l5 6v6l-5 6H7l-5-6V8z') + face('#B9A48E', 'M12 6l4 5-4 5-4-5z'),
  shell: face('#B9604F', 'M12 2l6 2 4 5-1 6-6 5v2H9v-2l-6-5-1-6 4-5z') + face('#FFD9C4', 'M12 2l2.500 1-1 15h-3l-1-15z', 'M18 4l4 5-1 3-6 6z', 'M6 4L2 9l1 3 6 6z') + face('#F2A088', 'M14.500 3L18 4l-3 14h-1.500z', 'M9.500 3L6 4l3 14h1.500z', 'M21 12v3l-6 5v-2z', 'M3 12v3l6 5v-2z') + face('#FFF4E8', 'M9 18h6v3H9z'),
  berry: face('#A93A24', 'M3 13l4-4 5 2v7l-4 3-5-3z') + face(coral, 'M12 11l5-3 4 4v5l-4 4-5-3z', 'M4 13l3-3 4 2-1 4-4 1z') + face(deep, 'M12 11L9 3l5 3 5-3-2 5z') + face(leaf, 'M12 11l2-5 5-3-2 5z'),
  wheat: face(deep, 'M11 12h2v11h-2z') + face('#E3B95A', 'M12 1l3 4-3 4-3-4z', 'M11 9v5l-5-3V6z', 'M11 15v5l-5-3v-5z') + face('#C4933A', 'M13 9v5l5-3V6z', 'M13 15v5l5-3v-5z'),
  pumpkin: face('#C9622A', 'M8 7L2 11v7l5 4h5V7z') + face('#E98740', 'M12 7l5 0 5 4v7l-5 4h-5z') + face('#F2A160', 'M9 7h6l2 7-2 8H9l-2-8z') + face(deep, 'M11 7l-1-5 4 1v4z'),
  grape: face('#4E3B63', 'M4 9l4-2 4 3-1 5-5 0z', 'M9 15l4-1 3 3-3 5-3-2z') + face('#75588C', 'M12 10l4-3 4 2-2 6-5-1z', 'M7 14l4-3 3 3-3 4z') + face(deep, 'M11 8l0-6h2v6z') + face(leaf, 'M13 5l7-3-2 5z'),
  carrot: face('#E98740', 'M8 8h4v15z') + face('#C9622A', 'M12 8h5l-5 15z') + face(deep, 'M11 8L5 5l1-3 5 2z', 'M13 8l6-3-1-3-5 2z') + face(leaf, 'M12 0l2 4-1 4h-2l-1-4z'),
  sunflower: face(deep, 'M11 14h2v9h-2z') + face(leaf, 'M13 21l2-4 6-1-3 4z') + face('#C4933A', 'M5 3l4 1 3-4 3 4 4-1-1 4 4 2-4 3 1 4-4-1-3 3-3-3-4 1 1-4-4-3 4-2z') + face('#E3B95A', 'M12 0l3 4 4-1-1 4 4 2-4 3-6-3z') + face('#6B4330', 'M9 6h6l2 3-2 4H9L7 9z'),
  // 업그레이드
  word: face('currentColor', 'M7 4L1 12l6 8h3l-6-8 6-8z', 'M17 4l6 8-6 8h-3l6-8-6-8z', 'M12 9l2.5 3-2.5 3-2.5-3z'),
  field: face('#6B4330', 'M2 13l10 6 10-6v3l-10 6-10-6z') + face('#8A5A3C', 'M12 7l10 6-10 6-10-6z') + face(leaf, 'M11 13V8L7 5v4z') + face(deep, 'M13 13V8l4-3v4z', 'M11 8h2v6h-2z'),
  fast: face('currentColor', 'M13 1L4 13h7l-2 10 11-14h-7z'),
  // 친구들. 섬의 모델(view/bori.glb, nari.glb)과 같은 생김새입니다. robot은 누구인지 정하지 않았을 때 씁니다.
  robot: bori,
  bori,
  nari,
  seed: face('#8A5A3C', 'M12 10l6 5-2 7H8l-2-7z') + face(leaf, 'M12 11L4 8l1-6 6 3z') + face(deep, 'M12 11l8-3-1-6-6 3z'),
  decor: face(coral, 'M12 2l4 4-4 4-4-4z', 'M6 6l4 4-4 4-4-4z', 'M18 6l4 4-4 4-4-4z', 'M12 10l4 4-4 4-4-4z') + face('#F0D9A0', 'M12 7l3 3-3 3-3-3z') + face(deep, 'M11 17h2v6h-2z'),
  walk: face('#8A5A3C', 'M4 3h7v10l8 3v5H4z') + face('#6B4330', 'M3 19h17v3H3z') + face('#F0D9A0', 'M4 3h7v3H4z'),
  hands: face('#C4933A', 'M7 12h11l-2 10H9z') + face('#E3B95A', 'M7 12V5h2.500v6V2H12v9V3h2.500v8V5H17v7z', 'M7 14L3 10l2-2 3 3z') + face('#8A5A3C', 'M8.5 19h8L16 22H9z'),
  magnifier: face('#8A5A3C', 'M14 16l2-2 6 6-2 2z') + face('#0B6A7D', 'M6 2h7l4 4v7l-4 4H6l-4-4V6z') + face('#8FE5CC', 'M7 5h5l2 2v5l-2 2H7l-2-2V7z') + face(shell, 'M7 5h3l-5 5V7z'),
  lookout: face('#6B4330', 'M8 12h2L8 23H5z', 'M14 12h2l3 11h-3z', 'M7 17h10v2H7z') + face('#8A5A3C', 'M5 9h14v4H5z') + face(coral, 'M4 7l8-6 8 6z'),
  market: face('#6B4330', 'M5 8h2v15H5z', 'M17 8h2v15h-2z') + face('#F0D9A0', 'M3 9h18v9H3z') + face(coral, 'M2 3h5v6H4.500z', 'M12 3h5v6h-5z') + face('#D9DDCB', 'M7 3h5v6H7z', 'M17 3h5l-2.5 6H17z') + face(deep, 'M6 15l4-3 3 2 5-3v2l-5 3-3-2-4 3z'),
  bench: face('#8A5A3C', 'M2 6h20v3H2z', 'M2 10h20v3H2z', 'M1 15h22v3H1z') + face('#6B4330', 'M4 13h2v9H4z', 'M18 13h2v9h-2z'),
  lamps: face('#6B4330', 'M11 10h2v13h-2z') + face('#E3B95A', 'M8 4h8l-1 8H9z') + face('#8A5A3C', 'M12 0l5 4H7z', 'M9 12h6v1.500H9z'),
  sheep: face('#D9DDCB', 'M6 7l5-2 6 2 3 5-3 6H6l-4-5z') + face('#B9A48E', 'M6 17h2v5H6z', 'M14 17h2v5h-2z') + face(dark, 'M16 8l5-1 2 4-3 5-4-2z'),
  boat: face('#EFE6CF', 'M11 2v12H3z') + face('#F0D9A0', 'M13 5v9h7z') + face(coral, 'M2 16h20l-4 6H6z'),
  lighthouse: face('#CBD3BA', 'M9 8h6l2 14H7z') + face(coral, 'M8.5 12h7l.5 4H8z', 'M8 5l4-4 4 4z') + face('#F0D9A0', 'M9 5h6v3H9z'),
  bell: face('#C4933A', 'M12 4l5 3 2 10H5L7 7z') + face('#E3B95A', 'M12 4L7 7 5 17h7z', 'M3 17h18v2.500H3z') + face('#8A5A3C', 'M10.5 1h3v4h-3z', 'M10 20h4l-1 3h-2z'),
  vane: face('#6B4330', 'M11 8h2v15h-2z', 'M7 21h10v2H7z') + face(coral, 'M2 6h13V3l7 4.500-7 4.500V9H2l3-1.500z'),
  // 알림과 단추. 글자색을 따라갑니다.
  lock: face('currentColor', 'M4 11h16v11H4z') + line('M7.5 11V6l2-3h5l2 3v5'),
  flag: face('currentColor', 'M4 2h2.500v20H4z', 'M8 3h13l-4 5 4 5H8z'),
  alert: face('currentColor', 'M10 2h4l-.6 13h-2.800z', 'M10.2 18h3.600v4h-3.600z'),
  letter: face(shell, 'M2 5h20v15H2z') + face('#D9DDCB', 'M2 20l8-8h4l8 8z') + face(coral, 'M2 5h20l-10 9z'),
  guide: line('M12 6L9 4H2v15h7l3 2 3-2h7V4h-7zv15'),
  settings: line('M3 6h9M18 6h3M3 12h2M11 12h10M3 18h10M19 18h2') + face('currentColor', 'M12.5 3h4v6h-4z', 'M6 9h4v6H6z', 'M14 15h4v6h-4z'),
  sound: face('currentColor', 'M2 9h5l6-6v18l-6-6H2z') + line('M16 8l2 4-2 4M19 5l3 7-3 7'),
  mute: face('currentColor', 'M2 9h5l6-6v18l-6-6H2z') + line('M16 9l6 6M22 9l-6 6'),
  step: line('M4 5v14') + face('currentColor', 'M9 5l11 7-11 7z'),
  stop: face('currentColor', 'M5 5h14v14H5z'),
  undo: line('M9 3L4 8l5 5M4 8h11l5 5v2l-5 5H8'),
  close: line('M5 5l14 14M19 5L5 19'),
  fold: line('M4 4v16M20 12H9M15 6l6 6-6 6'),
  unfold: line('M20 4v16M4 12h11M9 6l-6 6 6 6'),
  up: face('currentColor', 'M12 3l9 11h-6v7H9v-7H3z'),
  down: face('currentColor', 'M12 21l9-11h-6V3H9v7H3z'),
  hint: face(deep, 'M12 23V11l9-9v9l-4 5z') + face(leaf, 'M12 23V11L3 4v8l4 5z'),
  insert: line('M20 4v9H6M11 7l-6 6 6 6'),
  clock: line('M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 7v6l4 2')
}

export type IconName = keyof typeof drawings

export function icon(name: IconName, size = 24): SVGSVGElement {
  const holder = document.createElement('template')
  holder.innerHTML = `<svg class="icon icon-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${drawings[name]}</svg>`
  return holder.content.firstElementChild as SVGSVGElement
}

export const iconNames = Object.keys(drawings) as IconName[]

export type ToriMood = 'calm' | 'happy' | 'puzzled' | 'hurt'

/** 토리 얼굴. 섬의 해달 모델(view/tori.ts)과 같은 색과 생김새입니다. 눈, 눈썹, 입, 머리 기울기가 기분을 말합니다. */
export function toriFace(mood: ToriMood = 'calm', size = 56): SVGSVGElement {
  const look = {
    calm: eye(19) + eye(45) + smile,
    happy: stroke('M15 38q5-8 10 0M39 38q5-8 10 0') + '<path d="M27.5 47h9q-.5 6-4.5 6t-4.5-6z" fill="#B9483B"/>',
    puzzled: eye(19) + eye(45) + stroke('M15 28.500l8 1.500M40 25q4-3 8 0', '#6B4330', 2.2) + '<ellipse cx="32" cy="49" rx="2" ry="2.3" fill="#4A3027"/>',
    hurt: stroke('M16 32l7 4-7 4M48 32l-7 4 7 4') + stroke('M27 49.500q2.5-3 5 0t5 0', '#4A3027', 1.8)
  }[mood]
  const tilt = { calm: 0, happy: -4, puzzled: 8, hurt: 0 }[mood]
  const holder = document.createElement('template')
  holder.innerHTML = `<svg class="tori tori-${mood}" viewBox="-1 -1 66 62" width="${size}" height="${size}" aria-hidden="true"><g transform="rotate(${tilt} 32 40)">
    <path d="M26 13c-5-4-3-8 1-6 0-6 9-7 9 0 5-2 6 3 1 6z" fill="#7A5140"/>
    <circle cx="5" cy="24" r="4.2" fill="#7A5140"/><circle cx="59" cy="24" r="4.2" fill="#7A5140"/><circle cx="4.5" cy="24" r="2" fill="#C9A184"/><circle cx="59.5" cy="24" r="2" fill="#C9A184"/>
    ${head('#7A5140')}
    <path d="M32 17c14 0 21 5 23 18 1.5 13-8 19-23 19S7.5 48 9 35c2-13 9-18 23-18z" fill="#FBE8C8"/>
    ${blush}
    ${muzzle}${stroke('M20 46l-9-1.500M20 49l-8 2M44 46l9-1.500M44 49l8 2', '#A98268', 1.1)}
    ${look}${nose}</g></svg>`
  return holder.content.firstElementChild as SVGSVGElement
}
