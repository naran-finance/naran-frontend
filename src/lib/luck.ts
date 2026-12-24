/**
 * 맞힌 횟수를 우연과 견준다. 셋 가운데 하나를 아무렇게나 고르는 사람은 실제 결과가 어떻게 섞여 있든 셋 중 한 번꼴로 맞힌다.
 * 그래서 몇 번 맞힌 것이 실력인지 보려면, 그 사람이 같은 수만큼 풀었을 때 흔히 나오는 횟수와 견주어야 한다.
 */

export const CHANCE = 1 / 3;
/** 우연으로 흔히 나오는 범위에 넣는 몫. 스무 명 가운데 열아홉 명이 드는 범위다. */
const COVER = 0.95;
/** 몇 번 더 풀어야 하는지 셀 때 여기까지만 본다. */
const FARTHEST = 2000;

export interface LuckBand {
  low: number;
  high: number;
}

/** total번 가운데 0번, 1번, … total번 맞힐 확률. 횟수가 커도 넘치지 않게 로그로 더한다. */
export function hitChances(total: number, chance = CHANCE): number[] {
  const yes = Math.log(chance);
  const no = Math.log(1 - chance);
  let ways = 0;
  return Array.from({ length: total + 1 }, (_, hits) => {
    if (hits > 0) ways += Math.log(total - hits + 1) - Math.log(hits);
    return Math.exp(ways + hits * yes + (total - hits) * no);
  });
}

/** 아무렇게나 골라도 흔히 나오는 맞힌 횟수. 양쪽 끝에서 2.5%씩을 넘지 않게 뺀 범위다. */
export function luckBand(total: number, chance = CHANCE): LuckBand {
  const chances = hitChances(total, chance);
  const edge = (1 - COVER) / 2;
  let low = 0;
  for (let below = chances[0]; low < total && below <= edge; below += chances[low]) low++;
  let high = total;
  for (let above = chances[total]; high > 0 && above <= edge; above += chances[high]) high--;
  return { low, high };
}

export type Standing = "above" | "within" | "below";

export function standing(correct: number, band: LuckBand): Standing {
  return correct > band.high ? "above" : correct < band.low ? "below" : "within";
}

/** 지금의 정답률이 그대로 이어질 때, 모두 몇 번을 풀어야 우연으로 흔한 범위를 벗어나는지. 정답률이 우연보다 높지 않거나 너무 멀면 null */
export function roundsToTell(total: number, correct: number): number | null {
  if (total === 0 || correct / total <= CHANCE) return null;
  const beyond = (count: number) => Math.floor((correct / total) * count) > luckBand(count).high;
  for (let count = total; count <= FARTHEST; count += count < 200 ? 1 : 10) {
    if (beyond(count)) return count;
  }
  return null;
}
