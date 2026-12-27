import type { EconCategory, EconCountry, EconKind } from "../api/econCalendar";

/**
 * 경제 일정의 종류마다 화면에 적는 말. 날짜와 시각은 서버(GET /market/calendar)가 주고, 여기에는 무엇을 발표하는지와
 * 읽는 법만 둔다. 예상치, 전망, 오르거나 내릴 것이라는 말은 적지 않는다.
 */

export interface KindCopy {
  kind: EconKind;
  /** 서버가 주는 종류 이름과 같다. 일정을 받기 전(정적 HTML)에 제목으로 쓴다. */
  name: string;
  /** 달력 칸에 들어가는 짧은 이름 */
  short: string;
  /** 무엇을 발표하나: 두 문장 */
  what: [string, string];
  /** 왜 기다리나 */
  why: string;
  /** 숫자가 나오면 어디를 먼저 보나 */
  look: string[];
  /** 지난번 값을 찾을 시장 시리즈. 쌓아 둔 자료가 없는 종류는 null이다. */
  last: { seriesId: string; note: string } | null;
  concepts: { to: string; label: string }[];
  terms: { to: string; label: string }[];
}

const RATE_CONCEPTS = [{ to: "/learn/base-rate-policy", label: "기준금리 결정 읽기" }, { to: "/learn/interest-rates", label: "금리" }];
const CALENDAR_CONCEPT = { to: "/learn/indicator-calendar", label: "경제지표 일정과 예상치" };

