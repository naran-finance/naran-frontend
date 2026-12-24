import { bar, fall, rowsOf, seg } from "./build.ts";
import { man, num, pct, str, won, wonMan } from "./format.ts";
import type { Model, Row } from "./types.ts";

/** 이자와 배당에서 먼저 떼는 세금(2026년 12월 기준): 소득세 14%와 그 10%인 지방소득세 1.4% */
export const WITHHOLD = { income: 14, local: 1.4 };
export function withheld(amount: number): { income: number; local: number; net: number } {
  const income = (amount * WITHHOLD.income) / 100;
  const local = (amount * WITHHOLD.local) / 100;
  return { income, local, net: amount - income - local };
}

/** 세금 폭포: 받은 이자와 배당에서 소득세와 지방소득세가 차례로 떼이고 남은 것이 통장에 들어온다. amount는 만 원 */
export const withhold: Model = vals => {
  const amount = num(vals, "amount", 100);
  const { income, local, net } = withheld(amount * 10000);
  const total = amount * 10000;
  return {
    scene: {
      kind: "rows",
      min: 0,
      max: total,
      rows: [
        { label: "받기로 한 돈", value: won(total), segs: [{ from: 0, to: total, tone: "quiet" }] },
        { label: `소득세 ${pct(WITHHOLD.income, 0)}`, value: `-${won(income)}`, segs: [{ from: total - income, to: total, tone: "down" }] },
        { label: `지방소득세 ${pct(WITHHOLD.local)}`, value: `-${won(local)}`, segs: [{ from: net, to: total - income, tone: "down" }] },
        { label: "통장에 들어온 돈", value: won(net), strong: true, segs: [{ from: 0, to: net, tone: "a" }] },
      ],
    },
    sentence: `${man(amount)}을 받으면 ${won(income + local)}을 먼저 떼고 ${won(net)}이 들어와요.`,
    table: {
      head: ["받기로 한 돈", "소득세 14%", "지방소득세 1.4%", "통장에 들어온 돈"],
      rows: [10, 100, 500, 1000].map(value => { const cut = withheld(value * 10000); return [man(value), won(cut.income), won(cut.local), won(cut.net)]; }),
    },
  };
};

/** 세금을 뗀 뒤의 수익률(%) */
export const afterTaxRate = (rate: number) => (rate * (100 - WITHHOLD.income - WITHHOLD.local)) / 100;

/** 세후 이자: 예금 이자에서 15.4%를 떼고 남는 것이 손에 쥐는 돈이다. principal은 만 원 */
export const afterTax: Model = vals => {
  const principal = num(vals, "principal", 3000);
  const rate = num(vals, "rate", 3.2);
  const interest = principal * 10000 * (rate / 100);
  const cut = withheld(interest);
  const { rows } = fall([
    { label: `한 해 이자(금리 ${pct(rate)})`, delta: interest },
    { label: "세금 15.4%", delta: -(cut.income + cut.local) },
    { label: "손에 쥐는 이자", total: true },
  ], wonMan);
  return {
    scene: rowsOf(0, principal * 10000 * 0.06, rows, { big: { label: "세금을 뗀 뒤의 수익률", value: pct(afterTaxRate(rate), 2) } }),
    sentence: `${man(principal)}을 금리 ${pct(rate)}에 한 해 맡기면 이자는 ${wonMan(interest)}이지만, 세금 ${wonMan(cut.income + cut.local)}을 떼고 ${wonMan(cut.net)}을 받아요. 세금을 뗀 뒤의 수익률은 ${pct(afterTaxRate(rate), 2)}예요.`,
    table: { head: ["금리", "한 해 이자", "세금", "손에 쥐는 이자", "세금을 뗀 뒤의 수익률"], rows: [2, 3.2, 4, 5].map(value => { const each = principal * 100 * value; const one = withheld(each); return [pct(value), won(each), won(one.income + one.local), won(one.net), pct(afterTaxRate(value), 2)]; }) },
  };
};

// 아래 세율과 한도는 모두 2026년 12월 기준이다. 돈은 따로 적지 않으면 만 원이다.

