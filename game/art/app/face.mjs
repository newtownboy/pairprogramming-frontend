// 앱 아이콘. 토리 얼굴 하나를 32px에서도 알아보게, 게임 안의 얼굴(src/ui/icons.ts)보다 눈을 키우고 수염을 뺐습니다.
const eye = (x) => `<ellipse cx="${x}" cy="35" rx="5.6" ry="6.8" fill="#23262E"/><ellipse cx="${x}" cy="38.4" rx="3.7" ry="2.8" fill="#5B93A8"/><circle cx="${x - 1.7}" cy="32" r="2.2" fill="#fff"/>`
const face = `<path d="M25 13c-6-4-3-9 2-7 0-7 10-7 10 0 5-2 8 3 2 7z" fill="#6B4330"/>
<circle cx="6" cy="23" r="5" fill="#7A5140"/><circle cx="58" cy="23" r="5" fill="#7A5140"/><circle cx="5.6" cy="23" r="2.4" fill="#C9A184"/><circle cx="58.4" cy="23" r="2.4" fill="#C9A184"/>
<path d="M32 10c18 0 28 10 30 27 1.500 14-9 20-30 20S.5 51 2 37C4 20 14 10 32 10z" fill="#7A5140"/>
<path d="M32 16.500c14 0 21.500 5 23.500 18.500 1.500 13-8.500 19-23.500 19S7 48 8.500 35c2-13.500 9.500-18.500 23.500-18.500z" fill="#FBE8C8"/>
<ellipse cx="12.800" cy="44" rx="4.600" ry="3.200" fill="#F4A48F"/><ellipse cx="51.200" cy="44" rx="4.600" ry="3.200" fill="#F4A48F"/>
<ellipse cx="32" cy="46.500" rx="10" ry="6.800" fill="#FFFDF6"/>${eye(20)}${eye(44)}
<path d="M27.400 41q4.600-2.600 9.200 0 0 3.200-4.600 5.600-4.600-2.400-4.600-5.600z" fill="#3A2A28"/><path d="M27 48.200q2.500 3 5 0q2.500 3 5 0" fill="none" stroke="#4A3027" stroke-width="2" stroke-linecap="round"/>`

/** 얼굴만. 브라우저 탭에 씁니다. */
export const bare = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -2 66 66">${face}</svg>`

/** size는 얼굴의 크기(1이면 가득), corner는 바탕의 둥근 정도 */
export const tile = (size, corner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#5FD6C2"/><stop offset="1" stop-color="#16808A"/></linearGradient><clipPath id="edge"><rect width="64" height="64" rx="${corner}"/></clipPath></defs>
<g clip-path="url(#edge)"><rect width="64" height="64" fill="url(#sea)"/><path d="M0 47q8-4 16 0t16 0 16 0 16 0v17H0z" fill="#0F5F6C" opacity=".55"/><path d="M0 55q8-4 16 0t16 0 16 0 16 0v9H0z" fill="#0F4C5C" opacity=".7"/>
<g transform="translate(32 32.500) scale(${size}) translate(-32 -30)">${face}</g></g></svg>`
