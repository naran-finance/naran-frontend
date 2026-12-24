import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  coursesApi, type CourseCard, type CourseDetail, type CourseList, type LearningSummary, type MyCourse, type MyCourseList, type Roadmap,
} from "../api/courses";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import IconTile from "../components/ui/IconTile";
import PageHead from "../components/ui/PageHead";
import ProgressBar from "../components/ui/ProgressBar";
import ProgressRing from "../components/ui/ProgressRing";
import SectionHead from "../components/ui/SectionHead";
import Tag from "../components/ui/Tag";
import { catTone } from "../components/ui/tone";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { whenLabel } from "../lib/day";
import { josa } from "../lib/josa";
import { INTRO_COURSE, MINE, conceptPath, courseHome, coursePath } from "../lib/learnLinks";
import { pickContinue } from "../lib/progress";
import "../styles/courses.css";

const isMine = (list: CourseList | MyCourseList): list is MyCourseList => "passedCount" in list;
const count = (value: number) => value.toLocaleString("ko-KR");
const byOrder = (a: CourseCard, b: CourseCard) => a.order - b.order;

/**
 * 배우기의 첫 화면. 무엇을 얼마나 배울 수 있는지, 어디까지 왔는지, 다음에 무엇을 하면 되는지를 한 화면에 보여 준다.
 * 진도는 서버가 확인 문제 기록으로 센 값만 쓴다.
 */
export default function CoursesPage() {
  const { user, checkingSession } = useAuth();
  const who = user?.id ?? "";
  const list = useLoad<CourseList | MyCourseList>(checkingSession ? null : `courses:${who}`, () => (user ? coursesApi.mine() : coursesApi.list()));
  const summary = useLoad("summary", coursesApi.summary);
  // 성향 진단을 한 회원에게만 자기 교과서를 보여 준다. 못 불러오면 진단 안내를 대신 보여 준다.
  const roadmap = useLoad(checkingSession || !user ? null : `roadmap:${who}`, coursesApi.myRoadmap);

  const my = list.data && isMine(list.data) ? list.data : null;
  const courses: (CourseCard | MyCourse)[] = list.data?.courses ?? [];
  const tracks = courses.filter(course => course.kind === "TRACK").sort(byOrder);
  const paths = courses.filter(course => course.kind === "PATH").sort(byOrder);
  const own = roadmap.data?.basis ? roadmap.data : null;

  return (
    <main className="page">
      <PageHead title="학습 과정" lead="개념을 순서대로 읽고 확인 문제를 통과하며 쌓아 가요. 어느 과정부터 해도 괜찮아요." />
      {list.failed && <LoadError message="학습 과정을 불러오지 못했어요." onRetry={list.reload} />}
      {!list.data && !list.failed && <PageSkeleton rows={6} variant="cards" label="학습 과정을 불러오는 중입니다" />}
      {list.data && (
        <>
          <Hero courses={courses} my={my} summary={summary.data} />

          <section className="section" aria-labelledby="tracks-title">
            <SectionHead id="tracks-title" title="주제별 과정" lead="한 주제를 처음부터 끝까지 따라가요. 번호는 권하는 차례예요." />
            <ul className="cs-grid">
              {tracks.map((course, index) => <li key={course.id}><Card course={course} order={index + 1} /></li>)}
            </ul>
          </section>

          <div className="cs-paths">
            {paths.length > 0 && (
              <section className="section" aria-labelledby="paths-title">
                <SectionHead id="paths-title" title="입문 경로" lead="여러 주제에서 처음에 필요한 개념만 골라 한 줄로 이었어요." />
                <ul className="cs-grid is-one">
                  {paths.map(course => <li key={course.id}><Card course={course} /></li>)}
                </ul>
              </section>
            )}
            <section className="section" aria-labelledby="mine-title">
              <SectionHead id="mine-title" title="내게 맞춘 순서" lead="성향 진단 결과에 따라 먼저 볼 주제를 앞에 둔 순서예요." />
              {user && !roadmap.data && !roadmap.failed
                ? <PageSkeleton rows={1} variant="cards" label="내게 맞춘 순서를 불러오는 중입니다" />
                : <Mine own={own} row={own ? courses.find(course => course.id === own.course.id) : undefined} signedIn={!!user} />}
            </section>
          </div>

          <section className="section" aria-labelledby="all-title">
            <SectionHead
              id="all-title"
              title="전체 개념"
              lead={summary.data ? `개념 ${count(summary.data.concepts)}개를 주제별로 모아 뒀어요. 찾는 개념이 있으면 바로 찾아보세요.` : "개념을 주제별로 모아 뒀어요."}
              to="/learn"
              linkLabel="주제별로 보기"
            />
            <Find />
          </section>

          <section className="section" aria-labelledby="more-title">
            <SectionHead id="more-title" title="다른 방법으로 익히기" />
            <ul className="rows">
              <li>
                <IconTile icon="target" tone="teal" />
                <div><h3>게임으로 익히기</h3><p>단계별 퀴즈와 짧은 게임으로 배운 것을 가볍게 다시 풀어 봐요.</p></div>
                <Link className="btn btn-secondary btn-small" to="/academy">단계별 퀴즈</Link>
              </li>
              <li>
                <IconTile icon="doc" tone="ochre" />
                <div><h3>읽을거리</h3><p>금융 기초부터 파생상품까지, 공부 순서와 스스로 점검할 기준을 글로 읽어요.</p></div>
                <Link className="btn btn-secondary btn-small" to="/investing-roadmap">투자 로드맵</Link>
              </li>
              <li>
                <IconTile icon="book" tone="plum" />
                <div><h3>용어 사전</h3><p>{summary.data ? `모르는 말은 용어 ${count(summary.data.terms)}개에서 찾아 뜻과 예시를 읽어요.` : "모르는 말을 찾아 뜻과 예시를 읽어요."}</p></div>
                <Link className="btn btn-secondary btn-small" to="/glossary">용어 찾기</Link>
              </li>
            </ul>
          </section>

          <p className="page-note">확인 문제에서 {list.data.passScorePercent}점 이상을 받으면 그 개념을 통과한 거예요. 이해했는지 스스로 확인하는 점수일 뿐, 자격이나 투자 실력을 뜻하지 않아요.</p>
        </>
      )}
    </main>
  );
}

