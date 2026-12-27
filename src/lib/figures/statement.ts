import { bar, fall, rowsOf, seg } from "./build.ts";
import { axisOf, eok, num, pct, range, str } from "./format.ts";
import type { Model, Pt, Row } from "./types.ts";

/** 번 돈에서 이자와 세금을 치르고 남는 주주 몫. 세금은 이자를 뺀 뒤 남은 돈의 rate% */
export function ownersShare(earned: number, interest: number, taxRate: number): { tax: number; left: number } {
  const beforeTax = earned - interest;
  const tax = beforeTax > 0 ? (beforeTax * taxRate) / 100 : 0;
  return { tax, left: beforeTax - tax };
}

const OWNER_YEARS: Record<string, { name: string; earned: number }> = { good: { name: "좋은 해", earned: 100 }, bad: { name: "나쁜 해", earned: 30 } };

/** 남는 몫: 번 돈에서 이자와 세금을 먼저 치르고 남는 것이 주주 몫이라, 번 돈이 줄면 주주 몫은 더 크게 준다. 돈은 억 원 */
export const owners: Model = vals => {
  const key = str(vals, "year", "good");
  const year = OWNER_YEARS[key] ?? OWNER_YEARS.good;
  const interest = num(vals, "interest", 20);
  const taxRate = num(vals, "tax", 25);
  const { tax, left } = ownersShare(year.earned, interest, taxRate);
  const good = ownersShare(OWNER_YEARS.good.earned, interest, taxRate).left;
  const { rows } = fall([
    { label: "사업으로 번 돈", delta: year.earned },
    { label: "빌린 돈의 이자", delta: -interest },
    { label: "세금", delta: -tax },
    { label: "주주에게 남는 몫", total: true },
  ], eok);
  return {
    scene: rowsOf(0, OWNER_YEARS.good.earned, rows),
    sentence: key === "bad"
      ? `번 돈이 ${eok(OWNER_YEARS.good.earned)}에서 ${eok(year.earned)}으로 ${pct((1 - year.earned / OWNER_YEARS.good.earned) * 100, 0)} 줄었는데, 이자 ${eok(interest)}은 그대로라서 주주 몫은 ${eok(good)}에서 ${eok(left)}으로 ${pct((1 - left / good) * 100, 0)} 줄어요.`
      : `번 돈 ${eok(year.earned)}에서 이자 ${eok(interest)}과 세금 ${eok(tax)}을 먼저 치르고 남은 ${eok(left)}이 주주 몫이에요. 주주는 맨 마지막에 남는 것을 받아요.`,
    table: { head: ["해", "사업으로 번 돈", "이자", "세금", "주주에게 남는 몫"], rows: Object.values(OWNER_YEARS).map(each => { const one = ownersShare(each.earned, interest, taxRate); return [each.name, eok(each.earned), eok(interest), eok(one.tax), eok(one.left)]; }) },
  };
};

/** 회사 가치를 채권자와 주주가 나눠 받는 순서: 채권자가 빌려준 만큼 먼저, 주주가 나머지 */
export function claimsOf(value: number, debt: number): { lender: number; owner: number } {
  return { lender: Math.min(value, debt), owner: Math.max(0, value - debt) };
}

/** 두 권리: 채권자는 약속한 만큼만 먼저 받고, 주주는 남는 것을 다 받는다. 돈은 억 원 */
export const claims: Model = vals => {
  const debt = num(vals, "debt", 100);
  const value = num(vals, "value", 150);
  const max = debt * 3;
  const now = claimsOf(value, debt);
  const xs = range(0, max, 10);
  return {
    scene: {
      kind: "plot",
      x: axisOf(0, max, [0, 100, 200, 300], eok, "회사 가치"),
      y: axisOf(0, 200, [0, 50, 100, 150, 200], each => (each === 0 ? "0" : `${each}억`), "받는 돈"),
      lines: [
        { name: "채권자", tone: "b", dash: true, pts: xs.map((x): Pt => [x, claimsOf(x, debt).lender]) },
        { name: "주주", tone: "a", pts: xs.map((x): Pt => [x, claimsOf(x, debt).owner]) },
      ],
      refs: [{ x: debt, label: `빚 ${eok(debt)}` }],
      dots: [
        { at: [value, now.lender], tone: "b", label: `채권자 ${eok(now.lender)}`, side: now.lender >= now.owner ? "up" : "down" },
        { at: [value, now.owner], tone: "a", label: `주주 ${eok(now.owner)}`, side: now.lender >= now.owner ? "down" : "up" },
      ],
    },
    sentence: value === 0
      ? `회사 가치가 0이 되면 채권자도 주주도 아무것도 받지 못해요.`
      : value < debt
      ? `회사 가치가 ${eok(value)}이면 채권자도 빌려준 ${eok(debt)} 가운데 ${eok(now.lender)}만 받고, 주주는 아무것도 받지 못해요.`
      : `회사 가치가 ${eok(value)}이면 채권자는 빌려준 ${eok(debt)}을 먼저 받고, 주주는 남은 ${eok(now.owner)}을 받아요. 회사가 더 커져도 채권자가 받는 돈은 늘지 않아요.`,
    table: { head: ["회사 가치", "채권자가 받는 돈", "주주가 받는 돈"], rows: [50, 100, 150, 200, 300].map(each => [eok(each), eok(claimsOf(each, debt).lender), eok(claimsOf(each, debt).owner)]) },
  };
};

