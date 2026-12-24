/**
 * 개념 그림(막대, 선)의 축, 숫자 표기, 막대 배치. 화면 부품 없이 계산만 한다.
 * 값은 서버가 준 그대로 쓰고 여기서는 어디에 어떻게 그릴지만 정한다.
 */

/** 소수 자릿수. 0.1 + 0.2 같은 계산 찌꺼기는 여섯째 자리에서 버린다. */
export function decimalsOf(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const text = Math.abs(value).toFixed(6).replace(/0+$/, "");
  return text.length - text.indexOf(".") - 1;
}

/** 천 단위 쉼표를 넣어 적는다. 자릿수를 주지 않으면 값이 가진 만큼만 적는다. 음수는 빼기 기호(−)로 적는다. */
export function formatNumber(value: number, decimals = decimalsOf(value)): string {
  if (!Number.isFinite(value)) return "";
  const fixed = Math.abs(value).toFixed(decimals);
  const [whole, fraction] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const text = fraction ? `${grouped}.${fraction}` : grouped;
  return value < 0 && Number(fixed) !== 0 ? `−${text}` : text;
}

/** 값 뒤에 단위를 붙인다. 우리말 단위(%, 원, 억 원, 만 주)는 숫자에 붙여 쓴다. */
export function withUnit(value: number, unit: string | null): string {
  return `${formatNumber(value)}${unit ?? ""}`;
}

/**
 * 큰 돈을 짧게 적는다. 1억 2,500만은 "1.25억", 3,250만은 "3,250만", 12만 9,057은 "12.9만"이고 만보다 작으면 그대로 적는다.
 * 눈금과 막대 위처럼 자리가 좁은 곳에 쓴다. 아래 자리는 반올림하므로 정확한 값은 따로 적어 준다.
 */
export function shortAmount(value: number): string {
  if (!Number.isFinite(value)) return "";
  const size = Math.abs(value);
  const tenThousands = Math.round(value / 10_000);
  if (Math.abs(tenThousands) >= 10_000) return `${formatNumber(Number((value / 100_000_000).toFixed(2)))}억`;
  if (size >= 1_000_000) return `${formatNumber(tenThousands)}만`;
  // 100만보다 작은 돈은 만에서 끊으면 차이가 묻히므로 한 자리를 더 적는다.
  if (size >= 10_000) return `${formatNumber(Number((value / 10_000).toFixed(1)))}만`;
  return formatNumber(Number(value.toFixed(size >= 100 ? 0 : 2)));
}

export interface Axis {
  /** 그림의 아래 끝과 위 끝 값 */
  min: number;
  max: number;
  /** 눈금을 그을 값. 3~5개다. */
  ticks: number[];
  /** 눈금 글자의 소수 자릿수 */
  decimals: number;
}

const STEPS = [1, 2, 2.5, 5];
const MAX_TICKS = 5;
const MIN_TICKS = 3;
/** 나눗셈 찌꺼기 때문에 눈금 하나가 더 잡히거나 빠지지 않게 하는 여유 */
const SLACK = 1e-9;

interface Step {
  size: number;
  decimals: number;
  first: number;
  last: number;
}

/**
 * 값을 덮는 세로축. 눈금 간격은 1, 2, 2.5, 5의 열 배씩에서 눈금이 3~5개가 되는 것을 고르고,
 * 여럿이면 소수 자리가 적은 것, 그다음으로 촘촘한 것을 쓴다(2.50, 2.75보다 2.5, 3.0을 고른다).
 * 막대는 길이를 견주므로 0에서 시작하고(fromZero) 위 끝은 눈금에 맞춘다.
 * 선은 값 범위에 조금의 여유만 두어 선이 납작해 보이지 않게 한다.
 */
