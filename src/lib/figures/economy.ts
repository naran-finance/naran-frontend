import { bar, rowsOf, seg } from "./build.ts";
import { axisOf, fixed, man, num, pct, range, signedPct, str, trim, won } from "./format.ts";
import type { Model, Pt, Row, Tone } from "./types.ts";

const toneOf = (value: number): Tone => (value > 0 ? "up" : value < 0 ? "down" : "quiet");

/** 물가가 해마다 rate%씩 years년 오른 뒤, 같은 돈으로 살 수 있는 양(지금을 1로) */
export const buyingPower = (rate: number, years: number) => 1 / (1 + rate / 100) ** years;

/** 물가 바구니: 알 100개가 지금 살 수 있는 양이고, 물가상승률을 밀면 10년 뒤에 살 수 있는 알이 줄어든다. */
export const basket: Model = vals => {
  const rate = num(vals, "rate", 2);
  const years = num(vals, "years", 10);
  const money = num(vals, "money", 100);
  const power = buyingPower(rate, years);
  const kept = Math.round(power * 100);
  return {
    scene: {
      kind: "dots",
      cols: 20,
      unit: `알 하나는 지금 ${man(money)}으로 살 수 있는 양의 1%예요.`,
      groups: [
        { name: `${years}년 뒤에도 살 수 있는 양`, count: kept, tone: "a", value: `${kept}%` },
        { name: "물가가 올라 못 사게 된 양", count: 100 - kept, tone: "quiet", value: `${100 - kept}%` },
      ],
    },
    sentence: rate === 0
      ? `물가가 그대로면 ${years}년 뒤에도 ${man(money)}으로 지금과 같은 양을 살 수 있어요.`
      : `물가가 해마다 ${pct(rate)} 오르면 ${years}년 뒤 ${man(money)}으로 살 수 있는 양은 지금의 ${pct(power * 100, 0)}예요. 같은 물건을 사려면 약 ${man(Math.round(money / power))}이 필요해요.`,
    table: {
      head: ["물가상승률", `${years}년 뒤 살 수 있는 양`, "같은 물건의 값"],
      rows: [1, 2, 3, 4].map(value => [pct(value, 0), pct(buyingPower(value, years) * 100), `${trim(money / buyingPower(value, years))}만 원`]),
    },
  };
};

/** 경제 뉴스의 숫자가 한 해 동안 나오는 때(1월 초를 0, 12월 말을 12로). 기준금리 회의 날짜는 해마다 달라서 횟수만 고르게 놓는다. */
const NEWS: Record<string, { name: string; maker: string; when: string; often: string; at: number[]; text: string }> = {
  rate: { name: "기준금리", maker: "한국은행 금융통화위원회", when: "한 해 8번, 회의하는 날", often: "한 해 8번", at: [0.5, 2, 3.5, 5, 6.5, 8, 9.5, 11], text: "기준금리는 한국은행 금융통화위원회가 한 해 8번, 회의하는 날 정해요. '동결'은 지난번과 같게 두었다는 뜻이에요." },
  cpi: { name: "소비자물가", maker: "국가데이터처", when: "달마다, 대개 다음 달 초", often: "달마다", at: range(0, 11).map(month => month + 0.1), text: "소비자물가는 국가데이터처가 달마다, 대개 다음 달 초에 내요. 뉴스의 상승률은 대개 한 해 전 같은 달과 견준 값이에요." },
  gdp: { name: "경제성장률(GDP)", maker: "한국은행", when: "분기마다, 속보는 분기가 끝나고 28일 안", often: "분기마다", at: [0.85, 3.85, 6.85, 9.85], text: "경제성장률은 한국은행이 분기마다 내요. 속보는 분기가 끝나고 28일 안에 나오고, 대개 바로 앞 분기와 견준 값이에요." },
  jobs: { name: "고용(실업률)", maker: "국가데이터처", when: "달마다, 다음 달 중순", often: "달마다", at: range(0, 11).map(month => month + 0.5), text: "실업률 같은 고용 숫자는 국가데이터처가 달마다, 다음 달 중순에 내요." },
  daily: { name: "환율과 주가지수", maker: "외환시장의 거래, 한국거래소", when: "거래가 있는 날마다", often: "날마다", at: [], text: "환율은 외환시장에서 거래가 있는 날마다, 주가지수는 주식시장이 열리는 날마다 바뀌어요. 날마다 나오는 숫자라서 하루의 움직임보다 긴 흐름을 함께 봐요." },
};

