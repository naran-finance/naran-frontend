export type Tier = "FREE" | "PRO";

export interface QuizItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  xp: number;
  explanation: string;
  sourceLabel: string;
}

export interface AcademyWorld {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  tier: Tier;
  estimatedMinutes: number;
  keyFacts: { label: string; value: string }[];
  concepts: { heading: string; body: string }[];
  developerNote: string;
  quizzes: QuizItem[];
}

export interface RegulationCard {
  id: string;
  scenario: string;
  isAllowed: boolean;
  verdict: string;
  reason: string;
  category: string;
}

export const PRO_UNLOCK_XP = 300;

export const ACADEMY_WORLDS: AcademyWorld[] = [
  {
    id: "securities-basics",
    code: "W1",
    title: "증권업 기초, 금감원/금융위 규제",
    subtitle: "투자중개, 자문, 일임, 시세 재배포의 법적 경계",
    tier: "FREE",
    estimatedMinutes: 8,
    keyFacts: [
      { label: "금융투자업 6종", value: "매매, 중개, 집합투자, 자문, 일임, 신탁" },
      { label: "시세 재배포", value: "KRX/코스콤 별도 라이선스 필수" },
      { label: "유사투자자문 한계", value: "단방향, 불특정, 개별성 없음" },
    ],
    concepts: [
      {
        heading: "왜 증권 기능은 금감원, 금융위 인가가 필요한가?",
        body: "고객의 돈과 시장 질서가 걸린 영역이라, 자본시장법이 투자매매, 중개, 자문, 일임, 신탁 등을 인가, 등록 대상으로 통제합니다. 개발자가 만드는 앱이라도 타인 계좌로 주문을 대신 넣거나(일임), 유료 양방향으로 종목 신호를 주면(자문) 불법이 됩니다.",
      },
      {
        heading: "개인 개발자가 100% 합법으로 만들 수 있는 영역",
        body: "공공데이터(T+1 일봉/ETF/ECOS/DART), 가상, 합성 데이터 시뮬레이션, 수수료, 세금, 손익 계산기, 그리고 사용자 본인 PC에서 본인 API 키로 실행하는 오픈소스 BYOK 도구입니다.",
      },
      {
        heading: "사전교육과 모의거래 제도",
        body: "개인투자자가 고위험 파생상품을 처음 거래할 때는 금융투자교육원 사전교육(일반 1시간+, 미경험, 고령자 3시간+)과 모의거래(일반 3시간+, 미경험, 고령자 최대 10시간) 이수가 필요합니다.",
      },
    ],
    developerNote:
      "실무 개발자는 요구사항을 받자마자 '이 데이터가 실시간 KRX 재배포인가? 이 기능이 자문/일임 경계를 넘는가?'를 먼저 설계 문서(ADR)에 적어 둡니다.",
    quizzes: [
      {
        id: "w1-q1",
        question: "개인 개발자가 KIS OpenAPI로 받은 실시간 호가를 공개 웹사이트에 모든 방문자에게 보여 주면 어떻게 되나요?",
        options: [
          "무료 API라서 문제없다",
          "출처만 표기하면 합법이다",
          "KRX/코스콤 시세 재배포 위반 및 약관 차단 대상이다",
          "회원가입 로그인만 붙이면 합법이다",
        ],
        correctIndex: 2,
        xp: 25,
        explanation: "증권사 OpenAPI 실시간 시세는 본인 이용 전용입니다. 제3자에게 화면으로 공개하면 별도 실시간 시세 이용 계약이 필요하며 약관 위반으로 계정이 정지될 수 있습니다.",
        sourceLabel: "KRX, 증권사 OpenAPI 이용약관",
      },
      {
        id: "w1-q2",
        question: "개정 자본시장법상 '유사투자자문업' 신고만으로 할 수 있는 것은?",
        options: [
          "유료 오픈채팅방에서 1:1 종목 상담",
          "단방향 채널에서 불특정 다수에게 개별성 없는 투자 정보 게시",
          "고객 API 키를 서버에 저장해 자동매매 대행",
          "개별 고객 자산에 맞춘 유료 종목 픽 푸시",
        ],
        correctIndex: 1,
        xp: 25,
        explanation: "양방향 유료 소통이나 개별 맞춤형 매매 조언은 미등록 투자자문업(형사처벌 대상)이며, 타인 계좌 대리 운용은 투자일임업 인가가 필요합니다.",
        sourceLabel: "자본시장법 (유사투자자문, 투자자문 구분)",
      },
      {
        id: "w1-q3",
        question: "국내 일반 코스피/코스닥 주식을 매도할 때(2026년 기준) 적용되는 실효 증권거래세(+농특세)율은?",
        options: ["0.05%", "0.15%", "0.20%", "0.35%"],
        correctIndex: 2,
        xp: 25,
        explanation: "2026년 1월 1일 이후 매도분부터 코스피(거래세 0.05% + 농특세 0.15%)와 코스닥(거래세 0.20%) 모두 실효 0.20%입니다.",
        sourceLabel: "2026년 국내 증권거래세율",
      },
    ],
  },
  {
    id: "etf-leverage",
    code: "W2",
    title: "ETF, 레버리지, 인버스 해부",
    subtitle: "총보수, 괴리율, 기본예탁금, 일간 복리 재조정",
    tier: "FREE",
    estimatedMinutes: 8,
    keyFacts: [
      { label: "레버리지 기본예탁금", value: "기본 1,000만 원 (완화 500만 / 강화 2,000만)" },
      { label: "핵심 비용 지표", value: "총보수 + 기타비용 + 매매중개수수료" },
      { label: "일간 재조정 주의", value: "2배 ETF는 누적 2배가 아니라 '하루 수익률의 2배'" },
    ],
    concepts: [
      {
        heading: "ETF(상장지수펀드)와 NAV, 괴리율",
        body: "ETF는 거래소에서 주식처럼 사고파는 펀드입니다. 실제 순자산가치(NAV)와 시장 거래가(종가)의 차이를 괴리율이라고 하며, 유동성이 적거나 해외 시차 구간일수록 괴리율이 커질 수 있습니다.",
      },
      {
        heading: "레버리지 ETF가 횡보장에서 녹는 이유 (Volatility Drag)",
        body: "기초지수가 첫날 +10%(100→110), 다음날 -9.09%(110→100)로 제자리여도, 일간 2배 ETF는 첫날 +20%(100→120), 다음날 -18.18%(120→98.18)로 손실이 발생합니다. 아래 '레버리지 10일 게임'으로 직접 눌러 보세요.",
      },
      {
        heading: "레버리지 ETP 개인투자자 기본예탁금",
        body: "신규 투자자는 기본 2단계 1,000만 원이 적용됩니다. 거래 요건 충족 시 500만 원(1단계) 완화, 미수동결, 불공정거래 이력 등 위험 요건 시 2,000만 원(3단계)이 요구됩니다.",
      },
    ],
    developerNote:
      "ETF 데이터 모델에서는 총보수, 배수, 분류가 공공 API 응답에 비어 있을 수 있으므로, 추정값은 반드시 classificationInferred=true로 분리 표시하고 모르는 배수를 1.0으로 채우면 안 됩니다.",
    quizzes: [
      {
        id: "w2-q1",
        question: "신규 개인투자자가 국내 레버리지 ETF/ETN을 거래할 때 기본 적용되는(2단계) 기본예탁금은?",
        options: ["100만 원", "500만 원", "1,000만 원", "3,000만 원"],
        correctIndex: 2,
        xp: 25,
        explanation: "일반 신규 개인투자자는 2단계 1,000만 원이 기본 적용됩니다(조건부 완화 500만 원, 강화 2,000만 원).",
        sourceLabel: "레버리지 ETP 기본예탁금 제도",
      },
      {
        id: "w2-q2",
        question: "기초지수가 100에서 +10% 후 다시 -10% 움직이면(최종 99), 일간 2배 레버리지 ETF의 대략적인 결과는?",
        options: ["100 (본전)", "99 (원본과 동일)", "96 (원본보다 더 크게 하락)", "102 (상승)"],
        correctIndex: 2,
        xp: 30,
        explanation: "100 × 1.20 × 0.80 = 96.0입니다. 변동성이 큰 횡보장에서 '일간 2배' 구조는 복리 효과로 누적 수익률이 크게 깎입니다.",
        sourceLabel: "일간 재조정(Volatility Drag) 수식",
      },
      {
        id: "w2-q3",
        question: "ETF 비교 화면에서 NAV가 10,000원인데 시장 가격이 10,200원에 거래된다면 괴리율은?",
        options: ["+2.0% (할증)", "-2.0% (할인)", "+0.2%", "0%"],
        correctIndex: 0,
        xp: 25,
        explanation: "괴리율 = (시장가격 - NAV) / NAV × 100 = (10,200 - 10,000) / 10,000 × 100 = +2.0%입니다.",
        sourceLabel: "ETF 괴리율 공식",
      },
    ],
  },
  {
    id: "futures-kospi200",
    code: "W3",
    title: "선물, KOSPI 200 승수와 증거금",
    subtitle: "일반 25만 원 vs 미니 5만 원, 일일정산, 마진콜",
    tier: "FREE",
    estimatedMinutes: 10,
    keyFacts: [
      { label: "KOSPI 200 선물 승수", value: "일반 25만 원 / 미니 5만 원" },
      { label: "선물 기본예탁금", value: "1,000만 원 (선물, 옵션 매수 전용)" },
      { label: "사전교육, 모의거래", value: "일반 교육 1h + 모의 3h (미경험, 고령 3~10h)" },
    ],
    concepts: [
      {
        heading: "KOSPI 200이란?",
        body: "유가증권시장(KOSPI)을 대표하는 200개 종목으로 구성한 지수입니다. 선물과 옵션의 대표적인 기초자산으로 쓰이며, '200'이라는 숫자가 바로 이 코스피200 지수를 뜻합니다.",
      },
      {
        heading: "승수(Multiplier) 계산: 1pt 움직이면 얼마인가?",
        body: "KOSPI 200 일반 선물 1계약의 승수는 25만 원입니다. 지수가 400.00일 때 1계약 명목 금액은 400 × 25만 원 = 1억 원이고, 1pt 움직이면 ±25만 원 손익이 납니다. 미니 KOSPI 200 선물은 승수가 5만 원(1/5 크기)입니다.",
      },
      {
        heading: "증거금, 일일정산(Mark-to-Market), 추가증거금(마진콜)",
        body: "선물은 명목 금액 전액이 아니라 일부(증거금)만 넣고 거래합니다. 매일 장 마감 후 종가로 손익을 정산하며, 유지증거금 밑으로 떨어지면 추가증거금 납부 요구(마진콜)가 발생하고 미납 시 반대매매로 강제 청산됩니다.",
      },
    ],
    developerNote:
      "파생 백엔드는 반드시 부동소수점(double)을 피하고 BigDecimal과 정수 원(KRW) 단위, 일일정산 배치 재실행 멱등성(Idempotency), 그리고 장 마감 시세 확정 순서를 강제해야 합니다.",
    quizzes: [
      {
        id: "w3-q1",
        question: "일반 KOSPI 200 선물(승수 25만 원)을 1계약 매수했는데 지수가 2.5pt 상승하면 손익은?",
        options: ["+12만 5천 원", "+25만 원", "+62만 5천 원", "+250만 원"],
        correctIndex: 2,
        xp: 30,
        explanation: "2.5pt × 250,000원 = +625,000원입니다. 같은 변동이 미니 선물(승수 5만 원)이면 +125,000원입니다.",
        sourceLabel: "KRX KOSPI 200 선물 계약명세",
      },
      {
        id: "w3-q2",
        question: "개인투자자가 선물 거래와 옵션 매수 전용 계좌를 개설할 때 필요한 기본예탁금은?",
        options: ["500만 원", "1,000만 원", "2,000만 원", "5,000만 원"],
        correctIndex: 1,
        xp: 25,
        explanation: "선물 및 옵션 매수 전용은 기본예탁금 1,000만 원, 옵션 매도를 포함한 전체 파생상품은 2,000만 원입니다.",
        sourceLabel: "KRX, 금융투자협회 파생 기본예탁금",
      },
      {
        id: "w3-q3",
        question: "금융투자교육원 파생상품 사전교육과 모의거래 시간(공격투자형+경험자 기준)으로 맞는 것은?",
        options: ["교육 1시간 + 모의 3시간", "교육 10분 + 모의 없음", "교육 20시간 + 모의 40시간", "모의거래만 1시간"],
        correctIndex: 0,
        xp: 25,
        explanation: "경험이 있는 일반 투자자는 사전교육 1시간 + 모의거래 3시간이며, 투자 미경험자, 고령자 등은 3~10시간까지 강화됩니다.",
        sourceLabel: "금융투자교육원 사전교육 안내",
      },
    ],
  },
  {
    id: "options-call-put",
    code: "W4",
    title: "옵션, 콜, 풋, 프리미엄",
    subtitle: "권리를 사는 것(손실 제한) vs 의무를 지는 것(손실 무제한)",
    tier: "FREE",
    estimatedMinutes: 10,
    keyFacts: [
      { label: "KOSPI 200 옵션 승수", value: "일반 25만 원 / 미니 5만 원" },
      { label: "콜(Call) / 풋(Put)", value: "콜 = 살 권리 / 풋 = 팔 권리" },
      { label: "옵션 매도 기본예탁금", value: "2,000만 원 (무제한 손실 위험)" },
    ],
    concepts: [
      {
        heading: "콜옵션과 풋옵션 한 줄 정리",
        body: "콜옵션 매수는 '정해진 가격(행사가)에 살 권리'라서 지수가 오를수록 유리하고, 풋옵션 매수는 '정해진 가격에 팔 권리'라서 지수가 내릴수록 유리합니다. 권리를 행사할지 포기할지 선택할 수 있으므로 매수자의 최대 손실은 지불한 프리미엄으로 제한됩니다.",
      },
      {
        heading: "프리미엄 = 내재가치 + 시간가치",
        body: "만기 시점에는 시간가치가 0이 됩니다. 지수가 행사가를 못 넘은 외가격(OTM) 옵션은 만기일에 0원이 될 수 있습니다. 이처럼 시간이 지날수록 옵션 가치가 감소하는 현상을 세타(Theta, 시간가치 하락)라고 합니다.",
      },
      {
        heading: "옵션 매도는 왜 기본예탁금이 2,000만 원인가?",
        body: "콜옵션 매도는 프리미엄을 먼저 받는 대신 상승 시 손실이 이론상 무제한입니다. 그래서 금융당국은 옵션 매도 포함 계좌의 기본예탁금을 2,000만 원으로 높게 둡니다.",
      },
    ],
    developerNote:
      "옵션 시스템에서는 행사가, 만기일, 콜/풋(C/P), 유럽형/미국형, 거래승수 메타데이터와 만기 정산(최종결제가) 로직을 불변 스냅샷으로 저장해야 사후 대사가 가능합니다.",
    quizzes: [
      {
        id: "w4-q1",
        question: "행사가 400pt인 KOSPI 200 콜옵션을 프리미엄 3.0pt에 1계약(승수 25만 원) 매수했습니다. 만기 지수가 395pt라면 손익은?",
        options: ["-75만 원 (프리미엄 전액 손실)", "-125만 원", "0원", "+75만 원"],
        correctIndex: 0,
        xp: 30,
        explanation: "만기 지수(395)가 행사가(400)보다 낮아 권리를 포기합니다. 콜 매수의 최대 손실은 지불한 프리미엄 3.0pt × 250,000원 = -750,000원입니다.",
        sourceLabel: "콜옵션 만기 손익 공식",
      },
      {
        id: "w4-q2",
        question: "옵션 매도(Sell) 포지션까지 거래하려면 필요한 개인투자자 기본예탁금은?",
        options: ["500만 원", "1,000만 원", "2,000만 원", "없음"],
        correctIndex: 2,
        xp: 25,
        explanation: "옵션 매도는 큰 손실이 날 수 있어 기본예탁금 2,000만 원이 적용됩니다.",
        sourceLabel: "KRX 파생상품 기본예탁금",
      },
      {
        id: "w4-q3",
        question: "다른 조건이 같을 때 만기가 다가오면서 옵션 프리미엄의 시간가치가 줄어드는 위험 지표는?",
        options: ["델타(Delta)", "감마(Gamma)", "세타(Theta)", "베가(Vega)"],
        correctIndex: 2,
        xp: 30,
        explanation: "세타(Theta)는 시간 경과에 따른 옵션 가격 변화율, 델타는 기초자산 가격 민감도, 베가는 변동성 민감도입니다.",
        sourceLabel: "옵션 그릭스 기초",
      },
    ],
  },
  {
    id: "exchange-clearing-nxt",
    code: "W5",
    title: "거래소, 청산, T+2 결제, KRX/NXT",
    subtitle: "주문 한 건이 원장과 정산까지 끝나는 실제 흐름",
    tier: "PRO",
    estimatedMinutes: 12,
    keyFacts: [
      { label: "결제 주기", value: "국내주식 T+2 영업일" },
      { label: "복수거래소 체제", value: "KRX + NXT(넥스트레이드) 최선집행(SOR)" },
      { label: "가격 안정장치", value: "정적/동적 VI, 사이드카, 서킷브레이커" },
    ],
    concepts: [
      {
        heading: "주문 → 체결 → 청산 → 결제 (T+2)",
        body: "매수 주문이 체결돼도 실제 주식 소유권 이전과 현금 결제는 2영업일 뒤(T+2)에 완료됩니다. 그래서 주문가능금액(D+0/D+2)과 출금가능금액이 다르며, 이를 뭉개면 미수, 반대매매 사고가 납니다.",
      },
      {
        heading: "KRX + NXT 대체거래소 & SOR",
        body: "2025년 이후 복수거래소 체제에서는 프리마켓(08:00~08:50), 정규장(09:00~15:30), 애프터마켓(16:00~20:00)으로 세션이 확장됐고, 증권사는 최선집행의무(SOR)에 따라 호가, 수수료를 비교해 주문을 배분합니다.",
      },
      {
        heading: "복식부기 원장과 일마감 대사(Reconciliation)",
        body: "금융 DB는 잔액을 UPDATE로 덮어쓰지 않고 차변(DEBIT)과 대변(CREDIT) 행을 불변(Append-Only)으로 쌓습니다. 장 마감 뒤 내부 원장과 외부 거래소/PG 정산 파일이 1원이라도 다르면 조정 분개로 추적합니다.",
      },
    ],
    developerNote:
      "oh-my-finance의 lab/backoffice/ledger와 EOD 대사 배치는 이미 이 구조를 구현해 두고 있습니다. 원장 테이블의 SUM(DEBIT) - SUM(CREDIT) == 0 불변식이 면접 핵심 답변입니다.",
    quizzes: [
      {
        id: "w5-q1",
        question: "월요일에 주식을 매도(공휴일 없음)했을 때 현금 출금이 가능한 T+2 결제일은?",
        options: ["월요일", "화요일", "수요일", "목요일"],
        correctIndex: 2,
        xp: 35,
        explanation: "매매일(T=월) + 2영업일 = 수요일(T+2)에 실제 현금 결제가 완료돼 출금할 수 있습니다.",
        sourceLabel: "한국은행 금융하부구조(증권결제)",
      },
      {
        id: "w5-q2",
        question: "외부 증권사 주문 API가 504 Timeout을 반환했을 때 가장 안전한 백엔드 처리는?",
        options: [
          "즉시 같은 주문을 3회 재전송한다",
          "실패로 단정하고 잔고를 되돌린다",
          "UNKNOWN 상태로 격리한 뒤 주문조회 API로 실상태를 대사한다",
          "웹소켓 연결을 끊고 무시한다",
        ],
        correctIndex: 2,
        xp: 35,
        explanation: "504는 서버에서 응답만 늦었을 뿐 실제로는 주문이 접수, 체결됐을 수 있습니다. 바로 재주문하면 이중 주문 사고가 발생합니다.",
        sourceLabel: "증권 주문 정합성 설계 원칙",
      },
      {
        id: "w5-q3",
        question: "원장 정산 파일과 내부 DB가 1원 차이 날 때 올바른 수정 방식은?",
        options: [
          "기존 ledger_entries 행을 UPDATE 한다",
          "차이 행을 DELETE 한다",
          "원본은 보존하고 반대/보정 분개(Adjustment Entry)를 새로 추가한다",
          "캐시만 비운다",
        ],
        correctIndex: 2,
        xp: 35,
        explanation: "감사 추적(Audit Trail)을 위해 불변 원장 행은 절대 수정, 삭제하지 않고 보정 분개를 추가해 원인과 시각을 남깁니다.",
        sourceLabel: "금융 복식부기 불변 원장 원칙",
      },
    ],
  },
];