/** 매매차익의 양도소득세: 이익과 손실을 합치고 기본공제를 뺀 과세표준에 세율을 곱하고, 그 10%인 지방소득세를 더한다. */
export function gainsTax(gain: number, loss: number, deduction = 250, rate = 20): { net: number; base: number; income: number; local: number; total: number } {
  const net = gain - loss;
  const base = Math.max(0, net - deduction);
  const income = (base * rate) / 100;
  return { net, base, income, local: income / 10, total: income * 1.1 };
}

const EARNED = [
  { key: "interest", name: "예금과 채권의 이자", how: "받을 때 먼저 떼요" },
  { key: "dividend", name: "주식 배당과 펀드 분배금", how: "받을 때 먼저 떼요" },
  { key: "domestic", name: "국내 주식 매매차익(일반 투자자)", how: "양도소득세가 없어요" },
  { key: "overseas", name: "해외 주식 매매차익", how: "다음 해 5월에 직접 신고해요" },
];
/** 번 돈의 종류에 따라 붙는 세금(만 원). 국내 주식은 대주주가 아닌 투자자가 증권시장에서 판 경우다. */
export function taxOnEarned(kind: string, amount: number): number {
  if (kind === "interest" || kind === "dividend") return (amount * (WITHHOLD.income + WITHHOLD.local)) / 100;
  if (kind === "overseas") return gainsTax(amount, 0).total;
  return 0;
}

/** 번 돈마다 다른 세금: 같은 금액을 벌어도 이자와 배당, 국내 주식, 해외 주식의 세금이 다르다. */
export const kinds: Model = vals => {
  const amount = num(vals, "amount", 500);
  const each = (kind: string) => taxOnEarned(kind, amount);
  return {
    scene: rowsOf(0, 200, EARNED.map((one): Row => {
      const tax = each(one.key);
      return { label: one.name, value: tax > 0 ? wonMan(tax * 10000) : "0원", segs: tax > 0 ? [seg(0, tax, "b")] : [] };
    }), { ticks: [0, 50, 100, 150, 200].map(at => ({ at, label: at === 0 ? "0" : `${at}만 원` })) }),
    sentence: `똑같이 ${man(amount)}을 벌어도 이자와 배당은 15.4%인 ${wonMan(each("interest") * 10000)}을 받을 때 먼저 떼요. 해외 주식 매매차익은 ${amount > 250 ? `250만 원을 뺀 나머지의 22%인 ${wonMan(each("overseas") * 10000)}을 다음 해 5월에 직접 신고해요` : "250만 원까지는 세금이 없어요"}. 일반 투자자가 증권시장에서 판 국내 주식의 매매차익에는 양도소득세가 없어요.`,
    table: { head: ["번 돈", "세금", "내는 방식"], rows: EARNED.map(one => [one.name, each(one.key) > 0 ? wonMan(each(one.key) * 10000) : "0원", one.how]) },
  };
};

const ACCOUNTS: Record<string, { name: string; cap: number | null; capText: string; text: string }> = {
  broker: { name: "위탁계좌", cap: null, capText: "한도 없음", text: "위탁계좌는 주식과 ETF를 사고파는 계좌예요. 넣는 한도가 없고 언제든 꺼낼 수 있어요. 세금은 상품마다 그대로 붙어요." },
  cma: { name: "CMA", cap: null, capText: "한도 없음", text: "CMA는 남는 돈을 짧게 굴리는 계좌예요. 한도 없이 넣고 자유롭게 꺼내요. 세금은 상품마다 그대로 붙어요." },
  isa: { name: "ISA", cap: 2000, capText: "한 해 2,000만 원", text: "ISA는 여러 상품을 한데 담아 손익을 합쳐 세금을 계산해요. 한 해 2,000만 원, 모두 1억 원까지 넣을 수 있고 의무 기간 3년을 채워야 해요." },
  pension: { name: "연금계좌", cap: 1800, capText: "한 해 1,800만 원", text: "연금계좌는 노후 자금을 모으는 계좌예요. 한 해 1,800만 원까지 넣을 수 있고, 세금을 받을 때로 미루는 대신 55세 이후에 연금으로 받아야 해요." },
};

