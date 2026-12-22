import { Link, useLocation } from "react-router-dom";
import type { GlossaryTermSummary } from "../../api/types";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import Icon from "../Icon";
import type { SavedTerms } from "./useSavedTerms";

/** 용어를 저장하거나 저장을 푸는 단추. 로그인하지 않았으면 로그인한 뒤 보던 용어로 돌아온다. */
export default function SaveTerm({ term, saved }: { term: GlossaryTermSummary; saved: SavedTerms }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const { busy, error, run } = useAction();
  const on = saved.has(term.slug);

  if (!user) return <Link className="btn btn-secondary btn-small" to="/login" state={{ from: pathname + search }}>로그인하고 저장하기</Link>;
  return (
    <div>
      <button type="button" className="btn btn-secondary btn-small" aria-pressed={on} disabled={busy} onClick={() => void run(() => saved.toggle(term))}>
        <Icon name={on ? "check" : "plus"} size={16} />{on ? "저장됨" : "저장"}
      </button>
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  );
}
