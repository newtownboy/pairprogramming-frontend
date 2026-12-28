/** 편지에 적힌 글. 측정 문제(bottle)에는 무엇을 재는지, 어떤 단계와 이어지는지 적지 않는다. */
export type LetterText = { from: string; title: string; body: string }

const BOTTLE = '쪽지 하나가 바닷가에 떠밀려 왔어요. 도움말 없이 혼자 풀어 보는 문제예요.'
const LATER = '못 풀어도 잃는 것은 없어요. 편지는 우편함에서 기다려요.'

export const LETTERS: Record<string, LetterText> = {
  'stamp-rally': { from: '체험관 관장', title: '기념품을 누구에게 줄까요', body: `방문 기록이 길어서 누가 기념품을 받을 차례인지 못 찾겠어요.\n\n${LATER}` },
  'lunch-tags': { from: '점심 당번', title: '오늘 1등 메뉴는 몇 가지일까요', body: `다들 마음을 자꾸 바꿔서 이름표가 쉴 새 없이 옮겨 다녀요. 1등이 여럿이면 가위바위보를 해야 해요.\n\n기념품을 셀 때처럼 사람마다 기억할 것이 있어요.\n\n${LATER}` },
  'office-seats': { from: '새로 온 동료', title: '어디에 앉으면 좋을까요', body: `자리표를 보고 함께 앉기 좋은 자리를 세어 주세요.\n\n${LATER}` },
  'sign-board': { from: '간판 가게 주인', title: '간판에 불이 몇 개 켜졌나요', body: `스위치를 하도 많이 눌러서 지금 어떤 모양인지 모르겠어요.\n\n${LATER}` },
  'slope-walk': { from: '산책 모임', title: '숨차지 않은 길을 찾아요', body: `가파른 곳을 피해 가장 적게 걷는 길을 알고 싶어요.\n\n${LATER}` },
  'contact-chain': { from: '동호회 총무', title: '소식이 어디까지 갔을까요', body: `소식을 전하기 시작한 지 며칠이 지났어요. 몇 명이 알게 됐는지 세어 주세요.\n\n${LATER}` },
  'chat-rooms': { from: '마을 신문 기자', title: '소식이 며칠 만에 멈췄을까요', body: `이번에는 대화방을 타고 소식이 퍼졌어요. 아는 사람이 몇 명 모여야 이야기가 시작되는 방도 있어요.\n\n동호회 소식을 셀 때처럼 하루씩 따라가 보세요.\n\n${LATER}` },
  'fridge-repair': { from: '식당 거리 상인회', title: '냉장고가 모두 멈췄어요', body: `기사님은 한 분뿐이에요. 어느 냉장고부터 고쳐야 음식이 덜 상할까요?\n\n${LATER}` },
  'gift-wrap': { from: '선물 가게 주인', title: '상자를 싸게 고르고 싶어요', body: `크기도 값도 제각각인 상자가 쌓여 있어요. 돈을 가장 적게 쓰고 싶어요.\n\n물건을 넣어 두면 가장 작은 것부터 빠르게 꺼내 주는 도구가 있어요. 이름은 \`heapq\`예요. \`heappush\`로 넣고 \`heappop\`으로 꺼내요. 쓰는 법은 도감의 \`heapq\`에 있어요.\n\n${LATER}` },
  'snow-slope': { from: '눈 언덕 관리인', title: '가장 신나는 길은 어디일까요', body: `썰매 길마다 점수를 매겨 두었어요. 가장 높은 점수가 몇 점인지 알려 주세요.\n\n${LATER}` },
  'bundle-price': { from: '행사 준비 모임', title: '연필을 딱 맞게 사야 해요', body: `묶음으로만 팔아서 어떻게 사야 가장 싼지 모르겠어요.\n\n${LATER}` },
  'time-sheet': { from: '놀이공원 야간 반장', title: '밤새 몇 시간 일했을까요', body: `근무 기록이 글자로만 적혀 있어서 시간을 더할 수가 없어요.\n\n글자는 잘라서 숫자로 바꾸면 셀 수 있어요. \`"09:30".split(":")\`은 \`["09", "30"]\`을 주고, \`int("09")\`는 숫자 9를 줘요.\n\n${LATER}` },
  'light-sign': { from: '전광판 가게 점원', title: '전광판이 뭐라고 적혀 있나요', body: `리모컨을 여러 번 눌렀더니 글자가 뒤죽박죽이에요.\n\n글자의 한 부분은 \`text[2:5]\`처럼 꺼내요. 번호 2부터 4까지 나와요. \`text[::-1]\`은 거꾸로 뒤집은 글자예요.\n\n${LATER}` },
  'drying-ring': { from: '빨래방 주인', title: '빨래가 어디까지 돌아갔을까요', body: `건조대가 온종일 돌아서, 어느 빨래가 어디에 있고 다 말랐는지 알 수가 없어요.\n\n전광판 글자를 밀 때처럼, 정말로 다 돌려 보지 않아도 돼요.\n\n${LATER}` },
  'jam-jars': { from: '잼 가게 주인', title: '어느 병에서 덜어야 할까요', body: `손님이 올 때마다 잼이 가장 많은 병을 찾느라 줄이 길어졌어요.\n\n선물 상자에서 쓴 \`heapq\`가 여기에서도 도움이 돼요. 가장 큰 것부터 꺼내려면 \`-\`를 붙여서 넣어요.\n\n${LATER}` },
  'roof-lights': { from: '골목 축제 준비 모임', title: '전구 줄이 얼마나 필요할까요', body: `지붕마다 오른쪽 집으로 전구 줄을 걸려고 해요. 집이 아주 많아서 하나씩 재다가는 축제가 끝나겠어요.\n\n${LATER}` },
  'ferry-wait': { from: '항구 매표소 직원', title: '배를 얼마나 기다리나요', body: `사람도 배도 많아서, 한 명씩 배 시간표를 처음부터 훑으면 하루가 다 가요.\n\n시간표는 이른 것부터 적혀 있어요. 가운데를 먼저 보면 반은 안 봐도 돼요. \`from bisect import bisect_left\`를 적으면 \`bisect_left(목록, 값)\`이 그 값이 들어갈 자리의 번호를 바로 알려 줘요.\n\n${LATER}` },
  'radio-songs': { from: '라디오 진행자', title: '노래를 몇 곡이나 틀 수 있을까요', body: `방송 시간을 넘기지 않으면서 노래를 이어서 많이 틀고 싶어요.\n\n${LATER}` },

  'repeat-call': { from: '유리병', title: '상담 센터의 전화 기록', body: `${BOTTLE}\n\n${LATER}` },
  'card-trade': { from: '유리병', title: '장터의 의자', body: `${BOTTLE}\n\n${LATER}` },
  'room-heat': { from: '유리병', title: '건물의 온도표', body: `${BOTTLE}\n\n${LATER}` },
  'strong-rival': { from: '유리병', title: '줄지어 선 로봇', body: `${BOTTLE}\n\n${LATER}` },
  'exit-guide': { from: '유리병', title: '건물의 안내도', body: `${BOTTLE}\n\n${LATER}` },
  'meeting-spot': { from: '유리병', title: '공원의 약속', body: `${BOTTLE}\n\n${LATER}` },
  'day-work': { from: '유리병', title: '일감 사무소의 아침', body: `${BOTTLE}\n\n${LATER}` },
  'photo-order': { from: '유리병', title: '사진관의 주문표', body: `${BOTTLE}\n\n${LATER}` },
  'drone-battery': { from: '유리병', title: '방송국의 촬영표', body: `${BOTTLE}\n\n${LATER}` },
  'trip-dinner': { from: '유리병', title: '여행자의 수첩', body: `${BOTTLE}\n\n${LATER}` },
  'notice-board': { from: '유리병', title: '기차역의 알림판', body: `${BOTTLE}\n\n${LATER}` },
  'parcel-strip': { from: '유리병', title: '기계에서 나온 긴 띠', body: `${BOTTLE}\n\n${LATER}` },
  'kitchen-board': { from: '유리병', title: '식당 주방의 화면', body: `${BOTTLE}\n\n${LATER}` },
  'market-tags': { from: '유리병', title: '벼룩시장의 진열대', body: `${BOTTLE}\n\n${LATER}` },
  'stage-carpets': { from: '유리병', title: '공연 전날의 무대', body: `${BOTTLE}\n\n${LATER}` },
  'lantern-oil': { from: '유리병', title: '산길의 등불', body: `${BOTTLE}\n\n${LATER}` }
}
