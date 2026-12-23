import { Link, useLocation } from "react-router-dom";
import type { CertOverviewResponse } from "../../api/types";

/**
 * 누가 만든 문제이고 어느 때 법령을 따르는지. 답을 믿을지 판단하는 근거라 문제보다 먼저 알린다.
 * 서버가 문제마다 검수 여부를 주지 않아, 검수 전 문제가 섞여 있다는 사실만 한 번 알린다.
 */
export default function SourceNote({ overview }: { overview: CertOverviewResponse | null }) {
  const { pathname } = useLocation();
  return (
    <details className="fold ct-source">
      <summary>
        직접 만든 문제예요. 기출문제가 아니고, 아직 전문가 검수를 마치지 않은 문제도 있어요.
        {overview && ` 법령은 ${overview.referenceYear}이에요.`}
      </summary>
      {overview && <p>{overview.copyrightNotice}</p>}
      {overview && <p>{overview.lawStandardNotice}</p>}
      <p>문제마다 근거를 붙였어요. 어떤 법령과 자료를 썼는지는 <Link to={{ search: "?tab=sources" }}>근거 자료</Link>에서 볼 수 있어요.</p>
      <p>답이나 해설이 이상하면 <Link to="/feedback" state={{ from: pathname }}>의견 보내기</Link>로 알려 주세요.</p>
    </details>
  );
}
