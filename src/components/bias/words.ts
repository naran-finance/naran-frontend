import type { BiasIndicator, BiasIndicatorKey } from "../../api/bias";

/** 지표마다 쉬운 이름, 묻는 것, 다음에 해 볼 것. 정식 이름과 계산식은 서버가 준 것을 그대로 쓴다. */
export const TENDENCIES: Record<BiasIndicatorKey, { title: string; question: string; next: string }> = {
  OVERTRADING: {
    title: "자주 바꾸기",
    question: "판단할 때마다 보유 비중을 크게 바꾸나요?",
    next: "비중을 바꾸기 전에, 지난번 근거에서 무엇이 달라졌는지 한 줄로 적어 보세요.",
  },
  DISPOSITION: {
    title: "이익만 서둘러 줄이기",
    question: "이익일 때는 빨리 줄이고 손실일 때는 버티나요?",
    next: "산 가격을 잊고, 지금 처음 본 종목이라면 얼마나 보유할지 다시 정해 보세요.",
  },
  CHASING: {
    title: "오른 뒤 따라 사기",
    question: "가격이 뛴 직후에 비중을 더 자주 늘리나요?",
    next: "가격이 뛴 뒤에는, 가격 말고 새로 확인한 사실이 있는지부터 적어 보세요.",
  },
  OVERFITTING: {
    title: "과거에만 맞추기",
    question: "과거에 잘 맞춘 전략이 따로 남겨 둔 기간(검증 구간)에서도 통했나요?",
    next: "조건을 더 맞추기 전에 검증 구간의 수익과 거래 횟수부터 견주어 보세요.",
  },
  OVERCONFIDENCE: {
    title: "확신이 앞서기",
    question: "확신한 만큼 실제로 맞았나요?",
    next: "확신이 컸던 판단부터 골라, 무엇을 확인했고 무엇을 빠뜨렸는지 돌아보세요.",
  },
};

const valueOf = (item: BiasIndicator, key: string) => item.evidence.find(entry => entry.key === key)?.value ?? null;

/** 점수가 나온 근거를 숫자가 든 문장으로 푼다. */
export function meaning(item: BiasIndicator): string {
  const at = (key: string) => valueOf(item, key)?.toLocaleString("ko-KR", { maximumFractionDigits: 1 }) ?? "-";
  const { count } = item.sample;
  switch (item.key) {
    case "OVERTRADING": {
      const cost = valueOf(item, "averageCostPct")?.toLocaleString("ko-KR", { maximumFractionDigits: 2 }) ?? "-";
      return `비중을 바꿀 수 있던 ${count}번 가운데 ${at("changedDecisions")}번 바꿨어요. 한 번에 평균 ${at("averageMovePct")}%p를 옮겼고, 복기 한 번에 시작 자금의 ${cost}%를 비용으로 썼어요.`;
    }
    case "DISPOSITION":
      return `이익일 때 한 판단 ${at("gainDecisions")}번 중 ${at("gainReducedPct")}%, 손실일 때 한 판단 ${at("lossDecisions")}번 중 ${at("lossReducedPct")}%에서 비중을 줄였어요.`;
    case "CHASING":
      return `가격이 뛴 직후 ${at("surgeDecisions")}번 중 ${at("surgeRaisedPct")}%, 그 밖의 ${at("calmDecisions")}번 중 ${at("calmRaisedPct")}%에서 비중을 늘렸어요.`;
    case "OVERFITTING":
      return `견줄 수 있는 전략 ${count}개 가운데 ${at("fadedRuns")}개가 검증 구간에서 절반도 못 미쳤어요. 평균 수익률은 전략을 맞춘 구간 ${at("averageInSamplePct")}%, 검증 구간 ${at("averageOosPct")}%예요.`;
    case "OVERCONFIDENCE": {
      const sure = valueOf(item, "highConfidenceDecisions") ?? 0;
      return `적어 둔 확신대로면 ${at("expectedHitPct")}%를 맞혀야 하는데 실제로는 ${at("actualHitPct")}%를 맞혔어요.${sure > 0 ? ` 크게 확신한 ${sure}번은 ${at("highConfidenceHitPct")}%를 맞혔어요.` : ""}`;
    }
  }
}

/** 시나리오 하나를 끝내면 판단 네 번, 그 사이 이어진 판단 세 번이 쌓인다. */
const PER_REPLAY: Partial<Record<BiasIndicatorKey, number>> = { OVERTRADING: 3, OVERCONFIDENCE: 4 };

/** 이 지표가 나오려면 차트 복기를 몇 번 더 끝내야 하는지. 판단 내용에 따라 달라지는 지표는 null */
export function replaysLeft(item: BiasIndicator): number | null {
  const each = PER_REPLAY[item.key];
  return each ? Math.ceil(Math.max(0, item.sample.minimum - item.sample.count) / each) : null;
}

/** 점수가 아직 없는 까닭: 필요한 기록과 지금 있는 기록 */
export function missing(item: BiasIndicator): string {
  const at = (key: string) => valueOf(item, key) ?? 0;
  const need = `${item.sample.requirement}이 필요해요.`;
  const left = replaysLeft(item);
  if (left !== null) return `${need} 지금은 ${item.sample.count}번이고, 차트 복기를 ${left}번 더 끝내면 채워져요.`;
  if (item.key === "DISPOSITION") return `${need} 지금은 이익일 때 ${at("gainDecisions")}번, 손실일 때 ${at("lossDecisions")}번이고, 차트 복기에서 쌓여요.`;
  if (item.key === "CHASING") return `${need} 지금은 가격이 뛴 직후 ${at("surgeDecisions")}번, 그 밖에 ${at("calmDecisions")}번이고, 차트 복기에서 쌓여요.`;
  return `${need} 지금은 ${item.sample.count}개이고, 전략 백테스트에 저장하면 쌓여요.`;
}

/** 서버 설명에 섞인 약어를 화면 말로 바꾼다. 계산식의 원본은 서버에 있으므로 문장은 그대로 둔다. */
export const plain = (text: string) => text
  .replace(/\((?:OOS|IS|SAMPLE)\)/g, "")
  .replace(/\bIS는/g, "학습 구간 수익률은")
  .replace(/\bIS\b/g, "학습 구간")
  .replace(/\bOOS\b/g, "검증 구간")
  .replace(/ x /g, " × ");