export const KIND_COPY: KindCopy[] = [
  {
    kind: "US_FOMC", name: "미국 연준 회의(FOMC)", short: "미국 연준",
    what: [
      "미국의 중앙은행인 연준이 기준금리(연방기금금리 목표 범위)를 그대로 둘지 바꿀지 정해 성명으로 알려요.",
      "성명이 나오고 30분 뒤에 의장이 기자회견을 열어 그렇게 정한 까닭을 설명해요.",
    ],
    why: "달러로 빌리는 돈의 값이 여기서 정해져요. 미국 금리는 다른 나라의 금리와 환율, 채권과 주식 값을 매기는 기준으로 널리 쓰여서 전 세계가 함께 지켜봐요.",
    look: [
      "금리를 그대로 뒀는지, 올렸는지, 내렸는지와 그 폭을 먼저 봐요.",
      "성명에서 지난번과 달라진 문장을 찾아봐요. 물가와 고용을 어떻게 보는지가 거기에 담겨요.",
      "경제전망 요약이 함께 나오는 회의라면 위원들이 적어 낸 금리와 물가, 성장 전망의 가운데 값을 봐요.",
    ],
    last: { seriesId: "US_EFFR", note: "은행끼리 하룻밤 돈을 빌려준 실제 금리예요. 연준이 정한 목표 범위를 따라 움직이고, 목표 범위 자체는 연준 화면에서 볼 수 있어요." },
    concepts: [...RATE_CONCEPTS, CALENDAR_CONCEPT],
    terms: [{ to: "/glossary/fomc", label: "FOMC" }, { to: "/glossary/base-rate", label: "기준금리" }, { to: "/glossary/quantitative-easing", label: "양적완화" }],
  },
  {
    kind: "US_CPI", name: "미국 소비자물가", short: "미국 물가",
    what: [
      "미국 노동통계국이 지난달 소비자물가지수를 발표해요.",
      "도시에 사는 사람들이 사는 물건과 서비스 값이 한 달 전, 1년 전보다 얼마나 달라졌는지를 지수로 보여 줘요.",
    ],
    why: "연준은 물가 안정을 목표로 금리를 정해요. 물가가 어떻게 움직였는지가 다음 금리 결정의 중요한 재료라서 금리 결정만큼 많이 기다려요.",
    look: [
      "1년 전 같은 달보다 몇 퍼센트 올랐는지를 먼저 봐요.",
      "값이 크게 출렁이는 식품과 에너지를 뺀 근원 물가를 함께 봐요.",
      "한 달 전보다 얼마나 달라졌는지도 봐요. 1년 전과 견준 값은 작년 숫자에 따라 달라 보일 수 있어요.",
    ],
    last: { seriesId: "US_CPI_YOY", note: "1년 전 같은 달과 견준 상승률이에요. 계절조정을 하지 않은 전체 품목 지수로 계산했어요." },
    concepts: [{ to: "/learn/cpi-reading", label: "소비자물가지수 읽기" }, { to: "/learn/inflation-prices", label: "물가와 인플레이션" }, CALENDAR_CONCEPT],
    terms: [{ to: "/glossary/cpi", label: "소비자물가지수" }, { to: "/glossary/inflation", label: "인플레이션" }],
  },
  {
    kind: "US_JOBS", name: "미국 고용", short: "미국 고용",
    what: [
      "미국 노동통계국이 지난달 고용 상황을 발표해요.",
      "농업을 뺀 일자리가 몇 개 늘거나 줄었는지와 실업률, 시간당 임금이 함께 나와요.",
    ],
    why: "연준의 두 목표가 물가 안정과 최대 고용이에요. 일자리와 임금은 소비와 물가로 이어져서, 금리 결정을 읽을 때 물가와 나란히 봐요.",
    look: [
      "농업을 뺀 일자리가 한 달 사이 얼마나 늘었는지를 먼저 봐요.",
      "실업률이 지난달과 견주어 어떻게 달라졌는지 봐요.",
      "앞선 두 달의 숫자가 얼마나 고쳐졌는지도 봐요. 처음 나온 숫자는 나중에 자주 바뀌어요.",
    ],
    last: null,
    concepts: [{ to: "/learn/employment-indicators", label: "고용 지표 읽기" }, CALENDAR_CONCEPT],
    terms: [{ to: "/glossary/recession", label: "경기침체" }],
  },
  {
    kind: "US_GDP", name: "미국 국내총생산", short: "미국 성장",
    what: [
      "미국 경제분석국이 분기 국내총생산을 발표해요.",
      "한 분기 동안 미국 안에서 만든 물건과 서비스의 값이 앞 분기보다 얼마나 늘었는지를 1년 치로 바꿔(연율) 보여 줘요.",
    ],
    why: "경제 전체가 커지고 있는지 줄고 있는지를 한 숫자로 보여 줘요. 같은 분기의 값을 속보치, 잠정치, 확정치로 세 번 내는데, 처음 나오는 속보치를 가장 많이 기다려요.",
    look: [
      "물가가 오른 만큼을 뺀 실질 성장률(앞 분기와 견준 연율)을 먼저 봐요.",
      "소비, 투자, 정부 지출, 순수출 가운데 무엇이 성장을 끌었는지 봐요.",
      "잠정치와 확정치라면 앞서 나온 숫자에서 얼마나 고쳐졌는지를 봐요.",
    ],
    last: null,
    concepts: [{ to: "/learn/business-cycle", label: "경기와 GDP" }, CALENDAR_CONCEPT],
    terms: [{ to: "/glossary/gdp", label: "GDP" }, { to: "/glossary/recession", label: "경기침체" }],
  },
  {
    kind: "KR_BOK", name: "한국은행 통화정책방향 결정회의", short: "한국은행",
    what: [
      "한국은행 금융통화위원회가 기준금리를 그대로 둘지 바꿀지 정해요.",
      "결정문을 내고, 총재가 기자간담회에서 그렇게 정한 까닭을 설명해요.",
    ],
    why: "예금과 대출 금리가 이 금리를 따라 움직여요. 원화로 저축하거나 빌린 사람에게 가장 가까운 금리 결정이에요.",
    look: [
      "기준금리를 그대로 뒀는지, 올렸는지, 내렸는지를 먼저 봐요.",
      "위원 모두가 같은 뜻이었는지, 다른 의견이 있었는지 봐요.",
      "결정문에서 물가와 성장, 가계부채를 어떻게 봤는지 읽어 봐요.",
    ],
    last: { seriesId: "BOK_BASE_RATE", note: "한국은행 경제통계시스템에서 받은 기준금리예요." },
    concepts: [...RATE_CONCEPTS, { to: "/learn/real-interest-rate", label: "명목금리와 실질금리" }],
    terms: [{ to: "/glossary/monetary-policy-committee", label: "금융통화위원회" }, { to: "/glossary/base-rate", label: "기준금리" }],
  },
  {
    kind: "KR_CPI", name: "한국 소비자물가", short: "한국 물가",
    what: [
      "국가데이터처가 지난달 소비자물가동향을 발표해요.",
      "가계가 사는 물건과 서비스 값이 한 달 전, 1년 전보다 얼마나 달라졌는지를 지수로 보여 줘요.",
    ],
    why: "한국은행은 물가 상승률 목표를 두고 기준금리를 정해요. 장바구니 물가가 어떻게 움직였는지가 다음 금리 결정의 재료가 돼요.",
    look: [
      "1년 전 같은 달보다 몇 퍼센트 올랐는지를 먼저 봐요.",
      "농산물과 석유류를 뺀 근원 물가를 함께 봐요.",
      "자주 사는 품목만 모은 생활물가가 전체와 얼마나 다른지 봐요.",
    ],
    last: null,
    concepts: [{ to: "/learn/cpi-reading", label: "소비자물가지수 읽기" }, { to: "/learn/inflation-prices", label: "물가와 인플레이션" }],
    terms: [{ to: "/glossary/cpi", label: "소비자물가지수" }, { to: "/glossary/inflation", label: "인플레이션" }],
  },
  {
    kind: "KR_JOBS", name: "한국 고용", short: "한국 고용",
    what: [
      "국가데이터처가 지난달 고용동향을 발표해요.",
      "취업자가 1년 전 같은 달보다 몇 명 늘거나 줄었는지와 고용률, 실업률이 함께 나와요.",
    ],
    why: "일자리는 가계의 소득과 소비로 이어져요. 경기가 어떤지 읽을 때 성장률과 함께 봐요.",
    look: [
      "취업자가 1년 전 같은 달보다 얼마나 늘었는지를 먼저 봐요.",
      "고용률과 실업률을 함께 봐요. 일자리를 찾지 않는 사람이 늘면 실업률만 낮아질 수 있어요.",
      "나이대와 산업별로 어디에서 늘고 줄었는지 봐요.",
    ],
    last: null,
    concepts: [{ to: "/learn/employment-indicators", label: "고용 지표 읽기" }],
    terms: [{ to: "/glossary/recession", label: "경기침체" }],
  },
  {
    kind: "KR_GDP", name: "한국 국내총생산", short: "한국 성장",
    what: [
      "한국은행이 분기 실질 국내총생산을 발표해요.",
      "한 분기 동안 나라 안에서 만든 물건과 서비스의 값이 앞 분기와 1년 전보다 얼마나 늘었는지 보여 줘요.",
    ],
    why: "경제 전체가 커지고 있는지 줄고 있는지를 한 숫자로 보여 줘요. 분기가 끝나고 가장 먼저 나오는 속보치를 많이 기다려요.",
    look: [
      "앞 분기보다 몇 퍼센트 늘었는지를 먼저 봐요.",
      "민간소비, 투자, 수출 가운데 무엇이 성장을 끌었는지 봐요.",
      "1년 전 같은 분기와 견준 값도 함께 봐요.",
    ],
    last: null,
    concepts: [{ to: "/learn/business-cycle", label: "경기와 GDP" }],
    terms: [{ to: "/glossary/gdp", label: "GDP" }, { to: "/glossary/recession", label: "경기침체" }],
  },
  {
    kind: "EU_ECB", name: "유럽중앙은행 통화정책회의", short: "유럽중앙은행",
    what: [
      "유로를 쓰는 나라들의 중앙은행인 유럽중앙은행이 정책금리를 그대로 둘지 바꿀지 정해 알려요.",
      "결정이 나오고 30분 뒤에 총재가 기자회견을 열어 그렇게 정한 까닭을 설명해요.",
    ],
    why: "유로로 빌리는 돈의 값이 여기서 정해져요. 유로와 달러의 금리 차이는 환율을 읽을 때 함께 보는 재료예요.",
    look: [
      "예금금리를 비롯한 정책금리 셋을 그대로 뒀는지, 바꿨는지를 먼저 봐요.",
      "결정문에서 물가를 어떻게 보는지 읽어 봐요.",
      "분기에 한 번 함께 나오는 물가와 성장 전망이 지난번과 얼마나 달라졌는지 봐요.",
    ],
    last: null,
    concepts: [...RATE_CONCEPTS, { to: "/learn/exchange-rates", label: "환율" }],
    terms: [{ to: "/glossary/base-rate", label: "기준금리" }, { to: "/glossary/quantitative-easing", label: "양적완화" }],
  },
];

export const kindCopy = (kind: EconKind) => KIND_COPY.find(item => item.kind === kind);

export const COUNTRIES: { value: EconCountry; label: string }[] = [
  { value: "KR", label: "한국" },
  { value: "US", label: "미국" },
  { value: "EU", label: "유로 지역" },
];

export const CATEGORIES: { value: EconCategory; label: string }[] = [
  { value: "RATE", label: "금리 결정" },
  { value: "PRICE", label: "물가" },
  { value: "JOBS", label: "고용" },
  { value: "GROWTH", label: "성장" },
];

export const countryLabel = (country: EconCountry) => COUNTRIES.find(item => item.value === country)?.label ?? country;
export const categoryLabel = (category: EconCategory) => CATEGORIES.find(item => item.value === category)?.label ?? category;

/** 화면 맨 아래에 적는, 자료를 어떻게 모았는지 */
export const CALENDAR_NOTE =
  "날짜는 발표하는 기관의 공식 화면에서 확인한 것만 실어요. 기관이 일정을 바꾸면 달라질 수 있으니 중요한 날은 공식 화면에서 한 번 더 확인해 주세요. 예상치와 전망은 싣지 않아요.";
