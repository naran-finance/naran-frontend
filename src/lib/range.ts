/** 숫자 뒤에 붙는 "로"와 "으로"를 고른다. 끝자리를 읽는 소리에 받침이 있으면 "으로"이고, ㄹ 받침(1, 7, 8)은 "로"다. */
export function toward(number: number): string {
  const last = String(number).replace(/\D/g, "").at(-1);
  // 0은 영, 십, 백처럼 읽고 3은 삼, 6은 육이다.
  return last === "0" || last === "3" || last === "6" ? "으로" : "로";
}

/**
 * 범위를 벗어난 값을 가까운 끝으로 맞췄을 때 알릴 말. 범위 안이면 null.
 * 값을 말없이 바꾸면 넣은 값으로 계산된 줄 알게 되므로, 넣을 수 있는 끝과 맞춘 값을 함께 알린다.
 */
export function clampNote(wanted: number, min: number, max: number): string | null {
  if (wanted > max) return `${max}까지 넣을 수 있어요. ${max}${toward(max)} 맞췄어요.`;
  if (wanted < min) return `${min}부터 넣을 수 있어요. ${min}${toward(min)} 맞췄어요.`;
  return null;
}