/** 재무제표 과정의 본문에 나오는 두 회사. 돈은 억 원 */
export const FIRMS: Record<string, { name: string; current: number; fixed: number; shortDebt: number; longDebt: number; equity: number }> = {
  ga: { name: "가 회사", current: 300, fixed: 600, shortDebt: 150, longDebt: 250, equity: 500 },
  na: { name: "나 회사", current: 240, fixed: 960, shortDebt: 300, longDebt: 600, equity: 300 },
};
const signedEok = (value: number) => `${value > 0 ? "+" : value < 0 ? "-" : ""}${eok(Math.abs(value))}`;

const SHEETS: Record<string, { name: string; asks: string; basis: string }> = {
  balance: { name: "재무상태표", asks: "무엇을 가졌고 얼마를 빚졌나", basis: "어느 한 날" },
  income: { name: "손익계산서", asks: "얼마를 팔아 얼마를 남겼나", basis: "한 기간" },
  cash: { name: "현금흐름표", asks: "현금이 어디서 들어와 어디로 나갔나", basis: "한 기간" },
};

/** 세 가지 표: 같은 회사를 재무상태표, 손익계산서, 현금흐름표가 저마다 다른 물음으로 보여 준다. */
export const three: Model = vals => {
  const picked = str(vals, "sheet", "balance");
  const firm = FIRMS.ga;
  const assets = firm.current + firm.fixed;
  const debt = firm.shortDebt + firm.longDebt;
  const table = { head: ["표", "답하는 물음", "기준"], rows: Object.values(SHEETS).map(sheet => [sheet.name, sheet.asks, sheet.basis]) };
  if (picked === "income") {
    return {
      scene: rowsOf(0, 1000, [bar("매출액", 1000, "quiet", eok(1000)), bar("영업이익", 100, "a", eok(100)), bar("당기순이익", 60, "a", eok(60), { strong: true })]),
      sentence: `손익계산서는 한 기간에 얼마를 팔아 얼마를 남겼는지 보여 줘요. 가 회사는 매출 ${eok(1000)}에서 영업이익 ${eok(100)}, 당기순이익 ${eok(60)}을 남겼어요.`,
      table,
    };
  }
  if (picked === "cash") {
    return {
      scene: rowsOf(-60, 80, [
        bar("영업활동", 70, "up", signedEok(70)),
        bar("투자활동", -50, "down", signedEok(-50)),
        bar("재무활동", -10, "down", signedEok(-10)),
        bar("한 해 동안 늘어난 현금", 10, "a", signedEok(10), { strong: true }),
      ]),
      sentence: `현금흐름표는 한 기간에 현금이 어디서 들어와 어디로 나갔는지 보여 줘요. 가 회사는 영업으로 ${eok(70)}이 들어오고 투자에 ${eok(50)}, 빚을 갚는 데 ${eok(10)}이 나가 현금이 ${eok(10)} 늘었어요.`,
      table,
    };
  }
  return {
    scene: rowsOf(0, 1000, [
      { label: "자산(가진 것)", value: eok(assets), segs: [seg(0, assets, "a")] },
      { label: "부채와 자본(마련한 돈)", value: eok(debt + firm.equity), strong: true, segs: [seg(0, debt, "b", `부채 ${eok(debt)}`), seg(debt, debt + firm.equity, "c", `자본 ${eok(firm.equity)}`)] },
    ]),
    sentence: `재무상태표는 어느 한 날 무엇을 가졌고 얼마를 빚졌는지 보여 줘요. 가 회사의 자산 ${eok(assets)}은 부채 ${eok(debt)}과 자본 ${eok(firm.equity)}으로 마련한 거예요.`,
    table,
  };
};

