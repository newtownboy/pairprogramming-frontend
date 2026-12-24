/** 받침이 있으면 앞의 조사, 없으면 뒤의 조사를 붙인다. 괄호와 따옴표는 건너뛰고 본다. goto()처럼 영어로 끝나면 뒤의 것을 쓴다. */
export function josa(word: string, closed: string, open: string) {
  const last = word.match(/[가-힣0-9](?=[^가-힣A-Za-z0-9]*$)/)?.[0]
  if (last && last <= '9') return word + ('013678'.includes(last) ? closed : open)
  return word + (last && (last.charCodeAt(0) - 0xac00) % 28 ? closed : open)
}
