import type { GroupId, ToolInfo } from "./types.ts";

/**
 * 계산기의 이름, 주소, 묶음, 한 줄 설명. 목록 화면, 메뉴, 통합 검색, 탭 제목, 개념 화면이 이 목록을 쓴다.
 * 계산 코드는 여기 없다. 계산기를 여는 화면만 그 코드를 따로 불러온다(defs.ts).
 */

export const TOOLS_PATH = "/tools";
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
      { slug: "credit-risk", title: "신용위험과 신용등급" },
    ],
    terms: [
      { slug: "base-rate", title: "기준금리" },
      { slug: "credit-rating", title: "신용등급" },
    ],
    next: ["loan-refinance", "real-return", "savings-goal"],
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
