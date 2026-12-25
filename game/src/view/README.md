# 섬 그림 쓰는 법

규칙을 모르고 `IslandState`와 `IslandEvent`만 봅니다. 보기: `art.html?scene=first|big|night|record|order|max` (`&p=0.7` 시각, `&pad=600` 가려진 폭, `&still=1`).

```ts
const view = createIslandView(host)
view.setState(state)
view.setInsets({ left, top, right, bottom })  // 패널이 가리는 만큼(px). 섬이 남은 자리 가운데에 옴
view.play(events)                             // 행동이 시작될 때. ms 동안 움직임
```
- `dayPart`: 0 자정, 0.25 해돋이, 0.5 한낮, 0.75 해넘이.
- 작물: wheat, carrot, pumpkin, sunflower, berry, grape, corn. 모르는 이름은 이 가운데 하나로 보임.
- 건물: house, barn, windmill, lighthouse(level 0은 무너진 모습), lookout, market, post. 밭 밖 자리(x가 -2, width+1 등)에 두고 가운데 기준 2칸쯤 비움. dock은 늘 있어서 무시함.
- 꾸미기: fence, lamp, flag, bench, flowers, sheep.
- `order`는 배가 들어오고 `kind:'leave'`면 떠남. `grow`는 `amount`가 자란 정도(0~1).
- 약속에 더한 것: `setInsets`, `celebrate()`(신기록), `anchor(친구)`(얼굴 가운데의 화면 좌표와 얼굴 폭의 반 `gap`), `stats()`.
- 작은 섬이 어긋나지 않게 `setState`는 1초에 1~2번이면 충분함. 끌어서 이동, 휠로 확대.
- 토리는 발밑 고리와 윤곽선으로 구분하고, 토리를 가리는 앞쪽 작물은 잠깐 숙임.

## 수확 반응과 등대

- `harvest` 이벤트에 `amount`가 있으면 거둔 자리에서 "+10"이 떠오릅니다. 이어지는 수확은 0.5초씩 묶습니다.
- `lucky`(황금 작물)면 숫자가 금색이고 금빛 조각이 튑니다.
- `view.setPurse(() => ({ x, y }) | null)` 코인이 날아갈 화면 좌표(px). 없으면 숫자만 떠오릅니다.
- `view.onLand((amount) => ...)` 코인이 닿은 순간의 금액. 거둔 합과 닿은 합은 같습니다. 탭이 가려졌거나, 움직임을 줄였거나, 갈 자리가 없으면 바로 부릅니다.
- 등대 `level`이 0에서 오르면 밤이 되고 빛줄기와 불꽃이 약 9초 나옵니다. 다시 보려면 `view.lightUp()`.
- 바다에 생기는 것: 밭 3칸부터 쪽배, 5칸부터 바위 문, 7칸부터 야자나무 섬.
- 확인: `art.html?n=5&dark`에서 `art.lightUp()`, 합계는 `art.money`.
- `view.setGuest('wheat' | null)` 손님 배. 돛과 짐이 그 작물이고, null이면 떠납니다. 주문 배(`order`)와 함께 떠도 됩니다.
- 0 토리 해달(노란 바지), 1 보리 하늘다람쥐(비행 안경과 조끼), 2 나리 레서판다(청록 망토). 뼈대와 움직임은 함께 씁니다(`tori.ts`).

## 토리

- 모델: `tori.glb`. 만드는 법은 `art/tori/README.md`. 움직임은 `tori.ts`가 뼈를 돌려 만들어 `ms`가 달라도 맞습니다.
- 일할 때는 병을 등에 메고, 1.4초 쉬면 품에 안고, 24초 쉬면 누워 좁니다.
- `view.read(친구?)` 병을 열어 쪽지를 읽습니다(4.2초). 새 코드를 적용한 순간에 부르면 됩니다. 일을 시작하면 바로 멈춥니다.
- 표정 여섯: 보통, 기쁨, 집중, 놀람, 막힘, 졸림. 화면에서 키가 50px보다 작으면 가벼운 모델로 그립니다.
- 게임 페이지의 보안 설정 때문에 텍스처는 `<img>`로 읽습니다. `art.html`에는 그 설정이 없으니 모델을 바꾸면 `index.html`에서도 확인합니다.

## 섬 모델

- 땅과 바다는 코드(`land.ts`), 나머지 모양은 Blender 스크립트(`art/world/`)로 만들어 `src/view/world.glb` 하나에 담습니다. 스크립트와 결과를 함께 커밋합니다.
- 다시 만들기(약 15초): `blender -b --factory-startup -noaudio -P art/world/build.py -- src/view/world.glb`
- 새 모양: `nature.py`, `crops.py`, `houses.py`에 함수를 만들고 맨 아래 목록에 넣은 뒤 `props.ts`에서 이름으로 씁니다. 앞은 -y, 위는 z입니다.
- 가볍게: 밭 칸과 작물은 수백 번 그려지므로 하나에 삼각형 400개 안쪽으로. 파일은 모두 합쳐 1MB 안팎으로 둡니다.
- 밭이 9칸을 넘으면 그림자는 두 장에 한 번만 다시 그립니다.
- 모델은 첫 화면 전에 한 번 읽습니다(`models.ts`). 빌드하면 오프라인 저장 목록에도 들어갑니다.

## 갈림길 섬
- `town-land.ts`: 땅의 높이와 색. `Span.town`(길인 칸, 잠긴 칸)이 있으면 `land.ts`가 이쪽을 씁니다.
- `town.ts`: 집, 문패, 바위, 울타리, 부두 다리. 길 위에 부두(`dock`)가 있는 상태면 갈림길 섬으로 봅니다. 집은 옆의 막힌 칸에 걸쳐 서고, 실제 집 칸에는 지붕과 같은 색의 고리가 있습니다.
- `town.glb`: `art/world/town.py`의 모델. 첫 화면이 뜬 뒤에 읽습니다. 만들기: `blender -b --factory-startup -noaudio -P art/world/build_town.py -- src/view/town.glb`
- `town-show.ts`: 움직이는 것. 튀어나오는 조개, 해류를 타는 뗏목, 꾸미기(`postbox`, `flowerbridge`, `vane`, `raft`, `belltower`), 종탑이 울리는 장면.
- 뗏목은 `drift` 사건으로 움직이고, 섬 뒤쪽 바다를 돌아 동쪽으로 갑니다. 저장을 다시 열어 사건이 없으면 다음 `drift`부터 보입니다.
- 종탑은 `decor`에 `belltower`가 새로 들어온 순간 울립니다. 이미 있던 섬을 열 때는 울리지 않습니다.
- 확인: `art.html?scene=town&size=0|1|2&tide=1&decor=postbox,vane,raft`
