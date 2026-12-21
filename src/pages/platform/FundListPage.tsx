import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fundsApi, type FundRow, type Meta, type SortKey } from "../../api/funds";
import AdSlot from "../../components/platform/AdSlot";
import FundTable from "../../components/platform/FundTable";
import Mascot from "../../components/platform/Mascot";
import Shell, { useToast } from "../../components/platform/Shell";
import { ErrorBox, SampleBanner } from "../../components/platform/ui";
import { date } from "../../lib/format";

const SORTS: { key: SortKey; label: string; dir: "asc" | "desc" }[] = [
  { key: "tradeValue", label: "거래대금", dir: "desc" },
  { key: "netAssets", label: "순자산 큰", dir: "desc" },
  { key: "change", label: "기준일 상승률", dir: "desc" },
  { key: "change", label: "기준일 하락률", dir: "asc" },
  { key: "fee", label: "보수 낮은", dir: "asc" },
  { key: "name", label: "이름", dir: "asc" },
];

const TYPE_FILTERS: { key: "ALL" | "ETF" | "FUND"; label: string }[] = [
  { key: "ALL", label: "전체" },
  { key: "ETF", label: "ETF" },
  { key: "FUND", label: "펀드" },
];

const PAGE_SIZE = 20;

export default function FundListPage() {
  const [params, setParams] = useSearchParams();
  const typeParam = (params.get("type")?.toUpperCase() || "ALL") as "ALL" | "ETF" | "FUND";
  const category = params.get("category") ?? "";
  const theme = params.get("theme") ?? "";
  const q = params.get("q") ?? "";
  const sort = (params.get("sort") as SortKey) || "tradeValue";
  const dir = (params.get("dir") as "asc" | "desc") || (sort === "fee" || sort === "name" ? "asc" : "desc");

  const [meta, setMeta] = useState<Meta | null>(null);
  const [rows, setRows] = useState<FundRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState(q);
  const toast = useToast();
  const [retry, setRetry] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    setSearchText(q);
  }, [q]);

  useEffect(() => {
    fundsApi.meta().then(setMeta).catch(() => undefined);
  }, []);

  const key = `${typeParam}|${category}|${theme}|${q}|${sort}|${dir}|${retry}`;
  const keyRef = useRef(key);
  keyRef.current = key;
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setPage(0);
    fundsApi
      .list({ type: typeParam === "ALL" ? undefined : typeParam, category: category || undefined, theme: theme || undefined, q: q || undefined, sort, dir, page: 0, size: PAGE_SIZE })
      .then((r) => {
        if (!alive) return;
        setRows(r.items);
        setTotal(r.totalElements);
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loadMore = () => {
    if (loadingMore) return;
    const next = page + 1;
    const requestKey = key;
    setLoadingMore(true);
    fundsApi
      .list({ type: typeParam === "ALL" ? undefined : typeParam, category: category || undefined, theme: theme || undefined, q: q || undefined, sort, dir, page: next, size: PAGE_SIZE })
      .then((r) => {
        // 요청 중에 필터가 바뀌었으면 이전 조건의 결과를 버린다.
        if (keyRef.current !== requestKey) return;
        setRows((prev) => {
          const seen = new Set(prev.map((x) => x.code));
          return [...prev, ...r.items.filter((x) => !seen.has(x.code))];
        });
        setPage(next);
      })
      .catch((e: Error) => toast.show(e.message))
      .finally(() => setLoadingMore(false));
  };

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  };

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    set({ q: searchText.trim() || null });
  };

  const hasFilters = typeParam !== "ALL" || Boolean(category) || Boolean(theme) || Boolean(q);

  const title = useMemo(() => {
    if (q) return `“${q}” 검색 결과`;
    if (theme) return `#${theme}`;
    const c = meta?.categories.find((x) => x.key === category);
    if (c) return c.label;
    if (typeParam === "ETF") return "ETF 찾기";
    if (typeParam === "FUND") return "공모펀드 찾기";
    return "전체 ETF/펀드";
  }, [q, theme, category, typeParam, meta]);

  return (
    <Shell>
      <div className="screener-head-row">
        <div className="list-head">
          <div className="list-title-wrap">
            <h1>{title}</h1>
            <span className="screener-count-pill num">{loading ? "조회 중" : `${total.toLocaleString("ko-KR")}개`}</span>
          </div>
          <p>
            {meta ? `기준일 ${date(meta.asOf)}` : "기준일 확인 중"}
            {meta?.source === "DATA_GO_KR" ? ", 공공데이터포털 시세 기준" : ""}
          </p>
        </div>
        <form className="screener-search" role="search" onSubmit={submitSearch}>
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="상품명, 운용사, 지수 검색"
            aria-label="목록 내 검색"
          />
          {searchText && (
            <button
              type="button"
              className="screener-search-clear"
              aria-label="검색어 지우기"
              onClick={() => {
                setSearchText("");
                if (q) set({ q: null });
              }}
            >
              ×
            </button>
          )}
          <button type="submit" className="screener-search-btn">
            적용
          </button>
        </form>
      </div>
      {meta?.sample && <SampleBanner asOf={meta.asOf} />}

      <section className="screener-panel" aria-label="스크리너 필터 및 정렬">
        <div className="screener-top-bar">
          <div className="wts-seg" role="group" aria-label="상품 유형">
            {TYPE_FILTERS.map((t) => {
              const count = meta ? (t.key === "ALL" ? meta.total : t.key === "ETF" ? meta.etfCount : meta.fundCount) : null;
              return (
                <button
                  key={t.key}
                  type="button"
                  className={typeParam === t.key ? "is-active" : ""}
                  onClick={() => set({ type: t.key === "ALL" ? null : t.key })}
                >
                  {t.label}
                  {count !== null ? ` (${count})` : ""}
                </button>
              );
            })}
          </div>
          <div className="screener-top-actions">
            {hasFilters && (
              <button
                type="button"
                className="screener-reset-btn"
                onClick={() => {
                  setSearchText("");
                  setParams(new URLSearchParams(), { replace: true });
                }}
              >
                필터 초기화
              </button>
            )}
            <Link to="/compare" className="screener-bridge-link">
              비교함 바로가기 →
            </Link>
          </div>
        </div>

        <div className="chips" role="group" aria-label="분류">
          <button type="button" className={`chip ${!category ? "on" : ""}`} onClick={() => set({ category: null })}>
            전체
          </button>
          {meta?.categories.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`chip ${category === c.key ? "on" : ""}`}
              onClick={() => set({ category: category === c.key ? null : c.key })}
            >
              {c.label}
            </button>
          ))}
        </div>

        {meta && meta.themes.length > 0 && (
          <div className="screener-themes" role="group" aria-label="테마 빠른 선택">
            <span className="screener-themes-lbl">테마</span>
            {meta.themes.slice(0, 8).map((t) => {
              const active = theme === t.tag;
              return (
                <button
                  key={t.tag}
                  type="button"
                  className={`theme-pill ${active ? "on" : ""}`}
                  aria-pressed={active}
                  onClick={() => set({ theme: active ? null : t.tag })}
                >
                  #{t.tag}
                </button>
              );
            })}
          </div>
        )}

        {(theme || q) && (
          <div className="active-filters">
            {theme && (
              <button type="button" className="hash on" onClick={() => set({ theme: null })}>
                선택 테마: #{theme} ×
              </button>
            )}
            {q && (
              <button
                type="button"
                className="hash on"
                onClick={() => {
                  setSearchText("");
                  set({ q: null });
                }}
              >
                검색어: {q} ×
              </button>
            )}
          </div>
        )}

        <div className="sort-tabs" role="tablist" aria-label="정렬">
          {SORTS.map((s) => {
            const on = s.key === sort && s.dir === dir;
            return (
              <button
                key={`${s.key}-${s.dir}`}
                role="tab"
                aria-selected={on}
                type="button"
                className={on ? "on" : ""}
                onClick={() => set({ sort: s.key, dir: s.dir })}
              >
                {s.label} 순
              </button>
            );
          })}
        </div>
      </section>

      {error ? (
        <ErrorBox message={error} onRetry={() => setRetry((n) => n + 1)} />
      ) : !loading && rows.length === 0 ? (
        <div className="empty">
          <Mascot pose="inspect" />
          <p>
            {typeParam === "FUND" && (!meta || meta.fundCount === 0)
              ? "공모펀드 비교 데이터는 준비 중입니다. 현재는 ETF 24종을 먼저 비교할 수 있습니다."
              : "조건에 맞는 상품이 없습니다."}
          </p>
          <button
            type="button"
            className="text-btn"
            onClick={() => {
              setSearchText("");
              setParams(new URLSearchParams(), { replace: true });
            }}
          >
            {typeParam === "FUND" ? "전체 상품 보기" : "필터 초기화"}
          </button>
        </div>
      ) : (
        <>
          <FundTable rows={rows} loading={loading} onBasketFull={() => toast.show("비교는 4개까지 담을 수 있어요")} />
          {!loading && rows.length < total && (
            <button type="button" className="more-btn" onClick={loadMore} disabled={loadingMore || loading}>
              {loadingMore ? "불러오는 중" : `더 보기 (${rows.length}/${total})`}
            </button>
          )}
          <p className="list-note">정렬은 표시된 숫자 기준이며 추천 순서가 아닙니다. 등락률은 기준일 종가 기준입니다.</p>
        </>
      )}
      <AdSlot id="list-bottom" />
      {toast.node}
    </Shell>
  );
}
