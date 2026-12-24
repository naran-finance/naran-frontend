/**
 * 화면의 이름, 주소, 묶음을 여기 한 곳에서만 정한다.
 * 머리글, 구역 탭, 모바일 메뉴, 푸터, 홈, 브라우저 탭 제목이 이 목록을 함께 쓴다.
 */
export interface NavPage {
  to: string;
  label: string;
  desc: string;
  /** 이 화면에 딸린 다른 주소 */
  also?: string[];
  /** 이 자료가 실제일 때만 메뉴와 검색에 보인다. 없을 때도 주소로는 열린다. 구역의 첫 화면에는 두지 않는다. */
  needs?: keyof NavData;
}

/** 메뉴를 정할 때 보는 자료 상태. 서버의 자료 상태 알림(GET /meta/capabilities)에서 온다. */
export interface NavData {
  /** 실제 상품 자료가 있어 상품 찾기와 비교를 열어도 되는지 */
  funds: boolean;
}

export interface NavSection {
  id: "today" | "learn" | "cert" | "lab" | "market" | "community" | "account" | "service";
  label: string;
  /** 머리글과 아래 고정 메뉴에 쓰는 짧은 이름. 화면 제목과 푸터는 label을 쓴다. */
  short: string;
  /** 첫 화면이 그 구역의 대표 화면이다. */
  pages: [NavPage, ...NavPage[]];
}

export const SECTIONS: NavSection[] = [
  {
    id: "today",
    label: "오늘의 학습",
    short: "오늘",
    pages: [{ to: "/today", label: "오늘의 학습", desc: "하루 5문제와 복습" }],
  },
  {
    id: "learn",
    label: "배우기",
    short: "배우기",
    pages: [
      { to: "/courses", label: "학습 과정", desc: "순서대로 따라가는 개념", also: ["/course", "/roadmap"] },
      { to: "/learn", label: "개념 학습", desc: "개념 설명과 확인 문제" },
      { to: "/glossary", label: "용어 사전", desc: "주식과 금융 용어 풀이" },
      { to: "/glossary/cards", label: "단어 카드", desc: "넘기며 외우는 금융 용어" },
      { to: "/reader", label: "기사 읽기", desc: "붙여 넣은 글의 용어 풀이" },
      { to: "/tools", label: "계산기", desc: "이자, 대출, 투자 비용을 바로 계산" },
      { to: "/academy", label: "단계별 퀴즈", desc: "초급부터 고급까지" },
      { to: "/investing-roadmap", label: "투자 로드맵", desc: "공부 순서와 점검 기준" },
    ],
  },
  {
    id: "cert",
    label: "투운사 시험",
    short: "투운사",
    pages: [
      { to: "/academy/cert-lab", label: "투운사 시험", desc: "과목별 문제와 모의고사" },
      { to: "/academy/cert-lab/notes", label: "핵심 정리", desc: "단원별로 외울 것과 비교표" },
      { to: "/academy/cert-lab/formulas", label: "공식집", desc: "투운사 계산 공식과 풀이 예" },
    ],
  },
  {
    id: "lab",
    label: "투자 실험실",
    short: "실험실",
    pages: [
      { to: "/lab", label: "실험실 홈", desc: "복기, 예측, 백테스트를 한곳에서" },
      { to: "/replay", label: "차트 복기", desc: "지난 장면에서 판단과 근거 적어 보기" },
      { to: "/predict", label: "예측 챌린지", desc: "가려진 차트의 다음 방향 맞히기" },
      { to: "/studio", label: "전략 백테스트", desc: "비용까지 빼고 과거로 검증" },
      { to: "/chart-lab", label: "차트 작도", desc: "추세선이 실제로 맞았는지 확인" },
      { to: "/practice", label: "시장 충격 실험", desc: "금리나 주가가 변할 때 내 배분의 손익" },
      { to: "/quant", label: "시장 국면", desc: "모델이 본 시장 상태" },
      { to: "/models", label: "모델 실험실", desc: "학습용 모델 직접 써 보기" },
      { to: "/me/bias-report", label: "편향 리포트", desc: "내 판단이 쏠리는 방향" },
    ],
  },
  {
    id: "market",
    label: "ETF와 시장",
    short: "시장",
    pages: [
      { to: "/market", label: "시장 지표", desc: "환율, 금리, 물가, 주식 차트" },
      { to: "/market/calendar", label: "경제 일정", desc: "금리 결정과 물가 발표가 언제인지" },
      { to: "/guide", label: "ETF 가이드", desc: "처음 고를 때 읽는 글" },
      { to: "/wealth", label: "보유 자산 점검", desc: "쏠림과 연간 보수 계산" },
      { to: "/etf", label: "ETF 둘러보기", desc: "주제별로 훑어보기", needs: "funds" },
      { to: "/funds", label: "상품 찾기", desc: "보수, 순자산, 분류로 찾기", needs: "funds" },
      { to: "/compare", label: "나란히 비교", desc: "최대 네 개까지 한 표로", needs: "funds" },
    ],
  },
  {
    id: "community",
    label: "커뮤니티",
    short: "커뮤니티",
    pages: [{ to: "/community", label: "커뮤니티", desc: "공부 기록과 질문 나누기" }],
  },
];