/** 재무상태표의 두 쪽: 가진 자산과 그것을 마련한 돈(부채와 자본)은 늘 길이가 같다. */
export const balance: Model = vals => {
  const key = str(vals, "firm", "ga");
  const firm = FIRMS[key] ?? FIRMS.ga;
  const assets = firm.current + firm.fixed;
  const debt = firm.shortDebt + firm.longDebt;
  return {
    scene: rowsOf(0, 1200, [
      { label: "자산", value: eok(assets), segs: [seg(0, firm.current, "a", `유동자산 ${eok(firm.current)}`, true), seg(firm.current, assets, "a", `비유동자산 ${eok(firm.fixed)}`)] },
      { label: "부채와 자본", value: eok(debt + firm.equity), strong: true, segs: [seg(0, firm.shortDebt, "b", `유동부채 ${eok(firm.shortDebt)}`, true), seg(firm.shortDebt, debt, "b", `비유동부채 ${eok(firm.longDebt)}`), seg(debt, debt + firm.equity, "c", `자본 ${eok(firm.equity)}`)] },
    ], { ticks: [0, 300, 600, 900, 1200].map(at => ({ at, label: at === 0 ? "0" : `${at}억` })) }),
    sentence: key === "na"
      ? `나 회사는 자산 ${eok(assets)} 가운데 ${eok(debt)}이 빚이에요. 자산은 가 회사보다 많지만 주주의 몫인 자본은 ${eok(firm.equity)}으로 더 적어요.`
      : `가 회사의 자산 ${eok(assets)}은 빚 ${eok(debt)}과 주주의 몫 ${eok(firm.equity)}으로 마련한 거예요. 자산은 늘 부채와 자본의 합과 같아서 두 줄의 길이가 같아요.`,
    table: { head: ["회사", "유동자산", "비유동자산", "유동부채", "비유동부채", "자본"], rows: Object.values(FIRMS).map(each => [each.name, eok(each.current), eok(each.fixed), eok(each.shortDebt), eok(each.longDebt), eok(each.equity)]) },
  };
};

/** 나눈 값을 퍼센트로 */
export const ratioOf = (top: number, bottom: number) => (top / bottom) * 100;

/** 부채비율과 유동비율: 둘 다 재무상태표의 숫자를 나눈 값이다. 100% 선을 넘는지가 읽는 자리다. */
export const debt: Model = vals => {
  const key = str(vals, "firm", "ga");
  const firm = FIRMS[key] ?? FIRMS.ga;
  const owed = firm.shortDebt + firm.longDebt;
  const debtRatio = ratioOf(owed, firm.equity);
  const currentRatio = ratioOf(firm.current, firm.shortDebt);
  const gap = firm.shortDebt - firm.current;
  return {
    scene: rowsOf(0, 320, [
      { label: "부채비율(부채를 자본으로 나눈 값)", value: pct(debtRatio, 0), segs: [seg(0, debtRatio, "b")], mark: { at: 100, label: "100%" } },
      { label: "유동비율(유동자산을 유동부채로 나눈 값)", value: pct(currentRatio, 0), segs: [seg(0, currentRatio, "a")], mark: { at: 100, label: "100%" } },
    ], { ticks: [0, 100, 200, 300].map(at => ({ at, label: pct(at, 0) })) }),
    sentence: `${firm.name}는 부채 ${eok(owed)}이 자본 ${eok(firm.equity)}의 ${pct(debtRatio, 0)}예요. 1년 안에 현금이 될 자산 ${eok(firm.current)}은 1년 안에 갚을 빚 ${eok(firm.shortDebt)}의 ${pct(currentRatio, 0)}예요.${gap > 0 ? ` 1년 안에 갚을 빚이 그 기간에 현금이 될 자산보다 ${eok(gap)} 많아요.` : ""}`,
    table: { head: ["회사", "부채", "자본", "부채비율", "유동자산", "유동부채", "유동비율"], rows: Object.values(FIRMS).map(each => [each.name, eok(each.shortDebt + each.longDebt), eok(each.equity), pct(ratioOf(each.shortDebt + each.longDebt, each.equity), 0), eok(each.current), eok(each.shortDebt), pct(ratioOf(each.current, each.shortDebt), 0)]) },
  };
};

