/** 편지에 적힌 글. 측정 문제(bottle)에는 무엇을 재는지, 어떤 단계와 이어지는지 적지 않는다. */
export type LetterText = { from: string; title: string; body: string }

const BOTTLE = '쪽지 하나가 바닷가에 떠밀려 왔어요. 도움말 없이 혼자 풀어 보는 문제예요.'
const LATER = '못 풀어도 잃는 것은 없어요. 편지는 우편함에서 기다려요.'

export const LETTERS: Record<string, LetterText> = {
  'stamp-rally': { from: '체험관 관장', title: '기념품을 누구에게 줄까요', body: `방문 기록이 길어서 누가 기념품을 받을 차례인지 못 찾겠어요.\n\n${LATER}` },
  'office-seats': { from: '새로 온 동료', title: '어디에 앉으면 좋을까요', body: `자리표를 보고 함께 앉기 좋은 자리를 세어 주세요.\n\n${LATER}` },
  'sign-board': { from: '간판 가게 주인', title: '간판에 불이 몇 개 켜졌나요', body: `스위치를 하도 많이 눌러서 지금 어떤 모양인지 모르겠어요.\n\n${LATER}` },
  'slope-walk': { from: '산책 모임', title: '숨차지 않은 길을 찾아요', body: `가파른 곳을 피해 가장 적게 걷는 길을 알고 싶어요.\n\n${LATER}` },
  'contact-chain': { from: '동호회 총무', title: '소식이 어디까지 갔을까요', body: `소식을 전하기 시작한 지 며칠이 지났어요. 몇 명이 알게 됐는지 세어 주세요.\n\n${LATER}` },
  'fridge-repair': { from: '식당 거리 상인회', title: '냉장고가 모두 멈췄어요', body: `기사님은 한 분뿐이에요. 어느 냉장고부터 고쳐야 음식이 덜 상할까요?\n\n${LATER}` },
  'gift-wrap': { from: '선물 가게 주인', title: '상자를 싸게 고르고 싶어요', body: `크기도 값도 제각각인 상자가 쌓여 있어요. 돈을 가장 적게 쓰고 싶어요.\n\n물건을 넣어 두면 가장 작은 것부터 빠르게 꺼내 주는 도구가 있어요. 이름은 \`heapq\`예요. \`heappush\`로 넣고 \`heappop\`으로 꺼내요. 쓰는 법은 도감의 \`heapq\`에 있어요.\n\n${LATER}` },
  'snow-slope': { from: '눈 언덕 관리인', title: '가장 신나는 길은 어디일까요', body: `썰매 길마다 점수를 매겨 두었어요. 가장 높은 점수가 몇 점인지 알려 주세요.\n\n${LATER}` },
  'bundle-price': { from: '행사 준비 모임', title: '연필을 딱 맞게 사야 해요', body: `묶음으로만 팔아서 어떻게 사야 가장 싼지 모르겠어요.\n\n${LATER}` },

  'repeat-call': { from: '유리병', title: '상담 센터의 전화 기록', body: `${BOTTLE}\n\n${LATER}` },
  'card-trade': { from: '유리병', title: '장터의 의자', body: `${BOTTLE}\n\n${LATER}` },
  'room-heat': { from: '유리병', title: '건물의 온도표', body: `${BOTTLE}\n\n${LATER}` },
  'strong-rival': { from: '유리병', title: '줄지어 선 로봇', body: `${BOTTLE}\n\n${LATER}` },
  'exit-guide': { from: '유리병', title: '건물의 안내도', body: `${BOTTLE}\n\n${LATER}` },
  'meeting-spot': { from: '유리병', title: '공원의 약속', body: `${BOTTLE}\n\n${LATER}` },
  'day-work': { from: '유리병', title: '일감 사무소의 아침', body: `${BOTTLE}\n\n${LATER}` },
  'photo-order': { from: '유리병', title: '사진관의 주문표', body: `${BOTTLE}\n\n${LATER}` },
  'drone-battery': { from: '유리병', title: '방송국의 촬영표', body: `${BOTTLE}\n\n${LATER}` },
  'trip-dinner': { from: '유리병', title: '여행자의 수첩', body: `${BOTTLE}\n\n${LATER}` }
}
