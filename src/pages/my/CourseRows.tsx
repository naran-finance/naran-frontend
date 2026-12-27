import { Link } from "react-router-dom";
import type { MyCourse } from "../../api/progress";
import Notice from "../../components/ui/Notice";
import ProgressBar from "../../components/ui/ProgressBar";
import { withJosa } from "../../lib/josa";
import { conceptPath, coursePath } from "../../lib/learnLinks";
import type { ContinuePick } from "../../lib/progress";

/** 하고 있는 과정이 없을 때 지금 배울 개념 하나를 권한다. */
export function StartNotice({ pick }: { pick: ContinuePick }) {
  return (
    <Notice action={<Link className="btn btn-secondary btn-small" to={conceptPath(pick.concept.slug, { course: pick.course.id })}>{pick.started ? "이어서 배우기" : "시작하기"}</Link>}>
      {pick.started ? "이어서 배울 개념은 " : "아직 통과한 개념이 없어요. 첫 개념은 "}<strong>{pick.course.title}</strong>의 {withJosa(pick.concept.title, "이에요/예요")}.
    </Notice>
  );
}

/**
 * 과정마다 한 줄: 이름, 통과한 개념 수와 막대, 다음 개념으로 가는 단추와 과정 지도 링크.
 * 아직 시작하지 않은 과정은 무엇을 배우는지와 걸리는 시간을 적는다. level은 과정 이름의 제목 단계다.
 */
export default function CourseRows({ courses, level }: { courses: MyCourse[]; level: 3 | 4 }) {
  const Heading = level === 3 ? "h3" : "h4";
  return (
    <ul className="rows my-courses">
      {courses.map(course => {
        const started = course.passedCount > 0;
        const next = course.nextConcept;
        return (
          <li key={course.id}>
            <div>
              <Heading>{course.title}<span>{course.level}</span></Heading>
              {started ? (
                <>
                  <p>개념 {course.conceptCount}개 중 {course.passedCount}개 통과{next ? `, 다음은 ${next.title}` : ""}</p>
                  <ProgressBar value={course.passedCount} max={course.conceptCount} label={`${course.title} 진도`} thin />
                </>
              ) : (
                <>
                  {course.summary && <p>{course.summary}</p>}
                  <p className="my-course-facts">개념 {course.conceptCount}개, {course.minutes}분쯤</p>
                </>
              )}
            </div>
            <div className="my-course-act">
              {started && next && (
                <Link className="btn btn-secondary btn-small" to={conceptPath(next.slug, { course: course.id })} aria-label={`${course.title}, 이어서 배우기`}>이어서 배우기</Link>
              )}
              <Link to={coursePath(course.id)} aria-label={`${course.title}, 과정 지도 보기`}>과정 지도 보기</Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
