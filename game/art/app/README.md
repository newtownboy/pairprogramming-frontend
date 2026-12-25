# 앱 아이콘과 나눔 그림

- `face.mjs`: 토리 얼굴(SVG). 게임 안의 얼굴(`src/ui/icons.ts`)보다 눈이 크고 수염이 없습니다. 생김새를 바꾸면 두 곳을 함께 봅니다.
- `share.html`, `share.ts`: 링크를 나눌 때 보이는 그림. 게임 화면 둘과 토리 모델을 겹칩니다. 빌드에는 들어가지 않습니다.
- 만들기: 개발 서버를 켜 두고 `CHROME=<크롬 실행 파일> node art/app/build.mjs http://127.0.0.1:5288 [icon|share]`

`public/`에 `icon.svg`(탭), `icon-192.png`, `icon-512.png`, `icon-maskable.png`(가장자리가 잘려도 됨), `apple-touch-icon.png`(180), `share.jpg`가 생깁니다.
주소가 정해지면 `index.html`에 `og:url`과 `og:image`를 전체 주소로 넣습니다.