export const ACCOUNT: NavSection = {
  id: "account",
  label: "내 정보",
  short: "내 정보",
  pages: [
    { to: "/me", label: "내 학습", desc: "진도, 오답, 복습 일정" },
    { to: "/me/weekly", label: "주간 리포트", desc: "지난 한 주에 한 것과 이번 주에 할 것" },
    { to: "/notifications", label: "알림", desc: "댓글, 의견의 답, 운영 안내, 경제 일정" },
    { to: "/start", label: "성향 진단", desc: "한 달에 한 번 투자 성향 확인", also: ["/diagnosis", "/result", "/explore", "/product", "/history"] },
    { to: "/settings", label: "계정 설정", desc: "비밀번호, 간편 로그인, 탈퇴" },
  ],
};

/** 서비스 안내. 머리글 메뉴에는 없고 푸터, 전체 메뉴, 검색에서 들어간다. */
export const SERVICE: NavSection = {
  id: "service",
  label: "서비스 안내",
  short: "안내",
  pages: [
    { to: "/about", label: "서비스 소개", desc: "나란이 하는 일과 하지 않는 일" },
    { to: "/pricing", label: "이용 요금", desc: "베타 동안 모두 무료" },
    { to: "/feedback", label: "의견 보내기", desc: "오류, 불편한 점, 바라는 기능" },
    { to: "/terms", label: "이용약관", desc: "서비스를 쓰는 규칙" },
    { to: "/privacy", label: "개인정보 처리방침", desc: "받는 정보와 지키는 방법" },
  ],
};

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/** 주소가 속한 구역과 화면. 겹치면 더 긴 주소를 고른다(/academy보다 /academy/cert-lab). */
export function locate(pathname: string): { section: NavSection; page: NavPage } | null {
  let found: { section: NavSection; page: NavPage } | null = null;
  let length = 0;
  for (const section of [...SECTIONS, ACCOUNT, SERVICE]) {
    for (const page of section.pages) {
      for (const base of [page.to, ...(page.also ?? [])]) {
        if (base.length > length && under(pathname, base)) {
          found = { section, page };
          length = base.length;
        }
      }
    }
  }
  return found;
}

/** 주소에 맞는 화면 이름. 이름이 바뀌어도 링크 글자가 따라오게 할 때 쓴다. */
export const pageLabel = (to: string) => locate(to)?.page.label ?? "";

/** 지금 자료로 메뉴에 보여 줄 화면인지. 자료가 없어 뺀 화면도 locate와 pageLabel은 그대로 찾는다. */
export const isShown = (page: NavPage, data: NavData) => !page.needs || data[page.needs];

/** 구역에서 메뉴, 전체 메뉴, 검색에 보여 줄 화면 */
export const shownPages = (section: NavSection, data: NavData): NavPage[] => section.pages.filter(page => isShown(page, data));

/** 다른 화면에서 이 주소로 가는 링크를 보여 줘도 되는지. 메뉴에 없는 주소(상세 화면 등)는 속한 화면을 따른다. */
export function linkShown(to: string, data: NavData): boolean {
  const page = locate(to.split(/[?#]/)[0])?.page;
  return !page || isShown(page, data);
}
