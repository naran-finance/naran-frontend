import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { coursesApi, type CourseDetail, type Roadmap } from "../api/courses";
import Icon from "../components/Icon";
import CourseMap from "../components/learn/CourseMap";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import ProgressRing from "../components/ui/ProgressRing";
import Tag from "../components/ui/Tag";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { dayLabel, dayOf } from "../lib/day";
import { MINE, conceptPath, coursePath } from "../lib/learnLinks";
import "../styles/courses.css";

interface Loaded {
  course: CourseDetail | null;
  /** 내게 맞춘 순서일 때만 있다. */
  roadmap: Roadmap | null;
}

/**
 * 과정 하나를 지도로 보는 화면. 단계와 개념이 길처럼 이어지고, 통과한 곳이 채워진다.
 * /courses/mine은 성향 진단에 맞춰 순서를 고른 과정이다. 통과 여부는 확인 문제 기록으로만 정한다.
 */
export default function CourseMapPage() {
  const { courseId = "" } = useParams();
  const mine = courseId === MINE;
  const { user, checkingSession } = useAuth();
  const { data, failed, reload } = useLoad(checkingSession ? null : `${courseId}:${user?.id ?? ""}`, async (): Promise<Loaded> => {
    if (mine) {
      const roadmap = await (user ? coursesApi.myRoadmap() : coursesApi.roadmap());
      return { course: roadmap.course, roadmap };
    }
    try {
      return { course: await (user ? coursesApi.getMine(courseId) : coursesApi.get(courseId)), roadmap: null };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return { course: null, roadmap: null };
      throw error;
    }
  });
  const course = data?.course ?? null;
  const title = mine ? "내게 맞춘 순서" : course?.title;

  useEffect(() => {
    if (title) document.title = `${title} | 나란`;
  }, [title]);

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
        title={title ?? "학습 과정"}
        lead={course ? (mine ? `${course.title}. ${course.summary}` : course.summary) : "개념을 순서대로 읽고 확인 문제로 이해했는지 점검해요."}
        trail={[{ to: "/courses", label: "학습 과정" }]}
      />
      {failed && <LoadError message="학습 과정을 불러오지 못했어요." onRetry={reload} />}
      {!data && !failed && <PageSkeleton rows={5} label="학습 과정을 불러오는 중입니다" />}
      {course && (
        <>
          {data?.roadmap && <Basis roadmap={data.roadmap} signedIn={!!user} />}
          <Top course={course} here={coursePath(courseId)} />
          <CourseMap course={course} />
          <p className="page-note">
            확인 문제에서 {course.passScorePercent}점 이상을 받으면 통과예요. 이해했는지 스스로 확인하는 점수일 뿐, 자격이나 투자 실력을 뜻하지 않아요.
            {data?.roadmap && ` ${data.roadmap.notice}`}
          </p>
        </>
      )}
    </main>
  );
}

/** 이 순서가 어디서 왔는지. 진단한 회원에게는 따른 진단을, 아니면 진단하는 길을 알려 준다. */
function Basis({ roadmap, signedIn }: { roadmap: Roadmap; signedIn: boolean }) {
  const { basis } = roadmap;
  if (basis) {
    return (
      <div className="course-basis">
        <Notice action={<Link className="btn btn-secondary btn-small" to={`/result/${basis.assessmentId}`}>진단 결과 보기</Link>}>
          <strong>{basis.profileLabel}</strong>에 맞춘 순서예요. {dayLabel(dayOf(basis.assessedAt))}에 한 성향 진단을 따랐어요. {roadmap.reason}
        </Notice>
      </div>
    );
  }
  return (
    <div className="course-basis">
      <Notice action={<Link className="btn btn-secondary btn-small" to="/start">성향 진단 하기</Link>}>
        지금은 누구에게나 맞는 기초 순서예요. {signedIn ? "" : "로그인하고 "}성향 진단을 하면 내 성향에서 먼저 볼 주제가 앞으로 와요.
      </Notice>
    </div>
  );
}

/** 과정의 분량과 진도, 그리고 지금 누를 단추 하나. */
function Top({ course, here }: { course: CourseDetail; here: string }) {
  const { progress } = course;
  const steps = course.stages.flatMap(stage => stage.concepts);
  const quizzes = steps.reduce((sum, step) => sum + step.quizCount, 0);
  const next = progress ? progress.next : steps[0] ?? null;
  const facts = (
    <ul className="cs-meta">
      <li><Tag>{course.level}</Tag></li>
      <li>약 {course.minutes}분</li>
      <li>{course.stages.length}단계</li>
      {!progress && <li>개념 {steps.length}개</li>}
      <li>확인 문제 {quizzes}개</li>
    </ul>
  );
  const go = next
    ? <Link className="btn btn-primary" to={conceptPath(next.slug, { course: course.id })}>{progress && progress.passed > 0 ? "이어서 배우기" : "시작하기"}: {next.title}</Link>
    : <Link className="btn btn-secondary" to="/courses">다른 과정 고르기</Link>;

  if (!progress) {
    return (
      <section className="panel cmap-top is-plain" aria-label="과정 안내">
        <div className="cmap-top-now">{facts}</div>
        <div className="cmap-top-go">
          {go}
          <p>로그인하면 통과한 곳이 남아요. <Link to="/login" state={{ from: here }}>로그인</Link></p>
        </div>
      </section>
    );
  }

  return (
    <section className="panel cmap-top" aria-label="내 진도">
      <ProgressRing value={progress.passed} max={progress.total} label="과정 진도" size={84} stroke={8}>{progress.percent}%</ProgressRing>
      <div className="cmap-top-now">
        <strong>{progress.total}개 중 {progress.passed}개 통과</strong>
        {facts}
      </div>
      <div className="cmap-top-go">
        {!next && <span className="cmap-done"><Icon name="check" size={18} />모두 통과했어요</span>}
        {go}
      </div>
      {progress.revisit.length > 0 && (
        <div className="cmap-revisit">
          <h2>먼저 다시 볼 개념</h2>
          <ul>
            {progress.revisit.map(item => (
              <li key={item.slug}><Link to={conceptPath(item.slug, { course: course.id })}>{item.title}</Link><span>{item.reason}</span></li>
            ))}
          </ul>
          <p>확인 문제에서 {course.passScorePercent}점 이상을 받으면 목록에서 빠져요.</p>
        </div>
      )}
    </section>
  );
}
