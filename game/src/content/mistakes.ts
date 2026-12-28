// 문제마다 흔한 실수 둘. 차례는 problems의 wrong_1.py, wrong_2.py와 같다. 고치는 코드는 적지 않는다.
import type { Label } from '../../engine/habits.ts'

/** why: 무엇이 어긋났는지 */
export type Mistake = { label: Label; why: string }
/** look: 어떤 입력에서 무엇을 볼지 묻는 첫 도움 */
export type Known = Mistake & { look: string }

/** 연습 문제. 푸는 동안 도움말로 보인다. */
export const KNOWN: Record<string, [Known, Known]> = {
  'bundle-price': [
    { label: 'near-sighted', look: '한 자루 값이 가장 싼 묶음을 먼저 사면, 남은 자루를 딱 맞게 살 수 있나요?', why: '싼 묶음부터 채우면 나머지를 비싸게 사거나 아예 못 사는 때가 있어요.' },
    { label: 'once-only', look: '묶음이 한 가지뿐이고 두 번 사야 할 때는 답이 얼마로 나오나요?', why: '같은 묶음을 여러 번 살 수 있는데 한 번씩만 샀어요.' }
  ],
  'contact-chain': [
    { label: 'one-way', look: '`[1, 2]`가 있고 2번이 먼저 소식을 알면, 1번도 소식을 듣나요?', why: '서로 연락처를 아는 사이인데 한쪽으로만 소식을 전했어요.' },
    { label: 'counts-twice', look: '처음 아는 두 사람이 같은 친구에게 소식을 전하면, 그 친구를 몇 번 세나요?', why: '처음 아는 사람마다 따로 세어서 겹치는 사람을 여러 번 셌어요.' }
  ],
  'coupon-use': [
    { label: 'counts-twice', look: '같은 번호가 두 번 들어오면 두 번째에는 얼마를 할인하나요?', why: '이미 쓴 쿠폰을 다시 할인했어요.' },
    { label: 'condition-missed', look: '쿠폰 하나를 쓴 뒤에 번호와 금액이 아직 서로 짝이 맞나요?', why: '번호만 지우고 금액은 그대로 두어서, 뒤의 번호가 다른 금액과 짝이 됐어요.' }
  ],
  'ferry-wait': [
    { label: 'edge-missed', look: '항구에 도착한 바로 그 시각에 배가 떠나면, 그 배를 타나요?', why: '도착한 시각과 같은 시각의 배를 놓친 것으로 봤어요.' },
    { label: 'condition-missed', look: '배를 고를 때 견준 시각은 집에서 나온 때인가요, 항구에 도착한 때인가요?', why: '항구까지 걸리는 시간을 더하지 않고 배를 골랐어요.' }
  ],
  'fridge-repair': [
    { label: 'near-sighted', look: '조금 더 걸리지만 손해가 훨씬 큰 냉장고가 있으면 몇 번째로 고치나요?', why: '고치는 시간만 보고 차례를 정해서, 손해가 큰 냉장고가 뒤로 밀렸어요.' },
    { label: 'near-sighted', look: '손해가 가장 큰 냉장고가 아주 오래 걸리면, 그동안 나머지는 어떻게 되나요?', why: '손해만 보고 차례를 정해서, 오래 걸리는 한 대를 모두가 기다렸어요.' }
  ],
  'gift-wrap': [
    { label: 'near-sighted', look: '더 큰데 값은 더 싼 상자가 있으면 어느 것을 고르나요?', why: '크기가 비슷한 상자만 골라서, 더 크고 더 싼 상자를 놓쳤어요.' },
    { label: 'near-sighted', look: '작은 선물이 가장 큰 상자를 먼저 쓰면, 큰 선물은 어디에 담나요?', why: '작은 선물이 싼 상자를 먼저 가져가서, 큰 선물이 쓸 상자가 없어졌어요.' }
  ],
  'jam-jars': [
    { label: 'order-missed', look: '잼의 양이 똑같은 병이 둘이면 어느 병에서 덜어 내나요?', why: '양이 같을 때 앞의 병이 아니라 뒤의 병을 골랐어요.' },
    { label: 'condition-missed', look: '7이 든 병에서 덜어 주면 병에는 얼마가 남나요?', why: '소수점 아래를 덜어 주는 양이 아니라 남는 양에서 버렸어요.' }
  ],
  'light-sign': [
    { label: 'condition-missed', look: '"F"를 누른 뒤에 "L 1"을 누르면 글자는 어느 쪽으로 움직이나요? 짧은 글자로 그려 보세요.', why: '줄을 뒤집은 뒤에도 미는 방향을 처음처럼 셌어요.' },
    { label: 'condition-missed', look: '글자가 3개인데 "L 5"를 누르면 몇 칸을 민 것과 같나요?', why: '미는 칸이 글자 수보다 많을 때 한 바퀴를 돈다는 것을 빼먹었어요.' }
  ],
  'office-seats': [
    { label: 'condition-missed', look: '이미 사람이 앉아 있는 자리도 답에 들어가나요?', why: '빈자리만 세어야 하는데 사람이 앉은 자리까지 셌어요.' },
    { label: 'square-only', look: '가로 2칸, 세로 3칸인 사무실에서는 반복이 몇 번씩 도나요?', why: '칸의 수 자리에 줄의 수를 써서, 가로와 세로가 다르면 어긋나요.' }
  ],
  'radio-songs': [
    { label: 'condition-missed', look: '노래를 한 곡만 틀면 소개하는 말은 몇 번 하나요?', why: '마지막 노래 뒤에도 소개하는 말을 더했어요.' },
    { label: 'near-sighted', look: '시간이 넘었을 때, 앞의 노래를 하나만 빼도 이어서 틀 수 있지 않나요?', why: '시간이 넘으면 지금 노래부터 새로 시작해서, 앞의 몇 곡만 뺀 묶음을 놓쳤어요.' }
  ],
  'roof-lights': [
    { label: 'edge-missed', look: '오른쪽에 높이가 똑같은 집이 있으면 줄을 거기에 거나요?', why: '높이가 같은 집을 지나치고 더 높은 집만 찾았어요.' },
    { label: 'condition-missed', look: '오른쪽에 더 높은 집이 하나도 없는 집은 줄을 거나요?', why: '걸 곳이 없는 집도 마지막 집까지 줄을 걸었어요.' }
  ],
  'sign-board': [
    { label: 'once-only', look: '같은 스위치를 두 번 누르면 그 줄은 어떻게 되나요?', why: '여러 번 누른 스위치를 한 번만 누른 것으로 봤어요.' },
    { label: 'condition-missed', look: '가로줄과 세로줄이 모두 눌린 전구는 몇 번 바뀌나요?', why: '두 줄이 만나는 전구는 두 번 바뀌는데 한 번만 바꿨어요.' }
  ],
  'slope-walk': [
    { label: 'condition-missed', look: '벽을 돌아가려면 왼쪽이나 위로도 가야 하는 지도에서는 어떻게 되나요?', why: '오른쪽과 아래로만 움직여서, 돌아가는 길을 찾지 못했어요.' },
    { label: 'one-side', look: '높은 칸에서 아주 낮은 칸으로 내려가려고 하면 어떻게 되나요?', why: '올라갈 때만 높이 차이를 보고, 내려갈 때는 보지 않았어요.' }
  ],
  'snow-slope': [
    { label: 'near-sighted', look: '바로 다음 점수는 작지만 그 아래에 아주 큰 점수가 있으면 어느 쪽으로 가나요?', why: '바로 다음 점수만 보고 가서, 더 아래에 있는 큰 점수를 놓쳤어요.' },
    { label: 'near-sighted', look: '윗줄의 가장 큰 점수가 옆 칸보다 1점만 크고, 트는 데 5점을 잃으면 어디에서 오는 편이 나은가요?', why: '잃는 점수를 빼기 전에 가장 큰 칸을 골라서, 바로 내려오는 편이 나은 때를 놓쳤어요.' }
  ],
  'stamp-rally': [
    { label: 'counts-twice', look: '한 사람이 같은 체험관을 두 번 방문하면 몇 곳으로 세나요?', why: '같은 체험관을 다시 방문한 것도 셌어요.' },
    { label: 'order-missed', look: '먼저 온 사람보다 나중에 온 사람이 기념품을 먼저 받으면, 누가 앞에 나오나요?', why: '기념품을 받은 차례가 아니라 처음 방문한 차례로 담았어요.' }
  ],
  'time-sheet': [
    { label: 'edge-missed', look: '시작한 시각과 끝난 시각이 똑같으면 몇 시간을 일한 것인가요?', why: '시작과 끝이 같은 근무를 하루가 아니라 0분으로 셌어요.' },
    { label: 'once-only', look: '500분을 일하면 쉬는 시간은 몇 번 빼나요?', why: '쉬는 시간을 근무마다 한 번만 뺐어요.' }
  ]
}

