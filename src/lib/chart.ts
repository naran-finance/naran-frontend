/** 화면 좌표 한 점 */
export type Spot = [x: number, y: number];

/** 축에 적을 반듯한 값. 33,417 같은 수가 나오지 않게 간격을 1, 2, 5의 열 배씩에서 고른다. */
export function ticks(low: number, high: number, about = 4): number[] {
  const rough = (high - low) / about;
  if (!(rough > 0)) return [low];
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map(times => times * unit).find(size => size >= rough) ?? unit * 10;
  const first = Math.ceil(low / step);
  const count = Math.floor(high / step) - first + 1;
  return Array.from({ length: Math.max(count, 0) }, (_, index) => (first + index) * step);
}

/** 점을 차례로 잇는 SVG 경로 */
export const line = (spots: Spot[]) => spots.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");

/** 위쪽 선과 아래쪽 선 사이를 채우는 다각형 */
export const between = (upper: Spot[], lower: Spot[]) => [...upper, ...[...lower].reverse()].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