const INCOME_SHOWN = [1, 3, 5, 8];
const INCOME_TEXT = [
  `매출액 ${eok(1000)}에서 시작해요. 다음을 눌러 비용을 차례로 빼 보세요.`,
  `매출액 ${eok(1000)}에서 매출원가 ${eok(700)}을 빼면 매출총이익은 ${eok(300)}이에요.`,
  `매출총이익 ${eok(300)}에서 판매비와관리비 ${eok(200)}을 빼면 영업이익은 ${eok(100)}이에요. 본업으로 남긴 돈이에요.`,
  `영업이익 ${eok(100)}에서 이자비용 ${eok(20)}과 법인세 ${eok(20)}을 빼면 당기순이익은 ${eok(60)}이에요. 매출 ${eok(1000)} 가운데 ${eok(60)}이 남았어요.`,
];

/** 매출에서 순이익까지: 매출액에서 비용을 한 단계씩 빼 내려간다. */
export const income: Model = vals => {
  const at = Math.min(INCOME_SHOWN.length - 1, Math.max(0, Math.round(num(vals, "step", 0))));
  const { rows } = fall([
    { label: "매출액", delta: 1000 },
    { label: "매출원가", delta: -700 },
    { label: "매출총이익", total: true },
    { label: "판매비와관리비", delta: -200 },
    { label: "영업이익", total: true },
    { label: "이자비용", delta: -20 },
    { label: "법인세", delta: -20 },
    { label: "당기순이익", total: true },
  ], eok, INCOME_SHOWN[at]);
  return {
    scene: rowsOf(0, 1000, rows),
    sentence: INCOME_TEXT[at],
    table: { head: ["항목", "금액"], rows: [["매출액", eok(1000)], ["매출원가", `-${eok(700)}`], ["매출총이익", eok(300)], ["판매비와관리비", `-${eok(200)}`], ["영업이익", eok(100)], ["이자비용", `-${eok(20)}`], ["법인세", `-${eok(20)}`], ["당기순이익", eok(60)]] },
  };
};

/** 영업활동 현금흐름: 순이익에 현금이 나가지 않은 비용을 더하고, 아직 받지 못한 외상값이 늘어난 만큼을 뺀다. */
export const operatingCash = (profit: number, depreciation: number, owed: number) => profit + depreciation - owed;

/** 이익과 현금: 순이익에서 출발해 현금이 실제로 얼마나 늘었는지까지 내려간다. 외상값이 늘면 이익이 나도 현금은 준다. */
export const cash: Model = vals => {
  const profit = num(vals, "profit", 60);
  const depreciation = num(vals, "depreciation", 30);
  const owed = num(vals, "owed", 20);
  const invest = num(vals, "invest", 50);
  const repay = num(vals, "repay", 10);
  const operating = operatingCash(profit, depreciation, owed);
  const { rows, end } = fall([
    { label: "당기순이익", delta: profit },
    { label: "현금이 나가지 않은 감가상각비", delta: depreciation },
    ...(owed > 0 ? [{ label: "아직 받지 못한 외상값이 늘어난 만큼", delta: -owed }] : []),
    { label: "영업활동 현금흐름", total: true, tone: operating < 0 ? "down" : "a" },
    { label: "설비를 산 돈(투자활동)", delta: -invest },
    { label: "차입금을 갚은 돈(재무활동)", delta: -repay },
    { label: "한 해 동안 달라진 현금", total: true, tone: operating - invest - repay < 0 ? "down" : "a" },
  ], eok);
  const fixedRows = rows.map((row, index): Row => (index === rows.length - 1 || row.label === "영업활동 현금흐름" ? { ...row, value: signedEok(row.label === "영업활동 현금흐름" ? operating : end) } : row));
  return {
    scene: rowsOf(-80, 100, fixedRows, { ticks: [-50, 0, 50, 100].map(at => ({ at, label: at === 0 ? "0" : `${at > 0 ? "+" : ""}${at}억` })) }),
    sentence: operating < 0
      ? `순이익은 ${eok(profit)}인데 아직 받지 못한 외상값이 ${eok(owed)} 늘면 영업활동 현금흐름은 ${signedEok(operating)}이에요. 이익이 나도 현금은 줄 수 있어요.`
      : `순이익은 ${eok(profit)}인데 영업활동으로 들어온 현금은 ${eok(operating)}이에요. 감가상각비 ${eok(depreciation)}을 더하고${owed > 0 ? ` 외상값 ${eok(owed)}을 뺐어요` : " 외상값은 늘지 않았어요"}. 설비에 ${eok(invest)}, 빚을 갚는 데 ${eok(repay)}을 써서 현금은 한 해 동안 ${end === 0 ? "그대로예요" : `${eok(Math.abs(end))} ${end > 0 ? "늘었어요" : "줄었어요"}`}.`,
    table: { head: ["외상값이 늘어난 금액", "영업활동 현금흐름", "한 해 동안 달라진 현금"], rows: [0, 20, 50, 100].map(value => [eok(value), signedEok(operatingCash(profit, depreciation, value)), signedEok(operatingCash(profit, depreciation, value) - invest - repay)]) },
  };
};

