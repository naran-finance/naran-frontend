import type { SceneKind, ScenePoint } from "../api/scenes";

/**
 * 차트 복기 실제 장면의 셈. 서버는 볼 수 있는 값만 보내고, 금액과 비용은 사람이 바꿀 수 있어서 화면이 계산한다.
 * 받은 값 밖의 것은 쓰지 않으므로, 끝나기 전에는 뒤의 결과가 섞일 수 없다.
 */

const DAY = 86_400_000;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** 그 자리(at)에서 새로 바꾸거나 고정한 몫. 전체를 1로 본다. */
export interface Move {
  at: number;
  share: number;
}

/** 판단마다 적힌 "그때까지의 몫"을 그날 새로 옮긴 몫으로 바꾼다. */
export function movesOf(decisions: { at: number; share: number }[]): Move[] {
  return decisions
    .map((decision, index) => ({ at: decision.at, share: decision.share - (index > 0 ? decisions[index - 1].share : 0) }))
    .filter(move => move.share > 0);
}

export const movedShare = (moves: Move[]) => moves.reduce((sum, move) => sum + move.share, 0);

/** 남은 몫을 마지막 자리에서 마저 옮긴다. 정해진 날까지는 꼭 바꿔야 하기 때문이다. */
export function closeMoves(moves: Move[], last: number): Move[] {
  const left = 1 - movedShare(moves);
  return left > 1e-9 ? [...moves, { at: last, share: left }] : moves;
}

// 환전

export interface ExchangeTerms {
  /** 바꿀 외국 돈 */
  amount: number;
  /** 기준이 되는 환율에 붙는 비용(%) */
  feePct: number;
}

type ExchangeKind = Exclude<SceneKind, "FIX_LOAN">;

/** 비용까지 넣은 1달러의 값. 살 때는 더 내고 팔 때는 덜 받는다. */
export const rateWithFee = (rate: number, feePct: number, kind: ExchangeKind) => rate * (1 + (kind === "BUY_FOREIGN" ? feePct : -feePct) / 100);

/** 옮긴 몫만큼 든(받은) 원화 */
export const exchangeWon = (points: ScenePoint[], moves: Move[], { amount, feePct }: ExchangeTerms, kind: ExchangeKind) =>
  moves.reduce((sum, move) => sum + amount * move.share * rateWithFee(points[move.at].value, feePct, kind), 0);

/** from부터 끝까지 매주 똑같이 나눠 옮긴 것 */
export function evenMoves(from: number, last: number): Move[] {
  const count = last - from + 1;
  return Array.from({ length: count }, (_, index) => ({ at: from + index, share: 1 / count }));
}

/** from부터 끝까지 가장 낮은 값과 가장 높은 값의 자리 */
export function extremes(points: ScenePoint[], from: number, last: number): { low: number; high: number } {
  let low = from;
  let high = from;
  for (let at = from + 1; at <= last; at++) {
    if (points[at].value < points[low].value) low = at;
    if (points[at].value > points[high].value) high = at;
  }
  return { low, high };
}

// 대출

export interface LoanTerms {
  /** 빌린 달러. 원금은 끝나는 날 한 번에 갚는다고 본다. */
  principal: number;
  /** 바탕 금리에 붙는 가산금리(%p). 변동과 고정에 똑같이 붙는다. */
  marginPct: number;
  /** 고정으로 바꿀 때 바꾸는 원금에 한 번 내는 비용(%) */
  feePct: number;
}

export interface LoanCost {
  interest: number;
  fee: number;
  total: number;
}

/** from부터 to까지 낸 이자와 비용. 이자는 그 주의 금리로 다음 주까지의 날수만큼 붙는다. */
export function loanCost(points: ScenePoint[], from: number, to: number, moves: Move[], { principal, marginPct, feePct }: LoanTerms): LoanCost {
  let interest = 0;
  let floating = points[from].second ?? 0;
  for (let at = from; at < to; at++) {
    floating = points[at].second ?? floating;
    const done = moves.filter(move => move.at <= at);
    const fixed = done.reduce((sum, move) => sum + move.share * points[move.at].value, 0);
    const rate = fixed + (1 - movedShare(done)) * floating + marginPct;
    interest += principal * (rate / 100) * (daysBetween(points[at].date, points[at + 1].date) / 365);
  }
  const fee = principal * movedShare(moves.filter(move => move.at <= to)) * (feePct / 100);
  return { interest, fee, total: interest + fee };
}

// 그날 알 수 있던 것과 나중에 안 것

export interface KnownThen {
  /** 1년 전에 가장 가까운 앞 값. 기록이 거기까지 없으면 null */
  yearAgo: ScenePoint | null;
  /** 지난 1년의 가장 낮은 값과 높은 값(그날까지) */
  low: number;
  high: number;
}

