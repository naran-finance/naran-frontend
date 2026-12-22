import { PROFILES } from "./profiles";

/** 글에서 읽은 등급과 설문 등급이 얼마나 다른지. 두 단계 이상 다르고 모델의 확신도 충분할 때만 서버가 mismatch로 알린다. */
export function gapMessage({ mismatch, read, asked }: { mismatch: boolean; read: number; asked: number }): string {
  const label = PROFILES.find(profile => profile.grade === asked)?.label;
  const gap = Math.abs(read - asked);
  if (mismatch) return `설문 결과인 ${label}과 두 단계 이상 달라요. 손실을 실제로 얼마나 견딜 수 있는지 다시 생각해 보세요.`;
  if (gap === 0) return "설문 결과와 같아요.";
  if (gap === 1) return `설문 결과인 ${label}과 한 단계 차이예요. 이 정도는 다르다고 보지 않아요.`;
  return `설문 결과인 ${label}과 달라 보이지만, 확신이 낮아서 다르다고 알리지는 않아요.`;
}