/** 맨 위의 먹색 면. 회원에게는 이어서 배울 곳을, 처음 온 사람에게는 시작할 곳을 하나만 권한다. */
function Hero({ courses, my, summary }: {
  courses: (CourseCard | MyCourse)[];
  my: MyCourseList | null;
  summary: LearningSummary | null;
}) {
  // 홈, 내 학습과 같은 과정을 권한다. 아직 통과한 개념이 없는 과정은 시작하기로 보여 준다.
  const picked = my ? pickContinue(my)?.course ?? null : null;
  const resume = picked && picked.passedCount > 0 ? picked : null;
  const start = picked && !resume ? picked : null;
  const intro = courses.find(course => course.id === INTRO_COURSE) ?? courses.find(course => course.kind === "PATH") ?? courses[0];
  const done = my !== null && !resume && !start;

  let main: ReactNode;
  if (resume?.nextConcept) {
    main = (
      <>
        <h2>이어서 배우기</h2>
        <p className="cs-hero-title">{resume.title}</p>
        <p className="cs-hero-text">다음은 ‘{resume.nextConcept.stageTitle}’ 단계의 <strong>{resume.nextConcept.title}</strong>{josa(resume.nextConcept.title, "이에요/예요")}.</p>
        <div className="cs-hero-bar">
          <ProgressBar value={resume.passedCount} max={resume.conceptCount} label={`${resume.title} 진도`} />
          <span>{resume.conceptCount}개 중 {resume.passedCount}개 통과</span>
        </div>
        <div className="btn-row">
          <Link className="btn btn-primary" to={conceptPath(resume.nextConcept.slug, { course: resume.id })}>이어서 배우기: {resume.nextConcept.title}</Link>
          <Link className="btn btn-secondary" to={courseHome({ courseId: resume.id, kind: resume.kind })}>과정 지도 보기</Link>
        </div>
      </>
    );
  } else if (start?.nextConcept) {
    const fresh = my?.passedCount === 0;
    main = (
      <>
        <h2>{fresh ? "처음이라면 여기서" : "다음에 배울 과정"}</h2>
        <p className="cs-hero-title">{start.title}</p>
        <p className="cs-hero-text">{start.summary}</p>
        <Facts course={start} />
        <div className="btn-row">
          <Link className="btn btn-primary" to={conceptPath(start.nextConcept.slug, { course: start.id })}>시작하기: {start.nextConcept.title}</Link>
          <Link className="btn btn-secondary" to={courseHome({ courseId: start.id, kind: start.kind })}>과정 지도 보기</Link>
        </div>
      </>
    );
  } else if (done) {
    main = (
      <>
        <h2>모든 과정을 통과했어요</h2>
        <p className="cs-hero-title">배운 것을 오늘의 문제로 이어 가요</p>
        <p className="cs-hero-text">새 개념이 더해지면 여기에 다시 알려 드릴게요. 그동안 하루 5문제와 복습으로 기억을 지켜요.</p>
        <div className="btn-row"><Link className="btn btn-primary" to="/today">오늘의 학습으로 가기</Link></div>
      </>
    );
  } else if (intro) {
    main = (
      <>
        <h2>처음이라면 여기서</h2>
        <p className="cs-hero-title">{intro.title}</p>
        <p className="cs-hero-text">{intro.summary}</p>
        <Facts course={intro} />
        <div className="btn-row">
          <Link className="btn btn-primary" to={coursePath(intro.id)}>시작하기: {intro.title}</Link>
        </div>
        {!my && <p className="cs-hero-note">로그인하면 통과한 개념이 남아요. <Link to="/login" state={{ from: "/courses" }}>로그인</Link></p>}
      </>
    );
  } else {
    return null;
  }

  return (
    <section className="cs-hero ink" aria-label={my ? "내 학습" : "시작할 곳"}>
      <div className="cs-hero-main">{main}</div>
      <div className="cs-hero-side">
        {my && (
          <div className="cs-total">
            <ProgressRing value={my.passedCount} max={my.conceptCount} label="전체 개념 진도" size={76} stroke={8}>
              {my.conceptCount > 0 ? Math.floor((my.passedCount / my.conceptCount) * 100) : 0}%
            </ProgressRing>
            <p>
              <strong>{count(my.conceptCount)}개 중 {count(my.passedCount)}개 통과</strong>
              <span>{my.lastStudiedAt ? `${whenLabel(my.lastStudiedAt)}에 마지막으로 풀었어요` : "확인 문제를 통과하면 채워져요"}</span>
            </p>
          </div>
        )}
        {summary && (
          <dl className="facts">
            {!my && <div><dt>개념</dt><dd>{count(summary.concepts)}개</dd></div>}
            <div><dt>확인 문제</dt><dd>{count(summary.quizzes)}개</dd></div>
            <div><dt>주제별 과정</dt><dd>{count(summary.courses)}개</dd></div>
            {my && <div><dt>용어</dt><dd>{count(summary.terms)}개</dd></div>}
          </dl>
        )}
      </div>
    </section>
  );
}

