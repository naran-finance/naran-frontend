import { useState } from "react";
import { Link } from "react-router-dom";
import { coursesApi, type CourseDetail } from "../../api/courses";
import { useInView } from "../../hooks/useInView";
import { useLoad } from "../../hooks/useLoad";
import { listedCourses } from "../../lib/landingPieces";
import { conceptPath, COURSES_PATH, INTRO_COURSE } from "../../lib/learnLinks";

/** 입문 과정의 지도를 줄인 길. 받지 못하면 자리를 차지하지 않는다. */
export default function CoursePiece() {
  const { data } = useLoad(INTRO_COURSE, () => coursesApi.get(INTRO_COURSE));
  return data && data.stages.length > 0 ? <Road course={data} /> : null;
}

/** 단계를 누르면 그 자리에서 무엇을 배우는지와 읽으러 가는 길이 열린다. 하나는 늘 열려 있다. */
function Road({ course }: { course: CourseDetail }) {
  const [ref, seen] = useInView<HTMLElement>("0px 0px -20% 0px");
  const summary = useLoad("landing-courses", coursesApi.summary);
  const [open, setOpen] = useState(course.stages[0].id);
  const count = listedCourses(summary.data?.courseKinds);

  return (
    <article ref={ref} className={`lp-course${seen ? " is-in" : ""}`}>
      <h3>금융이 처음이면 이 길로 가요</h3>
      <p className="lp-course-lead">{course.title}이에요. 단계를 눌러 보세요.</p>
      <ol className="lp-road">
        {course.stages.map((stage, index) => {
          const here = stage.id === open;
          const first = stage.concepts[0];
          return (
            <li key={stage.id} className={here ? "is-open" : undefined}>
              <button type="button" aria-expanded={here} aria-controls={`lp-road-${stage.id}`} onClick={() => setOpen(stage.id)}>
                <span className="lp-road-mark" aria-hidden="true">{index + 1}</span>
                <strong><span className="sr-only">{index + 1}단계. </span>{stage.title}</strong>
                <span className="lp-road-count">개념 {stage.concepts.length}개</span>
              </button>
              <div id={`lp-road-${stage.id}`} className="lp-road-stage" hidden={!here}>
                <p>{stage.goal}</p>
                {first && <Link className="lp-go" to={conceptPath(first.slug, { course: course.id })}>‘{first.title}’부터 읽기</Link>}
              </div>
            </li>
          );
        })}
      </ol>
      <Link className="lp-go" to={COURSES_PATH}>{count ? `과정 ${count}개 모두 보기` : "모든 과정 보기"}</Link>
    </article>
  );
}