export const REGULATION_CARDS: RegulationCard[] = [
  {
    id: "reg-1",
    scenario: "공공데이터포털 T+1 ETF 시세를 받아 보수, 규모를 나란히 비교하는 무료 정보 사이트",
    isAllowed: true,
    verdict: "가능 (출처, 허락 범위 확인 필수)",
    reason: "종목 추천, 매매 중개 없이 기준일, 출처를 밝힌 공개 데이터 비교는 자본시장법상 투자자문, 일임이 아닙니다. 단, 공공누리/재제공 조건은 공개 전 확인해야 합니다.",
    category: "공개 데이터",
  },
  {
    id: "reg-2",
    scenario: "방문자가 본인 KIS API 키를 내 서버 DB에 저장하면 서버가 대신 자동매매를 실행",
    isAllowed: false,
    verdict: "위험, 투자일임업 인가 영역",
    reason: "타인의 계좌를 서버에서 대신 운용하면 미등록 투자일임업 소지가 매우 큽니다. API 키는 사용자 본인 PC(BYOK)에만 두어야 합니다.",
    category: "투자일임",
  },
  {
    id: "reg-3",
    scenario: "유료 디스코드/카톡 방에서 회원별 질문에 답하며 매수, 매도 타이밍을 실시간 코칭",
    isAllowed: false,
    verdict: "위험, 미등록 투자자문업",
    reason: "유료 양방향, 개별화된 투자 조언은 유사투자자문업 범위를 벗어나 투자자문업 등록이 필요하며 위반 시 형사처벌 대상입니다.",
    category: "투자자문",
  },
  {
    id: "reg-4",
    scenario: "내 증권사 OpenAPI로 받은 실시간 호가를 웹소켓으로 중계해 불특정 다수에게 공개",
    isAllowed: false,
    verdict: "위반, 시세 무단 재배포",
    reason: "KRX/코스콤 실시간 시세는 별도 상업 이용 계약 없이 제3자에게 재전송, 공개할 수 없으며 API 계정이 차단됩니다.",
    category: "시세 저작권",
  },
  {
    id: "reg-5",
    scenario: "가상 데이터와 과거 공시로 만든 교육용 봇 파라미터 시뮬레이터 + 본인 PC용 JSON 설정 내보내기",
    isAllowed: true,
    verdict: "가능 (면책 고지 필수)",
    reason: "실제 자금, 계좌, 실시간 시세를 취급하지 않고 규칙 기반 비용/손익 시뮬레이션과 설정 포맷만 제공하므로 합법적 교육 도구입니다.",
    category: "교육 도구",
  },
  {
    id: "reg-6",
    scenario: "월 9,900원 멤버십으로 '증권 IT 개발자 심화 강의, 대사 실습, 규제 체크리스트' 판매",
    isAllowed: true,
    verdict: "가능 (전자상거래, 사업자 절차 필요)",
    reason: "종목 추천이 아닌 IT/금융 구조 교육 콘텐츠 과금은 자본시장법상 투자자문이 아닙니다. 실결제 시작 시 사업자 등록, 통신판매업, 약관, 환불 규정이 필요합니다.",
    category: "교육 구독",
  },
];
