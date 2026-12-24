import { bar, rowsOf, seg } from "./build.ts";
import { man, num, pct, str, trim, won } from "./format.ts";
import type { Model, Row } from "./types.ts";

/** 예금자보호 한도(2025년 9월 1일부터): 금융회사 한 곳마다 원금과 이자를 더해 1억 원. 돈은 만 원 */
export const PROTECT_LIMIT = 10000;
export const protectedOf = (amount: number) => ({ safe: Math.min(amount, PROTECT_LIMIT), over: Math.max(0, amount - PROTECT_LIMIT) });

/** 예금자보호: 한 금융회사에 맡긴 돈 가운데 1억 원까지만 보호되고, 회사를 나누면 회사마다 따로 보호된다. */
export const deposit: Model = vals => {
  const amount = num(vals, "amount", 15000);
  const one = protectedOf(amount);
  const half = protectedOf(amount / 2);
  const line = (label: string, each: number, text: string, strong: boolean): Row => {
    const part = protectedOf(each);
    return { label, value: text, strong, segs: [seg(0, part.safe, "a", "보호되는 돈"), ...(part.over > 0 ? [seg(PROTECT_LIMIT, each, "down", "한도를 넘는 돈", true)] : [])], mark: { at: PROTECT_LIMIT, label: "한도 1억 원" } };
  };
  return {
    scene: rowsOf(0, 20000, [
      line("한 회사에 모두", amount, one.over > 0 ? `${man(one.over)}이 한도 밖` : "모두 보호", true),
      line("두 회사에 반씩(한 곳)", amount / 2, half.over > 0 ? `${man(half.over)}이 한도 밖` : "모두 보호", false),
    ], { ticks: [0, 10000, 20000].map(at => ({ at, label: at === 0 ? "0" : man(at) })) }),
    sentence: one.over > 0
      ? `한 금융회사에 ${man(amount)}을 맡겼다면 그 회사가 문을 닫아도 ${man(PROTECT_LIMIT)}까지는 돌려받지만 ${man(one.over)}은 한도 밖이에요. 두 회사에 ${man(amount / 2)}씩 나누면 ${half.over > 0 ? `그래도 한 곳마다 ${man(half.over)}이 한도 밖이에요.` : "회사마다 따로 보호돼서 모두 한도 안이에요."}`
      : `한 금융회사에 ${man(amount)}을 맡겼다면 한도 ${man(PROTECT_LIMIT)} 안이라서 원금과 이자가 모두 보호돼요.`,
    table: { head: ["한 회사에 맡긴 돈", "보호되는 돈", "한도를 넘는 돈"], rows: [5000, 10000, 15000, 20000].map(value => [man(value), man(protectedOf(value).safe), protectedOf(value).over > 0 ? man(protectedOf(value).over) : "없어요"]) },
  };
};

const EVENTS: Record<string, { label: string; left: number; back: number; argue: number; text: string; result: string }> = {
  closed: { label: "예금을 맡긴 은행이 문을 닫았어요", left: 0, back: 1000, argue: 0, result: "예금자보호로 돌려받아요", text: "예금 1,000만 원을 맡긴 은행이 문을 닫으면 예금자보호 제도가 1,000만 원을 대신 돌려줘요. 금융회사 한 곳마다 1억 원까지예요." },
  missold: { label: "설명을 제대로 못 듣고 산 펀드가 30% 내렸어요", left: 700, back: 0, argue: 300, result: "판매 과정의 잘못을 다퉈요", text: "설명을 제대로 듣지 못하고 산 펀드라면 줄어든 300만 원을 두고 분쟁조정에서 판매 과정의 잘못을 다툴 수 있어요. 얼마를 돌려받을지는 정해져 있지 않아요." },
  fell: { label: "설명을 다 듣고 산 펀드가 30% 내렸어요", left: 700, back: 0, argue: 0, result: "손실은 내가 져요", text: "설명을 다 듣고 산 펀드의 값이 내려 생긴 손실 300만 원은 어떤 제도도 메워 주지 않아요. 제도는 값이 떨어진 손실이 아니라 절차를 지켜요." },
};

