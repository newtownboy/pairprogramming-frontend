# 토리 모델

해달 토리를 코드로 만듭니다. 기준 그림은 `art/sheets/tori-turnaround.png`이고, 결과는 `src/view/tori.glb`입니다. Blender 4.5에서 확인했습니다.

    blender -b --factory-startup -noaudio -P art/tori/build.py -- <단계> <임시 폴더>

단계는 `mesh`, `uv`, `paint`, `rig`, `export` 순서로 하나씩 돌립니다. 임시 폴더의 `tori.blend`가 다음 단계로 이어집니다.

- `faces.png`: 표정 여섯 칸(보통, 기쁨 / 집중, 놀람 / 막힘, 졸림). `node art/sheets/png.mjs otter-faces 1024 1024 art/tori/faces.png`
- 게임에서는 `face` 재질의 텍스처를 가로 0.5, 세로 341/1024씩 옮겨 표정을 바꿉니다.
- 뼈: root, hips, chest, head, arm·fore·hand·foot(L, R), tail1, tail2, bottle, cork. 기본 자세는 병을 안고 고개를 든 모습입니다.
- 비교 그림: `shoot.py`로 찍고 `art/sheets/compare.mjs`로 모읍니다.
- 친구들도 같은 스크립트로 만듭니다. 환경 변수 `WHO`에 `tori`, `bori`(하늘다람쥐), `nari`(레서판다)를 넣습니다. 임시 폴더는 따로 씁니다.
