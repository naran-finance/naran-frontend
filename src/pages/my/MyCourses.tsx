import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { MyCourses as Courses } from "../../api/progress";
import type { LearningPathResponse, LearningPathStep } from "../../api/types";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import SectionHead from "../../components/ui/SectionHead";
import { useLoad } from "../../hooks/useLoad";
import { dayLabel, dayOf } from "../../lib/day";
import { COURSES_PATH, MINE, coursePath, reviewPath } from "../../lib/learnLinks";
import { groupCourses } from "../../lib/my";
import { pickContinue } from "../../lib/progress";
import CourseRows, { StartNotice } from "./CourseRows";

interface Load<T> {
  data: T | null;
  failed: boolean;
  reload: () => void;
}

const number = (value: number) => value.toLocaleString("ko-KR");

/** 과정: 과정마다 얼마나 했는지와 과정 지도로 가는 길, 그리고 내게 맞춘 순서 */
export default function MyCourses({ userId, courses }: { userId: string; courses: Load<Courses> }) {
  const path = useLoad(userId, () => api.getLearningPath());

  if (!courses.data) {
    return courses.failed
      ? <LoadError message="과정 진도를 불러오지 못했어요." onRetry={courses.reload} />
      : <PageSkeleton rows={5} label="과정 진도를 불러오는 중입니다" />;
  }

  const { going, fresh, done, roadmaps } = groupCourses(courses.data.courses);
  const groups = [
    { id: "going", title: "하고 있는 과정", courses: going },
    { id: "fresh", title: "아직 시작하지 않은 과정", courses: fresh },
    { id: "done", title: "마친 과정", courses: done },
  ].filter(group => group.courses.length > 0);
  // 하고 있는 과정이 없으면 어디서 시작할지 한 가지를 먼저 권한다.
  const pick = going.length === 0 ? pickContinue(courses.data) : null;

  return (
    <>
      <div className="my-tab-head">
        <h2>
          {courses.data.passedCount > 0 ? `공개된 개념 ${number(courses.data.conceptCount)}개 가운데 ${number(courses.data.passedCount)}개를 통과했어요`
            : `공개된 개념이 ${number(courses.data.conceptCount)}개 있어요`}
        </h2>
        <p>개념의 확인 문제를 통과하면 그 개념이 든 과정이 모두 함께 채워져요. <Link to={COURSES_PATH}>과정 모두 보기</Link></p>
      </div>
      {pick && <div className="my-start"><StartNotice pick={pick} /></div>}
      {groups.map(group => (
        <section key={group.id} className="my-course-group" aria-labelledby={`my-courses-${group.id}`}>
          <h3 id={`my-courses-${group.id}`}>{group.title}<span>{number(group.courses.length)}개</span></h3>
          <CourseRows courses={group.courses} level={4} />
        </section>
      ))}

      {(roadmaps.length > 0 || path.data || path.failed) && (
        <section className="section" aria-labelledby="my-path-title">
          <SectionHead id="my-path-title" title="내게 맞춘 순서" to={coursePath(MINE)} linkLabel="순서대로 보기" lead={path.data ? <PathBasis path={path.data} /> : undefined} />
          {path.data ? <PathSteps path={path.data} />
            : path.failed ? <LoadError message="내게 맞춘 순서를 불러오지 못했어요." onRetry={path.reload} />
              : <PageSkeleton rows={2} label="내게 맞춘 순서를 불러오는 중입니다" />}
        </section>
      )}
    </>
  );
}

function PathBasis({ path: { basis } }: { path: LearningPathResponse }) {
  if (!basis) return <>처음 배우는 순서로 골랐어요. <Link to="/start">성향 진단</Link>을 하면 나에게 맞춰 드려요.</>;
  return (
    <>
      {basis.assessedAt && `${dayLabel(dayOf(basis.assessedAt))} 진단 `}{basis.profileLabel ? `${basis.profileLabel}에 맞춰 골랐어요.` : "결과에 맞춰 골랐어요."}{" "}
      {basis.narrativeMismatch && "적어 준 글과 설문 답이 서로 달라 기초부터 넣었어요. "}
      <Link to={`/result/${basis.assessmentId}`}>진단 결과</Link>
    </>
  );
}

function PathSteps({ path }: { path: LearningPathResponse }) {
  const groups: { title: string; steps: LearningPathStep[] }[] = [
    { title: "복습할 때가 됐어요", steps: path.reviews },
    { title: "다음에 배울 개념", steps: path.concepts },
    { title: "함께 볼 용어", steps: path.terms },
  ].filter(group => group.steps.length > 0);
  if (groups.length === 0) return <p className="my-empty-line">지금 권할 것은 모두 보셨어요.</p>;
  return (
    <div className="my-next">
      {groups.map(group => (
        <div key={group.title} className="panel">
          <h3>{group.title}</h3>
          <ul>
            {group.steps.map(step => (
              <li key={`${step.target}-${step.slug}`}>
                <Link to={reviewPath(step.target, step.slug)}>{step.title}</Link>
                <span>{step.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