/** 연결 순이익 가운데 지배기업 소유주 몫: 종속회사 순이익에서는 가진 지분만큼만 내 몫이다. */
export const ownersProfit = (parent: number, child: number, stake: number) => parent + (child * stake) / 100;

/** 연결재무제표: 종속회사의 순이익을 모두 합치고, 다른 주주의 몫(비지배지분)을 따로 나눠 적는다. */
export const consolidated: Model = vals => {
  const parent = num(vals, "parent", 100);
  const child = num(vals, "child", 50);
  const stake = num(vals, "stake", 60);
  const mine = ownersProfit(parent, child, stake);
  const others = parent + child - mine;
  return {
    scene: rowsOf(0, parent + child, [
      bar("지배회사가 혼자 번 순이익", parent, "quiet", eok(parent)),
      bar(`종속회사가 번 순이익(지분 ${pct(stake, 0)})`, child, "quiet", eok(child)),
      { label: "연결 당기순이익", value: eok(parent + child), strong: true, segs: [seg(0, mine, "a", `지배기업 소유주 몫 ${eok(mine)}`), ...(others > 0 ? [seg(mine, parent + child, "b", `비지배지분 ${eok(others)}`, true)] : [])] },
    ]),
    sentence: others > 0
      ? `지분 ${pct(stake, 0)}인 종속회사의 순이익 ${eok(child)}을 모두 합쳐 연결 순이익은 ${eok(parent + child)}이에요. 그 가운데 종속회사의 다른 주주 몫 ${eok(others)}을 뺀 ${eok(mine)}이 지배기업 소유주 몫이고, 주당순이익은 이 금액으로 계산해요.`
      : `지분이 100%면 다른 주주가 없어서 연결 순이익 ${eok(parent + child)}이 모두 지배기업 소유주 몫이에요.`,
    table: { head: ["종속회사 지분", "연결 당기순이익", "지배기업 소유주 몫", "비지배지분"], rows: [60, 70, 80, 100].map(value => [pct(value, 0), eok(parent + child), eok(ownersProfit(parent, child, value)), eok(parent + child - ownersProfit(parent, child, value))]) },
  };
};

const MARGINS: Record<string, number[]> = { ga: [6, 7, 8, 9, 10], na: [14, 13, 12, 11, 10] };

/** 영업이익률의 흐름: 지금 숫자가 같아도 지나온 길이 반대일 수 있다. */
export const trend: Model = vals => {
  const year = Math.min(5, Math.max(1, Math.round(num(vals, "year", 5))));
  const ga = MARGINS.ga[year - 1];
  const na = MARGINS.na[year - 1];
  return {
    scene: {
      kind: "plot",
      x: axisOf(1, 5, [1, 2, 3, 4, 5], value => `${value}년 차`),
      y: axisOf(0, 16, [0, 4, 8, 12, 16], value => pct(value, 0), "영업이익률"),
      lines: [
        { name: "가 회사", tone: "a", pts: MARGINS.ga.map((value, index): Pt => [index + 1, value]) },
        { name: "나 회사", tone: "b", dash: true, pts: MARGINS.na.map((value, index): Pt => [index + 1, value]) },
      ],
      dots: ga === na
        ? [{ at: [year, ga], tone: "ink", label: `둘 다 ${pct(ga, 0)}`, side: "up" }]
        : [{ at: [year, ga], tone: "a", label: `가 ${pct(ga, 0)}`, side: "down" }, { at: [year, na], tone: "b", label: `나 ${pct(na, 0)}`, side: "up" }],
    },
    sentence: ga === na
      ? `${year}년 차 영업이익률은 두 회사 모두 ${pct(ga, 0)}예요. 하지만 가 회사는 ${pct(MARGINS.ga[0], 0)}에서 올라왔고 나 회사는 ${pct(MARGINS.na[0], 0)}에서 내려왔어요. 한 해의 숫자보다 흐름을 함께 봐요.`
      : `${year}년 차 영업이익률은 가 회사 ${pct(ga, 0)}, 나 회사 ${pct(na, 0)}예요. 매출 100원에서 본업으로 가 회사는 ${ga}원, 나 회사는 ${na}원을 남겼어요.`,
    table: { head: ["해", "가 회사", "나 회사"], rows: MARGINS.ga.map((value, index) => [`${index + 1}년 차`, pct(value, 0), pct(MARGINS.na[index], 0)]) },
  };
};