/** at까지의 값만 본다. */
export function knownAt(points: ScenePoint[], at: number): KnownThen {
  const now = points[at].date;
  const past = points.slice(0, at + 1);
  const year = past.filter(point => daysBetween(point.date, now) <= 366);
  const before = past.filter(point => daysBetween(point.date, now) >= 360);
  return {
    yearAgo: before[before.length - 1] ?? null,
    low: Math.min(...year.map(point => point.value)),
    high: Math.max(...year.map(point => point.value)),
  };
}

// 그림

export const weeksBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / (7 * DAY);

/** upto칸까지 열린 선. 칸 사이에서 멈춘 때는 두 값을 이은 선 위의 점까지 그린다. 값이 없는 칸은 건너뛴다. */
export function openedLine(points: ScenePoint[], upto: number, read: (point: ScenePoint) => number | null): { x: number; y: number }[] {
  const start = points[0].date;
  const whole = Math.min(Math.floor(upto), points.length - 1);
  const line = points.slice(0, whole + 1).flatMap(point => {
    const y = read(point);
    return y === null ? [] : [{ x: weeksBetween(start, point.date), y }];
  });
  const part = upto - whole;
  if (part > 0 && whole + 1 < points.length) {
    const from = read(points[whole]);
    const to = read(points[whole + 1]);
    const left = weeksBetween(start, points[whole].date);
    const right = weeksBetween(start, points[whole + 1].date);
    if (from !== null && to !== null) line.push({ x: left + (right - left) * part, y: from + (to - from) * part });
  }
  return line;
}

// 바꿀 수 있는 숫자

export interface Terms {
  amount: number;
  feePct: number;
  marginPct: number;
}

export interface TermField {
  id: keyof Terms;
  label: string;
  unit: string;
  decimals: number;
  min: number;
  max: number;
  /** 처음 값을 그렇게 둔 까닭 */
  basis: string;
}

export function startTerms(kind: SceneKind): Terms {
  return kind === "FIX_LOAN" ? { amount: 100_000, feePct: 0.5, marginPct: 2 } : { amount: 20_000, feePct: 1, marginPct: 0 };
}

export function termFields(kind: SceneKind): TermField[] {
  if (kind === "FIX_LOAN") {
    return [
      { id: "amount", label: "빌린 돈", unit: "달러", decimals: 0, min: 1, max: 100_000_000, basis: "계산하기 쉽게 정한 값이에요. 원금은 끝나는 날 한 번에 갚는다고 봐요." },
      { id: "marginPct", label: "가산금리", unit: "%p", decimals: 2, min: 0, max: 20, basis: "연습용으로 정한 값이에요. 변동과 고정에 똑같이 더해서, 바꿔도 둘의 이자 차이는 그대로예요." },
      { id: "feePct", label: "고정으로 바꾸는 비용", unit: "%", decimals: 2, min: 0, max: 10, basis: "바꾸는 원금에 한 번 내요. 계약마다 달라서 연습용으로 정했어요. 실제 비용은 계약서에 있어요." },
    ];
  }
  return [
    { id: "amount", label: kind === "BUY_FOREIGN" ? "사야 할 달러" : "팔아야 할 달러", unit: "달러", decimals: 0, min: 1, max: 100_000_000, basis: "계산하기 쉽게 정한 값이에요." },
    { id: "feePct", label: "환전 비용", unit: "%", decimals: 2, min: 0, max: 10, basis: "기준 환율과 은행이 사고파는 환율의 차이를 1%로 가정했어요. 은행, 우대율, 시기에 따라 달라요." },
  ];
}

export function termProblem(field: TermField, value: number): string | null {
  if (Number.isFinite(value) && value >= field.min && value <= field.max) return null;
  return `${field.min.toLocaleString("ko-KR")}에서 ${field.max.toLocaleString("ko-KR")} 사이의 숫자를 적어 주세요.`;
}

/** 저장해 둔 글을 읽는다. 깨졌거나 범위를 벗어난 값은 처음 값으로 돌린다. */
export function readTerms(raw: string | null, kind: SceneKind): Terms {
  const terms = startTerms(kind);
  if (!raw) return terms;
  try {
    const saved = (JSON.parse(raw) ?? {}) as Partial<Record<keyof Terms, unknown>>;
    for (const field of termFields(kind)) {
      const value = saved[field.id];
      if (typeof value === "number" && termProblem(field, value) === null) terms[field.id] = value;
    }
  } catch {
    /* 읽을 수 없는 기록은 버린다. */
  }
  return terms;
}
