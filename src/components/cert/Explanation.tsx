import { Link } from "react-router-dom";
import type { CertGradedItem } from "../../api/types";
import { relatedPage } from "./certText";

/** 채점한 뒤에 보는 해설. 문제 풀기, 실전 모의고사, 오답 복습이 함께 쓴다. */
export default function Explanation({ item }: {
  item: Pick<CertGradedItem, "explanation" | "keyTakeaway" | "lawBasis" | "simulatorLink" | "simulatorLabel">;
}) {
  const related = relatedPage(item.simulatorLink, item.simulatorLabel);
  return (
    <div className="ct-explanation">
      <p>{item.explanation}</p>
      <p><strong>기억할 점</strong> {item.keyTakeaway}</p>
      {item.lawBasis && <p className="ct-basis">근거: {item.lawBasis}</p>}
      {related && <p className="ct-basis">이어서 해 보기: <Link to={related.to}>{related.label}</Link></p>}
    </div>
  );
}