/** 무엇이 지켜지나: 금융회사가 문을 닫을 때와 잘못 팔았을 때는 제도가 다루지만, 값이 떨어진 손실은 지켜 주지 않는다. 돈은 만 원 */
export const what: Model = vals => {
  const picked = str(vals, "event", "closed");
  const money = 1000;
  const rows = Object.entries(EVENTS).map(([key, event]): Row => ({
    label: event.label,
    value: event.result,
    strong: key === picked,
    dim: key !== picked,
    segs: [
      ...(event.left > 0 ? [seg(0, event.left, "quiet", "남은 돈")] : []),
      ...(event.back > 0 ? [seg(0, event.back, "a", "제도로 돌려받는 돈")] : []),
      ...(event.argue > 0 ? [seg(event.left, money, "b", "다퉈 볼 수 있는 손실", true)] : []),
      ...(event.left > 0 && event.argue === 0 ? [seg(event.left, money, "down", "내가 지는 손실")] : []),
    ],
  }));
  return {
    scene: rowsOf(0, money, rows, { ticks: [0, 500, 1000].map(at => ({ at, label: at === 0 ? "0" : man(at) })) }),
    sentence: (EVENTS[picked] ?? EVENTS.closed).text,
    table: { head: ["일어난 일", "남은 돈", "제도가 하는 일"], rows: Object.values(EVENTS).map(event => [event.label, man(event.left), event.result]) },
  };
};

const PLACES: Record<string, { label: string; safe: boolean; text: string }> = {
  "bank-deposit": { label: "은행에 맡긴 예금", safe: true, text: "은행 예금은 은행이 문을 닫아도 원금과 이자를 더해 1억 원까지 보호돼요." },
  "bank-fund": { label: "은행 창구에서 산 펀드", safe: false, text: "은행 창구에서 산 펀드는 은행에서 샀어도 값이 변하는 투자상품이에요. 예금자보호 대상이 아니에요." },
  "broker-cash": { label: "증권 계좌에 남은 현금", safe: true, text: "증권 계좌에 현금으로 남은 예탁금은 예금자보호 대상이에요. 증권회사는 이 돈을 자기 재산과 나눠 다른 기관에 맡겨 둬야 해요." },
  "broker-stock": { label: "증권회사에서 산 주식", safe: false, text: "증권회사에서 산 주식은 값이 변하는 투자상품이라 예금자보호 대상이 아니에요. 값이 내려 생긴 손실은 내가 져요." },
};

/** 어디서가 아니라 무엇을: 예금자보호는 산 곳이 아니라 산 것의 종류로 정해진다. */
export const where: Model = vals => {
  const picked = str(vals, "item", "bank-fund");
  const rows = Object.entries(PLACES).map(([key, place]): Row => ({
    label: place.label,
    value: place.safe ? "보호돼요" : "보호 대상이 아니에요",
    strong: key === picked,
    dim: key !== picked,
    segs: [seg(0, 100, place.safe ? "a" : "quiet", place.safe ? "예금자보호 대상" : "투자상품", !place.safe)],
  }));
  return {
    scene: rowsOf(0, 100, rows),
    sentence: (PLACES[picked] ?? PLACES["bank-fund"]).text,
    table: { head: ["산 곳과 산 것", "예금자보호"], rows: Object.values(PLACES).map(place => [place.label, place.safe ? "보호돼요(1억 원까지)" : "보호 대상이 아니에요"]) },
  };
};

/** 금융투자상품 위험등급 여섯 단계 */
export const GRADES = ["매우 높은 위험", "높은 위험", "다소 높은 위험", "보통 위험", "낮은 위험", "매우 낮은 위험"];
/** 성향마다 권유받을 수 있는 가장 위험한 등급(예시. 금융회사마다 기준이 조금씩 다르다) */
const PROFILES: Record<string, { name: string; top: number }> = {
  stable: { name: "안정형", top: 6 },
  cautious: { name: "안정추구형", top: 5 },
  neutral: { name: "위험중립형", top: 4 },
  active: { name: "적극투자형", top: 2 },
  aggressive: { name: "공격투자형", top: 1 },
};