/** 숫자가 나오는 때: 한 해를 한 줄로 펴고 숫자마다 나오는 날을 찍는다. 고른 숫자가 굵게 보인다. */
export const calendar: Model = vals => {
  const picked = str(vals, "news", "rate");
  const rows = Object.entries(NEWS).map(([key, news]): Row => ({
    label: news.name,
    value: news.often,
    strong: key === picked,
    dim: key !== picked,
    segs: news.at.length === 0 ? [seg(0, 12, key === picked ? "c" : "quiet", undefined, true)] : news.at.map(at => seg(at, at + 0.16, key === picked ? "c" : "quiet")),
  }));
  return {
    scene: rowsOf(0, 12, rows, { ticks: [0, 3, 6, 9].map(at => ({ at, label: `${at + 1}월` })) }),
    sentence: (NEWS[picked] ?? NEWS.rate).text,
    table: { head: ["숫자", "만드는 곳", "나오는 때"], rows: Object.values(NEWS).map(news => [news.name, news.maker, news.when]) },
  };
};

/** 견주는 값보다 몇 % 달라졌는지 */
export const changeRate = (now: number, before: number) => ((now - before) / before) * 100;

// 한 해 전 3월부터 이번 3월까지의 소비자물가지수. 처음, 지난달, 이번 달은 본문의 숫자이고 사이는 이어 그린 것이다.
const CPI = [106.0, 106.2, 106.5, 106.6, 106.9, 107.3, 107.4, 107.6, 107.9, 108.1, 108.4, 108.6, 108.9];

/** 전월비와 전년동월비: 같은 지수를 지난달과 견주느냐, 한 해 전 같은 달과 견주느냐에 따라 상승률이 달라진다. */
export const cpi: Model = vals => {
  const yearly = str(vals, "base", "year") !== "month";
  const now = CPI[CPI.length - 1];
  const from = yearly ? 0 : CPI.length - 2;
  const before = CPI[from];
  const monthRate = changeRate(now, CPI[CPI.length - 2]);
  const yearRate = changeRate(now, CPI[0]);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, 12, [0, 6, 12], value => (value === 0 ? "작년 3월" : value === 6 ? "9월" : "이번 3월")),
      y: axisOf(105, 110, [105, 106, 107, 108, 109, 110], value => String(value), "소비자물가지수(기준연도 100)"),
      lines: [{ name: "소비자물가지수", tone: "ink", pts: CPI.map((value, index): Pt => [index, value]) }],
      refs: [{ y: before }],
      dots: [
        { at: [from, before], tone: "quiet", label: `${yearly ? "작년 3월" : "2월"} ${fixed(before, 1)}`, side: yearly ? "right" : "down" },
        { at: [CPI.length - 1, now], tone: "c", label: `이번 3월 ${fixed(now, 1)}`, side: "up" },
      ],
    },
    sentence: yearly
      ? `한 해 전 3월 ${fixed(before, 1)}에서 이번 3월 ${fixed(now, 1)}로 ${pct(yearRate)} 올랐어요. 이것이 전년동월비이고, 뉴스의 물가 상승률은 대개 이 값이에요. 지수는 ${trim(now - before)} 올랐지만 ${fixed(before, 1)}으로 나누니 ${pct(now - before)}가 아니에요.`
      : `지난 2월 ${fixed(before, 1)}에서 이번 3월 ${fixed(now, 1)}로 ${pct(monthRate)} 올랐어요. 이것이 전월비예요. 한 달 사이의 움직임이라 전년동월비 ${pct(yearRate)}보다 작아요.`,
    table: {
      head: ["견주는 달", "그때의 지수", "이번 3월의 지수", "상승률"],
      rows: [["한 해 전 3월(전년동월비)", fixed(CPI[0], 1), fixed(now, 1), pct(yearRate)], ["지난 2월(전월비)", fixed(CPI[CPI.length - 2], 1), fixed(now, 1), pct(monthRate)]],
    },
  };
};

