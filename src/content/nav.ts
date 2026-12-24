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
      { to: "/academy", label: "단계별 퀴즈", desc: "초급부터 고급까지" },
      { to: "/investing-roadmap", label: "투자 로드맵", desc: "공부 순서와 점검 기준" },
    ],
  },
  {
    id: "cert",
    label: "투운사 시험",
    short: "투운사",
    pages: [{ to: "/academy/cert-lab", label: "투운사 시험", desc: "과목별 문제와 모의고사" }],
  },
  {
    id: "lab",
    label: "투자 실험실",
    short: "실험실",
    pages: [
      { to: "/predict", label: "예측 챌린지", desc: "가려진 차트의 다음 방향 맞히기" },
      { to: "/replay", label: "차트 복기", desc: "지난 장면에서 판단과 근거 적어 보기" },
      { to: "/chart-lab", label: "차트 작도", desc: "추세선이 실제로 맞았는지 확인" },
      { to: "/studio", label: "전략 백테스트", desc: "비용까지 빼고 과거로 검증" },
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
      { to: "/etf", label: "ETF 둘러보기", desc: "주제별로 훑어보기" },
      { to: "/funds", label: "상품 찾기", desc: "보수, 순자산, 분류로 찾기" },
      { to: "/compare", label: "나란히 비교", desc: "최대 네 개까지 한 표로" },
      { to: "/wealth", label: "보유 자산 점검", desc: "쏠림과 연간 보수 계산" },
      { to: "/market", label: "시장 지표", desc: "금리, 환율, 주식 차트" },
      { to: "/guide", label: "ETF 가이드", desc: "처음 고를 때 읽는 글" },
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
    { to: "/notifications", label: "알림", desc: "댓글, 의견의 답, 운영 안내" },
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