/** 계좌마다 다른 그릇: 세금 혜택이 있는 계좌일수록 한 해에 넣을 수 있는 돈과 꺼내는 조건이 정해져 있다. */
export const limits: Model = vals => {
  const picked = str(vals, "account", "isa");
  return {
    scene: rowsOf(0, 3000, Object.entries(ACCOUNTS).map(([key, account]): Row => ({
      label: account.name,
      value: account.capText,
      strong: key === picked,
      dim: key !== picked,
      segs: account.cap === null ? [seg(0, 3000, "quiet", undefined, true)] : [seg(0, account.cap, key === picked ? "c" : "quiet")],
    })), { ticks: [0, 1000, 2000, 3000].map(at => ({ at, label: at === 0 ? "0" : man(at) })) }),
    sentence: (ACCOUNTS[picked] ?? ACCOUNTS.isa).text,
    table: { head: ["계좌", "쓰임", "세금", "넣는 한도", "꺼내는 조건"], rows: [["위탁계좌", "주식과 ETF 매매", "상품마다 그대로", "없음", "자유"], ["CMA", "남는 돈을 단기로 굴림", "상품마다 그대로", "없음", "자유"], ["ISA", "여러 상품을 한데 담음", "손익을 합쳐 계산", "한 해 2,000만 원, 모두 1억 원", "의무 기간 3년"], ["연금계좌", "노후 자금 마련", "받을 때로 미룸", "한 해 1,800만 원", "55세 이후 연금으로"]] },
  };
};

/** 금융소득종합과세의 기준 금액(만 원) */
export const COMBINE_LINE = 2000;
/** 한 해 금융소득 가운데 다른 소득과 합쳐 다시 계산하는 금액 */
export const combined = (amount: number) => Math.max(0, amount - COMBINE_LINE);

/** 2,000만 원 선: 한 해의 이자와 배당이 이 선을 넘으면 넘는 부분만 다른 소득과 합쳐 누진세율로 다시 계산한다. */
export const threshold: Model = vals => {
  const amount = num(vals, "amount", 3000);
  const over = combined(amount);
  return {
    scene: rowsOf(0, 5000, [{
      label: "한 해의 이자와 배당",
      value: man(amount),
      strong: true,
      segs: [seg(0, Math.min(amount, COMBINE_LINE), "a", `먼저 뗀 것으로 끝나는 ${man(Math.min(amount, COMBINE_LINE))}`), ...(over > 0 ? [seg(COMBINE_LINE, amount, "b", `다른 소득과 합치는 ${man(over)}`)] : [])],
      mark: { at: COMBINE_LINE, label: `기준 ${man(COMBINE_LINE)}` },
    }], { ticks: [0, 1000, 2000, 3000, 4000, 5000].map(at => ({ at, label: at === 0 ? "0" : `${at / 1000}천만` })) }),
    sentence: over > 0
      ? `한 해 이자와 배당이 ${man(amount)}이면 ${man(COMBINE_LINE)}까지는 14%로 계산하고, 넘는 ${man(over)}은 근로소득 같은 다른 소득에 더해 그 사람의 세율 구간으로 다시 계산해요. 다음 해 5월에 신고해요.`
      : `한 해 이자와 배당이 ${man(amount)}이면 기준 ${man(COMBINE_LINE)}을 넘지 않아서 받을 때 15.4%를 뗀 것으로 끝나요. 따로 신고하지 않아요.`,
    table: { head: ["한 해의 금융소득", "다른 소득과 합치는 금액", "신고"], rows: [1000, 2000, 3000, 5000].map(value => [man(value), combined(value) > 0 ? man(combined(value)) : "없어요", combined(value) > 0 ? "다음 해 5월에 신고" : "따로 신고하지 않음"]) },
  };
};