/** 분기 성장률을 같은 빠르기로 네 분기 간다고 보고 한 해 치로 늘린 값(연율, %) */
export const annualized = (quarterly: number) => ((1 + quarterly / 100) ** 4 - 1) * 100;

/** 같은 성장을 세 가지로 말하기: 바로 앞 분기와, 한 해 전 같은 분기와 견준 값, 그리고 연율. 돈은 조 원 */
export const gdp: Model = vals => {
  const now = num(vals, "now", 510);
  const last = num(vals, "last", 507);
  const yearAgo = num(vals, "yearAgo", 500);
  const each = (value: number) => { const quarter = changeRate(value, last); return { quarter, year: changeRate(value, yearAgo), annual: annualized(quarter) }; };
  const { quarter, year, annual } = each(now);
  return {
    scene: rowsOf(-3, 5, [
      bar("바로 앞 분기보다(전기 대비)", quarter, toneOf(quarter), signedPct(quarter)),
      bar("한 해 전 같은 분기보다(전년 동기 대비)", year, toneOf(year), signedPct(year)),
      bar("전기 대비를 한 해 치로 늘리면(연율)", annual, toneOf(annual), signedPct(annual)),
    ], { ticks: [-2, 0, 2, 4].map(at => ({ at, label: signedPct(at, 0) })) }),
    sentence: quarter > 0
      ? `3분기 ${fixed(now)}조 원은 2분기 ${fixed(last)}조 원보다 ${pct(quarter)}, 한 해 전 ${fixed(yearAgo)}조 원보다 ${pct(year)} 많아요. 전기 대비를 한 해 치로 늘린 연율로는 ${pct(annual)}예요. 세 숫자 모두 같은 분기의 같은 성장을 가리켜요.`
      : quarter === 0
        ? `3분기가 2분기와 같은 ${fixed(last)}조 원이면 전기 대비 성장률은 0%예요. 그래도 한 해 전 ${fixed(yearAgo)}조 원보다는 ${pct(year)} 많아요.`
        : `3분기 ${fixed(now)}조 원은 2분기 ${fixed(last)}조 원보다 ${pct(-quarter)} 적지만, 한 해 전 ${fixed(yearAgo)}조 원보다는 ${pct(year)} 많아요. 무엇과 견주느냐에 따라 같은 분기가 줄어든 것으로도 늘어난 것으로도 읽혀요.`,
    table: { head: ["3분기 실질 GDP", "전기 대비", "전년 동기 대비", "전기 대비 연율"], rows: [505, 507, 510, 513].map(value => { const one = each(value); return [`${fixed(value)}조 원`, signedPct(one.quarter), signedPct(one.year), signedPct(one.annual)]; }) },
  };
};

/** 실업률은 일하려는 사람(취업자와 실업자) 가운데 실업자의 비율, 고용률은 15세 이상 인구 가운데 취업자의 비율 */
export const jobRates = (employed: number, unemployed: number, population: number) =>
  ({ unemployment: (unemployed / (employed + unemployed)) * 100, employment: (employed / population) * 100 });

