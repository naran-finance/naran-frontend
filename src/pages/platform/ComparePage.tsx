import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fundsApi, type Compare, type FundRow } from "../../api/funds";
import PriceChart from "../../components/platform/PriceChart";
import Mascot from "../../components/platform/Mascot";
import Shell from "../../components/platform/Shell";
import { ErrorBox, RateBadge, SampleBanner } from "../../components/platform/ui";
import { MAX_COMPARE, useShelf } from "../../context/ShelfContext";
import { bigWon, date, leverageLabel, pct, priceWon, RISK_LABELS, signedPct, simpleFeeCost, won } from "../../lib/format";

const COLORS = ["#E07A12", "#1F63D6", "#6B7C85", "#7C3AED"];

function AddFund({ exclude, onAdd }: { exclude: string[]; onAdd: (r: FundRow) => void }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<FundRow[]>([]);
  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setItems([]);
      return;
    }
    let alive = true;
    setItems([]);
    const t = window.setTimeout(() => {
      fundsApi
        .list({ q: term, size: 6 })
        .then((r) => alive && setItems(r.items.filter((x) => !exclude.includes(x.code))))
        .catch(() => alive && setItems([]));
    }, 180);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [q, exclude]);
  return (
    <div className="add-fund">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="비교할 ETF 검색해서 추가" aria-label="비교할 상품 검색" />
      {items.length > 0 && (
        <ul>
          {items.map((it) => (
            <li key={it.code}>
              <button
                type="button"
                onClick={() => {
                  onAdd(it);
                  setQ("");
                }}
              >
                {it.name} <small>{it.manager}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


const YEARS = [1, 3, 5, 10] as const;

/** 같은 금액, 기간이면 보수로 나가는 돈이 얼마나 다른지 상품별로 나란히. 단순 추정(원금 고정). */
function FeeCompare({ funds }: { funds: Compare["funds"] }) {
  const [amount, setAmount] = useState(10_000_000);
  const [years, setYears] = useState<(typeof YEARS)[number]>(5);
  const withFee = funds.filter((f) => f.totalExpenseRatio !== null);
  if (withFee.length < 2) return null;
  const costs = withFee.map((f) => ({ f, cost: simpleFeeCost(amount, years, f.totalExpenseRatio ?? 0) }));
  const min = Math.min(...costs.map((c) => c.cost));
  const max = Math.max(...costs.map((c) => c.cost));
  return (
    <section className="p-card fee-compare">
      <div className="card-head">
        <h3>같은 돈을 맡기면 보수는 얼마나 다를까</h3>
      </div>
      <div className="fee-compare-inputs">
        <label>
          금액
          <div className="input-unit">
            <input
              inputMode="numeric"
              value={amount.toLocaleString("ko-KR")}
              onChange={(e) => setAmount(Math.min(10_000_000_000, Number(e.target.value.replace(/[^0-9]/g, "")) || 0))}
              aria-label="비교 금액"
            />
            <span>원</span>
          </div>
        </label>
        <div className="seg" role="tablist" aria-label="보유 기간">
          {YEARS.map((y) => (
            <button key={y} type="button" role="tab" aria-selected={years === y} className={years === y ? "on" : ""} onClick={() => setYears(y)}>
              {y}년
            </button>
          ))}
        </div>
      </div>
      <ul className="fee-bars">
        {costs.map(({ f, cost }) => (
          <li key={f.code}>
            <span className="fb-name">{f.name}</span>
            <span className="fb-bar" aria-hidden="true">
              <i style={{ width: `${max > 0 ? Math.max(2, (cost / max) * 100) : 0}%` }} />
            </span>
            <span className="fb-val">
              약 {won(cost)}
              {cost > min && <small> +{won(cost - min)}</small>}
            </span>
          </li>
        ))}
      </ul>
      <p className="muted">원금이 그대로라고 가정한 단순 추정입니다(금액 × 기간 × 총보수). 수익률, 복리, 매매 비용은 넣지 않았습니다.</p>
    </section>
  );
}

export default function ComparePage() {
  const [params, setParams] = useSearchParams();
  const { basket, toggleBasket } = useShelf();
  // URL에 codes가 있으면(빈 값 포함) URL이 기준이고, 없을 때만 바구니를 쓴다.
  const rawCodes = params.get("codes");
  const basketKey = basket.map((b) => b.code).join(",");
  const codes = useMemo(() => {
    const src = rawCodes !== null ? rawCodes.split(",") : basketKey.split(",");
    return Array.from(new Set(src.map((c) => c.trim().toUpperCase()).filter(Boolean))).slice(0, MAX_COMPARE);
  }, [rawCodes, basketKey]);
  const [data, setData] = useState<Compare | null>(null);
  // data가 어떤 선택으로 받은 결과인지 기억해, 선택이 바뀐 직후 이전 표를 보여 주지 않는다.
  const [dataKey, setDataKey] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (codes.length === 0) {
      setData(null);
      return;
    }
    let alive = true;
    setError(null);
    fundsApi
      .compare(codes, 180)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setDataKey(codes.join(","));
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [codes.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  const setCodes = (next: string[]) => {
    const sp = new URLSearchParams(params);
    sp.set("codes", next.join(","));
    setParams(sp, { replace: true });
  };

  const remove = (code: string) => {
    setCodes(codes.filter((c) => c !== code));
    const inBasket = basket.find((b) => b.code === code);
    if (inBasket) toggleBasket(inBasket);
  };

  const series = useMemo(
    () =>
      (data?.rebased ?? []).map((s, i) => ({
        key: s.code,
        label: data!.funds.find((f) => f.code === s.code)?.name ?? s.code,
        color: COLORS[i % COLORS.length],
        points: s.points,
      })),
    [data],
  );

  const rows: { label: string; get: (f: Compare["funds"][number]) => ReactNode }[] = [
    { label: "현재가", get: (f) => priceWon(f.latest?.close) },
    { label: "기준일 등락률", get: (f) => <RateBadge value={f.latest?.changeRate} /> },
    { label: "1개월", get: (f) => <RateBadge value={f.returns.m1} /> },
    { label: "6개월", get: (f) => <RateBadge value={f.returns.m6} /> },
    { label: "1년", get: (f) => <RateBadge value={f.returns.y1} /> },
    { label: "순자산", get: (f) => bigWon(f.latest?.netAssets) },
    { label: "총보수(연)", get: (f) => (f.totalExpenseRatio === null ? "공시 확인" : pct(f.totalExpenseRatio, 3)) },
    { label: "괴리율", get: (f) => (f.latest?.premiumPct == null ? "-" : signedPct(f.latest.premiumPct)) },
    { label: "기초지수", get: (f) => f.underlyingIndex ?? "-" },
    { label: "구조", get: (f) => (f.leverage === null ? "확인 필요" : (leverageLabel(f.leverage) ?? "일반(1배)") + (f.classificationInferred ? ", 추정" : "")) },
    { label: "분배", get: (f) => f.distribution ?? "-" },
    { label: "위험등급", get: (f) => (f.riskGrade ? `${f.riskGrade}, ${RISK_LABELS[f.riskGrade]}` : "공시 확인") },
    { label: "운용사", get: (f) => f.manager ?? "-" },
  ];

  return (
    <Shell rail={false}>
      <div className="list-head">
        <h1>나란히 비교</h1>
        <p>최대 {MAX_COMPARE}개까지. 같은 기준일 숫자로 맞춰 보여 줍니다.</p>
      </div>
      {data?.sample && <SampleBanner asOf={data.asOf} />}

      {codes.length < MAX_COMPARE && (
        <AddFund
          exclude={codes}
          onAdd={(r) => {
            setCodes([...codes, r.code]);
            if (!basket.some((b) => b.code === r.code) && basket.length < MAX_COMPARE) toggleBasket({ code: r.code, name: r.name });
          }}
        />
      )}

      {codes.length === 0 ? (
        <div className="empty">
          <Mascot pose="thinking" />
          <p>비교할 상품을 검색하거나, 목록에서 “비교” 버튼으로 담아 주세요.</p>
          <Link to="/funds" className="text-btn">
            ETF 목록으로
          </Link>
        </div>
      ) : error ? (
        <div className="p-card">
          <ErrorBox message={error} />
          <div className="tray-items" style={{ marginTop: 12, flexWrap: "wrap" }}>
            {codes.map((c) => (
              <span key={c} className="hash">
                {c}{" "}
                <button type="button" aria-label={`${c} 빼기`} onClick={() => remove(c)}>
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              className="text-btn"
              onClick={() => {
                codes.forEach((c) => {
                  const b = basket.find((x) => x.code === c);
                  if (b) toggleBasket(b);
                });
                setCodes([]);
              }}
            >
              모두 지우기
            </button>
          </div>
        </div>
      ) : (
        data && dataKey === codes.join(",") && (
          <>
            <div className="p-card">
              <div className="card-head">
                <h3>최근 6개월, 시작일을 100으로 맞춘 가격</h3>
              </div>
              <div className="legend-row">
                {series.map((s) => (
                  <span key={s.key}>
                    <i style={{ background: s.color }} />
                    {s.label}
                  </span>
                ))}
              </div>
              <PriceChart series={series} baseline={100} format={(v) => v.toFixed(1)} ariaLabel="비교 상품 가격 추이" />
            </div>
            <div className="compare-scroll">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th scope="col">항목</th>
                    {data.funds.map((f, i) => (
                      <th key={f.code} scope="col">
                        <i style={{ background: COLORS[i % COLORS.length] }} />
                        <Link to={`/funds/${f.code}`}>{f.name}</Link>
                        <button type="button" aria-label={`${f.name} 비교에서 빼기`} onClick={() => remove(f.code)}>
                          ×
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label}>
                      <th scope="row">{r.label}</th>
                      {data.funds.map((f) => (
                        <td key={f.code}>{r.get(f)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <FeeCompare funds={data.funds} />
            <p className="list-note">기준일 {date(data.asOf)}, 종가 기준, 분배금 미반영. 비교는 정보 제공용이며 어느 상품이 낫다는 판단이 아닙니다.</p>
          </>
        )
      )}
    </Shell>
  );
}
