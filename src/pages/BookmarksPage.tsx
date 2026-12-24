import { Link, Navigate } from "react-router-dom";
import { PageSkeleton } from "../components/Skeleton";
import BookmarkButton from "../components/notebook/BookmarkButton";
import EmptyState from "../components/ui/EmptyState";
import PageHead from "../components/ui/PageHead";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../hooks/useBookmarks";
import { MAX_GUEST_BOOKMARKS } from "../lib/bookmarks";
import { studyHref, studyId, studyName } from "../lib/studyItem";

const NOTES = "/me?tab=notes";

/** 비회원이 이 기기에 담은 책갈피. 회원의 것은 내 노트에 있어 그리로 보낸다. */
export default function BookmarksPage() {
  const { user, checkingSession } = useAuth();
  const { items } = useBookmarks();
  if (user) return <Navigate to={NOTES} replace />;
  const login = <Link className="btn btn-primary" to="/login" state={{ from: NOTES, tab: "signup" }}>가입하고 옮기기</Link>;
  return (
    <main className="page">
      <PageHead title="책갈피" lead={`다시 보려고 이 기기에 담아 둔 것이에요. 가입하기 전에는 ${MAX_GUEST_BOOKMARKS}개까지 담을 수 있어요.`} />
      {checkingSession || !items ? <PageSkeleton rows={4} label="책갈피를 불러오는 중이에요" />
        : items.length === 0 ? (
          <EmptyState title="아직 담은 것이 없어요" action={<><Link className="btn btn-primary" to="/courses">학습 과정 보기</Link><Link className="btn btn-secondary" to="/glossary">용어 사전 보기</Link></>}>
            개념, 용어, 투운사 문제에서 책갈피에 담기를 누르면 여기에 모여요.
          </EmptyState>
        ) : (
          <>
            <ul className="rows">
              {items.map(item => (
                <li key={studyId(item)}>
                  <Link to={studyHref(item)}><strong>{item.label ?? studyName(item.type)}</strong><span>{studyName(item.type)}</span></Link>
                  <BookmarkButton type={item.type} itemKey={item.key} label={item.label ?? studyName(item.type)} />
                </li>
              ))}
            </ul>
            <section className="section">
              <p className="page-note">가입하면 담아 둔 것을 계정으로 옮겨 어느 기기에서나 보고, 메모도 남길 수 있어요.</p>
              <div className="btn-row">{login}</div>
            </section>
          </>
        )}
    </main>
  );
}
