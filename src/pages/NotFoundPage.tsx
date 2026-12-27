import { Link } from "react-router-dom";
import { openMenu, openSearch } from "../components/shell/openers";
import EmptyState from "../components/ui/EmptyState";

/** 없는 주소. 조용히 홈으로 보내면 링크가 깨졌는지 알 수 없으므로 없다고 알리고 갈 곳을 보여 준다. */
export default function NotFoundPage() {
  return (
    <main className="page lost is-center">
      <EmptyState
        level={1}
        bare
        title="없는 화면이에요"
        action={<>
          <Link className="btn btn-primary" to="/">홈으로</Link>
          <button type="button" className="btn btn-secondary" onClick={() => openSearch()}>검색하기</button>
          <button type="button" className="btn btn-secondary" onClick={openMenu}>전체 메뉴 보기</button>
        </>}
      >
        주소가 바뀌었거나 잘못 적혔을 수 있어요. 용어는 검색으로, 화면은 전체 메뉴에서 찾을 수 있어요.
      </EmptyState>
    </main>
  );
}
