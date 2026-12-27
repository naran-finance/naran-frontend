/**
 * 개념 그림의 말(타입). 계산(부품)은 값을 받아 "무엇을 그릴지"만 돌려주고, 화면 부품은 그것을 그리기만 한다.
 * 같은 계산 결과를 화면, 정적 HTML, 테스트가 함께 쓴다.
 */

/** 색의 뜻. up은 오름(빨강), down은 내림(파랑)이고 나머지는 서로 다른 것을 가르는 색이다. */
export type Tone = "up" | "down" | "a" | "b" | "c" | "ink" | "quiet";

export type Pt = [number, number];
export interface Tick { at: number; label: string }
export interface Axis { min: number; max: number; ticks: Tick[]; title?: string }

export interface PlotLine { name: string; tone: Tone; pts: Pt[]; dash?: boolean; thin?: boolean }
export interface PlotBand { name: string; tone: Tone; top: Pt[]; bottom: Pt[] }
export interface PlotBar { at: number; from: number; to: number; tone: Tone; width: number }
export interface PlotDot { at: Pt; tone: Tone; label?: string; side?: "up" | "down" | "left" | "right" }
/** start면 가로 기준선의 이름표를 왼쪽 끝에 적는다. */
export interface PlotRef { x?: number; y?: number; label?: string; start?: boolean }
/** 좌표 위에 그리는 그림: 선, 띠, 막대, 점, 기준선 */
export interface PlotScene {
  kind: "plot";
  x: Axis;
  y: Axis;
  bands?: PlotBand[];
  lines?: PlotLine[];
  bars?: PlotBar[];
  dots?: PlotDot[];
  refs?: PlotRef[];
}

export interface Seg { from: number; to: number; tone: Tone; name?: string; soft?: boolean }
export interface Row {
  label: string;
  /** 줄 오른쪽에 적는 값 */
  value?: string;
  segs: Seg[];
  /** 줄 위에 세우는 눈금 하나(문턱, 지금 값) */
  mark?: { at: number; label: string };
  /** 결과 줄. 굵게 보인다. */
  strong?: boolean;
  /** 아직 넘기지 않은 줄. 흐리게 보인다. */
  dim?: boolean;
}
/** 가로 막대 줄: 폭포, 쌓은 막대, 눈금과 문턱 */
export interface RowsScene {
  kind: "rows";
  min: number;
  max: number;
  rows: Row[];
  ticks?: Tick[];
  /** 크게 보여 줄 결과 하나 */
  big?: { label: string; value: string; tone?: Tone };
}

export interface Level { price: number; qty: number; take?: number; mine?: number }
/** 호가창. asks는 비싼 값부터, bids도 비싼 값부터 적는다. */
export interface BookScene {
  kind: "book";
  asks: Level[];
  bids: Level[];
  /** 호가 사이의 틈을 적을 말 */
  gap?: string;
  /** 직전 체결가 */
  last?: number;
}

export interface Day { name: string; off?: boolean; marks: { n: number; tone: Tone }[] }
/** 달력 한두 주. marks의 번호는 keys의 순서와 같다. */
export interface DaysScene {
  kind: "days";
  days: Day[];
  keys: { n: number; tone: Tone; text: string }[];
}

export interface Actor { id: string; name: string; col: number; row: number }
export interface Token { id: string; type: "money" | "paper" | "thing"; at: string; moved?: boolean }
/** 돈과 증권의 오감. 토큰이 지금 누구에게 있는지만 적으면 화면이 옮겨 그린다. */
export interface FlowScene {
  kind: "flow";
  cols: number;
  rows: number;
  actors: Actor[];
  tokens: Token[];
  /** 토큰 종류의 이름. 예: money는 "돈", paper는 "주식" */
  names: Partial<Record<Token["type"], string>>;
  /** 지금이 언제인지 크게 적는 말. 예: "수요일, 체결 이틀 뒤" */
  stamp?: string;
}

export interface Candle { open: number; high: number; low: number; close: number; name?: string }
/** 봉. focus에 든 봉에는 시가, 고가, 저가, 종가 이름표가 붙는다. */
export interface CandleScene {
  kind: "candle";
  min: number;
  max: number;
  candles: Candle[];
  focus: number;
  ticks: Tick[];
  /** 봉 옆에 찍는 체결 값들(봉 만들기) */
  trail?: number[];
}

export interface DotGroup { name: string; count: number; tone: Tone; value?: string }
/** 낱알 칸. 한 알이 몇을 뜻하는지는 unit에 적는다. */
export interface DotsScene {
  kind: "dots";
  cols: number;
  groups: DotGroup[];
  unit: string;
}

export type Scene = PlotScene | RowsScene | BookScene | DaysScene | FlowScene | CandleScene | DotsScene;
export type SceneKind = Scene["kind"];

export interface Table { head: string[]; rows: string[][] }
/** 그림 하나의 결과: 그릴 것, 화면 낭독기도 읽는 결과 한 문장, 같은 값을 담은 표 */
export interface View { scene: Scene; sentence: string; table: Table }

/** 정해 둔 값과 만져서 바뀌는 값을 한데 담는다. */
export type Vals = Record<string, number | string>;
export type Model = (vals: Vals) => View;

export type Fmt = "pct" | "pct1" | "pp" | "won" | "man" | "times" | "days" | "years" | "count" | "shares" | "plain" | "hour" | "bp" | "eok";

export type Control =
  | { key: string; type: "range"; label: string; min: number; max: number; step: number; value: number; fmt: Fmt }
  | { key: string; type: "pick"; label: string; value: string; options: { value: string; label: string }[] }
  | { key: string; type: "step"; label: string; value: number; max: number };

/** 개념 하나의 그림 */
export interface FigureEntry {
  /** 그림 제목 */
  title: string;
  /** 배우는 사람이 꼭 얻어야 할 한 문장 */
  point: string;
  /** 계산: "묶음.이름" */
  model: string;
  /** 그리는 틀 */
  scene: SceneKind;
  /** 정해 둔 값 */
  params?: Vals;
  /** 만지는 것 */
  controls?: Control[];
  /** 제도에 정해진 숫자만 쓰면 true. 아니면 "예시 숫자"라고 적는다. */
  real?: boolean;
  /** 그림 아래에 덧붙이는 한 줄 */
  note?: string;
}