/** 구직을 그만두면: 실업자가 일자리 찾기를 그만두면 실업률은 내려가지만 고용률은 그대로다. 알 하나는 10명 */
export const jobs: Model = vals => {
  const quit = num(vals, "quit", 0);
  const population = 1000;
  const employed = 600;
  const seeking = 30;
  const unemployed = Math.max(0, seeking - quit);
  const idle = population - employed - unemployed;
  const first = jobRates(employed, seeking, population);
  const now = jobRates(employed, unemployed, population);
  return {
    scene: {
      kind: "dots",
      cols: 20,
      unit: "알 하나는 15세 이상 인구 10명이에요.",
      groups: [
        { name: "취업자", count: employed / 10, tone: "a", value: `${fixed(employed)}명` },
        { name: "실업자(일자리를 찾는 사람)", count: unemployed / 10, tone: "b", value: `${fixed(unemployed)}명` },
        { name: "비경제활동인구(찾지 않는 사람)", count: idle / 10, tone: "quiet", value: `${fixed(idle)}명` },
      ],
    },
    sentence: quit === 0
      ? `15세 이상 ${fixed(population)}명 가운데 취업자가 ${fixed(employed)}명, 실업자가 ${fixed(seeking)}명이면 실업률은 ${pct(first.unemployment)}, 고용률은 ${pct(first.employment, 0)}예요. 실업률은 일하려는 ${fixed(employed + seeking)}명 가운데 일자리를 얻지 못한 사람의 비율이에요.`
      : `실업자 ${fixed(seeking)}명 ${unemployed === 0 ? "모두가" : `가운데 ${fixed(quit)}명이`} 일자리 찾기를 그만두면 실업률은 ${pct(first.unemployment)}에서 ${pct(now.unemployment)}로 내려가요. 고용률은 ${pct(now.employment, 0)} 그대로예요. 일자리는 하나도 늘지 않았는데 실업률만 좋아진 것처럼 보여요.`,
    table: {
      head: ["구직을 그만둔 사람", "실업자", "비경제활동인구", "실업률", "고용률"],
      rows: [0, 10, 20, 30].map(value => { const one = jobRates(employed, seeking - value, population); return [`${value}명`, `${seeking - value}명`, `${population - employed - seeking + value}명`, pct(one.unemployment), pct(one.employment, 0)]; }),
    },
  };
};

/** 예상과의 차이: 같은 발표값도 미리 모인 예상치가 얼마였느냐에 따라 뜻이 달라진다. */
export const surprise: Model = vals => {
  const expected = num(vals, "expected", 2.5);
  const actual = num(vals, "actual", 2.8);
  const gap = Number((actual - expected).toFixed(2));
  const text = (value: number) => (value === 0 ? "0" : `${value > 0 ? "+" : ""}${trim(value)}%p`);
  return {
    scene: rowsOf(0, 4, [
      bar("미리 모인 예상치", expected, "quiet", pct(expected)),
      bar("발표값", actual, "ink", pct(actual)),
      { label: "예상과의 차이", value: text(gap), strong: true, segs: gap === 0 ? [] : [seg(expected, actual, toneOf(gap))] },
    ], { ticks: [0, 1, 2, 3, 4].map(at => ({ at, label: pct(at, 0) })) }),
    sentence: gap === 0
      ? `예상치와 발표값이 ${pct(actual)}로 같으면 차이는 0이에요. 값에 이미 들어 있던 숫자가 그대로 나온 거예요.`
      : gap > 0
        ? `예상치가 ${pct(expected)}였는데 ${pct(actual)}가 나오면 차이는 ${text(gap)}예요. 시장이 미처 값에 담지 못한 소식이에요.`
        : `예상치가 ${pct(expected)}였는데 ${pct(actual)}가 나오면 차이는 ${text(gap)}예요. 같은 ${pct(actual)}라도 예상보다 낮게 나온 것이라 뜻이 반대예요.`,
    table: { head: ["예상치", "발표값", "예상과의 차이"], rows: [2.5, 2.8, 3.1].map(value => [pct(value), pct(actual), text(Number((actual - value).toFixed(2)))]) },
  };
};

