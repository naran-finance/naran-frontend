import { bar, rowsOf, seg } from "./build.ts";
import { withJosa } from "../josa.ts";
import { axisOf, fixed, man, num, pct, range, signedPct, str, trim, won } from "./format.ts";
import type { Model, Pt, Row, Seg } from "./types.ts";

/** 값을 기준으로 나눈 배수 */
export const timesOf = (price: number, base: number) => price / base;

/** 기준(한 주의 이익이나 순자산) 크기의 칸을 배수만큼 이어 붙인다. 칸 수가 곧 배수다. */
const blocks = (base: number, price: number): Seg[] => {
  const whole = Math.floor(price / base + 1e-9);
  const list = range(0, whole - 1, 1).map(index => seg(base * index, base * (index + 1), "c", undefined, index % 2 === 1));
  return price - whole * base > 1e-9 ? [...list, seg(whole * base, price, "c", undefined, whole % 2 === 1)] : list;
};

/** 기준 한 줄과, 그 기준을 배수만큼 이어 붙인 주가 한 줄 */
const multiple = (base: number, baseName: string, price: number): Row[] => [
  bar(baseName, base, "a", won(base)),
  { label: "주가", value: won(price), strong: true, segs: blocks(base, price) },
];

/** PER: 주가가 한 주가 한 해에 버는 이익(주당순이익)의 몇 배인지. 주가를 밀거나(price) 배수를 민다(times). */
export const per: Model = vals => {
  const eps = num(vals, "eps", 600);
  const byTimes = typeof vals.times === "number";
  const price = byTimes ? eps * num(vals, "times", 12) : num(vals, "price", 7200);
  const rows = multiple(eps, "한 주가 한 해에 버는 이익", price);
  const times = timesOf(price, eps);
  return {
    scene: rowsOf(0, 12000, rows, { big: { label: "주가는 이익의", value: `${trim(times)}배` }, ticks: [0, 3000, 6000, 9000, 12000].map(at => ({ at, label: fixed(at) })) }),
    sentence: byTimes
      ? `한 주가 한 해에 ${won(eps)}을 버는 회사를 이익의 ${trim(times)}배로 쳐주면 주가는 ${won(price)}이에요. 이익이 그대로여도 쳐주는 배수가 바뀌면 주가가 바뀌어요.`
      : `주가 ${won(price)}은 한 주가 한 해에 버는 이익 ${won(eps)}의 ${trim(times)}배예요. 이 배수가 PER이에요. 낮다고 싼 것은 아니고, 왜 낮은지를 살펴보는 숫자예요.`,
    table: { head: ["주가", "한 주의 이익", "배수(PER)"], rows: [3600, 6000, 7200, 9000, 12000].map(value => [won(value), won(eps), `${trim(timesOf(value, eps))}배`]) },
  };
};

/** PBR: 주가가 한 주에 돌아가는 순자산(주당순자산)의 몇 배인지 */
export const pbr: Model = vals => {
  const bps = num(vals, "bps", 5000);
  const price = num(vals, "price", 7200);
  const rows = multiple(bps, "한 주에 돌아가는 순자산", price);
  const times = timesOf(price, bps);
  return {
    scene: rowsOf(0, 12000, rows, { big: { label: "주가는 순자산의", value: `${trim(times, 2)}배` }, ticks: [0, 3000, 6000, 9000, 12000].map(at => ({ at, label: fixed(at) })) }),
    sentence: times < 1
      ? `주가 ${won(price)}은 한 주에 돌아가는 순자산 ${won(bps)}의 ${trim(times, 2)}배예요. 장부에 적힌 순자산보다 싸게 거래된다는 뜻이고, 자산의 값어치를 의심받고 있을 수도 있어요.`
      : `주가 ${won(price)}은 한 주에 돌아가는 순자산 ${won(bps)}의 ${trim(times, 2)}배예요. 이 배수가 PBR이에요.`,
    table: { head: ["주가", "한 주의 순자산", "배수(PBR)"], rows: [2500, 5000, 7200, 10000].map(value => [won(value), won(bps), `${trim(timesOf(value, bps), 2)}배`]) },
  };
};

