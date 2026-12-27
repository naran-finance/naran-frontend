import type { GroupId, ToolInfo } from "./types.ts";

/**
 * 계산기의 이름, 주소, 묶음, 한 줄 설명. 목록 화면, 메뉴, 통합 검색, 탭 제목, 개념 화면이 이 목록을 쓴다.
 * 계산 코드는 여기 없다. 계산기를 여는 화면만 그 코드를 따로 불러온다(defs.ts).
 */

export const TOOLS_PATH = "/tools";
/** 계산기 화면 맨 아래에 적는 안내. 화면과 정적 HTML이 같은 글을 쓴다. */
export const TOOL_NOTE = "배우려고 쓰는 계산기예요. 실제 금액은 금융회사의 계산 방식과 가입 조건에 따라 달라질 수 있고, 어떤 상품도 권하지 않아요.";
export const toolPath = (id: string) => `${TOOLS_PATH}/${id}`;

export const GROUPS: { id: GroupId; name: string; lead: string }[] = [
  { id: "save", name: "모으기", lead: "예금과 적금의 이자, 목표까지 매달 넣을 돈" },
  { id: "borrow", name: "빌리기", lead: "갚는 방식에 따른 부담과 갈아탈 때의 손익" },
  { id: "invest", name: "투자", lead: "비용, 손실, 평균 단가, 배당, 채권" },
  { id: "world", name: "환전과 물가", lead: "바꿀 때 드는 비용과 물가를 뺀 값어치" },
];

