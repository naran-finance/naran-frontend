import { Link } from "react-router-dom";
import { conceptPath } from "../../lib/learnLinks";
import FigureView from "../figures/FigureView";
import { useConceptFigure } from "../figures/useConceptFigure";

const SLUG = "drawdown";

/** 개념 화면에 있는 그림 하나를 그대로 가져와 만져 보게 한다. */
export default function FigurePiece() {
  const entry = useConceptFigure(SLUG);
  if (entry === null) return null;
  return (
    <article className="lp-figure">
      <div>
        <h3>반을 잃으면<br />두 배를 벌어야 본전이에요</h3>
        <p>개념마다 이런 그림이 하나씩 있어요. 아래 손잡이를 움직여 보세요.</p>
        <Link className="lp-go" to={conceptPath(SLUG)}>왜 그런지 읽어 보기</Link>
      </div>
      <div className="lp-figure-box">{entry && <FigureView entry={entry} />}</div>
    </article>
  );
}