/** 원화로 살 수 있는 달러 */
export const dollarsFor = (money: number, rate: number) => money / rate;

/** 환율이 오르면: 달러 값이 오른 만큼 같은 원화로 살 수 있는 달러가 준다. 처음을 100으로 놓고 나란히 그린다. money는 원 */
export const fx: Model = vals => {
  const base = num(vals, "base", 1300);
  const rate = num(vals, "rate", 1430);
  const money = num(vals, "money", 1_300_000);
  const price = changeRate(rate, base);
  const before = dollarsFor(money, base);
  const now = dollarsFor(money, rate);
  const buys = changeRate(now, before);
  const dollars = (value: number) => `${Number.isInteger(value) ? "" : "약 "}${fixed(value)}달러`;
  return {
    scene: rowsOf(0, 125, [
      { label: "1달러를 사는 데 드는 원화", value: `${won(rate)} (${signedPct(price)})`, segs: [seg(0, 100 + price, toneOf(price))], mark: { at: 100, label: `환율 ${fixed(base)}원일 때` } },
      { label: `${man(money / 10000)}으로 살 수 있는 달러`, value: `${dollars(now)} (${signedPct(buys)})`, strong: true, segs: [seg(0, 100 + buys, toneOf(buys))], mark: { at: 100, label: dollars(before) } },
    ]),
    sentence: rate === base
      ? `환율이 ${won(base)} 그대로면 ${man(money / 10000)}으로 ${dollars(before)}를 살 수 있어요. 밀대를 움직여 환율을 바꿔 보세요.`
      : `환율이 ${won(base)}에서 ${won(rate)}으로 ${rate > base ? "오르면" : "내리면"} 달러 값이 ${pct(Math.abs(price))} ${rate > base ? "오른" : "내린"} 거예요. ${man(money / 10000)}으로 살 수 있는 달러는 ${dollars(before)}에서 ${dollars(now)}로 ${pct(Math.abs(buys))} ${rate > base ? "줄어요" : "늘어요"}. 원화 가치가 그만큼 ${rate > base ? "내린" : "오른"} 거예요.`,
    table: { head: ["원달러 환율", "달러 값의 변화", `${man(money / 10000)}으로 사는 달러`], rows: [1200, 1300, 1400, 1430, 1500].map(value => [won(value), signedPct(changeRate(value, base)), dollars(dollarsFor(money, value))]) },
  };
};

/** 해외 자산의 원화 수익률(%): 자산 값과 환율의 변화가 겹친다. */
export const wonReturn = (asset: number, fxMove: number) => ((1 + asset / 100) * (1 + fxMove / 100) - 1) * 100;

/** 환노출과 환헤지: 해외 주식이 오른 해에도 환율에 따라 원화 수익률이 달라지고, 환헤지는 환율 몫을 막아 둔다. */
export const exposure: Model = vals => {
  const asset = num(vals, "asset", 8);
  const move = num(vals, "move", 5);
  const open = wonReturn(asset, move);
  return {
    scene: rowsOf(-20, 20, [
      bar("해외 주식(달러로 본 수익률)", asset, toneOf(asset), signedPct(asset)),
      bar("환율의 변화", move, toneOf(move), signedPct(move)),
      bar("환노출: 원화로 본 수익률", open, toneOf(open), signedPct(open), { strong: true }),
      bar("환헤지: 원화로 본 수익률", asset, toneOf(asset), `약 ${signedPct(asset)}`),
    ], { ticks: [-20, -10, 0, 10, 20].map(at => ({ at, label: signedPct(at, 0) })) }),
    sentence: move === 0
      ? `환율이 그대로면 환노출이든 환헤지든 원화 수익률은 ${pct(asset)}예요. 차이는 환율이 움직일 때 생겨요.`
      : move > 0
        ? `해외 주식이 ${pct(asset)} 오른 해에 환율도 ${pct(move)} 오르면 원화로 본 수익률은 ${pct(open)}예요. 환율 몫을 막아 둔 환헤지라면 ${pct(asset)}에 가까워요.`
        : open >= 0
          ? `해외 주식이 ${pct(asset)} 올라도 환율이 ${pct(-move)} 내리면 원화로 본 수익률은 ${pct(open)}로 줄어요. 환헤지라면 ${pct(asset)}에 가까워요.`
          : `해외 주식이 ${pct(asset)} 올랐는데 환율이 ${pct(-move)} 내리면 원화로는 ${pct(-open)}를 잃어요. 환헤지라면 환율이 어느 쪽으로 가든 ${pct(asset)}에 가까워요.`,
    table: { head: ["환율의 변화", "환노출", "환헤지"], rows: [-10, -5, 0, 5, 10].map(value => [signedPct(value, 0), signedPct(wonReturn(asset, value)), `약 ${signedPct(asset)}`]) },
  };
};