/** 배당수익률: 한 해 배당을 주가로 나눈 값. 배당이 그대로여도 주가가 내리면 수익률은 올라간다. */
export const dividendYield = (dividend: number, price: number) => (dividend / price) * 100;
export const yieldOf: Model = vals => {
  const dividend = num(vals, "dividend", 600);
  const before = num(vals, "before", 10000);
  const price = num(vals, "price", 5000);
  const now = dividendYield(dividend, price);
  const was = dividendYield(dividend, before);
  return {
    scene: rowsOf(0, 15000, [
      bar("예전 주가", before, "quiet", won(before)),
      bar("지금 주가", price, price < before ? "down" : price > before ? "up" : "quiet", won(price), { strong: true }),
      bar("한 해 배당", dividend, "a", won(dividend)),
    ], { big: { label: "배당수익률", value: pct(now) } }),
    sentence: price === before
      ? `한 해 배당 ${won(dividend)}을 주가 ${won(price)}으로 나누면 배당수익률은 ${pct(now)}예요.`
      : `배당 ${won(dividend)}은 그대로인데 주가가 ${won(before)}에서 ${won(price)}으로 ${price < before ? "내리면" : "오르면"} 배당수익률은 ${pct(was)}에서 ${pct(now)}로 ${price < before ? "올라요" : "내려요"}.${price < before ? " 높은 수익률이 주가가 떨어진 결과일 수 있어요." : ""}`,
    table: { head: ["주가", "한 해 배당", "배당수익률"], rows: [15000, 10000, 7500, 5000, 3000].map(value => [won(value), won(dividend), pct(dividendYield(dividend, value))]) },
  };
};

/** 기준가: 기준가의 크기가 달라도 같은 수익률이면 넣은 돈은 똑같이 변한다. 돈은 만 원 */
export const nav: Model = vals => {
  const money = num(vals, "money", 100);
  const move = num(vals, "move", 10);
  const funds = [{ name: "가 펀드", price: num(vals, "a", 1050) }, { name: "나 펀드", price: num(vals, "b", 3200) }];
  const after = money * (1 + move / 100);
  const tone = move > 0 ? "up" : move < 0 ? "down" : "quiet";
  return {
    scene: rowsOf(0, money * 1.3, funds.map(fund => ({
      label: `${fund.name}(기준가 ${won(fund.price)})`,
      value: `${man(after)}, 기준가 ${won(fund.price * (1 + move / 100))}`,
      segs: [seg(0, Math.min(money, after), "quiet"), seg(money, after, tone)],
      mark: { at: money, label: `넣은 돈 ${man(money)}` },
    }))),
    sentence: move === 0
      ? `두 펀드의 기준가는 ${won(funds[0].price)}과 ${won(funds[1].price)}으로 다르지만, 기준가가 낮다고 싼 것은 아니에요. 밀대로 수익률을 움직여 보세요.`
      : `두 펀드가 똑같이 ${pct(Math.abs(move), 0)} ${move > 0 ? "오르면" : "내리면"} 기준가는 ${won(funds[0].price * (1 + move / 100))}과 ${won(funds[1].price * (1 + move / 100))}으로 달라도, 넣은 ${man(money)}은 똑같이 ${man(after)}이 돼요. 기준가의 크기는 싸고 비싼 것과 상관없어요.`,
    table: { head: ["펀드", "처음 기준가", "바뀐 기준가", `${man(money)}을 넣었다면`], rows: funds.map(fund => [fund.name, won(fund.price), won(fund.price * (1 + move / 100)), man(after)]) },
  };
};

/** 괴리율: 시장에서 거래되는 값이 실제 재산 가치(NAV)보다 얼마나 높거나 낮은지 */
export const gapRate = (price: number, value: number) => ((price - value) / value) * 100;
export const premium: Model = vals => {
  const value = num(vals, "nav", 10000);
  const price = num(vals, "price", 10300);
  const gap = gapRate(price, value);
  return {
    scene: rowsOf(value * 0.94, value * 1.06, [
      { label: "시장에서 거래되는 값", value: won(price), strong: true, segs: [seg(value, price, gap > 0 ? "up" : "down")], mark: { at: value, label: `NAV ${won(value)}` } },
    ], { big: { label: "괴리율", value: signedPct(gap, 2), tone: gap > 0 ? "up" : gap < 0 ? "down" : undefined }, ticks: [value * 0.95, value, value * 1.05].map(at => ({ at, label: fixed(at) })) }),
    sentence: gap === 0
      ? `시장에서 거래되는 값이 NAV ${won(value)}과 같아요. 괴리율은 0%예요.`
      : gap > 0
        ? `NAV가 ${won(value)}인데 ${won(price)}에 사면 ${pct(gap, 2)} 비싸게 사는 거예요. 값이 NAV로 돌아오면 그 틈은 그대로 손실이 돼요.`
        : `NAV가 ${won(value)}인데 ${won(price)}에 팔면 ${pct(-gap, 2)} 싸게 파는 거예요. 급하게 팔수록 이 틈을 치르게 돼요.`,
    table: { head: ["시장에서 거래되는 값", "NAV", "괴리율"], rows: [9500, 9800, 10000, 10300, 10500].map(each => [won(each), won(value), signedPct(gapRate(each, value), 2)]) },
  };
};

