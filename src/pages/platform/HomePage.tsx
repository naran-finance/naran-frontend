import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fundsApi, type FundRow, type Meta } from "../../api/funds";
import AdSlot from "../../components/platform/AdSlot";
import Mascot from "../../components/platform/Mascot";
import FundTable from "../../components/platform/FundTable";
import Shell, { useToast } from "../../components/platform/Shell";
import { ErrorBox, SampleBanner, SectionHead, Skeleton } from "../../components/platform/ui";
import { GUIDES } from "../../content/guides";
import { date } from "../../lib/format";

/** 홈에 묶어 보여 줄 테마. 각 묶음 안에서는 순자산 순으로 3개만 보여 준다(추천 순서가 아님). */
const COLLECTIONS = [
  { theme: "저보수", title: "#보수가 낮은", desc: "같은 지수라면 비용부터" },
  { theme: "월배당", title: "#매달 분배하는", desc: "분배금이 어디서 나오는지도 함께" },
  { theme: "미국", title: "#미국에 투자하는", desc: "환율도 수익에 함께 반영돼요" },
  { theme: "채권", title: "#채권에 투자하는", desc: "금리가 움직이면 가격도 움직여요" },
];

const CATEGORY_ICON: Record<string, string> = {
  DOMESTIC_EQUITY: "국",
  OVERSEAS_EQUITY: "해",
  BOND: "채",
  MONEY_MARKET: "단",
  COMMODITY: "원",
  MIXED: "혼",
  LEVERAGE_INVERSE: "2×",
};

function Collection({ theme, title, desc, onFull }: { theme: string; title: string; desc: string; onFull: () => void }) {
  const [rows, setRows] = useState<FundRow[] | null>(null);
  useEffect(() => {
    let alive = true;
    fundsApi
      .list({ theme, sort: "netAssets", size: 3 })
      .then((r) => alive && setRows(r.items))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [theme]);
  if (rows && rows.length === 0) return null;
  return (
    <div className="collection">
      <div className="collection-head">
        <h3>{title}</h3>
        <p>{desc}</p>
        <Link to={`/funds?theme=${encodeURIComponent(theme)}`} className="more">
          전체보기 →
        </Link>
      </div>
      <FundTable rows={rows ?? []} loading={rows === null} compact onBasketFull={onFull} />
      <p className="collection-note">순자산 순, 추천 순서가 아닙니다</p>
    </div>
  );
}

export default function HomePage() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const load = () => {
    setError(null);
    fundsApi
      .meta()
      .then(setMeta)
      .catch((e: Error) => setError(e.message || "데이터를 불러오지 못했습니다."));
  };
  useEffect(load, []);

  return (
    <Shell>
      <section className="hero">
        <div>
        <h1>
          ETF, <span>쉽게 찾고</span>
          <br />
          나란히 비교하세요
        </h1>
        <p>보수, 규모, 구조를 한 화면에서. 무엇을 사라고 말하지 않고, 확인할 숫자를 보여 드립니다.</p>
        <div className="hero-tags">
          {(meta?.themes ?? []).slice(0, 10).map((t) => (
            <Link key={t.tag} to={`/funds?theme=${encodeURIComponent(t.tag)}`} className="hash">
              #{t.tag}
            </Link>
          ))}
        </div>
        </div>
        <Mascot pose="hero" />
      </section>

      {meta?.sample && <SampleBanner asOf={meta.asOf} />}
      {error && <ErrorBox message={error} onRetry={load} />}

      <section className="block">
        <SectionHead
          title="분류별로 둘러보기"
          sub={meta ? `기준일 ${date(meta.asOf)}, 전체 ${meta.total}개` : undefined}
        />
        <div className="cat-grid">
          {meta
            ? meta.categories.map((c) => (
                <Link key={c.key} to={`/funds?category=${c.key}`} className="cat-tile">
                  <span className="cat-ic" aria-hidden="true">
                    {CATEGORY_ICON[c.key] ?? "•"}
                  </span>
                  <b>{c.label}</b>
                  <small>{c.count}개</small>
                </Link>
              ))
            : Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} h={92} r={16} />)}
        </div>
      </section>

      <section className="block">
        <SectionHead title="테마로 모아보기" sub="해시태그를 누르면 같은 테마 상품을 모두 볼 수 있어요" />
        <div className="collections">
          {COLLECTIONS.map((c) => (
            <Collection key={c.theme} {...c} onFull={() => toast.show("비교는 4개까지 담을 수 있어요")} />
          ))}
        </div>
      </section>

      <AdSlot id="home-mid" />

      <section className="block">
        <SectionHead
          title="처음이라면 읽어 보세요"
          action={
            <Link to="/guide" className="more">
              전체보기 →
            </Link>
          }
        />
        <div className="guide-cards">
          {GUIDES.map((g) => (
            <Link key={g.slug} to={`/guide/${g.slug}`} className="guide-card">
              <span className="guide-tag">{g.tag}</span>
              <h3>{g.title}</h3>
              <p>{g.lead}</p>
              <small>{g.minutes}분 읽기</small>
            </Link>
          ))}
        </div>
      </section>
      {toast.node}
    </Shell>
  );
}