export function axis(values: number[], fromZero: boolean): Axis {
  const finite = values.filter(Number.isFinite);
  let low = finite.length ? Math.min(...finite) : 0;
  let high = finite.length ? Math.max(...finite) : 0;
  if (fromZero) {
    low = Math.min(low, 0);
    high = Math.max(high, 0);
  }
  if (low === high) {
    // 값이 모두 같으면 위아래를 벌려 그릴 자리를 만든다.
    const room = low === 0 ? 1 : Math.abs(low) * 0.1;
    if (!fromZero || low < 0) low -= room;
    if (!fromZero || high >= 0) high += room;
  }

  let min = low;
  let max = high;
  if (!fromZero) {
    const room = (high - low) * 0.08;
    // 모두 양수인 값의 축이 0 아래로 내려가지 않게 한다. 음수도 같다.
    min = low >= 0 ? Math.max(0, low - room) : low - room;
    max = high <= 0 ? Math.min(0, high + room) : high + room;
  }

  // 촘촘한 간격부터 본다. 막대는 값을 감싸는 눈금까지, 선은 범위 안에 든 눈금만 센다.
  const fits: Step[] = [];
  let sparse: Step | null = null;
  const start = Math.floor(Math.log10(max - min)) - 1;
  for (let power = start; power < start + 4 && !sparse; power += 1) {
    for (const times of STEPS) {
      const decimals = Math.max(0, (times === 2.5 ? 1 : 0) - power);
      const size = Number((times * 10 ** power).toFixed(decimals));
      const first = fromZero ? Math.floor(min / size + SLACK) : Math.ceil(min / size - SLACK);
      const last = fromZero ? Math.ceil(max / size - SLACK) : Math.floor(max / size + SLACK);
      const count = last - first + 1;
      if (count > MAX_TICKS) continue;
      if (count >= MIN_TICKS) {
        fits.push({ size, decimals, first, last });
      } else {
        sparse = { size, decimals, first: Math.floor(min / size + SLACK), last: Math.ceil(max / size - SLACK) };
        break;
      }
    }
  }

  let step = fits.reduce<Step | null>((best, item) => (best === null || item.decimals < best.decimals ? item : best), null);
  if (!step && sparse) {
    // 범위 안에 눈금이 모자라면 바깥 눈금까지 축을 넓힌다.
    step = sparse;
    while (step.last - step.first + 1 < MIN_TICKS) step.last += 1;
  }
  if (!step) return { min, max, ticks: [min, (min + max) / 2, max], decimals: Math.max(0, ...finite.map(decimalsOf)) };

  const { size, decimals, first, last } = step;
  const ticks = Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * size).toFixed(decimals)));
  return { min: Math.min(min, ticks[0]), max: Math.max(max, ticks[ticks.length - 1]), ticks, decimals };
}

/** 한글, 한자, 전각 글자처럼 글자 크기만큼 자리를 차지하는 글자인지 */
function isWide(code: number): boolean {
  return (code >= 0x1100 && code <= 0x11ff) || (code >= 0x2e80 && code <= 0xd7a3) || (code >= 0xf900 && code <= 0xfaff) || (code >= 0xff00 && code <= 0xffe6);
}

/**
 * 글자 폭 어림. 한글은 글자 크기만큼, 숫자와 영문은 그 절반 남짓으로 본다.
 * 그림 안에서 글자가 들어갈 자리를 미리 잡는 데만 쓴다(조금 넉넉하게 잡는다).
 */
export function textWidth(text: string, size: number): number {
  let total = 0;
  for (const char of text) {
    if (isWide(char.codePointAt(0) ?? 0)) total += 0.94;
    else if (" .,':".includes(char)) total += 0.3;
    else if (char === "%") total += 0.86;
    else total += 0.62;
  }
  return total * size;
}

export interface BarLayout {
  /** 막대 하나의 굵기 */
  thickness: number;
  /** 한 묶음 안에서 막대 사이의 틈 */
  gap: number;
  /** 막대 위에 값을 적을 자리가 있는지 */
  labeled: boolean;
}

const BAR_MAX = 24;
const BAR_MIN = 2;
const BAR_GAP = 2;

/**
 * 한 칸(band)에 계열 수만큼의 막대를 놓는다. 막대는 24px을 넘기지 않고 남는 자리는 비워 둔다.
 * 막대 위 값이 옆 막대의 값과 겹치면 틈을 벌리고, 그래도 칸을 넘치면 값을 적지 않는다(값은 표와 짚어 읽기에 남는다).
 *
 * @param labelWidth 막대 위에 적을 가장 긴 값의 폭
 */
export function barLayout(band: number, seriesCount: number, labelWidth: number): BarLayout {
  const count = Math.max(1, Math.floor(seriesCount));
  const inner = band - Math.min(12, band * 0.25);
  const thickness = Math.max(BAR_MIN, Math.min(BAR_MAX, Math.floor((inner - (count - 1) * BAR_GAP) / count)));
  const gap = count > 1 ? Math.max(BAR_GAP, Math.ceil(labelWidth + 6 - thickness)) : BAR_GAP;
  // 묶음의 양 끝 값이 옆 칸으로 넘어가지 않아야 적는다.
  const labeled = count * thickness + (count - 1) * gap + Math.max(0, labelWidth - thickness) + 4 <= band;
  return { thickness, gap: labeled ? gap : BAR_GAP, labeled };
}

export interface EndLabelRoom {
  /** 글자끼리 떨어져야 하는 세로 거리 */
  gap?: number;
  /** 글자가 제 선 끝에서 이보다 멀어지면 적지 않는다 */
  reach?: number;
  /** 글자를 둘 수 있는 세로 범위 */
  top?: number;
  bottom?: number;
}

