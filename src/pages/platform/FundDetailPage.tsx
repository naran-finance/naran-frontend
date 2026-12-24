import { useEffect, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { fundsApi, type FundDetail, type Peers } from "../../api/funds";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import AdSlot from "../../components/platform/AdSlot";
import FundFee from "../../components/platform/FundFee";
import FundPrice from "../../components/platform/FundPrice";
import FundTable from "../../components/platform/FundTable";
import LeverageNotice from "../../components/platform/LeverageNotice";
import ShelfLayout from "../../components/platform/ShelfLayout";
import { SampleNotice, Term, WatchButton } from "../../components/platform/ui";
import { useBasketToggle } from "../../components/platform/useBasketToggle";
import PageHead from "../../components/ui/PageHead";
import { pageLabel } from "../../content/nav";
import { useShelf } from "../../context/ShelfContext";
import { useLoad } from "../../hooks/useLoad";
import { bigWon, date, leverageLabel, pct, RISK_LABELS, signedPct } from "../../lib/format";

const BACK = { to: "/funds", label: pageLabel("/funds") };

/** 없는 코드는 다시 시도해도 소용없으므로 실패와 나눠서 알린다. */
const loadFund = (code: string) => fundsApi.detail(code).catch((reason: unknown) => {
  if (reason instanceof ApiError && reason.status === 404) return "missing" as const;
  throw reason;
});

export default function FundDetailPage() {
  const { code = "" } = useParams();
  const { pushRecent } = useShelf();
  const fund = useLoad(`fund:${code}`, () => loadFund(code));
  const history = useLoad(`history:${code}`, () => fundsApi.history(code, 365));
  const peers = useLoad(`peers:${code}`, () => fundsApi.peers(code, 5));
  const detail = fund.data === "missing" ? null : fund.data;

  useEffect(() => {
    if (!detail) return;
    document.title = `${detail.name} | 나란`;
    pushRecent({ code: detail.code, name: detail.name });
  }, [detail, pushRecent]);

  if (!detail) {
    return (
      <ShelfLayout>
        {fund.data === "missing" ? (
          <>
            <PageHead title="찾는 상품이 없어요" back={BACK} />
            <div className="empty">
              <p>주소에 적힌 상품 코드가 목록에 없어요. 이름으로 다시 찾아보세요.</p>
              <Link className="btn btn-primary" to="/funds">{pageLabel("/funds")}</Link>
            </div>
          </>
        ) : fund.failed ? (
          <>
            <PageHead title="상품 상세" back={BACK} />
            <LoadError message="상품 정보를 불러오지 못했어요." onRetry={() => { fund.reload(); history.reload(); peers.reload(); }} />
          </>
        ) : <PageSkeleton variant="article" label="상품 정보를 불러오는 중이에요" />}
      </ShelfLayout>
    );
  }

  // 레버리지와 인버스는 아래 주의 설명이 상품 소개를 대신한다.
  const daily = detail.leverage !== null && detail.leverage !== 1 ? detail.leverage : null;
  return (
    <ShelfLayout>
      <PageHead title={detail.name} lead={daily === null && detail.summary} back={BACK} actions={<Actions fund={detail} />} />
      <div className="ef-notes">
        {daily !== null && <LeverageNotice leverage={daily} inferred={detail.classificationInferred} />}
        {detail.sample && <SampleNotice />}
      </div>

      <dl className="stats ef-facts">
        <div>
          <dt>총보수(연)</dt>
          <dd>{detail.totalExpenseRatio === null ? "공시 확인" : pct(detail.totalExpenseRatio, 3)}</dd>
          <dd>갖고 있는 동안 매년 빠져나가는 비용</dd>
        </div>
        <div>
          <dt>순자산</dt>
          <dd>{bigWon(detail.latest?.netAssets)}</dd>
          <dd>이 상품에 모인 돈의 크기</dd>
        </div>
        <div>
          <dt>기초지수</dt>
          <dd className="ef-name">{detail.underlyingIndex ?? "공시 확인"}</dd>
          <dd>이 상품이 따라가는 지수</dd>
        </div>
        <div>
          <dt>운용사</dt>
          <dd className="ef-name">{detail.manager ?? "공시 확인"}</dd>
          <dd>상품을 만들고 굴리는 회사</dd>
        </div>
      </dl>

      <FundPrice fund={detail} points={history.data?.points ?? null} failed={history.failed} onRetry={history.reload} />
      <FundFee fund={detail} peers={peers.data} />
      <Info fund={detail} />
      <Similar fund={detail} peers={peers.data} failed={peers.failed} onRetry={peers.reload} />
      <Source fund={detail} />
      <AdSlot id="detail-side" />
    </ShelfLayout>
  );
}

function Actions({ fund }: { fund: FundDetail }) {
  const { inBasket } = useShelf();
  const { toggle, toast } = useBasketToggle();
  const item = { code: fund.code, name: fund.name };
  const added = inBasket(fund.code);
  return (
    <>
      <WatchButton item={item} />
      <button type="button" className={added ? "btn btn-secondary" : "btn btn-primary"} onClick={() => toggle(item)}>
        {added ? "비교함에서 빼기" : "비교함에 담기"}
      </button>
      {toast}
    </>
  );
}

function Info({ fund }: { fund: FundDetail }) {
  const { latest } = fund;
  const inferred = fund.classificationInferred && " (상품 이름으로 추정)";
  const rows: { label: ReactNode; key: string; value: ReactNode }[] = [
    { key: "code", label: "종목 코드", value: fund.code },
    { key: "category", label: "분류", value: <><Link to={`/funds?category=${fund.category.key}`}>{fund.category.label}</Link>{inferred}</> },
    { key: "structure", label: "구조", value: fund.leverage === null ? "확인 필요" : <>{leverageLabel(fund.leverage) ?? "일반(1배)"}{inferred}</> },
    { key: "risk", label: <Term slug="fund-risk-grade">위험등급</Term>, value: fund.riskGrade ? `${fund.riskGrade}등급, ${RISK_LABELS[fund.riskGrade]}` : "공시 확인" },
    { key: "distribution", label: <Term slug="distribution">분배 주기</Term>, value: fund.distribution ?? "-" },
    { key: "listed", label: "상장일", value: date(fund.listedDate) },
    { key: "nav", label: <Term slug="nav">기준가(NAV)</Term>, value: latest?.nav ? `${latest.nav.toLocaleString("ko-KR")}원` : "-" },
    { key: "premium", label: <Term slug="premium-discount">괴리율</Term>, value: signedPct(latest?.premiumPct) },
    { key: "volume", label: "거래량", value: latest?.volume ? `${latest.volume.toLocaleString("ko-KR")}주` : "-" },
  ];
  return (
    <section className="section" aria-labelledby="fund-info">
      <div className="section-head"><h2 id="fund-info">기본 정보</h2></div>
      <dl className="facts ef-info">
        {rows.map(row => <div key={row.key}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
      </dl>
      {fund.themes.length > 0 && (
        <p className="ef-links">
          <span>같은 테마 상품</span>
          {fund.themes.map(theme => <Link key={theme} to={`/funds?theme=${encodeURIComponent(theme)}`}>{theme}</Link>)}
        </p>
      )}
    </section>
  );
}

function Similar({ fund, peers, failed, onRetry }: { fund: FundDetail; peers: Peers | null; failed: boolean; onRetry: () => void }) {
  const items = peers?.items ?? [];
  const codes = [fund.code, ...items.slice(0, 3).map(item => item.code)].join(",");
  return (
    <section className="section" aria-labelledby="fund-similar">
      <div className="section-head">
        <h2 id="fund-similar">비슷한 상품</h2>
        {items.length > 0 && <Link to={`/compare?codes=${codes}`}>이 상품과 {pageLabel("/compare")}</Link>}
        {items.length > 0 && (
          <p>
            {peers?.basis === "SAME_INDEX"
              ? "같은 지수를 따라가는 상품이에요. 결과 차이는 주로 보수와 지수를 따라가는 방식에서 나요."
              : `같은 분류(${fund.category.label})의 상품이에요. 따라가는 지수나 배수가 달라요.`}
            {" "}순자산이 큰 순서이고 추천 순서가 아니에요.
          </p>
        )}
      </div>
      {failed && !peers && <LoadError message="비슷한 상품을 불러오지 못했어요." onRetry={onRetry} />}
      {!failed && !peers && <PageSkeleton rows={3} label="비슷한 상품을 불러오는 중이에요" />}
      {peers && (items.length > 0
        ? <FundTable rows={items} label="비슷한 상품" sort={{ key: "netAssets", dir: "desc" }} />
        : <p className="ef-fine">같은 지수나 같은 분류의 다른 상품이 아직 없어요.</p>)}
    </section>
  );
}

function Source({ fund }: { fund: FundDetail }) {
  const portal = fund.sourceUrl ? <a href={fund.sourceUrl} target="_blank" rel="noreferrer">공공데이터포털</a> : "공공데이터포털";
  return (
    <section className="section" aria-labelledby="fund-source">
      <div className="section-head"><h2 id="fund-source">데이터 출처</h2></div>
      <p className="ef-fine">
        {fund.sample ? "나란이 만든 예시 데이터예요." : <>{portal}에 공개된 금융위원회 증권상품시세정보예요.</>}
        {" "}기준일은 {date(fund.asOf)}이에요.
        {!fund.sample && " 거래하기 전에 운용사의 투자설명서를 꼭 확인하세요."}
      </p>
    </section>
  );
}
