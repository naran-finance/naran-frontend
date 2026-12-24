import { Link } from "react-router-dom";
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
          <Link className="btn btn-secondary" to="/today">오늘의 문제 풀기</Link>
        </>}
      >
        주소가 바뀌었거나 잘못 적혔을 수 있어요. 찾던 화면 이름이나 용어를 맨 위 검색에 적어 보세요.
      </EmptyState>
    </main>
  );
}