/** 실력을 재는 문제. 유리병 편지는 다 푼 뒤나 여러 번 막혀 창을 닫을 때, 모의고사는 끝난 뒤에만 보인다. */
export const MEASURED: Record<string, [Mistake, Mistake]> = {
  'repeat-call': [
    { label: 'edge-missed', why: '정확히 `t`분이 지난 전화를 재문의로 세지 않았어요.' },
    { label: 'condition-missed', why: '바로 전 전화가 아니라, 재문의가 아니었던 마지막 전화와 견줬어요.' }
  ],
  'card-trade': [
    { label: 'set-drops-twins', why: '같은 카드를 가지고 같은 카드를 원하는 사람이 여럿인데 한 명으로 봤어요.' },
    { label: 'counts-twice', why: '카드를 이미 바꾼 사람을 기다리는 사람에서 빼지 않았어요.' }
  ],
  'room-heat': [
    { label: 'cut-average', why: '평균의 소수점 아래를 버려서 크기를 견준 결과가 달라졌어요.' },
    { label: 'edge-missed', why: '평균과 온도가 똑같은 방까지 셌어요.' }
  ],
  'strong-rival': [
    { label: 'condition-missed', why: '다른 로봇과 견줘야 하는데 자기 자신까지 넣었어요.' },
    { label: 'set-drops-twins', why: '힘이 자기와 똑같은 다른 로봇까지 함께 뺐어요.' }
  ],
  'exit-guide': [
    { label: 'condition-missed', why: '벽을 돌아가야 하는데 줄과 칸의 차이만으로 거리를 구했어요.' },
    { label: 'edge-missed', why: '정확히 `t`번 만에 도착하는 사람을 세지 않았어요.' }
  ],
  'meeting-spot': [
    { label: 'condition-missed', why: '두 사람이 모두 가야 하는데, 더 가까운 사람의 거리만 구했어요.' },
    { label: 'condition-missed', why: '두 사람이 같은 쉼터로 가야 하는데 서로 다른 쉼터로 가도 된다고 봤어요.' }
  ],
  'day-work': [
    { label: 'near-sighted', why: '온 차례대로 가장 비싼 일감을 맡겨서, 다른 사람이 할 일감이 없어졌어요.' },
    { label: 'near-sighted', why: '비싼 일감만 먼저 골라 두어서, 자격이 모자라 못 하는 일감이 자리를 차지했어요.' }
  ],
  'photo-order': [
    { label: 'near-sighted', why: '그날 가장 비싼 것부터 해서, 날짜가 급한 주문을 놓쳤어요.' },
    { label: 'near-sighted', why: '날짜가 급한 것부터만 해서, 싼 주문이 비싼 주문의 자리를 차지했어요.' }
  ],
  'drone-battery': [
    { label: 'near-sighted', why: '배터리가 있으면 바로 찍어서, 뒤에 오는 더 좋은 날에 쓸 배터리가 없었어요.' },
    { label: 'condition-missed', why: '배터리가 가득 찬 뒤에도 계속 쌓인다고 봤어요.' }
  ],
  'trip-dinner': [
    { label: 'near-sighted', why: '날마다 가장 좋은 것만 골라서, 뒷날의 더 좋은 음식을 놓쳤어요.' },
    { label: 'condition-missed', why: '하루도 거르면 안 되는데, 거르는 날이 있어도 되는 것으로 셌어요.' }
  ],
  'notice-board': [
    { label: 'condition-missed', why: '긴 낱말의 마지막 조각 뒤에 더 적을 수 있는데 바로 줄을 바꿨어요.' },
    { label: 'condition-missed', why: '낱말 사이의 빈칸을 빼고 세어서 줄이 한 글자 넘쳤어요.' }
  ],
  'parcel-strip': [
    { label: 'condition-missed', why: '글자 수가 두 자리일 수 있는데 한 자리만 읽었어요.' },
    { label: 'condition-missed', why: '끝이 찢어진 쪽지도 남은 글자만큼 담았어요.' }
  ],
  'kitchen-board': [
    { label: 'condition-missed', why: '가져갈 주문이 없던 일도 되돌릴 일로 셌어요.' },
    { label: 'condition-missed', why: '요리사가 가져간 일은 되돌리지 않고, 들어온 주문만 취소했어요.' }
  ],
  'market-tags': [
    { label: 'condition-missed', why: '물건이 있는지만 보고, 바뀌기 전의 가격표로 팔았어요.' },
    { label: 'one-side', why: '가격이 내려갈 때만 가격표를 바꾸고, 올라갈 때는 옛 가격을 썼어요.' }
  ],
  'stage-carpets': [
    { label: 'edge-missed', why: '카펫의 오른쪽 끝에 있는 얼룩을 가리지 못한 것으로 셌어요.' },
    { label: 'condition-missed', why: '얼룩이 있는 곳만 덮으면 되는데 무대를 똑같이 나누어 덮었어요.' }
  ],
  'lantern-oil': [
    { label: 'condition-missed', why: '등불에 이미 든 기름은 옮길 수 없는데 모두 한데 모아 나눴어요.' },
    { label: 'counts-twice', why: '창고의 기름은 나누어 써야 하는데, 등불마다 모두 받는다고 봤어요.' }
  ],
  // 모의고사
  'quiz-score': [
    { label: 'condition-missed', why: '점수가 7점보다 적을 때 틀리면 0점이 되어야 하는데 0점 아래로 내려갔어요.' },
    { label: 'condition-missed', why: '다른 팀이 사이에 답하면 이어 맞힌 횟수가 끊긴다고 봤어요.' }
  ],
  'clay-balls': [
    { label: 'once-only', why: '한 번만 붙이고, 새로 생긴 공이 또 붙는지는 보지 않았어요.' },
    { label: 'order-missed', why: '공을 놓을 때마다가 아니라 모두 놓은 뒤에 한꺼번에 붙였어요.' }
  ],
  'hall-booking': [
    { label: 'condition-missed', why: '같은 모임의 신청 사이에는 치우지 않아도 되는데 시간을 비웠어요.' },
    { label: 'near-sighted', why: '돈을 보지 않고 가장 먼저 끝나는 신청부터 받았어요.' }
  ],
  'village-humming': [
    { label: 'condition-missed', why: '가락마다 마지막 노래만 적어 두어서, 그 앞에 다른 사람이 부른 노래를 놓쳤어요.' },
    { label: 'condition-missed', why: '음을 똑같은 만큼 올리거나 내린 노래도 같은 가락인데, 음이 똑같을 때만 찾았어요.' }
  ],
  'blink-path': [
    { label: 'condition-missed', why: '같은 돌판도 도착한 시각이 다르면 다시 가 봐야 하는데 한 번만 갔어요.' },
    { label: 'condition-missed', why: '지금 돌판에 그대로 서서 기다리는 것을 빼먹었어요.' }
  ],
  'bread-jam': [
    { label: 'order-missed', why: '깎으면 싼 차례가 바뀌는데, 깎기 전의 차례로 `k`번째를 찾았어요.' },
    { label: 'edge-missed', why: '더한 값이 꼭 `line`원인 세트를 깎아 주지 않았어요.' }
  ],
  'class-photo': [
    { label: 'condition-missed', why: '이미 바뀐 줄을 또 바꿀 때, 지금 줄이 아니라 처음 줄을 바꿨어요.' },
    { label: 'condition-missed', why: '번호표는 1번부터인데 0번부터로 셈해서, 줄의 마지막 학생이 다음 줄로 갔어요.' }
  ],
  'tea-time': [
    { label: 'near-sighted', why: '먼저 마실 수 있게 된 손님부터 주어서, 오래 기다릴 수 없는 손님을 놓쳤어요.' },
    { label: 'condition-missed', why: '차가 이미 알맞지 않게 된 손님도 마신 것으로 셌어요.' }
  ]
}