/**
 * 위에서부터 차례로 놓인 자리를 gap만큼씩 벌린다. 부딪히는 것끼리 한 무리로 묶어
 * 무리 전체가 제 자리에서 가장 덜 움직이는 곳에 놓고, 주어진 범위를 벗어나지 않게 한다.
 */
function spread(places: number[], gap: number, top: number, bottom: number): number[] {
  const groups: { from: number; count: number; start: number }[] = [];
  places.forEach((place, index) => {
    let group = { from: index, count: 1, start: Math.min(Math.max(place, top), bottom) };
    for (let prev = groups[groups.length - 1]; prev && prev.start + prev.count * gap > group.start; prev = groups[groups.length - 1]) {
      groups.pop();
      const count = prev.count + group.count;
      const ideal = places.slice(prev.from, prev.from + count).reduce((total, value, at) => total + value - at * gap, 0) / count;
      group = { from: prev.from, count, start: Math.min(Math.max(ideal, top), Math.max(top, bottom - (count - 1) * gap)) };
    }
    groups.push(group);
  });
  return groups.flatMap(group => Array.from({ length: group.count }, (_, at) => group.start + at * gap));
}

/**
 * 선 끝에 값을 적을 세로 자리. 끝이 가까운 값끼리는 위아래로 조금씩 벌려 겹치지 않게 한다.
 * 벌리면 제 선에서 너무 멀어지는 값은 뒤 계열부터 적지 않는다(null. 값은 표와 짚어 읽기에 남는다).
 * 값이 같아 한 점에서 만나면 앞 계열에만 한 번 적는다.
 *
 * @param ends 계열 순서대로 끝점의 세로 자리(px)와 값
 */
export function endLabels(ends: { y: number; value: number }[], { gap = 16, reach = 10, top = -Infinity, bottom = Infinity }: EndLabelRoom = {}): (number | null)[] {
  let kept = ends.map((_, index) => index).filter(index => Number.isFinite(ends[index].y) && Number.isFinite(ends[index].value)
    && ends.slice(0, index).every(other => other.value !== ends[index].value));
  for (;;) {
    const order = [...kept].sort((a, b) => ends[a].y - ends[b].y || a - b);
    const places = spread(order.map(index => ends[index].y), gap, top, bottom);
    let worst = -1;
    let far = reach;
    order.forEach((index, at) => {
      const moved = Math.abs(places[at] - ends[index].y);
      if (moved > far) { far = moved; worst = at; }
    });
    if (worst < 0) {
      const result: (number | null)[] = ends.map(() => null);
      order.forEach((index, at) => { result[index] = places[at]; });
      return result;
    }
    // 가장 멀리 밀린 값과 붙어 있는 무리에서 가장 뒤 계열을 뺀다.
    const touching = (a: number, b: number) => Math.abs(places[b] - places[a] - gap) < 1e-6;
    let first = worst;
    let last = worst;
    while (first > 0 && touching(first - 1, first)) first -= 1;
    while (last < order.length - 1 && touching(last, last + 1)) last += 1;
    const dropped = Math.max(...order.slice(first, last + 1));
    kept = kept.filter(index => index !== dropped);
  }
}

/** 가로축 이름표를 몇 칸마다 적을지. 이름표가 한 칸보다 넓으면 건너뛰며 적는다. */
export function labelStep(labelWidth: number, band: number, gap = 8): number {
  return band > 0 ? Math.max(1, Math.ceil((labelWidth + gap) / band)) : 1;
}

export interface ChartData {
  type: "BARS" | "LINE";
  title: string;
  unit: string | null;
  labels: string[];
  series: { name: string; values: number[] }[];
}

/**
 * 그림을 보지 못해도 흐름을 알 수 있는 문장. 막대는 값을 모두, 선은 처음과 끝을 읽는다.
 *
 * @param write 값을 적는 방법. 단위는 여기서 붙인다.
 */
export function chartSummary(chart: ChartData, write: (value: number) => string = formatNumber): string {
  const say = (value: number) => `${write(value)}${chart.unit ?? ""}`;
  const last = chart.labels.length - 1;
  if (chart.type === "LINE") {
    const flows = chart.series.map(item => `${item.name}: ${say(item.values[0])}에서 ${say(item.values[last])}`);
    return `${chart.title}. 선 그림. ${chart.labels[0]}부터 ${chart.labels[last]}까지. ${flows.join(", ")}.`;
  }
  if (chart.series.length * chart.labels.length > 12) return `${chart.title}. 막대 그림. 값은 표로 볼 수 있어요.`;
  const groups = chart.series.map(item => `${item.name}: ${chart.labels.map((label, index) => `${label} ${say(item.values[index])}`).join(", ")}`);
  return `${chart.title}. 막대 그림. ${groups.join(". ")}.`;
}