/** 주식을 팔 때 판 금액에 붙는 세율(%, 2026년 1월 1일 이후 양도분) */
export const SELL_RATES: Record<string, { name: string; trade: number; rural: number }> = {
  kospi: { name: "유가증권시장(코스피)", trade: 0.05, rural: 0.15 },
  kosdaq: { name: "코스닥시장", trade: 0.2, rural: 0 },
  konex: { name: "코넥스시장", trade: 0.1, rural: 0 },
};
/** 판 금액(만 원)에 붙는 증권거래세와 농어촌특별세(원) */
export function sellTax(market: string, amount: number): { trade: number; rural: number; total: number } {
  const rates = SELL_RATES[market] ?? SELL_RATES.kospi;
  const trade = Math.round(amount * 100 * rates.trade);
  const rural = Math.round(amount * 100 * rates.rural);
  return { trade, rural, total: trade + rural };
}

/** 팔 때 떼이는 세금: 이익이 났든 손해를 봤든 판 금액에 붙는다. */
export const trade: Model = vals => {
  const key = str(vals, "market", "kospi");
  const rates = SELL_RATES[key] ?? SELL_RATES.kospi;
  const amount = num(vals, "amount", 1000);
  const tax = sellTax(key, amount);
  return {
    scene: rowsOf(0, 100000, [
      bar(`증권거래세 ${pct(rates.trade, 2)}`, tax.trade, "b", won(tax.trade)),
      bar(rates.rural > 0 ? `농어촌특별세 ${pct(rates.rural, 2)}` : "농어촌특별세 없음", tax.rural, "b", won(tax.rural)),
      bar("팔 때 떼이는 세금", tax.total, "ink", won(tax.total), { strong: true }),
    ], { ticks: [0, 25000, 50000, 75000, 100000].map(at => ({ at, label: at === 0 ? "0" : `${at / 10000}만 원` })) }),
    sentence: `${rates.name} 주식을 ${man(amount)}에 팔면 ${rates.rural > 0 ? `증권거래세 ${won(tax.trade)}과 농어촌특별세 ${won(tax.rural)}, 모두 ${won(tax.total)}이` : `증권거래세 ${won(tax.trade)}이`} 떼여요. 손해를 보고 팔아도 떼이는 금액은 같아요.`,
    table: { head: ["시장", "증권거래세", "농어촌특별세", "합계", `${man(amount)}에 팔 때`], rows: Object.entries(SELL_RATES).map(([market, one]) => [one.name, pct(one.trade, 2), one.rural > 0 ? pct(one.rural, 2) : "없음", pct(one.trade + one.rural, 2), won(sellTax(market, amount).total)]) },
  };
};

/** 국내 주식의 양도소득세: 대주주는 손익을 합치고 공제를 뺀 뒤 세금을 내지만, 일반 투자자의 장내 매매는 대상이 아니다. */
export const domestic: Model = vals => {
  const major = str(vals, "who", "major") !== "retail";
  const gain = num(vals, "gain", 5000);
  const loss = num(vals, "loss", 1000);
  const tax = gainsTax(gain, loss);
  const { rows } = fall([
    { label: "양도차익", delta: gain },
    { label: "양도차손", delta: -loss },
    { label: "기본공제", delta: -250 },
    { label: "과세표준", total: true },
  ], man, major ? 4 : 2);
  return {
    scene: rowsOf(0, gain, rows, { big: { label: major ? "대주주가 내는 양도소득세" : "일반 투자자가 내는 양도소득세", value: major ? man(tax.total) : "0원" } }),
    sentence: major
      ? `대주주라면 양도차익 ${man(gain)}에서 양도차손 ${man(loss)}과 기본공제 250만 원을 빼 과세표준이 ${man(tax.base)}이에요. 20%인 ${man(tax.income)}에 지방소득세 ${man(tax.local)}을 더해 ${man(tax.total)}을 내요.`
      : `대주주가 아닌 투자자가 증권시장에서 판 상장주식의 매매차익은 양도소득세 대상이 아니에요. 손익을 합쳐 ${man(tax.net)}을 벌어도 양도소득세는 0원이에요. 팔 때 붙는 증권거래세는 두 경우 모두 내요.`,
    table: { head: ["누가", "과세표준", "양도소득세"], rows: [["대주주", man(tax.base), man(tax.total)], ["대주주가 아닌 투자자(증권시장에서 판 경우)", "대상이 아니에요", "0원"]] },
  };
};

