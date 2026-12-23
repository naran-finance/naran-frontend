import { Link, useSearchParams } from "react-router-dom";
import DrawBoard from "../components/chartlab/DrawBoard";
import { PageSkeleton } from "../components/Skeleton";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";

/** 차트에 선을 긋고, 같은 선이 과거에 맞았는지 확인하는 화면. 서버가 시세부터 로그인을 요구한다. */
export default function ChartLabPage() {
  const { user, checkingSession } = useAuth();
  return (
    <main className="page">
      <PageHead title={pageLabel("/chart-lab")} lead="차트에 선을 긋고, 그런 선이 과거에 실제로 맞았는지 확인해요." />
      {user ? <DrawBoard key={user.id} userId={user.id} />
        : checkingSession ? <PageSkeleton rows={1} variant="article" label="로그인 상태를 확인하는 중이에요" />
        : <LoginGuide />}
    </main>
  );
}

function LoginGuide() {
  const [params] = useSearchParams();
  const symbol = params.get("symbol")?.trim();
  const here = symbol ? `?symbol=${encodeURIComponent(symbol)}` : "";
  return (
    <section className="cl-guide">
      <h2>로그인하면 차트를 열 수 있어요</h2>
      <ul>
        <li>추세선, 수평선, 피보나치, 목표가와 손절가를 직접 그어요.</li>
        <li>같은 선이 과거에 몇 번 맞았고 비용을 빼면 얼마였는지 확인해요.</li>
        <li>지금과 비슷했던 과거 구간을 찾아 그 뒤에 어떻게 움직였는지 봐요.</li>
        <li>그린 차트를 저장해 두고 나중에 다시 열어요.</li>
      </ul>
      <p>
        <Link className="btn btn-primary" to="/login" state={{ from: `/chart-lab${here}` }}>로그인하기</Link>
        <Link className="btn btn-secondary" to={`/studio${here}`}>로그인 없이 {pageLabel("/studio")} 해 보기</Link>
      </p>
    </section>
  );
}
