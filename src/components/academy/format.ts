/** 지수나 프리미엄처럼 포인트로 읽는 값 */
export const points = (value: number) => `${value.toFixed(1)}포인트`;

/** 문제 묶음에서 한 번이라도 맞힌 문제 수 */
export const countCorrect = (items: { id: string }[], results: Record<string, boolean>) => items.filter(item => results[item.id]).length;
