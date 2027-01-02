import { lazy, Suspense, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { request } from "../../api/client";
import type { DailyStats } from "../../api/daily";
import { FACTS } from "../../content/facts";
import { useInView } from "../../hooks/useInView";
import { useLoad } from "../../hooks/useLoad";
import { addDays, todayKst } from "../../lib/day";
import StreakCalendar from "../daily/StreakCalendar";
import Icon, { type IconName } from "../Icon";
import Mascot from "../platform/Mascot";
import Accordion, { type AccordionItem } from "../ui/Accordion";
import IconTile from "../ui/IconTile";
import ProgressRing from "../ui/ProgressRing";
import Reveal from "../ui/Reveal";
import StatTile, { StatTiles } from "../ui/StatTile";
import Tag from "../ui/Tag";
import type { CatTone } from "../ui/tone";
import ErrorBoundary from "../ErrorBoundary";
import { openMenu } from "../shell/openers";
import "../../styles/daily.css";
import "../../styles/landing-more.css";

// 조각마다 가까워졌을 때 코드와 자료를 불러온다.
const RatePiece = lazy(() => import("./RatePiece"));
const SavingsPiece = lazy(() => import("./SavingsPiece"));
const ReadPiece = lazy(() => import("./ReadPiece"));
const CoverPiece = lazy(() => import("./CoverPiece"));
const PredictPiece = lazy(() => import("./PredictPiece"));
const CoursePiece = lazy(() => import("./CoursePiece"));
const FigurePiece = lazy(() => import("./FigurePiece"));

/** 홈 첫 화면 아래의 구역들. 첫 화면 스크립트에 싣지 않으려고 따로 불러온다. */
export default function LandingMore() {
  return (
    <>
      <Pieces />
      <Doors />
      <Flow />
      <Numbers />
      <Faq />
      <Closing />
    </>
  );
}

/** 가까워지면 조각을 연다. 조각 하나가 잘못돼도 그것만 빠지고 화면은 그대로 쓴다. */
function Piece({ children, className }: { children: ReactNode; className?: string }) {
  const [ref, near] = useInView<HTMLDivElement>("500px");
  return (
    <div ref={ref} className={className}>
      {near && <ErrorBoundary fallback={null}><Suspense fallback={null}>{children}</Suspense></ErrorBoundary>}
    </div>
  );
}

/** 설명 대신 그 자리에서 만져 보는 조각 일곱. 조각마다 생김새가 그 기능을 닮는다. */
function Pieces() {
  return (
    <section className="lp-band is-paper lp-pieces" aria-labelledby="lp-pieces-title">
      <div className="lp-wrap">
        <header className="lp-head">
          <h2 id="lp-pieces-title">읽지 말고 눌러 보세요</h2>
          <p>모두 지금 서비스에 있는 기능이에요. 가입하지 않아도 돼요.</p>
        </header>
        <Piece><RatePiece /></Piece>
        <div className="lp-pair">
          <Piece className="lp-calc-slot"><SavingsPiece /></Piece>
          <Piece className="lp-read-slot"><ReadPiece /></Piece>
        </div>
        <Piece><CoverPiece /></Piece>
        <div className="lp-pair is-lab">
          <Piece><PredictPiece /></Piece>
          <Piece><CoursePiece /></Piece>
        </div>
        <Piece className="lp-figure-slot"><FigurePiece /></Piece>
      </div>
    </section>
  );
}

const DOORS: { say: string; to: string; go: string }[] = [
  { say: "투운사 시험을 준비해요", to: "/academy/cert-lab", go: `문제 ${FACTS.certQuestions}개와 120분 모의고사` },
  { say: "경제 뉴스를 알아듣고 싶어요", to: "/reader", go: "기사를 붙여 넣고 모르는 말 풀기" },
  { say: "내 판단을 시험해 보고 싶어요", to: "/lab", go: "차트 복기, 작도, 전략 백테스트" },
  { say: "증권 주문이 어떻게 오가는지 궁금해요", to: "/protocol", go: "가상 주문을 보내 전문을 보고 고장 내 보기" },
];

/** 무엇을 하러 왔는지에 따라 첫 화면 하나로 바로 보낸다. 금융이 처음인 사람의 길은 위의 과정 조각이 맡는다. */
function Doors() {
  return (
    <section className="lp-band" aria-labelledby="lp-doors-title">
      <div className="lp-wrap lp-doors">
        <header className="lp-head">
          <h2 id="lp-doors-title">무엇을 하러 오셨나요?</h2>
          <button type="button" className="lp-go" onClick={openMenu}>모든 기능 한눈에 보기</button>
        </header>
        <ul>
          {DOORS.map(door => (
            <li key={door.to}><Link to={door.to}><strong>{door.say}</strong><span>{door.go}</span><Icon name="arrow" size={20} /></Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}

interface Summary { concepts: number; quizzes: number; courses: number; terms: number }

/** 서버가 센 값을 먼저 쓰고, 받지 못하면 facts.ts의 값을 쓴다. */
function Numbers() {
  const [ref, near] = useInView<HTMLElement>("300px");
  const summary = useLoad(near ? "summary" : null, () => request<Summary>("/learning/summary"));
  const items = [
    { label: "개념", value: summary.data?.concepts ?? FACTS.concepts, unit: "개", note: "기초부터 파생상품까지" },
    { label: "용어", value: summary.data?.terms ?? FACTS.terms, unit: "개", note: "주식과 금융 용어 풀이" },
    { label: "투운사 문항", value: FACTS.certQuestions, unit: "개", note: "세 과목, 해설과 근거 포함" },
    { label: "근거 자료", value: FACTS.certSources, unit: "가지", note: "문항이 기대는 법령과 자료" },
  ];
  return (
    <section ref={ref} className="lp-band lp-numbers ink" aria-labelledby="lp-numbers-title">
      <div className="lp-wrap">
        <header className="lp-head">
          <h2 id="lp-numbers-title">지금 나란에 실려 있는 것</h2>
        </header>
        <StatTiles>
          {items.map(item => <StatTile key={item.label} {...item} countUp />)}
        </StatTiles>
      </div>
    </section>
  );
}

const STEPS: { icon: IconName; tone: CatTone; title: string; body: string }[] = [
  { icon: "calendar", tone: "ochre", title: "오늘의 다섯 문제를 풀어요", body: "날마다 다섯 개, 3분이면 끝나요." },
  { icon: "repeat", tone: "slate", title: "틀린 문제는 다시 나와요", body: "가입하면 잊을 때쯤 섞여 나와요." },
  { icon: "fire", tone: "rose", title: "달력에 한 칸씩 채워져요", body: "며칠째 이어 가는지 한눈에 보여요." },
];

// 오늘은 아직 푸는 중이라 비워 두고, 어제까지 아흐레를 이어서 채운다.
const SAMPLE_DAYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 17, 18, 21, 22, 23, 24, 25, 29, 30, 31, 35, 36, 40, 43, 44, 45, 50, 51, 56, 57, 58, 63, 66, 67, 72, 73];

function sampleStats(today: string): DailyStats {
  return {
    streak: 9,
    longestStreak: 9,
    completedDays: SAMPLE_DAYS.length,
    days: SAMPLE_DAYS.map(back => ({ date: addDays(today, -back), correct: 4, total: 5 })),
  };
}

function Flow() {
  const today = todayKst();
  return (
    <section className="lp-band" aria-labelledby="lp-flow-title">
      <div className="lp-wrap lp-flow">
        <div>
          <header className="lp-head">
            <h2 id="lp-flow-title">하루 다섯 문제가 쌓여요</h2>
          </header>
          <ol className="lp-steps">
            {STEPS.map((step, index) => (
              <Reveal as="li" key={step.title} delay={index * 70}>
                <IconTile icon={step.icon} tone={step.tone} />
                <div><h3>{step.title}</h3><p>{step.body}</p></div>
              </Reveal>
            ))}
          </ol>
        </div>
        <Reveal className="lp-sample">
          <div className="lp-sample-ring">
            <ProgressRing value={3} max={5} size={60} stroke={6} label="오늘 푼 문제">3/5</ProgressRing>
            <span>오늘</span>
          </div>
          <StreakCalendar stats={sampleStats(today)} today={today} />
          <p className="lp-sample-note"><Tag>예시</Tag> 가입하면 내 기록으로 채워져요.</p>
        </Reveal>
      </div>
    </section>
  );
}

const FAQ: AccordionItem[] = [
  {
    title: "정말 무료인가요?",
    body: <p>네. 베타 동안에는 모든 기능을 무료로 써요. 결제 정보를 받는 곳도 없어요. 나중에 유료로 바뀔지는 가격도 시기도 정해진 것이 없어요.</p>,
  },
  {
    title: "종목을 추천해 주나요?",
    body: <p>아니요. 나란은 금융을 배우는 곳이에요. 종목 추천, 매매 주문, 투자 자문을 하지 않아요. 차트로 하는 연습도 판단하는 법을 익히려는 것이에요.</p>,
  },
  {
    title: "광고가 있나요?",
    body: <p>지금은 없어요. 나중에 싣게 되면 광고라고 적은 자리에만 넣고, 상품 순서나 계산 결과에는 영향을 주지 않을 거예요.</p>,
  },
  {
    title: "투운사 문제는 기출문제인가요?",
    body: <p>아니요. 나란이 직접 만든 문제예요. 아직 전문가 검수를 마치지 않은 문제도 있어요. 대신 문항마다 근거로 삼은 법령과 자료를 함께 보여 드려요.</p>,
  },
  {
    title: "화면에 나오는 시세는 실제인가요?",
    body: <p>화면마다 달라요. 시장 지표의 미국 금리와 환율은 미국 연준이 발표한 값이고, 미국 주식 차트는 TradingView가 보여 주는 화면이에요. 예측 챌린지와 차트 복기의 실제 장면은 지난 환율과 금리 기록을 써요. 차트 복기의 주식 시나리오, 차트 작도, 전략 백테스트의 가격은 연습용으로 만든 숫자예요. 만든 숫자에는 예시라고 적어요.</p>,
  },
  {
    title: "푼 기록은 어디에 남나요?",
    body: <p>가입하지 않으면 지금 쓰는 브라우저에만 남아요. 가입하면 계정에 남아서 연속 학습일과 복습 일정이 이어져요.</p>,
  },
  {
    title: "탈퇴하면 기록은 어떻게 되나요?",
    body: <p>계정과 학습 기록을 바로 지워요. 장애에 대비해 떠 둔 백업에는 14일까지 남아 있다가 자동으로 지워져요. 자세한 내용은 <Link to="/privacy">개인정보 처리방침</Link>에 있어요.</p>,
  },
];

function Faq() {
  return (
    <section className="lp-band is-paper" aria-labelledby="lp-faq-title">
      <div className="lp-wrap lp-faq">
        <header className="lp-head">
          <h2 id="lp-faq-title">자주 묻는 질문</h2>
          <p>더 자세한 것은 <Link to="/about">서비스 소개</Link>에 있어요. 궁금한 것은 <Link to="/feedback">의견 보내기</Link>로 물어봐 주세요.</p>
        </header>
        <Accordion items={FAQ} />
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="lp-band lp-closing ink" aria-labelledby="lp-closing-title">
      <div className="lp-wrap">
        <Mascot pose="hello" width={128} />
        <h2 id="lp-closing-title">오늘 다섯 문제부터 풀어 볼까요?</h2>
        <p>3분이면 끝나요. 가입하지 않아도 풀 수 있어요.</p>
        <div className="lp-actions">
          <Link className="btn btn-primary btn-large" to="/today" data-cta="closing-today">오늘의 문제 풀기</Link>
          <Link className="btn btn-secondary btn-large" to="/login" state={{ tab: "signup" }} data-cta="closing-signup">회원가입</Link>
        </div>
      </div>
    </section>
  );
}
