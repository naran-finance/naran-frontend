import { Link, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { coursesApi, type CourseDetail, type Roadmap } from "../api/courses";
import type { CourseConceptStep, CourseStage } from "../api/types";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import Tag from "../components/ui/Tag";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { dayLabel, dayOf } from "../lib/day";
import { MINE, conceptPath } from "../lib/learnLinks";
import "../styles/learn.css";

interface Loaded {
  course: CourseDetail | null;
  basis: Roadmap["basis"];
}

/**
 * 과정 하나의 개념을 순서대로 따라가는 화면. /courses/mine은 성향 진단에 맞춰 순서를 고른 과정이다.
 * 통과 여부는 확인 문제 기록으로만 정한다.
 */
export default function CourseMapPage() {
  const { courseId = "" } = useParams();
  const mine = courseId === MINE;
  const { user, checkingSession } = useAuth();
  const { data, failed, reload } = useLoad(checkingSession ? null : `${courseId}:${user?.id ?? ""}`, async (): Promise<Loaded> => {
    if (mine) return user ? coursesApi.myRoadmap() : coursesApi.roadmap();
    try {
      return { course: await (user ? coursesApi.getMine(courseId) : coursesApi.get(courseId)), basis: null };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return { course: null, basis: null };
      throw error;
    }
  });
  const course = data?.course;
  const here = mine ? `/courses/${MINE}` : `/courses/${courseId}`;

  if (data && !course) {
    return (
      <main className="page">
        <EmptyState level={1} title="없는 과정이에요" action={<Link className="btn btn-primary" to="/courses">학습 과정 보기</Link>}>
          주소가 바뀌었거나 잘못 적혔어요. 과정 목록에서 다시 골라 주세요.
        </EmptyState>
      </main>
    );
  }

  return (
    <main className="page">
      <PageHead
        title={mine ? "내게 맞춘 순서" : course?.title ?? "학습 과정"}
        lead={course?.summary ?? "개념을 순서대로 읽고 확인 문제로 이해했는지 점검해요."}
        trail={[{ to: "/courses", label: "학습 과정" }]}
      />
      {failed && <LoadError message="학습 과정을 불러오지 못했어요." onRetry={reload} />}
      {!data && !failed && <PageSkeleton rows={5} label="학습 과정을 불러오는 중입니다" />}
      {course && (
        <>
          {mine && <Basis basis={data.basis} signedIn={!!user} />}
          {!course.progress && !mine && (
            <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: here }}>로그인</Link>}>
              로그인하면 통과한 곳이 남아요.
            </Notice>
          )}
          {course.stages.map((stage, index) => <Stage key={stage.id} stage={stage} order={index + 1} counted={!!course.progress} courseId={course.id} />)}
          <p className="page-note">확인 문제에서 {course.passScorePercent}점 이상을 받으면 통과예요. 이해했는지 스스로 확인하는 점수일 뿐, 자격이나 투자 실력을 뜻하지 않아요.</p>
        </>
      )}
    </main>
  );
}

function Basis({ basis, signedIn }: { basis: Roadmap["basis"]; signedIn: boolean }) {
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
      : <Link className="btn btn-secondary btn-small" to="/login" state={{ from: `/courses/${MINE}` }}>로그인</Link>}
    >
      {signedIn ? "" : "로그인하고 "}성향 진단을 하면 내 성향에서 먼저 볼 주제로 순서가 바뀌어요. 지금은 누구에게나 맞는 기초 순서예요.
    </Notice>
  );
}

function Stage({ stage, order, counted, courseId }: { stage: CourseStage; order: number; counted: boolean; courseId: string }) {
  return (
    <section className="section" aria-labelledby={`stage-${stage.id}`}>
      <div className="section-head">
        <h2 id={`stage-${stage.id}`}>{order}단계. {stage.title}</h2>
        {counted && <span className="course-count">{stage.passed} / {stage.concepts.length} 통과</span>}
        <p>{stage.goal}</p>
      </div>
      <ol className="rows">
        {stage.concepts.map(step => <Concept key={step.slug} step={step} courseId={courseId} />)}
      </ol>
    </section>
  );
}

function Concept({ step, courseId }: { step: CourseConceptStep; courseId: string }) {
  return (
    <li>
      <Link to={conceptPath(step.slug, { course: courseId })}>
        <strong>{step.title}</strong>
        <span>{step.summary}</span>
      </Link>
      {step.status === "PASSED" ? <Tag tone="good">통과</Tag>
        : step.status === "IN_PROGRESS" ? <Tag tone="warn">{step.bestScore === null ? "다시 풀기" : `최고 ${step.bestScore}점`}</Tag>
        : <span className="course-quiz">문제 {step.quizCount}개</span>}
    </li>
  );
}