/** 시가총액으로 만든 지수의 움직임(%): 큰 종목의 몫만큼 큰 종목을 따라간다. */
export const indexMove = (bigShare: number, big: number, rest: number) => bigShare * big + (1 - bigShare) * rest;

/** 큰 종목 하나가 지수를 움직인다: 시가총액 600조 원인 종목 하나와 10조 원인 종목 40개로 된 시장. 돈은 조 원 */
export const index: Model = vals => {
  const big = num(vals, "big", 5);
  const rest = num(vals, "rest", -2);
  const bigCap = 600;
  const restCap = 400;
  const move = indexMove(bigCap / (bigCap + restCap), big, rest);
  const total = bigCap * (1 + big / 100) + restCap * (1 + rest / 100);
  const said = (value: number) => (value === 0 ? "그대로이고" : `${pct(Math.abs(value))} ${value > 0 ? "오르고" : "내리고"}`);
  return {
    scene: rowsOf(-10, 10, [
      bar(`큰 종목 하나(시가총액 ${fixed(bigCap)}조 원)`, big, toneOf(big), signedPct(big)),
      bar(`나머지 40종목(모두 ${fixed(restCap)}조 원)`, rest, toneOf(rest), signedPct(rest)),
      bar("시가총액으로 만든 지수", move, toneOf(move), signedPct(move), { strong: true }),
    ], { ticks: [-10, -5, 0, 5, 10].map(at => ({ at, label: signedPct(at, 0) })) }),
    sentence: move > 0
      ? `큰 종목 하나가 ${said(big)} 나머지 40종목이 모두 ${pct(-rest)} 내리면 시가총액은 ${fixed(bigCap + restCap)}조 원에서 ${fixed(total)}조 원이 돼요. 지수는 ${pct(move)} 올랐지만 41개 종목 가운데 40개가 내렸어요.`
      : big > 0
        ? `큰 종목 하나가 ${said(big)} 나머지 40종목이 ${pct(-rest)} 내리면 지수는 ${pct(-move)} 내려요. 큰 종목이 조금만 더 오르면 40종목이 내려도 지수는 올라요.`
        : big === 0
          ? `큰 종목 하나가 그대로면 나머지 40종목이 모두 ${pct(-rest)} 내려도 지수는 ${pct(-move)}만 내려요. 40종목을 모두 합쳐도 시가총액의 40%라서 그래요.`
          : `큰 종목 하나가 ${said(big)} 나머지 40종목이 ${pct(-rest)} 내리면 지수는 ${pct(-move)} 내려요. 시가총액의 60%인 큰 종목이 지수를 가장 크게 움직여요.`,
    table: { head: ["큰 종목 하나", "나머지 40종목", "지수"], rows: [-5, 0, 2, 5, 10].map(value => [signedPct(value, 0), signedPct(rest, 0), signedPct(indexMove(0.6, value, rest))]) },
  };
};