/** 수준, 시간, 분량. 구분은 간격으로만 한다. */
function Facts({ course }: { course: CourseCard }) {
  return (
    <ul className="cs-meta">
      <li><Tag>{course.level}</Tag></li>
      <li>약 {course.minutes}분</li>
      <li>개념 {course.conceptCount}개</li>
      <li>확인 문제 {course.quizCount}개</li>
    </ul>
  );
}

/** 과정 하나. 상자 어디를 눌러도 과정 지도로 간다. */
function Card({ course, order, to, eyebrow }: { course: CourseCard | MyCourse; order?: number; to?: string; eyebrow?: string }) {
  const mine = "passedCount" in course ? course : null;
  const done = mine !== null && mine.conceptCount > 0 && mine.passedCount >= mine.conceptCount;
  return (
    <article className={`cs-card${order !== undefined ? " has-no" : ""}`}>
      {(order !== undefined || eyebrow || done) && (
        <div className="cs-card-top">
          {order !== undefined && <span className={`icon-tile cs-no tone-${catTone(order - 1)}`} aria-hidden="true">{order}</span>}
          {eyebrow && <span className="cs-eyebrow">{eyebrow}</span>}
          {done && <Tag tone="good">모두 통과</Tag>}
        </div>
      )}
      <h3><Link to={to ?? coursePath(course.id)}>{course.title}</Link></h3>
      <p>{course.summary}</p>
      <Facts course={course} />
      {mine && (
        <div className="cs-progress">
          <ProgressBar thin value={mine.passedCount} max={mine.conceptCount} label={`${course.title} 진도`} />
          <span>{done ? `${mine.conceptCount}개 모두 통과` : `${mine.conceptCount}개 중 ${mine.passedCount}개 통과`}</span>
        </div>
      )}
    </article>
  );
}