/** 성향과 등급: 내 성향보다 위험한 등급의 상품은 권유받지 않게 되어 있다. */
export const grade: Model = vals => {
  const profile = PROFILES[str(vals, "profile", "neutral")] ?? PROFILES.neutral;
  const rows = GRADES.map((name, index): Row => {
    const level = index + 1;
    const allowed = level >= profile.top;
    return { label: `${level}등급(${name})`, value: allowed ? "권유받을 수 있어요" : "권유받지 않아요", dim: !allowed, segs: [seg(0, 7 - level, allowed ? "a" : "quiet", undefined, !allowed)] };
  });
  return {
    scene: rowsOf(0, 6, rows),
    sentence: profile.top === 1
      ? `${profile.name}이면 1등급(${GRADES[0]})까지 모든 등급의 상품을 권유받을 수 있어요. 권유받을 수 있다는 것이지, 나에게 맞다는 뜻은 아니에요.`
      : profile.top === 6
        ? `${profile.name}이면 6등급(${GRADES[5]}) 상품만 권유받을 수 있어요. 그보다 위험한 1~5등급은 권유받지 않게 되어 있어요.`
        : `${profile.name}이면 ${profile.top}등급(${GRADES[profile.top - 1]})부터 6등급까지의 상품을 권유받을 수 있어요. 그보다 위험한 ${profile.top === 2 ? "1등급" : `1~${profile.top - 1}등급`}은 권유받지 않게 되어 있어요.`,
    table: { head: ["투자자 성향", "권유받을 수 있는 등급"], rows: Object.values(PROFILES).map(each => [each.name, each.top === 6 ? "6등급" : `${each.top}~6등급`]) },
  };
};

const ITEMS: Record<string, { label: string; ad: boolean; text: string }> = {
  expected: { label: "예상 수익률", ad: true, text: "예상 수익률은 광고에 크게 나와요. 하지만 약속이 아니고, 계약의 내용은 설명서가 기준이에요." },
  past: { label: "과거 성과", ad: true, text: "과거 성과는 광고에 크게 나와요. 지난 성과가 앞으로도 이어진다는 뜻은 아니에요." },
  risk: { label: "투자위험", ad: false, text: "투자위험은 광고에 거의 나오지 않고 설명서에 있어요. 설명서에서 먼저 찾아 읽을 네 곳 가운데 하나예요." },
  fee: { label: "보수와 수수료", ad: false, text: "보수와 수수료는 광고에 거의 나오지 않고 설명서에 있어요. 해마다 빠져나가는 돈이라 꼭 찾아 읽어요." },
  redeem: { label: "환매 방법과 기간", ad: false, text: "환매 방법과 기간은 광고에 거의 나오지 않고 설명서에 있어요. 돈을 언제 돌려받는지가 여기에 적혀 있어요." },
  loss: { label: "손실이 나는 조건", ad: false, text: "손실이 나는 조건은 광고에 거의 나오지 않고 설명서에 있어요. 어떤 때에 얼마나 잃는지가 여기에 적혀 있어요." },
};

/** 광고와 설명서: 광고가 크게 보여 주는 것과 설명서에만 있는 것이 다르다. */
export const ads: Model = vals => {
  const picked = str(vals, "item", "risk");
  const rows = Object.entries(ITEMS).map(([key, item]): Row => ({
    label: item.label,
    value: item.ad ? "광고에 크게 나와요" : "설명서에만 있어요",
    strong: key === picked,
    dim: key !== picked,
    segs: [...(item.ad ? [seg(2, 48, "b")] : []), seg(52, 98, "a")],
  }));
  return {
    scene: rowsOf(0, 100, rows, { ticks: [{ at: 25, label: "광고" }, { at: 75, label: "상품설명서" }] }),
    sentence: (ITEMS[picked] ?? ITEMS.risk).text,
    table: { head: ["찾는 내용", "광고", "상품설명서"], rows: Object.values(ITEMS).map(item => [item.label, item.ad ? "크게 나와요" : "거의 나오지 않아요", "있어요"]) },
  };
};

const PROOFS = ["상품설명서", "가입 서류", "통화 녹취", "상담 내용 기록"];
const KEPT: Record<string, { name: string; count: number; text: string }> = {
  none: { name: "기억뿐이에요", count: 0, text: "기억만 있으면 '설명을 듣지 못했다'는 말을 뒷받침할 것이 없어요. 분쟁조정에서는 기억이 아니라 기록이 근거가 돼요." },
  papers: { name: "설명서와 가입 서류를 갖고 있어요", count: 2, text: "설명서와 가입 서류가 있으면 무엇을 약속받고 서명했는지 보여 줄 수 있어요. 말로 들은 설명은 아직 뒷받침하기 어려워요." },
  all: { name: "녹취와 상담 기록까지 갖고 있어요", count: 4, text: "서류에 녹취와 상담 기록까지 있으면 실제로 들은 설명이 설명서와 달랐는지 견줘 볼 수 있어요. 그래도 다투는 것은 손실이 아니라 판매 과정의 잘못이에요." },
};

