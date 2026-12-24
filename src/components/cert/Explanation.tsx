import { Link, useLocation } from "react-router-dom";
import type { CertGradedItem } from "../../api/types";
import { notePath } from "../../lib/certNotes";
import { relatedPage } from "./certText";
import { useChapterMap } from "./notes/useNotes";
import References from "./References";

/** 채점한 뒤에 보는 해설과 근거. 문제 풀기, 실전 모의고사, 오답 복습이 함께 쓴다. */
export default function Explanation({ item, alone }: {
  item: Pick<CertGradedItem, "questionId" | "explanation" | "keyTakeaway" | "references" | "simulatorLink" | "simulatorLabel">;
  /** 한 문제만 보는 화면이면 근거를 펼쳐 둔다. */
  alone?: boolean;
}) {
  const { pathname } = useLocation();
  const related = relatedPage(item.simulatorLink, item.simulatorLabel);
  const chapter = useChapterMap().get(item.questionId);
  return (
    <div className="ct-explanation">
      <p>{item.explanation}</p>
      <p><strong>기억할 점</strong> {item.keyTakeaway}</p>
      {chapter && <p className="ct-basis">이 단원 정리 보기: <Link to={notePath(chapter.slug)}>{chapter.name}</Link></p>}
      {related && <p className="ct-basis">이어서 해 보기: <Link to={related.to}>{related.label}</Link></p>}
      <References items={item.references} open={alone} />
      <p className="ct-basis">답이나 해설이 이상하면 <Link to="/feedback" state={{ from: pathname, target: { kind: "question", id: item.questionId } }}>알려 주세요</Link>.</p>
    </div>
  );
}
