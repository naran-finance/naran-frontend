import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { pageLabel } from "../../content/nav";
import Spinner from "../ui/Spinner";

const CHECK_EVERY_MS = 4000;
const CHECK_TIMES = 15;

/** 결과가 아직 없을 때. 만드는 중이면 잠시 동안 스스로 다시 확인하고, 실패했으면 다시 할 수 있다고 알린다. */
export default function ResultPending({ failed, onCheck }: { failed: boolean; onCheck: () => void }) {
  const [checked, setChecked] = useState(0);
  const waiting = !failed && checked < CHECK_TIMES;

  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => { setChecked(count => count + 1); onCheck(); }, CHECK_EVERY_MS);
    return () => window.clearTimeout(timer);
  }, [waiting, checked, onCheck]);

  if (failed) {
    return (
      <div className="empty">
        <p>진단을 마치지 못했어요. 이번 달 진단으로 세지 않으니 시작 화면에서 다시 할 수 있어요.</p>
        <Link className="btn btn-primary" to="/start">시작 화면으로 가기</Link>
      </div>
    );
  }
  return (
    <div className="empty dg-pending" role="status">
      {waiting
        ? <p><Spinner />결과를 만들고 있어요. 다 되면 바로 보여 드려요.</p>
        : <p>생각보다 오래 걸리고 있어요. 잠시 뒤에 다시 확인해 주세요. 계속 이러면 <Link to="/feedback" state={{ from: "/start" }}>{pageLabel("/feedback")}</Link>로 알려 주세요.</p>}
      <button type="button" className="btn btn-secondary" onClick={onCheck}>다시 확인</button>
    </div>
  );
}