export const TOOL_LIST: ToolInfo[] = [
  {
    id: "deposit-interest",
    group: "save",
    name: "예금 이자 계산기",
    short: "목돈을 맡겼을 때 세금을 떼고 받는 이자. 단리와 월복리를 나란히 봐요.",
    description: "정기예금에 목돈을 맡기면 세금 15.4%를 떼고 이자를 얼마 받는지 계산해요. 단리와 월복리, 세금우대와 비과세를 견줄 수 있어요.",
    keywords: ["정기예금", "예금 이자", "세후 이자", "단리", "복리", "월복리", "이자소득세", "15.4%", "만기 수령액"],
    invite: "맡길 돈과 금리를 넣어 세금을 뗀 이자를 계산해 보기",
    concepts: [
      { slug: "cash", title: "예금과 현금성 자산" },
      { slug: "interest-dividend-tax", title: "이자와 배당에 붙는 세금" },
      { slug: "compounding", title: "복리와 시간" },
      { slug: "deposit-protection", title: "예금자보호" },
    ],
    terms: [
      { slug: "compound-interest", title: "복리" },
      { slug: "deposit-insurance", title: "예금자보호제도" },
      { slug: "comprehensive-financial-income-tax", title: "금융소득종합과세" },
    ],
    next: ["savings-interest", "real-return", "savings-goal"],
  },
  {
    id: "savings-interest",
    group: "save",
    name: "적금 이자 계산기",
    short: "매달 넣는 적금의 세후 이자. 연 5%인데 이자가 절반쯤인 까닭을 그림으로 봐요.",
    description: "매달 넣는 적금이 만기에 세금 15.4%를 떼고 이자를 얼마 주는지 계산해요. 연 5% 적금의 이자가 원금의 5%가 아닌 까닭도 함께 보여 줘요.",
    keywords: ["적금", "정기적금", "적금 이자", "세후 이자", "만기 수령액", "이자소득세", "15.4%", "단리", "월복리", "적금 이자 절반"],
    invite: "매달 넣을 돈과 금리로 적금의 세후 이자를 계산해 보기",
    concepts: [
      { slug: "cash", title: "예금과 현금성 자산" },
      { slug: "interest-dividend-tax", title: "이자와 배당에 붙는 세금" },
      { slug: "goal-based", title: "목적자금과 만기 매칭" },
    ],
    terms: [
      { slug: "compound-interest", title: "복리" },
      { slug: "deposit-insurance", title: "예금자보호제도" },
      { slug: "comprehensive-financial-income-tax", title: "금융소득종합과세" },
    ],
    next: ["savings-goal", "deposit-interest", "real-return"],
  },
  {
    id: "savings-goal",
    group: "save",
    name: "목표 금액 계산기",
    short: "정한 날까지 목표 금액을 모으려면 매달 얼마를 넣어야 하는지 계산해요.",
    description: "전세 보증금이나 여행 자금처럼 정한 금액을 정한 기간에 모으려면 매달 얼마를 넣어야 하는지 계산해요. 이자와 세금까지 넣어 봐요.",
    keywords: ["목돈 모으기", "목표 금액", "매달 얼마", "저축 계획", "1억 모으기", "종잣돈", "월 저축액"],
    invite: "목표 금액과 기간으로 매달 넣을 돈을 계산해 보기",
    concepts: [
      { slug: "goal-based", title: "목적자금과 만기 매칭" },
      { slug: "time-horizon", title: "투자 기간" },
      { slug: "compounding", title: "복리와 시간" },
    ],
    terms: [
      { slug: "compound-interest", title: "복리" },
      { slug: "dollar-cost-averaging", title: "적립식 투자" },
    ],
    next: ["savings-interest", "real-return", "compound-cost"],
  },
  {
    id: "loan-repayment",
    group: "borrow",
    name: "대출 상환 계산기",
    short: "원리금균등, 원금균등, 만기일시로 갚을 때 매달 내는 돈과 이자 합계를 나란히 견줘요.",
    description: "대출을 원리금균등, 원금균등, 만기일시로 갚을 때 매달 내는 돈과 이자 합계가 얼마나 다른지 나란히 계산해요. 달마다 원금과 이자를 표로 볼 수 있어요.",
    keywords: ["대출 이자", "대출 계산기", "원리금균등", "원금균등", "만기일시", "상환 스케줄", "월 상환액", "주택담보대출", "신용대출", "전세대출"],
    invite: "빌린 돈과 금리로 매달 내는 돈과 이자 합계를 계산해 보기",
    concepts: [
      { slug: "interest-rates", title: "금리" },
      { slug: "base-rate-policy", title: "기준금리 결정 읽기" },
    ],
    terms: [
      { slug: "base-rate", title: "기준금리" },
      { slug: "credit-rating", title: "신용등급" },
    ],
    next: ["loan-refinance", "savings-goal", "real-return"],
  },
  {
    id: "loan-refinance",
    group: "borrow",
    name: "대출 갈아타기 계산기",
    short: "더 낮은 금리로 옮길 때 중도상환수수료를 내고도 이득인지, 언제부터 이득인지 계산해요.",
    description: "대출을 더 낮은 금리로 갈아탈 때 아끼는 이자와 중도상환수수료를 견줘, 몇 달 뒤부터 이득인지 계산해요.",
    keywords: ["대출 갈아타기", "대환대출", "중도상환수수료", "금리 인하", "대출 이동", "갈아타기 손익", "대환"],
    invite: "더 낮은 금리로 갈아타면 언제부터 이득인지 계산해 보기",
    concepts: [
      { slug: "base-rate-policy", title: "기준금리 결정 읽기" },
      { slug: "interest-rates", title: "금리" },
    ],
    terms: [
      { slug: "base-rate", title: "기준금리" },
      { slug: "credit-rating", title: "신용등급" },
    ],
    next: ["loan-repayment", "savings-goal", "real-return"],
  },
  {
    id: "compound-cost",
    group: "invest",
    name: "복리와 비용 계산기",
    short: "연 보수 차이가 20년 뒤에 얼마를 가르는지, 같은 수익률로 나란히 굴려 봐요.",
    description: "같은 돈을 같은 수익률로 굴려도 연 보수가 다르면 20년 뒤 금액이 얼마나 달라지는지 계산해요. 복리로 불어나는 돈과 비용을 함께 봐요.",
    keywords: ["복리 계산기", "총보수", "운용보수", "수수료 차이", "펀드 보수", "장기 투자 비용", "적립식 투자", "복리 효과"],
    invite: "보수 차이가 긴 시간 뒤에 만드는 차이를 계산해 보기",
    concepts: [
      { slug: "compounding", title: "복리와 시간" },
      { slug: "cost", title: "비용과 수수료" },
      { slug: "expense-ratio", title: "총보수(TER)" },
    ],
    terms: [
      { slug: "compound-interest", title: "복리" },
      { slug: "total-expense-ratio", title: "총보수" },
      { slug: "cagr", title: "연평균 성장률" },
      { slug: "rule-of-72", title: "72의 법칙" },
    ],
    next: ["real-return", "savings-goal", "loss-recovery"],
  },
  {
    id: "loss-recovery",
    group: "invest",
    name: "손실 회복 계산기",
    short: "30%를 잃으면 43%가 올라야 원금이에요. 잃은 만큼보다 더 올라야 하는 까닭을 봐요.",
    description: "손실이 난 뒤 원금으로 돌아오려면 몇 퍼센트가 올라야 하는지 계산해요. 30% 손실이면 43% 수익이 필요한 까닭을 그림으로 보여 줘요.",
    keywords: ["손실 회복", "본전", "원금 회복", "손실률", "회복 수익률", "반토막", "마이너스 30"],
    invite: "잃은 뒤 원금으로 돌아오려면 얼마나 올라야 하는지 계산해 보기",
    concepts: [
      { slug: "drawdown", title: "최대낙폭과 회복" },
      { slug: "volatility", title: "변동성" },
      { slug: "risk-return", title: "위험과 수익" },
    ],
    terms: [
      { slug: "mdd", title: "최대낙폭" },
      { slug: "loss-aversion", title: "손실회피" },
      { slug: "stop-loss", title: "손절매" },
    ],
    next: ["average-price", "compound-cost", "real-return"],
  },
  {
    id: "average-price",
    group: "invest",
    name: "평균 단가 계산기",
    short: "여러 번 나눠 산 주식의 평균 단가와 지금 손익, 본전까지 필요한 수익률을 계산해요.",
    description: "여러 번 나눠 산 주식의 평균 단가와 지금 가격에서의 손익을 계산해요. 더 사면 평균 단가가 얼마나 바뀌는지도 볼 수 있어요.",
    keywords: ["평균 단가", "평단가", "평단", "물타기", "분할매수", "매입 단가", "추가 매수", "불타기"],
    invite: "나눠 산 가격으로 평균 단가와 손익을 계산해 보기",
    concepts: [
      { slug: "behavioral-bias", title: "행동 편향" },
      { slug: "drawdown", title: "최대낙폭과 회복" },
    ],
    terms: [
      { slug: "averaging-down", title: "물타기" },
      { slug: "split-buying", title: "분할매수" },
      { slug: "dollar-cost-averaging", title: "적립식 투자" },
      { slug: "sunk-cost-fallacy", title: "매몰비용 오류" },
    ],
    next: ["loss-recovery", "dividend-after-tax", "compound-cost"],
  },
  {
    id: "dividend-after-tax",
    group: "invest",
    name: "배당 세후 계산기",
    short: "배당금에서 세금을 떼고 실제로 받는 돈. 국내 주식과 해외 주식을 나눠 계산해요.",
    description: "배당금에서 세금 15.4%를 떼고 실제로 받는 금액을 계산해요. 해외 주식은 현지에서 먼저 뗀 세금까지 넣어 봐요.",
    keywords: ["배당금", "배당 세금", "배당소득세", "세후 배당", "15.4%", "해외 주식 배당", "미국 주식 배당", "배당 실수령"],
    invite: "배당금에서 세금을 떼고 받는 돈을 계산해 보기",
    concepts: [
      { slug: "interest-dividend-tax", title: "이자와 배당에 붙는 세금" },
      { slug: "dividend", title: "배당" },
      { slug: "ex-dividend-rights", title: "배당락과 권리락" },
      { slug: "financial-income-tax", title: "금융소득종합과세" },
    ],
    terms: [
      { slug: "dividend-income-tax", title: "배당소득세" },
      { slug: "dividend-yield", title: "배당수익률" },
      { slug: "ex-dividend", title: "배당락" },
      { slug: "comprehensive-financial-income-tax", title: "금융소득종합과세" },
    ],
    next: ["real-return", "compound-cost", "average-price"],
  },
  {
    id: "bond-price",
    group: "invest",
    name: "채권 가격 계산기",
    short: "시장 금리가 오르내릴 때 채권 가격이 얼마나 움직이는지, 만기에 따라 어떻게 다른지 봐요.",
    description: "표면금리와 만기, 시장 금리를 넣으면 채권 가격과 듀레이션을 계산해요. 금리가 1%포인트 움직일 때 가격이 얼마나 변하는지 보여 줘요.",
    keywords: ["채권 가격", "채권 금리", "만기수익률", "듀레이션", "표면금리", "국채", "채권 수익률", "금리와 채권"],
    invite: "금리가 움직일 때 채권 가격이 얼마나 변하는지 계산해 보기",
    concepts: [
      { slug: "bond-price-yield", title: "채권 가격과 금리" },
      { slug: "duration", title: "듀레이션" },
      { slug: "bonds", title: "채권" },
    ],
    terms: [
      { slug: "duration", title: "듀레이션" },
      { slug: "treasury-yield", title: "국채 금리" },
      { slug: "yield-curve", title: "수익률곡선" },
    ],
    next: ["real-return", "deposit-interest", "loss-recovery"],
  },
  {
    id: "exchange-cost",
    group: "world",
    name: "환전 비용 계산기",
    short: "매매기준율과 우대율로 환전할 때 실제로 드는 비용과 받는 외화를 계산해요.",
    description: "매매기준율, 환전 수수료율, 환율 우대율을 넣으면 환전할 때 실제로 드는 비용을 계산해요. 우대 90%가 무엇을 깎아 주는지 알 수 있어요.",
    keywords: ["환전", "환율 우대", "매매기준율", "환전 수수료", "스프레드", "달러 환전", "우대율 90", "살 때 환율"],
    invite: "환율 우대를 받으면 환전 비용이 얼마인지 계산해 보기",
    concepts: [
      { slug: "exchange-rates", title: "환율" },
      { slug: "currency-exposure", title: "환노출과 환헤지" },
    ],
    terms: [
      { slug: "exchange-rate", title: "환율" },
      { slug: "currency-hedge", title: "환헤지" },
    ],
    next: ["real-return", "dividend-after-tax", "compound-cost"],
  },
  {
    id: "real-return",
    group: "world",
    name: "실질 수익률 계산기",
    short: "수익률에서 세금과 물가를 빼면 실제로 얼마나 불어나는지 계산해요.",
    description: "금리나 수익률에서 세금과 물가 상승률을 빼면 돈의 값어치가 실제로 얼마나 불어나는지 계산해요. 그냥 둔 돈과도 견줘요.",
    keywords: ["실질 수익률", "실질금리", "물가 상승률", "인플레이션", "구매력", "물가 반영", "명목금리", "돈의 가치"],
    invite: "물가를 빼면 실제로 얼마나 불어나는지 계산해 보기",
    concepts: [
      { slug: "real-interest-rate", title: "명목금리와 실질금리" },
      { slug: "inflation-prices", title: "물가와 인플레이션" },
      { slug: "cpi-reading", title: "소비자물가지수 읽기" },
    ],
    terms: [
      { slug: "inflation", title: "인플레이션" },
      { slug: "cpi", title: "소비자물가지수" },
      { slug: "compound-interest", title: "복리" },
    ],
    next: ["deposit-interest", "compound-cost", "savings-goal"],
  },
];

