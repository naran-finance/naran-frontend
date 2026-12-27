import type { Source } from "./rules.ts";

/**
 * 계산기 하나를 이루는 것들의 모양. 입력칸, 계산 결과, 설명 글을 화면과 정적 HTML이 함께 쓴다.
 * 여기에는 화면 부품이 없다. 계산은 모두 순수 함수다.
 */

/** 값 하나. 숫자 칸은 숫자(비었으면 NaN), 고르는 칸과 여러 줄 칸은 글자다. */
export type Value = number | string;
export type Values = Record<string, Value>;

interface FieldBase {
  /** 주소에 남는 이름. 짧은 영문 소문자다. */
  id: string;
  label: string;
  /** 칸 아래에 적는 한 줄 */
  help?: string;
  /** 이 값일 때만 칸을 보여 준다. 다른 고르는 칸의 id와 값이다. */
  when?: { id: string; is: string };
}

export interface NumberField extends FieldBase {
  kind: "number";
  /** won은 원 단위 금액, months는 개월 수, plain은 그 밖의 숫자 */
  as: "won" | "months" | "plain";
  unit: string;
  initial: number;
  min: number;
  max: number;
  /** 넣을 수 있는 소수 자릿수. 금액과 개월 수는 0이다. */
  decimals: number;
  /** 가정한 값이면 그 기본값을 고른 까닭. 있으면 칸에 "가정한 값"이라고 표시한다. */
  assumed?: string;
  /** 눌러서 더하는 단추의 값. 예: [1_000_000, 10_000_000] */
  adds?: number[];
}

export interface ChoiceField extends FieldBase {
  kind: "choice";
  initial: string;
  options: { value: string; label: string; note?: string }[];
}

/** 여러 번 나눠 산 가격과 수량. 값은 "70000x10-60000x5"처럼 한 줄 글자로 둔다. */
export interface LotsField extends FieldBase {
  kind: "lots";
  initial: string;
  /** 가격의 단위 */
  unit: string;
  max: number;
}

export type Field = NumberField | ChoiceField | LotsField;

/** 결과 그림 하나. 막대나 선이고 세로축은 하나다. */
export interface ToolFigure {
  type: "BARS" | "LINE";
  title: string;
  /** 값 뒤에 붙는 단위. 돈이면 "원" */
  unit: string;
  labels: string[];
  series: { name: string; values: number[] }[];
  caption: string;
  /** 값이 돈이라 눈금을 "1.2억"처럼 줄여 적어도 되는지 */
  money: boolean;
}

export interface ToolTable {
  /** 표 위에 적는 이름. 여러 표 가운데 고를 때도 쓴다. */
  title: string;
  columns: string[];
  rows: string[][];
  note?: string;
}

/** 결과 위쪽의 큰 숫자 하나 */
export interface Stat {
  label: string;
  value: string;
  note?: string;
}

export interface Outcome {
  /** 결과를 말로 풀어 쓴 한두 문장 */
  sentence: string;
  stats: Stat[];
  figure: ToolFigure;
  /** 계산식 펼쳐 보기. 넣은 값으로 한 줄씩 적는다. */
  steps: string[];
  /** 달마다 표처럼 길게 늘어놓는 값 */
  tables?: ToolTable[];
  /** 결과와 함께 꼭 알려야 하는 것(종합과세 기준을 넘었다 등) */
  cautions?: string[];
}

/** 다른 화면으로 가는 링크. title은 그 화면의 이름을 받지 못했을 때 쓴다. */
export interface Ref {
  slug: string;
  title: string;
}

export interface Myth {
  /** 흔히 하는 생각 */
  myth: string;
  /** 실제 */
  fact: string;
}

export type GroupId = "save" | "borrow" | "invest" | "world";

/** 목록, 메뉴, 검색, 탭 제목이 쓰는 가벼운 정보. 계산 코드는 들어 있지 않다. */
export interface ToolInfo {
  /** 주소에 쓰는 이름(/tools/이름) */
  id: string;
  group: GroupId;
  /** 화면 제목. "적금 이자 계산기" */
  name: string;
  /** 목록에 적는 한 줄 */
  short: string;
  /** 검색 결과와 공유 미리 보기에 나오는 설명 */
  description: string;
  /** 찾기에 걸리는 다른 말 */
  keywords: string[];
  /** 이 계산기와 이어지는 개념. 개념 화면에서도 이 목록으로 계산기를 찾는다. */
  concepts: Ref[];
  /** 관련 용어 */
  terms: Ref[];
  /** 이어서 쓸 계산기의 id */
  next: string[];
  /** 개념 화면에 적는 한 줄. "이 금리로 이자가 얼마인지 계산해 보기" */
  invite: string;
}

/** 계산기 하나의 전부 */
export interface ToolDef extends ToolInfo {
  /** 화면 머리의 한두 문장 */
  lead: string;
  fields: Field[];
  /** 값이 모두 맞을 때만 부른다. */
  run: (values: Values) => Outcome;
  /** 어떤 방식으로 계산했는지. 금융회사마다 다를 수 있는 것을 적는다. */
  method: string[];
  myths: Myth[];
  sources: Source[];
}
