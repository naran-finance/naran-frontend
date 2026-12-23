import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { certReviewApi, type ReviewFilter } from "../api/certReview";
import CertProgress from "../components/admin/CertProgress";
import CertQuestion from "../components/admin/CertQuestion";
import CertQuestionList from "../components/admin/CertQuestionList";
import { statusOf } from "../components/admin/certReview";
import Loaded from "../components/admin/Loaded";
import StaffOnly from "../components/admin/StaffOnly";
import { useAddress } from "../components/admin/useAddress";
import Icon from "../components/Icon";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import { useLoad } from "../hooks/useLoad";
import { useReadingScroll } from "../hooks/useReadingScroll";
import "../styles/cert.css";
import "../styles/admin.css";

export default function AdminCertPage() {
  return <StaffOnly need="CERT_REVIEW"><CertReview /></StaffOnly>;
}

/** 왼쪽에서 문항을 고르고 오른쪽에서 근거와 견주어 판정한다. 판정하면 목록의 다음 문항으로 넘어간다. */
function CertReview() {
  const { params, urlWith } = useAddress();
  const navigate = useNavigate();
  const [saved, setSaved] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const picked = params.get("question");
  const filter: ReviewFilter = {
    status: statusOf(params.get("status")),
    unit: params.get("unit"),
    find: params.get("find"),
    page: Math.max(0, Number(params.get("page")) || 0),
  };
  const list = useLoad(JSON.stringify(filter), () => certReviewApi.list(filter));
  useReadingScroll(picked !== null, picked, body);

  // 판정한 문항은 거른 목록에서 빠질 수 있으므로 다음 문항을 먼저 정해 둔다.
  const rows = list.data?.items ?? [];
  const at = rows.findIndex(row => row.id === picked);
  const next = rows[at + 1]?.id ?? rows.find(row => row.id !== picked)?.id ?? null;
  const judged = (text: string) => {
    setSaved(text);
    list.reload();
    void navigate(urlWith({ question: next }), { replace: true });
  };

  return (
    <main className="page">
      <PageHead title="투운사 문항 검수" lead="문항을 근거 원문과 견주어 보고 판정을 남겨요. 고쳐야 한다고 적은 문항은 내용을 고쳐 배포할 때까지 새로 나오지 않아요." />
      <div className={picked ? "ad-two is-open" : "ad-two"}>
        <CertQuestionList filter={filter} from={list} picked={picked} onPick={() => setSaved(null)} />
        <div ref={body} className="ad-work" tabIndex={-1}>
          <Link className="page-back ad-back" to={urlWith({ question: null })}><Icon name="prev" size={18} />문항 목록</Link>
          {saved && <div className="ad-notice"><Notice tone="good">{saved}</Notice></div>}
          {picked
            ? <CertQuestion key={picked} id={picked} onJudged={judged} />
            : <Loaded from={list} what="검수 현황을" variant="article">{page => <CertProgress page={page} />}</Loaded>}
        </div>
      </div>
    </main>
  );
}
