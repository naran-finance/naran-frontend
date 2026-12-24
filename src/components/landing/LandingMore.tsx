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
import DemoWait from "./DemoWait";
import "../../styles/daily.css";
import "../../styles/landing-more.css";

// 체험 카드는 그 구역이 보일 때 코드와 자료를 불러온다.
const CoursePeek = lazy(() => import("./CoursePeek"));
const CertTry = lazy(() => import("./CertTry"));
const PredictTry = lazy(() => import("./PredictTry"));

/** 홈 첫 화면 아래의 구역들. 첫 화면 스크립트에 싣지 않으려고 따로 불러온다. */
export default function LandingMore() {
  return (
    <>
      <Features />
      <Numbers />
      <Flow />
      <Audiences />
      <Trust />
      <Faq />
      <Closing />
    </>
  );
}

/** 화면에 가까워지면 안의 체험 카드를 연다. 카드가 높이를 미리 잡고 있어 아래가 밀리지 않는다. */
function Demo({ children }: { children: ReactNode }) {
  const [ref, seen] = useInView<HTMLDivElement>("200px");
  return (
    <div ref={ref} className="lp-demo">
      {seen ? <Suspense fallback={<DemoWait />}>{children}</Suspense> : <DemoWait />}
    </div>
  );
}

function Feature({ icon, tone, kicker, title, children, to, link, demo, flip }: {
  icon: IconName; tone: CatTone; kicker: string; title: string; children: ReactNode; to: string; link: string; demo: ReactNode; flip?: boolean;
}) {
  return (
    <Reveal className={`lp-feature${flip ? " is-flip" : ""}`}>
      <div className="lp-feature-copy">
        <IconTile icon={icon} tone={tone} size={56} />
        <p className="lp-kicker">{kicker}</p>
        <h3>{title}</h3>
        <p>{children}</p>
        <Link className="btn btn-secondary" to={to}>{link}<Icon name="arrow" size={18} /></Link>
      </div>
      <Demo>{demo}</Demo>
    </Reveal>
  );
}

function Features() {
  return (
    <section className="lp-band is-paper" aria-labelledby="lp-features-title">
      <div className="lp-wrap">
        <header className="lp-head">
          <h2 id="lp-features-title">배우고, 시험을 준비하고,<br />판단을 연습해요</h2>
          <p>아래 세 가지는 꾸민 그림이 아니에요. 지금 서비스에 있는 그대로라서 여기서 바로 눌러 볼 수 있어요.</p>
        </header>
        <Feature
          icon="book" tone="moss" kicker="배우기" title="순서대로 따라가는 학습 과정"
          to="/courses" link="학습 과정 보기" demo={<CoursePeek />}
        >
          증권이 무엇인지부터 파생상품까지 네 단계로 나눈 개념을 차례로 배워요. 개념마다 확인 문제가 있어서 이해했는지 바로 알 수 있어요.
        </Feature>
        <Feature
          icon="award" tone="plum" kicker="투운사 시험" title="근거가 붙은 투운사 문제"
          to="/academy/cert-lab" link="투운사 문제 풀기" demo={<CertTry />} flip
        >
          투자자산운용사 시험 세 과목을 문제 {FACTS.certQuestions}개로 준비해요. 문항마다 근거로 삼은 법령과 자료를 함께 보여 줘요. 근거 자료는 모두 {FACTS.certSources}가지예요.
        </Feature>
        <Feature
          icon="target" tone="teal" kicker="실험실" title="가려진 차트로 판단 연습"
          to="/predict" link="예측 챌린지 해 보기" demo={<PredictTry />}
        >
          뒤쪽을 가린 차트를 보고 다음 방향을 골라요. 답을 고르면 그 뒤 흐름과 언제 무엇이었는지가 열려요. 실제 기록에는 실제 자료, 연습용으로 만든 시세에는 예시 자료라고 적어 둬요.
        </Feature>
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
        <p className="lp-numbers-note">지금 서비스에 실린 자료를 센 값이에요.</p>
      </div>
    </section>
  );
}