const byId = new Map(TOOL_LIST.map(tool => [tool.id, tool]));

export const toolInfo = (id: string | undefined): ToolInfo | null => (id ? byId.get(id) ?? null : null);

/** 계산기 정의가 자기 정보를 가져올 때 쓴다. 목록에 없으면 바로 드러나게 던진다. */
export function infoOf(id: string): ToolInfo {
  const info = byId.get(id);
  if (!info) throw new Error(`목록(list.ts)에 없는 계산기: ${id}`);
  return info;
}

/**
 * 개념에 맞는 계산기 하나. 그 개념을 앞쪽에 적어 둔 계산기를 먼저 고르고, 같으면 목록의 앞쪽을 고른다.
 * 개념 화면이 "계산해 보기" 한 줄을 달 때 쓴다. 맞는 것이 없으면 null이다.
 */
export function toolForConcept(slug: string): ToolInfo | null {
  let best: ToolInfo | null = null;
  let rank = Infinity;
  for (const tool of TOOL_LIST) {
    const at = tool.concepts.findIndex(ref => ref.slug === slug);
    if (at >= 0 && at < rank) {
      best = tool;
      rank = at;
    }
  }
  return best;
}

/** 이어서 쓸 계산기. 아직 없는 계산기는 뺀다. */
export const nextTools = (tool: ToolInfo): ToolInfo[] => tool.next.flatMap(id => byId.get(id) ?? []);

/** 띄어쓰기와 대소문자를 무시하고 견준다. */
const plain = (text: string) => text.toLowerCase().replace(/\s+/g, "");

/**
 * 찾는 말에 맞는 계산기. 이름이 맞는 것, 다른 말(keywords)이 맞는 것, 설명에 든 것 차례다.
 * 찾는 말이 비었으면 모두 돌려준다.
 */
export function findTools(query: string): ToolInfo[] {
  const needle = plain(query);
  if (!needle) return TOOL_LIST;
  const rank = (tool: ToolInfo) => {
    if (plain(tool.name).includes(needle)) return 0;
    if (tool.keywords.some(word => plain(word).includes(needle) || needle.includes(plain(word)))) return 1;
    return plain(tool.short).includes(needle) || plain(tool.description).includes(needle) ? 2 : 3;
  };
  return TOOL_LIST.map(tool => ({ tool, rank: rank(tool) })).filter(item => item.rank < 3).sort((a, b) => a.rank - b.rank).map(item => item.tool);
}