/** 해외 주식의 양도소득세: 한 해의 이익과 손실을 합치고 250만 원을 뺀 금액의 22%를 다음 해 5월에 직접 신고한다. */
export const overseas: Model = vals => {
  const gain = num(vals, "gain", 800);
  const loss = num(vals, "loss", 300);
  const tax = gainsTax(gain, loss);
  const used = Math.min(250, Math.max(0, tax.net));
  const { rows } = fall([
    { label: "이익을 본 종목", delta: gain },
    { label: "손실을 본 종목", delta: -loss },
    { label: "기본공제(250만 원까지)", delta: -used },
    { label: "과세표준", total: true },
  ], man);
  const shown = rows.map((row, index): Row => (index === rows.length - 1 ? { ...row, value: man(tax.base), segs: tax.base > 0 ? row.segs : [] } : index === 2 && used === 0 ? { ...row, value: "0원", segs: [] } : row));
  return {
    scene: rowsOf(-1000, 2000, shown, { big: { label: "다음 해 5월에 낼 세금(22%)", value: tax.total > 0 ? wonMan(tax.total * 10000) : "0원" }, ticks: [-1000, 0, 1000, 2000].map(at => ({ at, label: at === 0 ? "0" : `${at > 0 ? "" : "-"}${Math.abs(at) / 1000}천만` })) }),
    sentence: tax.base > 0
      ? `${loss > 0 ? `이익 ${man(gain)}과 손실 ${man(loss)}을 합친 ${man(tax.net)}` : `이익 ${man(gain)}`}에서 기본공제 250만 원을 빼면 과세표준은 ${man(tax.base)}이에요. 22%인 ${wonMan(tax.total * 10000)}을 다음 해 5월에 직접 신고하고 내요.`
      : tax.net > 0
        ? `${loss > 0 ? `이익 ${man(gain)}과 손실 ${man(loss)}을 합친 ${man(tax.net)}` : `이익 ${man(gain)}`}이 기본공제 250만 원보다 많지 않아서 낼 세금이 없어요.`
        : `한 해의 손익을 합치니 ${tax.net === 0 ? "남은 것이 없어서" : `${man(-tax.net)} 손실이라서`} 낼 세금이 없어요.`,
    table: { head: ["합친 손익", "과세표준", "세금(22%)"], rows: [200, 250, 500, 1000].map(value => { const one = gainsTax(value, 0); return [man(value), man(one.base), one.total > 0 ? wonMan(one.total * 10000) : "0원"]; }) },
  };
};

const ETFS = [
  { key: "home", name: "국내 상장 국내 주식형 ETF", how: "매매차익은 과세하지 않아요" },
  { key: "abroadIndex", name: "국내 상장 해외 지수, 채권형 ETF", how: "배당소득세 15.4%를 먼저 떼요" },
  { key: "listedAbroad", name: "해외 거래소 상장 ETF", how: "250만 원을 뺀 뒤 22%, 다음 해 5월 신고" },
];
/** ETF 종류에 따른 매매차익의 세금(만 원). taxable은 과세표준기준가격으로 계산한 이익 */
export function etfTax(kind: string, gain: number, taxable: number): number {
  if (kind === "abroadIndex") return (Math.max(0, Math.min(gain, taxable)) * (WITHHOLD.income + WITHHOLD.local)) / 100;
  if (kind === "listedAbroad") return gainsTax(gain, 0).total;
  return 0;
}