/** 과정 상세에서 카드에 쓸 값만 센다. 목록 응답에 그 과정이 없을 때만 쓴다. */
function cardOf(course: CourseDetail): CourseCard {
  const steps = course.stages.flatMap(stage => stage.concepts);
  return {
    id: course.id, title: course.title, summary: course.summary, kind: course.kind, level: course.level, minutes: course.minutes, order: course.order,
    stageCount: course.stages.length,
    conceptCount: steps.length,
    quizCount: steps.reduce((sum, step) => sum + step.quizCount, 0),
  };
}

/** 성향별 교과서는 여섯 권을 늘어놓지 않는다. 진단한 회원에게는 자기 것 하나를, 아니면 진단 안내를 보여 준다. */
function Mine({ own, row, signedIn }: { own: Roadmap | null; row: CourseCard | MyCourse | undefined; signedIn: boolean }) {
  if (own?.basis) {
    return (
      <ul className="cs-grid is-one">
        <li><Card course={row ?? cardOf(own.course)} to={coursePath(MINE)} eyebrow={`${own.basis.profileLabel}에 맞춘 순서`} /></li>
      </ul>
    );
  }
  return (
    <div className="cs-card cs-ask">
      <h3>성향 진단을 하면 순서를 맞춰 드려요</h3>
      <p>{signedIn ? "" : "로그인하고 "}몇 가지 물음에 답하면 내 성향에서 먼저 볼 주제가 앞으로 와요. 지금은 누구에게나 맞는 기초 순서를 볼 수 있어요.</p>
      <div className="btn-row">
        <Link className="btn btn-secondary btn-small" to="/start">성향 진단 하기</Link>
        <Link className="cs-ask-link" to={coursePath(MINE)}>기초 순서 보기<Icon name="next" size={16} /></Link>
      </div>
    </div>
  );
}

/** 전체 개념에서 찾기. 결과는 전체 개념 화면에서 보여 준다. */
function Find() {
  const navigate = useNavigate();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    navigate(query ? `/learn?q=${encodeURIComponent(query)}` : "/learn");
  }
  return (
    <form className="toolbar cs-find" role="search" onSubmit={submit}>
      <input className="field-input" type="search" name="q" placeholder="개념 찾기. 예: 금리, 분산, ETF" aria-label="개념 찾기" />
      <button className="btn btn-secondary" type="submit">찾기</button>
    </form>
  );
}
