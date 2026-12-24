import FigureSlot from "../figures/FigureSlot";
import { useConceptFigure } from "../figures/useConceptFigure";

/** 개념 그림은 화면 코드의 그림 표에서 정한다. 운영자 화면은 지금 어떤 그림이 나오는지 보여 주기만 한다. */
export default function ConceptFigureNote({ slug }: { slug: string }) {
  const entry = useConceptFigure(slug);
  return (
    <div className="is-wide ad-figure">
      <span className="field-label">그림으로 보기</span>
      {entry === undefined && <span className="ad-note">그림을 찾고 있어요.</span>}
      {entry === null && <span className="ad-note">이 개념에는 아직 그림이 없어요. 그림은 여기서 고르지 않고 화면 코드의 그림 표에 더해요. 숫자로 보기와 막대, 선, 표 같은 자료도 여기서 고치지 않아요.</span>}
      {entry && (
        <>
          <span className="ad-note">개념 화면에서 설명 첫 문단 바로 뒤에 아래 그림이 나와요. 그림과 숫자는 화면 코드의 그림 표에서 고쳐요.</span>
          <FigureSlot slug={slug} entry={entry} />
        </>
      )}
    </div>
  );
}
