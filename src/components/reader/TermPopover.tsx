import type { CSSProperties, Ref } from "react";
import { Link } from "react-router-dom";
import { useLoad } from "../../hooks/useLoad";
import Icon from "../Icon";
import SaveTerm from "../glossary/SaveTerm";
import { levelName, loadTerm } from "../glossary/terms";
import type { SavedTerms } from "../glossary/useSavedTerms";
import type { FoundTerm } from "./ReaderView";

const squeeze = (text: string) => text.replace(/\s+/g, "").toLowerCase();

/**
 * 글 안의 말을 누르면 그 아래에 열리는 뜻. 한 줄 뜻은 받아 둔 목록에서 바로 보여 주고, 쉬운 설명과 예시는 이어서 읽어 온다.
 * 글을 가리는 창이 아니라서 열어 둔 채로 글을 계속 읽을 수 있다. Esc나 바깥을 누르면 닫힌다.
 */
export default function TermPopover({ ref, found, saved, style, onClose }: {
  ref: Ref<HTMLDivElement>;
  found: FoundTerm;
  saved: SavedTerms;
  style: CSSProperties;
  onClose: () => void;
}) {
  const { term, surface, slug } = found;
  const detail = useLoad(slug, () => loadTerm(slug));
  const full = detail.data && detail.data !== "missing" ? detail.data : null;

  return (
    <div ref={ref} id="rd-pop" className="rd-pop" role="dialog" aria-labelledby="rd-pop-title" tabIndex={-1} style={style}>
      <div className="rd-pop-head">
        <div>
          <h3 id="rd-pop-title">{term.term}</h3>
          <p>{squeeze(surface) !== squeeze(term.term) && `글에 나온 말: ${surface}, `}{levelName(term.level)}</p>
        </div>
        <button type="button" className="rd-pop-close" onClick={onClose} aria-label="뜻 닫기"><Icon name="close" size={18} /></button>
      </div>
      <p className="rd-pop-def">{term.definition}</p>
      {full?.explanation && (
        <>
          <h4>쉽게 이해하기</h4>
          <p>{full.explanation}</p>
        </>
      )}
      {full?.example && (
        <>
          <h4>예시</h4>
          <p>{full.example}</p>
        </>
      )}
      {!detail.data && !detail.failed && <p className="rd-pop-wait" role="status">쉬운 설명과 예시를 불러오는 중이에요</p>}
      {detail.failed && (
        <p className="rd-pop-wait" role="alert">
          쉬운 설명과 예시를 불러오지 못했어요. <button type="button" className="rd-link" onClick={detail.reload}>다시 시도</button>
        </p>
      )}
      <div className="rd-pop-actions">
        <Link className="btn btn-secondary btn-small" to={`/glossary/${encodeURIComponent(slug)}`}>자세히 보기</Link>
        <SaveTerm term={term} saved={saved} />
      </div>
    </div>
  );
}