/** ETF마다 다른 세금: 같은 매매차익이어도 무엇을 담았고 어디에 상장됐는지에 따라 세금이 갈린다. */
export const etfKinds: Model = vals => {
  const gain = num(vals, "gain", 200);
  const taxable = gain * num(vals, "share", 0.9);
  const each = (kind: string) => etfTax(kind, gain, taxable);
  const text = (value: number) => (value > 0 ? wonMan(value * 10000) : "0원");
  return {
    scene: rowsOf(0, 200, ETFS.map((one): Row => ({ label: one.name, value: text(each(one.key)), segs: each(one.key) > 0 ? [seg(0, each(one.key), "b")] : [] })), { ticks: [0, 50, 100, 150, 200].map(at => ({ at, label: at === 0 ? "0" : `${at}만 원` })) }),
    sentence: gain === 0
      ? "매매차익이 없으면 어느 ETF도 매매차익에 붙는 세금이 없어요. 밀대를 움직여 보세요."
      : `매매차익이 ${man(gain)}일 때 국내 주식형 ETF는 세금이 없어요. 해외 지수를 따르는 국내 상장 ETF는 과세표준기준가격으로 계산한 이익 ${man(taxable)}과 견줘 적은 쪽의 15.4%인 ${text(each("abroadIndex"))}을 떼요. 해외 거래소에 상장된 ETF는 ${each("listedAbroad") > 0 ? `250만 원을 뺀 나머지의 22%인 ${text(each("listedAbroad"))}을 다음 해 5월에 신고해요` : "250만 원 공제 안이라 세금이 없어요"}.`,
    table: { head: ["ETF", "매매차익의 세금", "내는 방식"], rows: ETFS.map(one => [one.name, text(each(one.key)), one.how]) },
  };
};

/** ISA의 세금(만 원): 손익을 합친 순이익에서 비과세 한도를 넘는 부분에 9.9% */
export const isaTax = (profit: number, free = 200) => (Math.max(0, profit - free) * 9.9) / 100;

/** ISA: 한 계좌 안의 이익과 손실을 합친 뒤 한도까지는 비과세, 넘는 부분만 낮은 세율로 과세한다. */
export const isa: Model = vals => {
  const gain = num(vals, "gain", 600);
  const loss = num(vals, "loss", 250);
  const free = num(vals, "free", 200);
  const profit = gain - loss;
  const used = Math.min(free, Math.max(0, profit));
  const taxed = Math.max(0, profit - free);
  const tax = isaTax(profit, free);
  const { rows } = fall([
    { label: "가 상품에서 본 이익", delta: gain },
    ...(loss > 0 ? [{ label: "나 상품에서 본 손실", delta: -loss }] : []),
    { label: "손익을 합친 순이익", total: true },
    { label: `비과세(${man(free)}까지)`, delta: -used, tone: "a" as const },
    { label: "세금이 붙는 금액", total: true, tone: "b" as const },
  ], man);
  const shown = rows.map((row, index): Row => (index === rows.length - 2 && used === 0 ? { ...row, value: "0원", segs: [] } : index === rows.length - 1 && taxed === 0 ? { ...row, value: "0원", segs: [] } : row));
  return {
    scene: rowsOf(0, gain, shown, { big: { label: "ISA에서 내는 세금(9.9%)", value: tax > 0 ? wonMan(tax * 10000) : "0원" } }),
    sentence: taxed > 0
      ? `${loss > 0 ? `이익 ${man(gain)}과 손실 ${man(loss)}을 합친 순이익은 ${man(profit)}이에요.` : `손실이 없으면 이익 ${man(gain)}이 그대로 순이익이에요.`} 그 가운데 ${man(free)}은 비과세이고, 넘는 ${man(taxed)}에 9.9%가 붙어 세금은 ${wonMan(tax * 10000)}이에요. 3년이 되기 전에 해지하면 줄어든 세금을 되돌려 내야 해요.`
      : profit > 0
        ? `이익 ${man(gain)}과 손실 ${man(loss)}을 합친 순이익은 ${man(profit)}이에요. 비과세 한도 ${man(free)} 안이라서 세금이 없어요.`
        : `이익 ${man(gain)}과 손실 ${man(loss)}을 합치면 순이익이 남지 않아서 세금이 없어요.`,
    table: { head: ["손익을 합친 순이익", "비과세", "세금이 붙는 금액", "세금(9.9%)"], rows: [200, 350, 500, 600].map(value => [man(value), man(Math.min(free, value)), man(Math.max(0, value - free)), isaTax(value, free) > 0 ? wonMan(isaTax(value, free) * 10000) : "0원"]) },
  };
};

/** 연금계좌 세액공제: 연금저축은 600만 원까지, 퇴직연금계좌(IRP)를 합쳐 900만 원까지가 공제 대상이다. */
export const creditBase = (saving: number, irp: number) => Math.min(900, Math.min(saving, 600) + irp);
/** 줄어드는 세금(만 원): 공제 대상 납입액의 rate%와 그 10%인 지방소득세 */
export function creditOf(base: number, rate: number): { income: number; local: number; total: number } {
  const income = (base * rate) / 100;
  return { income, local: income / 10, total: income * 1.1 };
}