const STEPS: { icon: IconName; tone: CatTone; title: string; body: string }[] = [
  { icon: "calendar", tone: "ochre", title: "오늘의 다섯 문제를 풀어요", body: "용어, 개념, 투운사 문제에서 날마다 다섯 개를 골라 드려요. 3분이면 끝나요." },
  { icon: "repeat", tone: "slate", title: "틀린 문제는 다시 나와요", body: "가입하면 복습할 때가 된 문제가 오늘의 문제에 섞여 나와요. 하루에 두 개까지예요." },
  { icon: "fire", tone: "rose", title: "달력에 한 칸씩 채워져요", body: "다섯 문제를 모두 푼 날은 달력에 칸이 채워져요. 며칠째 이어 가는지 한눈에 보여요." },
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
            <p>한 번에 많이 하지 않아도 돼요. 날마다 조금씩 풀면 기록이 남고, 잊을 때쯤 다시 만나요.</p>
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

const WHO: { icon: IconName; tone: CatTone; title: string; body: string; to: string; go: string }[] = [
  { icon: "seed", tone: "moss", title: "금융이 처음인 분", body: "증권 시장이 어떻게 돌아가는지부터 순서대로 읽고, 개념마다 확인 문제를 풀어요.", to: "/courses/securities-intro", go: "학습 과정 시작하기" },
  { icon: "award", tone: "plum", title: "투운사 시험을 준비하는 분", body: "세 과목 문제를 해설과 함께 풀고, 실제 시험처럼 120분 모의고사로 점검해요.", to: "/academy/cert-lab", go: "투운사 문제 풀기" },
  { icon: "target", tone: "teal", title: "판단을 연습해 보고 싶은 분", body: "뒤를 가린 차트로 방향을 맞히고, 지난 장면에서 근거를 적어 판단해 봐요.", to: "/predict", go: "예측 챌린지 해 보기" },
];

function Audiences() {
  return (
    <section className="lp-band is-paper" aria-labelledby="lp-who-title">
      <div className="lp-wrap">
        <header className="lp-head">
          <h2 id="lp-who-title">이런 분께 맞아요</h2>
        </header>
        <ul className="lp-who">
          {WHO.map((who, index) => (
            <Reveal as="li" key={who.to} delay={index * 70}>
              <Link className="tile" to={who.to}>
                <IconTile icon={who.icon} tone={who.tone} size={56} />
                <h3>{who.title}</h3>
                <p>{who.body}</p>
                <span className="lp-who-go">{who.go}<Icon name="arrow" size={18} /></span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

const TRUST: { icon: IconName; title: string; body: string }[] = [
  { icon: "doc", title: "출처를 적어요", body: "투운사 문항에는 근거로 삼은 법령과 자료를, 시장 자료에는 출처와 기준일을 함께 적어요. 만든 숫자에는 예시라고 표시해요." },
  { icon: "shield", title: "사라고 권하지 않아요", body: "나란은 배우는 곳이에요. 종목 추천, 매매 주문, 투자 자문을 하지 않아요." },
  { icon: "gift", title: "베타 동안 무료예요", body: "지금은 모든 기능을 무료로 써요. 결제 정보를 받는 곳이 없어요." },
  { icon: "forbid", title: "광고가 없어요", body: "지금은 광고도 없어요. 나중에 싣게 되면 광고라고 적은 자리에만 넣고, 상품 순서나 계산 결과에는 영향을 주지 않을 거예요." },
];

function Trust() {
  return (
    <section className="lp-band" aria-labelledby="lp-trust-title">
      <div className="lp-wrap">
        <header className="lp-head">
          <h2 id="lp-trust-title">믿고 쓸 수 있게 지키는 것</h2>
        </header>
        <ul className="lp-trust">
          {TRUST.map(item => (
            <li key={item.title}>
              <IconTile icon={item.icon} tone="plain" />
              <div><h3>{item.title}</h3><p>{item.body}</p></div>
            </li>
          ))}
        </ul>
        <p className="lp-trust-links">
          <Link to="/about">서비스 소개 읽기<Icon name="next" size={16} /></Link>
          <Link to="/pricing">이용 요금 보기<Icon name="next" size={16} /></Link>
        </p>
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
          <p>더 궁금한 것은 <Link to="/feedback">의견 보내기</Link>로 물어봐 주세요.</p>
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