/** 추적오차: 해마다 조금씩 뒤처지면 지수와 상품의 틈은 해가 갈수록 벌어진다. 처음은 100 */
export const tracking: Model = vals => {
  const rate = num(vals, "rate", 8);
  const drag = num(vals, "drag", 0.4);
  const years = num(vals, "years", 10);
  const index = (year: number) => 100 * (1 + rate / 100) ** year;
  const product = (year: number) => 100 * (1 + (rate - drag) / 100) ** year;
  const xs = range(0, years, 1);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, years, [0, 2, 4, 6, 8, 10], value => (value === 0 ? "처음" : `${value}년`)),
      y: axisOf(100, 220, [100, 140, 180, 220], value => trim(value, 0), "처음을 100으로"),
      lines: [
        { name: "지수", tone: "quiet", dash: true, pts: xs.map((x): Pt => [x, index(x)]) },
        { name: "지수를 따라가는 상품", tone: "c", pts: xs.map((x): Pt => [x, product(x)]) },
      ],
      dots: [
        { at: [years, index(years)], tone: "quiet", label: `지수 ${trim(index(years), 0)}`, side: "up" },
        { at: [years, product(years)], tone: "c", label: `상품 ${trim(product(years), 0)}`, side: "down" },
      ],
    },
    sentence: drag === 0
      ? `뒤처지는 폭이 0이면 상품은 지수와 똑같이 움직여요. 실제로는 보수가 빠져서 조금씩 밑돌아요.`
      : `지수가 해마다 ${pct(rate, 0)} 오를 때 상품이 해마다 ${pct(drag, 2)}씩 뒤처지면 ${years}년 뒤 지수는 ${trim(index(years), 0)}, 상품은 ${withJosa(trim(product(years), 0), "이에요/예요")}. 틈은 해가 갈수록 벌어져요.`,
    table: { head: ["해", "지수", "지수를 따라가는 상품", "틈"], rows: [1, 3, 5, 10].map(year => [`${year}년`, trim(index(year)), trim(product(year)), trim(index(year) - product(year))]) },
  };
};

const YEARS: Record<string, { name: string; assets: { name: string; income: number; incomeName: string; change: number }[] }> = {
  good: { name: "값이 오른 해", assets: [{ name: "채권", income: 3, incomeName: "이자", change: 2 }, { name: "주식", income: 2, incomeName: "배당", change: 15 }, { name: "금", income: 0, incomeName: "", change: 12 }] },
  bad: { name: "값이 내린 해", assets: [{ name: "채권", income: 3, incomeName: "이자", change: -3 }, { name: "주식", income: 2, incomeName: "배당", change: -20 }, { name: "금", income: 0, incomeName: "", change: -10 }] },
};

/** 수익이 나오는 곳: 채권은 이자, 주식은 배당이 있지만 금은 값의 변화뿐이다. */
export const sources: Model = vals => {
  const year = YEARS[str(vals, "year", "bad")] ?? YEARS.bad;
  const rows = year.assets.map((asset): Row => {
    const total = asset.income + asset.change;
    const change = asset.change >= 0 ? seg(asset.income, total, "up", "값의 변화") : seg(asset.change, 0, "down", "값의 변화");
    return {
      label: asset.name,
      value: signedPct(total, 0),
      segs: asset.income > 0 ? [seg(0, asset.income, "a", "이자나 배당"), change] : [change],
    };
  });
  const gold = year.assets[2];
  return {
    scene: rowsOf(-25, 25, rows, { ticks: [-20, -10, 0, 10, 20].map(at => ({ at, label: signedPct(at, 0) })) }),
    sentence: gold.change >= 0
      ? `값이 오른 해에는 금도 ${pct(gold.change, 0)}를 벌어요. 하지만 금에는 이자도 배당도 없어서 값이 오르지 않는 해에는 버는 것이 없어요.`
      : `값이 내린 해에 채권과 주식은 이자와 배당이 손실을 조금 메워요. 금은 그런 것이 없어서 내린 ${pct(-gold.change, 0)}가 그대로 손실이에요.`,
    table: { head: ["자산", "이자나 배당", "값의 변화", "한 해 수익률"], rows: year.assets.map(asset => [asset.name, asset.income > 0 ? `${asset.incomeName} ${signedPct(asset.income, 0)}` : "없어요", signedPct(asset.change, 0), signedPct(asset.income + asset.change, 0)]) },
  };
};
