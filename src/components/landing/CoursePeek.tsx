import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { useLoad } from "../../hooks/useLoad";
import LoadError from "../LoadError";
import Tabs from "../ui/Tabs";
import DemoWait from "./DemoWait";

const SHOWN = 4;

/** 학습 과정의 실제 단계와 개념. 단계를 눌러 넘겨 본다. */
export default function CoursePeek() {
  const course = useLoad("securities-intro", () => api.getCourse("securities-intro"));
  const [stageId, setStageId] = useState("");
  if (!course.data) return course.failed ? <LoadError message="학습 과정을 불러오지 못했어요." onRetry={course.reload} /> : <DemoWait />;

  const { stages } = course.data;
  const stage = stages.find(item => item.id === stageId) ?? stages[0];
  if (!stage) return <LoadError message="학습 과정이 아직 비어 있어요." />;
  const concepts = stages.flatMap(item => item.concepts);
  const quizzes = concepts.reduce((sum, concept) => sum + concept.quizCount, 0);
  const rest = stage.concepts.length - SHOWN;

  return (
    <div className="lp-course">
      <p className="lp-demo-top"><strong>{course.data.title}</strong><span>개념 {concepts.length}개, 확인 문제 {quizzes}개</span></p>
      <Tabs label="과정의 단계" tabs={stages.map((item, index) => ({ value: item.id, label: `${index + 1}단계` }))} value={stage.id} onChange={setStageId}>
        <div className="lp-course-stage">
          <h4>{stage.title}</h4>
          <p>{stage.goal}</p>
          <ol className="lp-course-list">
            {stage.concepts.slice(0, SHOWN).map(concept => (
              <li key={concept.slug}>
                <div><strong>{concept.title}</strong><span>{concept.summary}</span></div>
                <em>문제 {concept.quizCount}개</em>
              </li>
            ))}
          </ol>
          <p className="lp-course-rest">
            {rest > 0 && `이 단계에 개념이 ${rest}개 더 있어요. `}
            <Link to={`/learn/${encodeURIComponent(stage.concepts[0]?.slug ?? "")}?course=securities-intro`}>이 단계부터 배우기</Link>
          </p>
        </div>
      </Tabs>
    </div>
  );
}
