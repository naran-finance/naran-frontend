import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { fundsApi, type FundDetail, type History, type Peers } from "../../api/funds";
import FundTable from "../../components/platform/FundTable";
import AdSlot from "../../components/platform/AdSlot";
import PriceChart from "../../components/platform/PriceChart";
import Shell, { useToast } from "../../components/platform/Shell";
import { ChangeText, ErrorBox, HeartButton, RateBadge, SampleBanner, Skeleton } from "../../components/platform/ui";
import { useShelf } from "../../context/ShelfContext";
import { bigWon, date, leverageLabel, pct, price, priceWon, RISK_LABELS, signedPct, simpleFeeCost, won } from "../../lib/format";

const RANGES = [
  { key: "1M", days: 31 },
  { key: "3M", days: 92 },
  { key: "6M", days: 183 },
  { key: "1Y", days: 365 },
] as const;

const AMOUNT_PRESETS = [
  { label: "1,000만 원", value: 10_000_000 },
  { label: "5,000만 원", value: 50_000_000 },
  { label: "1억 원", value: 100_000_000 },
] as const;

function FeeCalculator({ ter, peers, code }: { ter: number | null; peers: Peers | null; code: string }) {
  const [amount, setAmount] = useState(10_000_000);
  const [years, setYears] = useState(10);
  const [rate, setRate] = useState<string>(ter !== null ? String(ter) : "");
  const r = parseFloat(rate);
  const hasRate = Number.isFinite(r) && rate.trim() !== "";
  const safeRate = hasRate ? r : 0;
  const cost = simpleFeeCost(amount, years, safeRate);
  const cost10m10y = simpleFeeCost(10_000_000, 10, safeRate);
  const cost100m10y = simpleFeeCost(100_000_000, 10, safeRate);
  const refLow100m = simpleFeeCost(100_000_000, 10, 0.05);
  const refHigh100m = simpleFeeCost(100_000_000, 10, 0.5);

  const peerFees = (peers?.items ?? []).filter((p) => p.totalExpenseRatio !== null && p.code !== code);
  const lowestPeer = peerFees.reduce<(typeof peerFees)[number] | null>(
    (best, cur) => (!best || (cur.totalExpenseRatio ?? 99) < (best.totalExpenseRatio ?? 99) ? cur : best),
    null,
  );
  const lowestPeer100m =
    lowestPeer && lowestPeer.totalExpenseRatio !== null
      ? simpleFeeCost(100_000_000, 10, lowestPeer.totalExpenseRatio)
      : null;

  return (
    <div className="p-card fee-calc">
      <div className="card-head">
        <h3>10년 장기 보수 잠식 시뮬레이터</h3>
        <span className="fee-badge">교육용 산술</span>
      </div>
      <p className="muted">원금이 그대로라고 가정한 순수 산술 추정입니다. 수익률, 복리, 세금은 넣지 않았습니다.</p>
      <div className="fee-inputs">
        <label>
          투자 금액
          <div className="input-unit">
            <input
              inputMode="numeric"
              value={amount.toLocaleString("ko-KR")}
              onChange={(e) => setAmount(Math.min(10_000_000_000, Number(e.target.value.replace(/[^0-9]/g, "")) || 0))}
            />
            <span>원</span>
          </div>
          <div className="fee-presets" role="group" aria-label="투자 금액 빠른 선택">
            {AMOUNT_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={amount === p.value ? "on" : ""}
                onClick={() => setAmount(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </label>
        <label>
          보유 기간
          <div className="seg">
            {[1, 3, 5, 10].map((y) => (
              <button key={y} type="button" className={years === y ? "on" : ""} onClick={() => setYears(y)}>
                {y}년
              </button>
            ))}
          </div>
        </label>
        <label>
          총보수(연)
          <div className="input-unit">
            <input
              inputMode="decimal"
              value={rate}
              placeholder="공시 확인"
              onChange={(e) => {
                // 숫자와 소수점 하나만 받는다.
                const v = e.target.value.replace(/[^0-9.]/g, "");
                const [head, ...rest] = v.split(".");
                setRate(rest.length ? `${head}.${rest.join("")}` : head);
              }}
            />
            <span>%</span>
          </div>
        </label>
      </div>
      <div className="fee-result">
        <span>{years}년 누적 보수 추정</span>
        <b className="num">{hasRate ? `약 ${won(cost)}` : "총보수를 입력해 주세요"}</b>
      </div>

      {hasRate && (
        <div className="fee-horizon-box" aria-label="10년 장기 비용 체감 비교">
          <div className="fee-horizon-title">10년 장기 보유 기준 체감 비교 (원금 고정)</div>
          <dl className="fee-horizon-grid">
            <div>
              <dt>1,000만 원 × 10년</dt>
              <dd className="num">약 {won(cost10m10y)}</dd>
            </div>
            <div>
              <dt>1억 원 × 10년</dt>
              <dd className="num">약 {won(cost100m10y)}</dd>
            </div>
          </dl>
          <div className="fee-ref-list">
            <div className="fee-ref-row">
              <span>연 0.05% 가정 (1억 원, 10년)</span>
              <strong className="num">약 {won(refLow100m)}</strong>
            </div>
            <div className="fee-ref-row">
              <span>연 0.50% 가정 (1억 원, 10년)</span>
              <strong className="num">약 {won(refHigh100m)}</strong>
            </div>
            {lowestPeer && lowestPeer100m !== null && (
              <div className="fee-ref-row is-peer">
                <span>비교군 최저 ({lowestPeer.name}, {pct(lowestPeer.totalExpenseRatio, 3)})</span>
                <strong className="num">약 {won(lowestPeer100m)}</strong>
              </div>
            )}
          </div>
          {lowestPeer && lowestPeer100m !== null && cost100m10y > lowestPeer100m && (
            <p className="fee-diff-note">
              같은 비교군 최저 보수 대비 1억 원 10년 기준 약 {won(cost100m10y - lowestPeer100m)} 차이입니다.{" "}
              <Link to={`/compare?codes=${encodeURIComponent([code, lowestPeer.code].join(","))}`}>나란히 비교 →</Link>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function LeverageNotice({ leverage, inferred }: { leverage: number; inferred: boolean }) {
  const multiple = Math.abs(leverage);
  return (
    <div className="p-card lev-notice">
      <h3>
        {leverage > 0 ? `하루 수익률의 ${leverage}배를 따라갑니다` : `하루 수익률의 반대(−${multiple}배)를 따라갑니다`}
        {inferred && <small className="muted"> (상품명으로 추정)</small>}
      </h3>
      <p>
        매일 배수를 다시 맞추기 때문에 여러 날 보유하면 기초지수 수익률 × {leverage}와 결과가 달라집니다. 예를 들어 지수가 열흘 동안
        +5%, −5%를 번갈아 오가 −1.2%가 되면 2배 상품은 약 −4.9%가 됩니다.
      </p>
      <Link to="/guide/leverage-daily-reset" className="more">
        왜 그런지 읽어 보기 →
      </Link>
      {multiple >= 2 && (
        <p className="muted">
          레버리지 ETF, ETN과 해외 레버리지 ETP는 거래 전에 금융투자교육원 사전교육 이수와 증권사가 정한 기본예탁금 요건이 있습니다. 세부
          조건은 거래 증권사에서 확인하세요.
        </p>
      )}
    </div>
  );
}

export default function FundDetailPage() {
  const { code = "" } = useParams();
  const [detail, setDetail] = useState<FundDetail | null>(null);
  const [history, setHistory] = useState<History | null>(null);
  const [historyFailed, setHistoryFailed] = useState(false);
  const [peers, setPeers] = useState<Peers | null>(null);
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("6M");
  const [error, setError] = useState<{ notFound: boolean; message: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const { isWatched, toggleWatch, inBasket, toggleBasket, pushRecent } = useShelf();
  const toast = useToast();

  useEffect(() => {
    let alive = true;
    setDetail(null);
    setHistory(null);
    setHistoryFailed(false);
    setPeers(null);
    fundsApi
      .peers(code, 5)
      .then((p) => alive && setPeers(p))
      .catch(() => alive && setPeers(null));
    setError(null);
    fundsApi
      .detail(code)
      .then((d) => {
        if (!alive) return;
        setDetail(d);
        pushRecent({ code: d.code, name: d.name });
        document.title = `${d.name} | 나란`;
      })
      .catch((e: unknown) => {
        if (!alive) return;
        const notFound = e instanceof ApiError && e.status === 404;
        setError({ notFound, message: notFound ? "찾는 상품이 없습니다." : (e as Error).message });
      });
    fundsApi
      .history(code, 365)
      .then((h) => alive && setHistory(h))
      .catch(() => alive && setHistoryFailed(true));
    return () => {
      alive = false;
      document.title = "나란";
    };
  }, [code, retry]);

  const chartSeries = useMemo(() => {
    if (!history) return [];
    const days = RANGES.find((r) => r.key === range)!.days;
    const last = history.points.at(-1);
    if (!last) return [];
    const cutoff = new Date(last.date);
    cutoff.setDate(cutoff.getDate() - days);
    const pts = history.points.filter((p) => new Date(p.date) >= cutoff);
    const up = pts.length > 1 && pts[pts.length - 1].close >= pts[0].close;
    return [
      {
        key: code,
        label: detail?.name ?? code,
        color: up ? "var(--up)" : "var(--down)",
        points: pts.map((p) => ({ date: p.date, value: p.close })),
      },
    ];
  }, [history, range, code, detail]);

  if (error) {
    return (
      <Shell>
        {error.notFound ? (
          <div className="empty">
            <p>찾는 상품이 없습니다. 코드를 다시 확인해 주세요.</p>
            <Link to="/funds" className="text-btn">
              ETF 목록으로
            </Link>
          </div>
        ) : (
          <ErrorBox message={error.message} onRetry={() => setRetry((n) => n + 1)} />
        )}
      </Shell>
    );
  }

  if (!detail) {
    return (
      <Shell>
        <div className="detail-head">
          <Skeleton h={22} w={260} />
          <Skeleton h={40} w={180} />
        </div>
        <Skeleton h={280} r={16} />
      </Shell>
    );
  }

  const l = detail.latest;
  const lev = leverageLabel(detail.leverage);
  const basketOn = inBasket(detail.code);

  return (
    <Shell>
      {detail.sample && <SampleBanner asOf={detail.asOf} />}

      <div className="detail-head">
        <div className="dh-title">
          <span className="tagbox">{detail.type}</span>
          <h1>{detail.name}</h1>
          <span className="code">{detail.code}</span>
          {lev && <span className="lev-flag">{lev}</span>}
        </div>
        <div className="dh-price">
          <b className={`num ${l && l.changeRate > 0 ? "up" : l && l.changeRate < 0 ? "down" : ""}`}>{priceWon(l?.close)}</b>
          {l && (
            <span>
              <ChangeText value={l.changeRate} /> <small>{date(l.baseDate)} 종가{l.baseDate !== detail.asOf ? ", 기준일에 거래 없음" : ""}</small>
            </span>
          )}
        </div>
        <div className="dh-actions">
          <HeartButton on={isWatched(detail.code)} label={detail.name} onClick={() => toggleWatch({ code: detail.code, name: detail.name })} />
          <button
            type="button"
            className={`outline-btn ${basketOn ? "on" : ""}`}
            onClick={() => {
              const r = toggleBasket({ code: detail.code, name: detail.name });
              if (r === "full") toast.show("비교는 4개까지 담을 수 있어요");
              if (r === "added") toast.show("비교 바구니에 담았어요");
            }}
          >
            {basketOn ? "비교에서 빼기" : "비교에 담기"}
          </button>
        </div>
      </div>

      <dl className="key-stats">
        <div>
          <dt>순자산</dt>
          <dd className="num">{bigWon(l?.netAssets)}</dd>
        </div>
        <div>
          <dt>총보수(연)</dt>
          <dd className="num">{detail.totalExpenseRatio === null ? "공시 확인" : pct(detail.totalExpenseRatio, 3)}</dd>
        </div>
        <div>
          <dt>괴리율</dt>
          <dd className="num">{l?.premiumPct === null || l?.premiumPct === undefined ? "-" : signedPct(l.premiumPct)}</dd>
        </div>
        <div>
          <dt>분배</dt>
          <dd>{detail.distribution ?? "-"}</dd>
        </div>
        <div>
          <dt>52주 범위</dt>
          <dd className="num">
            {price(detail.range52w.low)} ~ {price(detail.range52w.high)}
          </dd>
        </div>
        <div>
          <dt>위험등급</dt>
          <dd>{detail.riskGrade ? `${detail.riskGrade}등급, ${RISK_LABELS[detail.riskGrade]}` : "공시 확인"}</dd>
        </div>
      </dl>

      {detail.summary && <p className="summary">{detail.summary}</p>}

      <div className="detail-grid">
        <div className="detail-main">
          <div className="p-card">
            <div className="card-head">
              <h3>가격</h3>
              <div className="seg small" role="tablist" aria-label="기간">
                {RANGES.map((r) => (
                  <button key={r.key} type="button" role="tab" aria-selected={range === r.key} className={range === r.key ? "on" : ""} onClick={() => setRange(r.key)}>
                    {r.key}
                  </button>
                ))}
              </div>
            </div>
            {history ? (
              <PriceChart series={chartSeries} format={(v) => price(v)} ariaLabel={`${detail.name} ${range} 종가 차트`} />
            ) : historyFailed ? (
              <ErrorBox message="가격 이력을 불러오지 못했습니다." onRetry={() => setRetry((n) => n + 1)} />
            ) : (
              <Skeleton h={260} r={12} />
            )}
          </div>

          <section className="p-card lab-bridge-card" aria-label="투자 실험실 연결">
            <div className="lab-bridge-head">
              <div>
                <span className="lab-bridge-kicker">투자 실험실 연결</span>
                <h3>이 종목의 흐름과 규칙을 직접 검증해 보세요</h3>
              </div>
              <span className="lab-bridge-source">
                {detail.sample ? "예시 데이터 (SAMPLE)" : "공공데이터포털 시세 (DATA_GO_KR)"}
              </span>
            </div>
            <p className="muted">
              종가 차트를 본 뒤 추세선 작도 후 성과 분포를 확인하거나, 과적합을 줄인 IS/OOS 구간 분리 백테스트로 바로 이어갈 수 있습니다.
            </p>
            <div className="lab-bridge-actions">
              <Link
                to={`/chart-lab?symbol=${encodeURIComponent(detail.code)}`}
                className="solid-btn lab-bridge-btn"
              >
                <strong>이 종목으로 차트 작도 검증</strong>
                <small>추세선, 지지/저항, 피보나치 작도 후 통계 확인 →</small>
              </Link>
              <Link
                to={`/studio?symbol=${encodeURIComponent(detail.code)}`}
                className="outline-btn lab-bridge-btn"
              >
                <strong>전략 스튜디오 백테스트</strong>
                <small>이동평균, RSI, 변동성 돌파 규칙 OOS 검증 →</small>
              </Link>
            </div>
          </section>

          <div className="p-card">
            <h3>기간별 종가 변동률</h3>
            <div className="returns">
              {(
                [
                  ["1개월", detail.returns.m1],
                  ["3개월", detail.returns.m3],
                  ["6개월", detail.returns.m6],
                  ["1년", detail.returns.y1],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <span>{k}</span>
                  <RateBadge value={v} />
                </div>
              ))}
            </div>
            <p className="muted">종가 기준이며 분배금은 반영하지 않았습니다. 과거 수치는 미래 수익을 뜻하지 않습니다.</p>
          </div>

          {detail.leverage !== null && detail.leverage !== 1 && (
            <LeverageNotice leverage={detail.leverage} inferred={detail.classificationInferred} />
          )}

          {peers && peers.items.length > 0 && (
            <div className="p-card">
              <div className="card-head">
                <h3>{peers.basis === "SAME_INDEX" ? "같은 지수를 따라가는 다른 상품" : `같은 분류(${detail.category.label})의 다른 상품`}</h3>
                <Link
                  to={`/compare?codes=${[detail.code, ...peers.items.slice(0, 3).map((p) => p.code)].join(",")}`}
                  className="more"
                >
                  함께 비교 →
                </Link>
              </div>
              {peers.basis === "SAME_INDEX" && (
                <p className="muted" style={{ marginBottom: 6 }}>
                  같은 지수라면 결과 차이는 주로 보수와 추적 방식에서 납니다. 총보수 열을 함께 보세요.
                </p>
              )}
              <FundTable rows={peers.items} compact withFee />
              <p className="collection-note">순자산 순, 추천 순서가 아닙니다</p>
            </div>
          )}

          <div className="p-card">
            <h3>기본 정보</h3>
            <dl className="info-table">
              <dt>기초지수</dt>
              <dd>{detail.underlyingIndex ?? "-"}</dd>
              <dt>운용사</dt>
              <dd>{detail.manager ?? "-"}</dd>
              <dt>분류</dt>
              <dd>
                <Link to={`/funds?category=${detail.category.key}`}>{detail.category.label}</Link>
                {detail.classificationInferred && <small className="muted"> 상품명으로 추정</small>}
              </dd>
              <dt>상장일</dt>
              <dd>{date(detail.listedDate)}</dd>
              <dt>기준가(NAV)</dt>
              <dd className="num">{l?.nav ? `${l.nav.toLocaleString("ko-KR")}원` : "-"}</dd>
              <dt>거래량</dt>
              <dd className="num">{l?.volume ? `${l.volume.toLocaleString("ko-KR")}주` : "-"}</dd>
              <dt>테마</dt>
              <dd className="tags">
                {detail.themes.map((t) => (
                  <Link key={t} to={`/funds?theme=${encodeURIComponent(t)}`} className="hash">
                    #{t}
                  </Link>
                ))}
              </dd>
            </dl>
          </div>
        </div>

        <div className="detail-side">
          <FeeCalculator key={detail.code} ter={detail.totalExpenseRatio} peers={peers} code={detail.code} />
          <div className="p-card source">
            <div className="card-head">
              <h3>데이터 출처</h3>
              <span className={`source-chip ${detail.sample ? "is-sample" : "is-real"}`}>
                {detail.sample ? "SAMPLE" : "DATA_GO_KR"}
              </span>
            </div>
            <p>
              {detail.sample
                ? "화면 확인용 가상 데이터입니다. 실존 상품이 아닙니다."
                : "공공데이터포털 금융위원회 증권상품시세정보"}
            </p>
            <p className="muted">기준일 {date(detail.asOf)}, 투자 전 운용사 투자설명서를 꼭 확인하세요.</p>
          </div>
          <AdSlot id="detail-side" variant="rail" />
        </div>
      </div>
      {toast.node}
    </Shell>
  );
}
