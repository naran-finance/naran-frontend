import type { BiasDataKind, BiasIndicator, BiasIndicatorKey, BiasLevel, BiasReport, BiasSnapshot } from "../api/bias";

/** 편향 리포트 응답을 화면용 값으로 바꾸는 순수 함수. 기록 부족(null)을 0으로 바꾸지 않는다. */

const LEVEL_LABEL: Record<BiasLevel, string> = { LOW: "뚜렷하지 않음", WATCH: "일부 보임", HIGH: "뚜렷한 편" };

const DATA_LABEL: Record<BiasDataKind, string> = {
  SYNTHETIC: "예시 데이터",
  SAMPLE: "예시 데이터",
  MARKET: "실제 과거 시세",
  MIXED: "예시 데이터와 실제 과거 시세",
  NONE: "기록 없음",
};

export interface IndicatorView {
  key: BiasIndicatorKey;
  name: string;
  description: string;
  score: number | null;
  scoreText: string;
  statusLabel: string;
  dataLabel: string;
  sampleText: string;
  evidence: { key: string; label: string; text: string }[];
  source: BiasIndicator;
}

export interface TrendPoint {
  date: string;
  /** 기록이 부족한 날이면 null. 선을 잇지 말고 끊어서 그린다. */
  score: number | null;
  sampleCount: number;
  /** 지금과 다른 계산식으로 낸 점수이면 true. 같은 선으로 비교하지 않는다. */
  outdated: boolean;
}

export interface TrendSeries {
  key: BiasIndicatorKey;
  name: string;
  points: TrendPoint[];
  /** 같은 계산식으로 점수가 나온 마지막 두 날의 차이. 두 날이 없으면 null */
  change: number | null;
}

export function evidenceText(value: number | null, unit: string): string {
  if (value === null) return "계산할 기록 없음";
  return `${value.toLocaleString("ko-KR", { maximumFractionDigits: 2 })}${unit}`;
}

export function toIndicatorViews(report: BiasReport): IndicatorView[] {
  return report.indicators.map(item => ({
    key: item.key,
    name: item.name,
    description: item.description,
    score: item.score,
    scoreText: item.score === null ? "기록 부족" : `${item.score}점`,
    statusLabel: item.level === null ? "기록 부족" : LEVEL_LABEL[item.level],
    dataLabel: DATA_LABEL[item.dataKind],
    sampleText: `${item.sample.count}${item.sample.unit} (필요한 기록은 ${item.sample.requirement})`,
    evidence: item.evidence.map(e => ({ key: e.key, label: e.label, text: evidenceText(e.value, e.unit) })),
    source: item,
  }));
}

export function toTrendSeries(report: BiasReport, snapshots: BiasSnapshot[]): TrendSeries[] {
  const ordered = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
  return report.indicators.map(({ key, name }) => {
    const points = ordered.map(snapshot => {
      const found = snapshot.scores.find(score => score.key === key);
      return {
        date: snapshot.date,
        score: found?.score ?? null,
        sampleCount: found?.sampleCount ?? 0,
        outdated: snapshot.definitionVersion !== report.definitionVersion,
      };
    });
    const comparable = points.flatMap(point => (point.score === null || point.outdated ? [] : [point.score]));
    return {
      key,
      name,
      points,
      change: comparable.length < 2 ? null : comparable[comparable.length - 1] - comparable[comparable.length - 2],
    };
  });
}

export function changeText(change: number | null): string {
  if (change === null) return "아직 견줄 날이 없어요";
  if (change === 0) return "지난번과 같아요";
  return `지난번보다 ${Math.abs(change)}점 ${change > 0 ? "높아요" : "낮아요"}`;
}
