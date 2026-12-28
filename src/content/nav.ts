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
  /**
   * 구역 탭에 두지 않고 이 화면 안에서 들어가는 화면. 탭에서는 이 화면이 켜져 보인다.
   * 전체 메뉴와 검색에는 따로 보인다. 탭이 늘어 휴대폰에서 가려지지 않게 하려고 둔다.
   */
  within?: string;
  /** 이름과 설명에 없지만 이 화면을 찾을 때 치는 말. 전체 메뉴와 검색이 함께 쓴다. */
  words?: string[];
}

/** 메뉴를 정할 때 보는 자료 상태. 서버의 자료 상태 알림(GET /meta/capabilities)에서 온다. */
export interface NavData {
  /** 실제 상품 자료가 있어 상품 찾기와 비교를 열어도 되는지 */
  funds: boolean;
}

export interface NavSection {
  id: "today" | "learn" | "cert" | "lab" | "tools" | "market" | "community" | "account" | "service";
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
    pages: [{ to: "/today", label: "오늘의 학습", desc: "날마다 새로 나오는 5문제와 복습", words: ["퀴즈", "문제", "매일"] }],
  },
  {
    id: "learn",
    label: "배우기",
    short: "배우기",
    pages: [
      { to: "/courses", label: "학습 과정", desc: "처음부터 순서대로 따라가는 개념", also: ["/course", "/roadmap"], words: ["입문", "커리큘럼", "강의", "순서"] },
      { to: "/learn", label: "개념 학습", desc: "개념마다 그림, 설명, 확인 문제", words: ["공부", "주식", "채권", "파생상품"] },
      { to: "/glossary", label: "용어 사전", desc: "주식과 금융 용어를 쉬운 말로", words: ["단어", "뜻", "PER", "ETF"] },
      { to: "/glossary/cards", label: "단어 카드", desc: "용어를 카드로 넘기며 외우기", within: "/glossary", words: ["암기", "플래시카드", "외우기"] },
      { to: "/bookmarks", label: "책갈피", desc: "다시 보려고 담아 둔 것", within: "/learn", words: ["저장", "담기", "북마크"] },
      { to: "/academy", label: "단계별 퀴즈", desc: "초급부터 고급까지, 미니게임도", words: ["게임", "투자 사기", "레버리지"] },
      { to: "/investing-roadmap", label: "투자 로드맵", desc: "무엇부터 공부할지와 점검 기준", words: ["순서", "기법"] },
    ],
  },
  {
    id: "cert",
    label: "투운사 시험",
    short: "투운사",
    pages: [
      { to: "/academy/cert-lab", label: "투운사 시험", desc: "과목별 문제, 오답 복습, 모의고사", words: ["투자자산운용사", "자격증", "기출", "시험일"] },
      { to: "/academy/cert-lab/notes", label: "핵심 정리", desc: "단원별로 외울 것을 가리고 외우기", words: ["투자자산운용사", "요약", "암기"] },
      { to: "/academy/cert-lab/formulas", label: "공식집", desc: "계산 공식과 숫자로 푼 예", words: ["투자자산운용사", "듀레이션", "계산 문제"] },
    ],
  },
  {
    id: "lab",
    label: "투자 실험실",
    short: "실험실",
    pages: [
      { to: "/lab", label: "실험실 홈", desc: "모든 실험을 한 화면에서 고르기", words: ["모의투자"] },
      { to: "/replay", label: "차트 복기", desc: "지난 장면에서 판단하고 근거 적기", words: ["모의투자", "환전", "대출 금리"] },
      { to: "/predict", label: "예측 챌린지", desc: "가려진 차트의 다음 방향 맞히기", words: ["게임", "오를까", "내릴까"] },
      { to: "/studio", label: "전략 백테스트", desc: "내 규칙을 비용까지 빼고 과거로 검증", words: ["매매 규칙", "이동평균"] },
      { to: "/chart-lab", label: "차트 작도", desc: "그은 추세선이 실제로 맞았는지 확인", words: ["추세선", "지지선", "저항선"] },
      { to: "/practice", label: "시장 충격 실험", desc: "금리나 주가가 변할 때 내 배분의 손익", words: ["폭락", "시뮬레이션", "자산 배분"] },
      { to: "/protocol", label: "주문 통신 실험", desc: "주문이 거래소까지 오가는 전문을 보고 고장 내 보기", within: "/lab", words: ["FIX", "전문", "프로토콜", "체결", "재전송", "증권사"] },
      { to: "/quant", label: "시장 국면", desc: "모델이 본 지금 시장의 상태", within: "/lab", words: ["퀀트", "레짐"] },
      { to: "/models", label: "모델 실험실", desc: "공부용으로 만든 작은 모델 써 보기", within: "/lab", words: ["인공지능", "AI", "머신러닝"] },
      { to: "/me/bias-report", label: "편향 리포트", desc: "내 판단이 어느 쪽으로 쏠리는지", within: "/lab", words: ["버릇", "심리"] },
    ],
  },
  {
    id: "tools",
    label: "도구",
    short: "도구",
    pages: [
      { to: "/tools", label: "계산기", desc: "이자, 대출, 투자 비용을 바로 계산", words: ["예금", "적금", "환전", "복리", "세금", "배당", "물타기", "평균 단가"] },
      { to: "/reader", label: "기사 읽기", desc: "붙여 넣은 기사의 용어를 그 자리에서 풀이", words: ["뉴스", "신문", "경제 기사"] },
      { to: "/wealth", label: "보유 자산 점검", desc: "가진 자산의 쏠림과 한 해 보수", words: ["포트폴리오", "내 자산", "수수료"] },
    ],
  },
  {
    id: "market",
    label: "시장과 ETF",
    short: "시장",
    pages: [
      { to: "/market", label: "시장 지표", desc: "실제 환율, 금리, 물가의 흐름", words: ["달러", "원달러", "주가", "차트", "국채"] },
      { to: "/market/calendar", label: "경제 일정", desc: "금리 결정과 물가 발표가 언제인지", words: ["FOMC", "금통위", "고용", "달력"] },
      { to: "/guide", label: "ETF 가이드", desc: "ETF를 처음 고를 때 읽는 글", words: ["상장지수펀드", "펀드"] },
      { to: "/etf", label: "ETF 둘러보기", desc: "주제별로 훑어보기", needs: "funds" },
      { to: "/funds", label: "상품 찾기", desc: "보수, 순자산, 분류로 찾기", needs: "funds" },
      { to: "/compare", label: "나란히 비교", desc: "최대 네 개까지 한 표로", needs: "funds" },
    ],
  },
  {
    id: "community",
    label: "커뮤니티",
    short: "커뮤니티",
    pages: [{ to: "/community", label: "커뮤니티", desc: "공부 기록과 질문 나누기", words: ["게시판", "대화방", "스터디"] }],
  },
];