/** 세액공제: 낸 돈 가운데 공제 대상이 되는 만큼에 공제율을 곱한 금액이 그해 세금에서 빠진다. */
export const credit: Model = vals => {
  const saving = num(vals, "saving", 600);
  const irp = num(vals, "irp", 300);
  const rate = Number(str(vals, "rate", "12")) || 12;
  const base = creditBase(saving, irp);
  const savingIn = Math.min(saving, 600);
  const irpIn = base - savingIn;
  const cut = creditOf(base, rate);
  const line = (label: string, paid: number, counted: number, cap: number, capText: string): Row => ({
    label,
    value: `${man(paid)} 가운데 ${man(counted)}`,
    segs: [seg(0, counted, "a", "공제 대상"), ...(paid > counted ? [seg(counted, paid, "quiet", "공제 대상이 아닌 돈", true)] : [])],
    mark: { at: cap, label: capText },
  });
  return {
    scene: rowsOf(0, 900, [
      line("연금저축에 낸 돈", saving, savingIn, 600, "600만 원까지"),
      line("IRP에 낸 돈", irp, irpIn, 900 - savingIn, `남은 ${man(900 - savingIn)}까지`),
    ], { big: { label: `줄어드는 세금(공제율 ${pct(rate, 0)})`, value: cut.total > 0 ? wonMan(cut.total * 10000) : "0원" }, ticks: [0, 300, 600, 900].map(at => ({ at, label: at === 0 ? "0" : man(at) })) }),
    sentence: base === 0
      ? "연금계좌에 낸 돈이 없으면 세액공제도 없어요. 밀대를 움직여 낸 돈을 정해 보세요."
      : `${irp === 0 ? `연금저축에만 ${man(saving)}을` : saving === 0 ? `IRP에만 ${man(irp)}을` : `연금저축 ${man(saving)}과 IRP ${man(irp)}을`} 내면 공제 대상은 ${man(base)}이에요.${saving > 600 ? " 연금저축은 600만 원까지만 쳐요." : ""}${savingIn + irp > 900 ? " 둘을 합쳐 900만 원까지만 쳐요." : ""} 공제율 ${pct(rate, 0)}면 소득세 ${wonMan(cut.income * 10000)}과 지방소득세 ${wonMan(cut.local * 10000)}, 모두 ${wonMan(cut.total * 10000)}이 줄어요.`,
    table: { head: ["낸 돈", "공제 대상", "12%일 때", "15%일 때"], rows: [[600, 300], [900, 0], [0, 900], [600, 600]].map(([one, two]) => { const each = creditBase(one, two); return [`연금저축 ${man(one)}, IRP ${man(two)}`, man(each), wonMan(creditOf(each, 12).total * 10000), wonMan(creditOf(each, 15).total * 10000)]; }) },
  };
};

/** 연금으로 받을 때 나이에 따라 먼저 떼는 세율(%, 지방소득세 포함) */
export const pensionRate = (age: number) => (age >= 80 ? 3.3 : age >= 70 ? 4.4 : 5.5);
/** 연금이 아닌 방식으로 꺼낼 때의 세율(%, 지방소득세 포함) */
export const LUMP_RATE = 16.5;

