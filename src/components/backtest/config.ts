import type { ForecastModel, StrategyType, StudioSavedRunDto, StudioSimulateRequest, StudioSimulationResult, StudioTradeMarker } from "../../api/client";

export type Rule = Omit<StudioSimulateRequest, "symbol">;

export const DEFAULT_RULE: Rule = {
  strategyType: "MA_CROSS",
  forecastModel: "RIDGE_AR",
  fastWindow: 5,
  slowWindow: 20,
  rsiPeriod: 14,
  rsiOversold: 30,
  rsiOverbought: 70,
  breakoutK: 0.5,
  momentumLookback: 20,
  stopLossPct: 8,
  takeProfitPct: 18,
  feeBps: 15,
  positionPct: 100,
  trainRatioPct: 70,
  horizonDays: 15,
};

interface Field {
  key: "fastWindow" | "slowWindow" | "rsiPeriod" | "rsiOversold" | "rsiOverbought" | "breakoutK" | "momentumLookback";
  label: string;
  unit?: string;
  min: number;
  max: number;
  step?: number;
}

/** 규칙마다 고칠 수 있는 값과, 지금 값으로 풀어 쓴 설명. averages는 규칙이 실제로 쓰는 평균선이다. */
export const STRATEGIES: Record<StrategyType, { label: string; explain: (rule: Rule) => string; fields: Field[]; averages: ("fast" | "slow")[] }> = {
  MA_CROSS: {
    label: "이동평균 크로스",
    explain: rule => `${rule.fastWindow}일 평균선이 ${rule.slowWindow}일 평균선보다 위에 있는 동안 들고 있어요.`,
    fields: [
      { key: "fastWindow", label: "짧은 평균", unit: "일", min: 3, max: 30 },
      { key: "slowWindow", label: "긴 평균", unit: "일", min: 10, max: 90 },
    ],
    averages: ["fast", "slow"],
  },
  RSI_MEAN_REV: {
    label: "RSI 평균회귀",
    explain: rule => `RSI가 ${rule.rsiOversold} 아래로 떨어지면 사고 ${rule.rsiOverbought} 위로 오르면 팔아요. 그 사이에는 ${rule.fastWindow}일 평균선 위에 있을 때만 들고 있어요.`,
    fields: [
      { key: "rsiOversold", label: "사는 기준", min: 15, max: 45 },
      { key: "rsiOverbought", label: "파는 기준", min: 55, max: 85 },
      { key: "rsiPeriod", label: "RSI 기간", unit: "일", min: 5, max: 30 },
    ],
    averages: ["fast"],
  },
  VOL_BREAKOUT: {
    label: "변동성 돌파",
    explain: rule => `전날 움직인 폭의 ${rule.breakoutK}배보다 더 오르거나, 오른 날 ${rule.fastWindow}일 평균선 위에 있으면 들고 있어요.`,
    fields: [{ key: "breakoutK", label: "전날 폭의", unit: "배", min: 0.2, max: 1.2, step: 0.05 }],
    averages: ["fast"],
  },
  DUAL_MOMENTUM: {
    label: "듀얼 모멘텀",
    explain: rule => `최근 ${rule.momentumLookback}일 동안 올랐고 ${rule.slowWindow}일 평균선 위에 있으면 들고 있어요.`,
    fields: [{ key: "momentumLookback", label: "돌아볼 기간", unit: "일", min: 5, max: 60 }],
    averages: ["slow"],
  },
};

export const STRATEGY_TYPES = Object.keys(STRATEGIES) as StrategyType[];

export const MODELS: Record<ForecastModel, { label: string; explain: string }> = {
  RIDGE_AR: { label: "최근 흐름 학습", explain: "최근 5일 수익과 흔들림으로 다음 날 수익을 짐작해요(Ridge 자기회귀)." },
  NAIVE_DRIFT: { label: "평균 수익 그대로", explain: "학습 구간의 하루 평균 수익이 이어진다고 봐요. 다른 모델의 비교 기준이에요." },
  EXPONENTIAL_SMOOTH: { label: "최근일수록 크게", explain: "최근 수익일수록 크게 반영하고 갈수록 힘을 줄여요(감쇠 지수평활)." },
  ENSEMBLE_EQUAL: { label: "세 모델 평균", explain: "위의 세 모델이 낸 값을 똑같이 섞어요." },
};

export const MODEL_TYPES = Object.keys(MODELS) as ForecastModel[];

export const sameSetup = (a: StudioSimulateRequest, b: StudioSimulateRequest) =>
  (Object.keys(DEFAULT_RULE) as (keyof Rule)[]).every(key => a[key] === b[key]) && a.symbol === b.symbol;

/** 저장할 때 없던 값은 기본값으로 채운다. 읽을 수 없으면 null. */
export function parseRun(run: StudioSavedRunDto): StudioSimulateRequest | null {
  try {
    return { ...DEFAULT_RULE, ...(JSON.parse(run.configJson) as Partial<StudioSimulateRequest>), symbol: run.symbol };
  } catch {
    return null;
  }
}

/** 그냥 들고 있었을 때의 구간별 수익. 서버는 전체 기간 값만 주므로 같은 곡선에서 나눠 구한다. */
export function heldReturns({ series, splitIndex }: StudioSimulationResult): { training: number; validation: number } {
  const start = series[0].benchmarkEquity;
  const split = series[splitIndex].benchmarkEquity;
  const end = series[series.length - 1].benchmarkEquity;
  return { training: (split / start - 1) * 100, validation: (end / split - 1) * 100 };
}

/** 서버가 준 사고판 까닭을 쉬운 말로 바꾼다. */
export function reasonOf({ side, reason }: StudioTradeMarker): string {
  if (side === "BUY") return "규칙에 맞아서";
  if (reason === "손절 도달") return "손절 기준에 닿아서";
  if (reason === "익절 도달") return "목표 수익에 닿아서";
  return "규칙에서 벗어나서";
}

export function toPython(setup: StudioSimulateRequest): string {
  return `# 나란의 전략 백테스트에서 내보낸 설정
STRATEGY_CONFIG = {
    "symbol": "${setup.symbol}",
    "strategy_type": "${setup.strategyType}",
    "forecast_model": "${setup.forecastModel}",
    "fast_window": ${setup.fastWindow},
    "slow_window": ${setup.slowWindow},
    "rsi_period": ${setup.rsiPeriod},
    "rsi_oversold": ${setup.rsiOversold},
    "rsi_overbought": ${setup.rsiOverbought},
    "breakout_k": ${setup.breakoutK},
    "momentum_lookback": ${setup.momentumLookback},
    "stop_loss_pct": ${setup.stopLossPct},
    "take_profit_pct": ${setup.takeProfitPct},
    "fee_bps": ${setup.feeBps},
    "position_pct": ${setup.positionPct},
    "train_ratio_pct": ${setup.trainRatioPct},
    "horizon_days": ${setup.horizonDays},
}
# 나란은 주문을 내지 않습니다. 실제 계좌에 쓰려면 본인 컴퓨터에서 직접 확인하고 실행하세요.`;
}