export const ACCOUNT: NavSection = {
  id: "account",
  label: "내 정보",
  short: "내 정보",
  pages: [
    { to: "/me", label: "내 학습", desc: "진도, 오답, 복습 일정, 노트", words: ["메모", "책갈피", "배지", "도토리", "틀린 문제"] },
    { to: "/me/weekly", label: "주간 리포트", desc: "지난 한 주에 한 것과 이번 주에 할 것", words: ["지난주", "돌아보기", "공유"] },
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

/** 구역 탭에 놓을 화면. 다른 화면 안에서 들어가는 것은 뺀다. */
export const tabPages = (section: NavSection, data: NavData): NavPage[] => shownPages(section, data).filter(page => !page.within);

const squeeze = (text: string) => text.toLowerCase().replace(/\s+/g, "");

/** 전체 메뉴에서 찾기. 이름, 설명, 찾는 말에서 띄어쓰기를 무시하고 찾는다. 빈 말이면 모두 맞는다. */
export function pageMatches(page: NavPage, query: string): boolean {
  const needle = squeeze(query);
  return needle === "" || [page.label, page.desc, ...(page.words ?? [])].some(text => squeeze(text).includes(needle));
}

/** 다른 화면에서 이 주소로 가는 링크를 보여 줘도 되는지. 메뉴에 없는 주소(상세 화면 등)는 속한 화면을 따른다. */
export function linkShown(to: string, data: NavData): boolean {
  const page = locate(to.split(/[?#]/)[0])?.page;
  return !page || isShown(page, data);
}
