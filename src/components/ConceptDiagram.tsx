import { diagramOf } from "../content/conceptDiagrams";
import "../styles/learn.css";

/**
 * 개념별 구조 그림. 관계를 보여 주는 도식이라 SVG 대신 흐름 상자로 그린다.
 * 키가 없거나 모르는 키면 아무것도 그리지 않는다.
 */
export default function ConceptDiagram({ kind }: { kind: string | null }) {
  const diagram = diagramOf(kind);
  if (!diagram) return null;
  return (
    <figure className="concept-diagram" aria-label={diagram.caption}>
      <div className="diagram-flow">
        {diagram.nodes.map((node, index) => (
          <span key={`${node.text}-${index}`} className={`diagram-node kind-${node.kind}`}>
            {node.text}
          </span>
        ))}
      </div>
      <figcaption>{diagram.caption}</figcaption>
    </figure>
  );
}
