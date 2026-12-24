import { Link } from "react-router-dom";
import Notice from "../ui/Notice";

/** 책갈피한 문제만 풀고 있다는 안내. 비회원은 이 기기에 담은 문제를 푼다. */
export default function SavedOnly({ count, onClear, onShuffle }: { count: number | null; onClear: () => void; onShuffle: () => void }) {
  return (
    <Notice
      action={(
        <>
          {count !== null && count > 1 && <button type="button" className="btn btn-secondary btn-small" onClick={onShuffle}>순서 섞기</button>}
          <button type="button" className="btn btn-secondary btn-small" onClick={onClear}>전체 문제 풀기</button>
        </>
      )}
    >
      <Link to="/bookmarks">책갈피</Link>한 문제만 나와요.{count !== null && count > 0 && ` 모두 ${count.toLocaleString("ko-KR")}개예요.`}
    </Notice>
  );
}
