import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { CourseConceptStep, CourseProgress, CourseStage, RoadmapResponse } from "../api/types";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import Tag from "../components/ui/Tag";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { dayLabel, dayOf } from "../lib/day";
import "../styles/learn.css";

const COURSE_ID = "securities-intro";
const conceptUrl = (slug: string) => `/learn?concept=${encodeURIComponent(slug)}`;

/**
 * 개념을 순서대로 따라가는 화면. /course는 입문 과정, /roadmap은 성향 진단에 맞춰 순서를 고른 과정이다.
 * 통과 여부는 확인 문제 기록으로만 정한다.
 */
export default function CoursePage({ mine = false }: { mine?: boolean }) {
  const { user, checkingSession } = useAuth();
  const navigate = useNavigate();
  const { data, failed, reload } = useLoad(checkingSession ? null : `${mine}:${user?.id ?? ""}`, async (): Promise<Pick<RoadmapResponse, "course" | "basis">> => {
    if (mine) return user ? api.getMyRoadmap() : api.getRoadmap();
    return { course: await (user ? api.getCourseProgress(COURSE_ID) : api.getCourse(COURSE_ID)), basis: null };
  });
  const course = data?.course;

  return (
    <main className="page">
      <PageHead
        title="학습 과정"
        lead={course?.summary ?? "개념을 순서대로 읽고 확인 문제로 이해했는지 점검해요."}
        actions={
          <Segmented
            label="과정 고르기"
            options={[{ value: "intro", label: "증권업 입문" }, { value: "mine", label: "내 성향 맞춤" }]}
            value={mine ? "mine" : "intro"}
            onChange={value => navigate(value === "mine" ? "/roadmap" : "/course")}
          />
        }
      />
      {failed && <LoadError message="학습 과정을 불러오지 못했어요." onRetry={reload} />}
      {!data && !failed && <PageSkeleton rows={5} label="학습 과정을 불러오는 중입니다" />}
      {course && (
        <>
          {mine && <Basis basis={data.basis} signedIn={!!user} />}
          {course.progress
            ? <Progress progress={course.progress} passScore={course.passScorePercent} />
            : !mine && (
              <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: "/course" }}>로그인</Link>}>
                로그인하면 통과한 개념과 다음에 배울 개념을 기억해 둬요.
              </Notice>
            )}
          {course.stages.map((stage, index) => <Stage key={stage.id} stage={stage} order={index + 1} counted={!!course.progress} />)}
          <p className="page-note">확인 문제에서 {course.passScorePercent}점 이상을 받으면 통과예요. 이해했는지 스스로 확인하는 점수일 뿐, 자격이나 투자 실력을 뜻하지 않아요.</p>
        </>
      )}
    </main>
  );
}

function Basis({ basis, signedIn }: { basis: RoadmapResponse["basis"]; signedIn: boolean }) {
  if (basis) {
    return (
      <p className="course-basis">
        <strong>{basis.profileLabel}</strong>에 맞춘 순서예요. {dayLabel(dayOf(basis.assessedAt))}에 한 성향 진단을 따랐어요. <Link to={`/result/${basis.assessmentId}`}>진단 결과 보기</Link>
      </p>
    );
  }
  return (
    <Notice action={signedIn
      ? <Link className="btn btn-secondary btn-small" to="/start">성향 진단 하기</Link>
      : <Link className="btn btn-secondary btn-small" to="/login" state={{ from: "/roadmap" }}>로그인</Link>}
    >
      {signedIn ? "" : "로그인하고 "}성향 진단을 하면 내 성향에서 먼저 볼 주제로 순서가 바뀌어요. 지금은 누구에게나 맞는 기초 순서예요.
    </Notice>
  );
}

function Progress({ progress, passScore }: { progress: CourseProgress; passScore: number }) {
  const { next, revisit } = progress;
  return (
    <section className="panel course-progress" aria-label="내 진도">
      <div className="course-progress-now">
        <p><strong>{progress.passed}</strong> / {progress.total}개 통과</p>
        <div className="bar-track" role="progressbar" aria-label="과정 진도" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}>
          <i style={{ width: `${progress.percent}%` }} />
        </div>
      </div>
      {next
        ? <Link className="btn btn-primary" to={conceptUrl(next.slug)}>{progress.passed > 0 ? "이어서 배우기" : "시작하기"}: {next.title}</Link>
        : <Link className="btn btn-primary" to="/replay">모두 통과했어요. 차트 복기로 연습하기</Link>}
      {revisit.length > 0 && (
        <div className="course-revisit">
          <h2>먼저 다시 볼 개념</h2>
          <ul>
            {revisit.map(item => <li key={item.slug}><Link to={conceptUrl(item.slug)}>{item.title}</Link><span>{item.reason}</span></li>)}
          </ul>
          <p>확인 문제에서 {passScore}점 이상을 받으면 목록에서 빠져요.</p>
        </div>
      )}
    </section>
  );
}

function Stage({ stage, order, counted }: { stage: CourseStage; order: number; counted: boolean }) {
  return (
    <section className="section" aria-labelledby={`stage-${stage.id}`}>
      <div className="section-head">
        <h2 id={`stage-${stage.id}`}>{order}단계. {stage.title}</h2>
        {counted && <span className="course-count">{stage.passed} / {stage.concepts.length} 통과</span>}
        <p>{stage.goal}</p>
      </div>
      <ol className="rows">
        {stage.concepts.map(step => <Concept key={step.slug} step={step} />)}
      </ol>
    </section>
  );
}

function Concept({ step }: { step: CourseConceptStep }) {
  return (
    <li>
      <Link to={conceptUrl(step.slug)}>
        <strong>{step.title}</strong>
        <span>{step.summary}</span>
      </Link>
      {step.status === "PASSED" ? <Tag tone="good">통과</Tag>
        : step.status === "IN_PROGRESS" ? <Tag tone="warn">{step.bestScore === null ? "다시 풀기" : `최고 ${step.bestScore}점`}</Tag>
        : <span className="course-quiz">문제 {step.quizCount}개</span>}
    </li>
  );
}