/** 받을 때의 세금: 요건에 맞춰 연금으로 받으면 3.3~5.5%, 그 밖의 방식으로 꺼내면 16.5%를 뗀다. */
export const withdraw: Model = vals => {
  const amount = num(vals, "amount", 1000);
  const age = num(vals, "age", 65);
  const lump = str(vals, "way", "pension") === "lump";
  const rate = pensionRate(age);
  const asPension = (amount * rate) / 100;
  const asLump = (amount * LUMP_RATE) / 100;
  return {
    scene: rowsOf(0, amount * 0.2, [
      bar(`연금으로 받을 때(${age}세, ${pct(rate)})`, asPension, "a", `-${man(asPension)}`, { strong: !lump, dim: lump }),
      bar(`그 밖의 방식으로 꺼낼 때(${pct(LUMP_RATE)})`, asLump, "b", `-${man(asLump)}`, { strong: lump, dim: !lump }),
    ], { big: { label: `${man(amount)}을 꺼내면 받는 돈`, value: man(amount - (lump ? asLump : asPension)) }, ticks: [0, 50, 100, 150, 200].map(at => ({ at, label: at === 0 ? "0" : man(at) })) }),
    sentence: lump
      ? `연금이 아닌 방식으로 ${man(amount)}을 꺼내면 ${pct(LUMP_RATE)}인 ${man(asLump)}을 떼고 ${man(amount - asLump)}을 받아요. 요건에 맞춰 연금으로 받을 때보다 세금이 ${man(asLump - asPension)} 많아요.`
      : `${age}세에 요건에 맞춰 연금으로 ${man(amount)}을 받으면 ${pct(rate)}인 ${man(asPension)}을 떼고 ${man(amount - asPension)}을 받아요. 그 밖의 방식으로 꺼내면 ${pct(LUMP_RATE)}인 ${man(asLump)}을 떼요.`,
    table: { head: ["꺼내는 방식", "세율", `${man(amount)}에서 떼는 세금`], rows: [["70세 미만 연금수령", 5.5], ["70세 이상 80세 미만 연금수령", 4.4], ["80세 이상 연금수령", 3.3], ["연금외수령", LUMP_RATE]].map(([name, each]) => [String(name), pct(Number(each)), man((amount * Number(each)) / 100)]) },
  };
};

const PENSION_TEXT = [
  (paid: number, cut: number) => `낼 때: 한 해 ${man(paid)}을 내면 공제율 12%일 때 그해 세금이 ${wonMan(cut * 10000)} 줄어요(지방소득세 포함).`,
  () => "굴릴 때: 계좌 안에서 생긴 이자, 배당, 매매차익에는 세금을 떼지 않고 받을 때로 미뤄요.",
  (paid: number, _cut: number, low: number, high: number) => `받을 때: 세액공제 받은 원금과 운용수익에 세금을 내요. ${man(paid)}을 연금으로 받으면 5.5%인 ${wonMan(low * 10000)}, 그 밖의 방식으로 꺼내면 16.5%인 ${wonMan(high * 10000)}을 떼요.`,
];

/** 연금계좌의 세 번의 때: 낼 때 세금을 깎아 주고, 굴릴 때 미루고, 받을 때 낸다. */
export const pension: Model = vals => {
  const at = Math.min(2, Math.max(0, Math.round(num(vals, "step", 0))));
  const paid = num(vals, "paid", 900);
  const cut = creditOf(creditBase(600, paid - 600), 12).total;
  const low = (paid * 5.5) / 100;
  const high = (paid * LUMP_RATE) / 100;
  return {
    scene: rowsOf(0, 160, [
      bar("낼 때: 그해 세금에서 빼 주는 돈", cut, "a", wonMan(cut * 10000), { strong: at === 0 }),
      { label: "굴릴 때: 떼는 세금", value: "0원", segs: [], strong: at === 1, dim: at < 1 },
      bar("받을 때: 연금으로 받으면 떼는 세금", low, "b", wonMan(low * 10000), { strong: at === 2, dim: at < 2 }),
      bar("받을 때: 그 밖의 방식으로 꺼내면 떼는 세금", high, "ink", wonMan(high * 10000), { strong: at === 2, dim: at < 2 }),
    ], { ticks: [0, 50, 100, 150].map(tick => ({ at: tick, label: tick === 0 ? "0" : man(tick) })) }),
    sentence: PENSION_TEXT[at](paid, cut, low, high),
    table: { head: ["때", "세금"], rows: [["낼 때", `납입액의 12%나 15%를 그해 세금에서 빼요(${man(paid)}이면 ${wonMan(cut * 10000)}, 12%일 때)`], ["굴릴 때", "이자, 배당, 매매차익에 세금을 떼지 않고 미뤄요"], ["받을 때", `연금으로 받으면 3.3~5.5%, 그 밖의 방식으로 꺼내면 16.5%`]] },
  };
};
