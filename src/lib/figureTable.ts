/**
 * 개념 그림의 표를 주어진 폭에 어떻게 보여 줄지 정한다. 화면 부품 없이 계산만 한다.
 * 좁은 화면에서 칸이 잘게 쪼개져 읽기 어려운 표는 줄마다 쌓아 보여 주고, 숫자만 든 열은 오른쪽으로 맞춘다.
 */
import { textWidth } from "./figureScale.ts";

export interface TablePlan {
  /** 표 대신 한 줄씩 쌓아 보여 줄지 */
  stacked: boolean;
  /** 열마다 숫자만 들었는지. 숫자 열은 오른쪽으로 맞추고 줄을 바꾸지 않는다. */
  numeric: boolean[];
  /** 칸의 좌우 여백을 줄여야 하는 좁은 자리인지 */
  tight: boolean;
  /** 줄의 이름(첫 칸)이 짧아서 꺾지 않고 한 줄로 둘지 */
  firmHead: boolean;
}

/** 표 글자 크기와 칸의 좌우 안쪽 여백. 화면의 CSS와 같은 값이다. */
const SIZE = 15;
const PAD = 24;
/** 자리가 이보다 좁은데 표가 그대로 들어가지 않으면 칸의 여백을 이만큼으로 줄인다. */
const TIGHT_BELOW = 480;
const TIGHT_PAD = 16;
/** 줄의 이름이 이보다 짧으면 꺾지 않는다. "첫째 날"이 두 줄로 갈리면 줄을 따라 읽기 어렵다. */
const FIRM_HEAD = 76;
/** 한 칸이 이보다 여러 줄로 꺾이면 표로 읽기 어렵다고 본다. */
const MAX_LINES = 3;

const UNIT = "(?:%p|%|개월|[억만조천]\\s?[원주]|[원주배개명건년월일회])";
const NUMBER = new RegExp(`^[-−+]?\\d[\\d,.]*\\s?${UNIT}?$`);
/** 값이 없다는 표시. 숫자 열에 섞여 있어도 숫자 열로 본다. */
const BLANK = /^(?:[-−–—]|없음)?$/;

/** 숫자(단위가 붙어도 된다)만 든 열인지. 숫자가 하나도 없으면 아니다. */
export function isNumericColumn(cells: string[]): boolean {
  const filled = cells.map(cell => cell.trim());
  return filled.some(cell => NUMBER.test(cell)) && filled.every(cell => NUMBER.test(cell) || BLANK.test(cell));
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const words = (text: string) => text.split(/\s+/).filter(Boolean);

/** 한글은 낱말 사이에서만 줄을 바꾼다고 보고 주어진 폭에서 몇 줄이 되는지 센다. */
export function lineCount(text: string, width: number, size = SIZE): number {
  const space = textWidth(" ", size);
  let lines = 1;
  let used = 0;
  for (const word of words(text)) {
    const length = textWidth(word, size);
    if (used > 0 && used + space + length > width) {
      lines += 1;
      used = length;
    } else {
      used = used > 0 ? used + space + length : length;
    }
  }
  return lines;
}

/**
 * 표를 그대로 둘지 쌓을지. 줄을 바꾸지 않고 들어가면 표로 둔다.
 * 들어가지 않으면 좁은 자리에서는 칸의 여백부터 줄이고, 숫자 열과 짧은 줄 이름은 꺾지 않은 채로 나머지 칸의 줄을 바꾼다.
 * 가장 긴 낱말조차 들어가지 않거나, 남는 폭을 나눠 줘도 어느 칸이 세 줄을 넘으면 쌓는다.
 */
export function planTable(columns: string[], rows: string[][], width: number): TablePlan {
  const indexes = columns.map((_, index) => index);
  const body = (index: number) => rows.map(row => row[index] ?? "");
  const numeric = indexes.map(index => isNumericColumn(body(index)));
  if (columns.length === 0) return { stacked: false, numeric, tight: false, firmHead: false };

  const cells = (index: number) => [columns[index] ?? "", ...body(index)];
  const widest = (texts: string[]) => Math.max(0, ...texts.map(text => textWidth(text, SIZE)));
  const full = indexes.map(index => widest(cells(index)));
  if (sum(full) + PAD * columns.length <= width) return { stacked: false, numeric, tight: false, firmHead: false };

  const tight = width < TIGHT_BELOW;
  const pad = tight ? TIGHT_PAD : PAD;
  // 여백을 줄여도 표의 양 끝 칸은 바깥쪽 여백을 그대로 둔다.
  const room = tight ? width - (PAD - TIGHT_PAD) : width;
  const firmHead = !numeric[0] && widest(body(0)) <= FIRM_HEAD;
  const natural = full.map(value => value + pad);
  // 꺾지 않는 열은 가장 좁은 폭이 곧 제 폭이다. 다만 머리칸은 그런 열에서도 꺾인다.
  const least = indexes.map(index => (numeric[index] || (index === 0 && firmHead)
    ? Math.max(widest(body(index)), widest(words(columns[index] ?? "")))
    : widest(cells(index).flatMap(words))) + pad);
  if (sum(least) > room) return { stacked: true, numeric, tight, firmHead };

  const spare = room - sum(least);
  const wants = natural.map((value, index) => Math.max(0, value - least[index]));
  const wanted = sum(wants);
  const given = least.map((value, index) => value + (wanted > 0 ? (spare * wants[index]) / wanted : 0));
  const tallest = Math.max(...indexes.flatMap(index => cells(index).map(text => lineCount(text, given[index] - pad))));
  return { stacked: tallest > MAX_LINES, numeric, tight, firmHead };
}
