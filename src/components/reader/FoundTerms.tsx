import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import type { SavedTerms } from "../glossary/useSavedTerms";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import type { FoundTerm } from "./ReaderView";

/**
 * 이 글에 나온 말의 목록. 이름을 누르면 글의 그 자리로 가서 뜻을 연다.
 * 회원은 모르는 말을 골라 한꺼번에 저장한다. 눌러 본 말은 처음부터 골라져 있다.
 */
export default function FoundTerms({ found, opened, saved, shown, onShow }: {
  found: FoundTerm[];
  opened: string[];
  saved: SavedTerms;
  /** 지금 뜻이 열려 있는 용어 */
  shown: string | null;
  onShow: (slug: string) => void;
}) {
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  /** 사용자가 직접 고르거나 뺀 것. 없으면 눌러 본 말인지에 따른다. */
  const [choice, setChoice] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState(0);

  const isPicked = (slug: string) => !saved.has(slug) && (choice[slug] ?? opened.includes(slug));
  const unsaved = found.filter(item => !saved.has(item.slug));
  const picked = unsaved.filter(item => isPicked(item.slug));
  const all = unsaved.length > 0 && picked.length === unsaved.length;

  async function saveAll() {
    let count = 0;
    try {
      for (const item of picked) {
        await saved.toggle(item.term);
        count += 1;
      }
    } finally {
      setDone(count);
    }
  }

  return (
    <aside className="rd-side" aria-labelledby="rd-found-title">
      <h2 id="rd-found-title">이 글에 나온 말 <span>{found.length}개</span></h2>
      {found.length === 0 ? (
        <p className="rd-none">용어 사전에 있는 말을 찾지 못했어요. 금융 용어가 든 글을 붙여 넣으면 여기에 모여요.</p>
      ) : (
        <>
          <ul className="rd-found">
            {found.map(item => (
              <li key={item.slug}>
                {user && (
                  <input
                    type="checkbox"
                    checked={isPicked(item.slug)}
                    disabled={saved.has(item.slug) || busy}
                    onChange={event => setChoice(before => ({ ...before, [item.slug]: event.target.checked }))}
                    aria-label={`${item.term.term} 저장할 말로 고르기`}
                  />
                )}
                <button type="button" className="rd-found-name" aria-current={shown === item.slug || undefined} onClick={() => onShow(item.slug)}>
                  <strong>{item.term.term}</strong>
                  {item.count > 1 && <small>{item.count}번</small>}
                  <span>{item.term.definition}</span>
                </button>
                {saved.has(item.slug) && <Tag tone="good">저장됨</Tag>}
              </li>
            ))}
          </ul>

          <div className="rd-save">
            <h3>모르는 말 한꺼번에 저장하기</h3>
            {!user ? (
              <>
                <p>로그인하면 모르는 말을 골라 한꺼번에 저장하고 용어 사전에서 다시 볼 수 있어요.</p>
                <Link className="btn btn-secondary btn-small" to="/login" state={{ from: "/reader" }}>로그인하고 저장하기</Link>
              </>
            ) : unsaved.length === 0 ? (
              <p>이 글에 나온 말을 모두 저장해 두었어요. <Link to="/glossary?tab=saved">저장한 용어 보기</Link></p>
            ) : (
              <>
                <p>눌러서 뜻을 본 말은 미리 골라 두었어요. 목록에서 더 고르거나 뺄 수 있어요.</p>
                <div className="btn-row">
                  <button type="button" className="btn btn-primary btn-small" disabled={busy || picked.length === 0} onClick={() => void run(saveAll)}>
                    {busy ? "저장하는 중" : picked.length === 0 ? "고른 말이 없어요" : `고른 ${picked.length}개 저장하기`}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-small"
                    disabled={busy}
                    onClick={() => setChoice(Object.fromEntries(unsaved.map(item => [item.slug, !all])))}
                  >
                    {all ? "모두 빼기" : "모두 고르기"}
                  </button>
                </div>
              </>
            )}
            {error && <p className="error-text" role="alert">{error}</p>}
            {done > 0 && !busy && <Notice tone="good">{done}개를 저장했어요. <Link to="/glossary?tab=saved">저장한 용어 보기</Link></Notice>}
          </div>
        </>
      )}
    </aside>
  );
}
