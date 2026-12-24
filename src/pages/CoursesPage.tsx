import { Link } from "react-router-dom";
import { coursesApi } from "../api/courses";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import { coursePath } from "../lib/learnLinks";

/** 배우기의 첫 화면. 과정을 골라 과정 지도로 들어간다. */
export default function CoursesPage() {
  const list = useLoad("courses", coursesApi.list);
  const shown = list.data?.courses.filter(course => course.kind !== "ROADMAP") ?? [];
  return (
    <main className="page">
      <PageHead title="학습 과정" lead="개념을 순서대로 읽고 확인 문제로 이해했는지 점검해요." />
      {list.failed && <LoadError message="학습 과정을 불러오지 못했어요." onRetry={list.reload} />}
      {!list.data && !list.failed && <PageSkeleton rows={6} variant="cards" label="학습 과정을 불러오는 중입니다" />}
      {list.data && (
        <ul className="rows">
          {shown.map(course => (
            <li key={course.id}>
              <Link to={coursePath(course.id)}><strong>{course.title}</strong><span>{course.summary}</span></Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