/** 기록의 무게: 분쟁조정에서 내 말을 뒷받침하는 것은 남겨 둔 기록이다. */
export const records: Model = vals => {
  const kept = KEPT[str(vals, "kept", "none")] ?? KEPT.none;
  return {
    scene: rowsOf(0, 100, PROOFS.map((name, index): Row => {
      const have = index < kept.count;
      return { label: name, value: have ? "있어요" : "없어요", dim: !have, segs: [seg(0, 100, have ? "a" : "quiet", undefined, !have)] };
    }), { big: { label: "내 말을 뒷받침하는 기록", value: `${PROOFS.length}가지 가운데 ${kept.count}가지` } }),
    sentence: kept.text,
    table: { head: ["남긴 기록", "근거가 되는 기록의 수"], rows: Object.values(KEPT).map(each => [each.name, `${each.count}가지`]) },
  };
};

/** 한 달 수익률을 한 해로 바꾼 값(%) */
export const yearly = (monthly: number) => ((1 + monthly / 100) ** 12 - 1) * 100;

/** 약속의 크기: 다달이 준다는 수익률을 한 해로 바꿔 예금, 주식과 견준다. */
export const promise: Model = vals => {
  const monthly = num(vals, "monthly", 3);
  const depositRate = num(vals, "deposit", 3);
  const stockRate = num(vals, "stock", 7);
  const year = yearly(monthly);
  return {
    scene: rowsOf(0, 80, [
      bar("예금 금리", depositRate, "quiet", pct(depositRate, 0)),
      bar("주식의 오랜 평균(해마다 크게 달라요)", stockRate, "quiet", pct(stockRate, 0)),
      bar(`다달이 ${pct(monthly)} '확정'이라는 약속`, year, "b", pct(year, 0), { strong: true }),
    ], { ticks: [0, 20, 40, 60, 80].map(at => ({ at, label: pct(at, 0) })) }),
    sentence: `다달이 ${pct(monthly)}를 준다는 약속을 한 해로 바꾸면 ${pct(year, 0)}예요. 예금 금리 ${pct(depositRate, 0)}의 ${trim(year / depositRate, 0)}배예요. 이런 수익을 원금 보장과 함께 약속할 수 있는 구조는 없어요.`,
    table: { head: ["다달이 준다는 수익률", "한 해로 바꾸면"], rows: [1, 2, 3, 5].map(value => [pct(value, 0), pct(yearly(value), 0)]) },
  };
};

/** 주식을 팔 때 붙는 세금(2026년 12월 기준, 코스피와 코스닥 모두 판 금액의 0.20%) */
export const SELL_TAX = 0.2;

/** 사고팔 때 나가는 돈: 증권회사 수수료는 살 때와 팔 때 모두, 세금은 팔 때 붙는다. amount는 만 원, 수수료율은 예시 */
export const brokerFee: Model = vals => {
  const amount = num(vals, "amount", 1000);
  const feeRate = num(vals, "fee", 0.015);
  const fee = amount * 10000 * (feeRate / 100);
  const tax = amount * 10000 * (SELL_TAX / 100);
  return {
    scene: rowsOf(0, Math.max(tax, fee) * 1.05, [
      bar("살 때 증권회사 수수료", fee, "c", won(fee)),
      bar("팔 때 증권회사 수수료", fee, "c", won(fee)),
      bar("팔 때 세금", tax, "b", won(tax)),
    ], { big: { label: `${man(amount)}어치를 사고팔 때 나가는 돈`, value: won(fee * 2 + tax) } }),
    sentence: `${man(amount)}어치를 샀다가 같은 값에 팔면 증권회사에 수수료로 ${won(fee * 2)}을 내고, 팔 때 세금 ${won(tax)}이 따로 붙어요. 값이 오르지 않아도 ${won(fee * 2 + tax)}이 나가요.`,
    table: { head: ["주문 금액", "수수료(살 때와 팔 때)", "팔 때 세금", "모두"], rows: [100, 1000, 5000].map(value => [man(value), won(value * 100 * feeRate * 2), won(value * 100 * SELL_TAX), won(value * 100 * (feeRate * 2 + SELL_TAX))]) },
  };
};
