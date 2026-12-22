import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { fundsApi, type FundRow, type SortKey } from "../../api/funds";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import AdSlot from "../../components/platform/AdSlot";
import FundTable from "../../components/platform/FundTable";
import ShelfLayout from "../../components/platform/ShelfLayout";
import { SampleNotice } from "../../components/platform/ui";
import PageHead from "../../components/ui/PageHead";
import { pageLabel } from "../../content/nav";
import { MAX_COMPARE } from "../../context/ShelfContext";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { date } from "../../lib/format";

const SORTS: { key: SortKey; dir: "asc" | "desc"; label: string }[] = [
  { key: "tradeValue", dir: "desc", label: "거래대금 많은 순" },
  { key: "netAssets", dir: "desc", label: "순자산 큰 순" },
  { key: "fee", dir: "asc", label: "총보수 낮은 순" },
  { key: "change", dir: "desc", label: "많이 오른 순" },
  { key: "change", dir: "asc", label: "많이 내린 순" },
  { key: "name", dir: "asc", label: "이름 순" },
];
const PAGE_SIZE = 20;
/** 서버가 받는 검색어 길이 */
const MAX_QUERY = 50;

/** 주소에 적힌 정렬. 방향이 없으면 그 기준의 첫 방향을 쓰고, 모르는 값이면 거래대금 순으로 본다. */
function sortOf(params: URLSearchParams) {
  const dir = params.get("dir");
  return SORTS.find(sort => sort.key === params.get("sort") && (!dir || sort.dir === dir)) ?? SORTS[0];
}

function typeOf(params: URLSearchParams): "ETF" | "FUND" | undefined {
  const type = params.get("type")?.toUpperCase();
  return type === "ETF" || type === "FUND" ? type : undefined;
}

export default function FundListPage() {
  const [params, setParams] = useSearchParams();
  const type = typeOf(params);
  const category = params.get("category") ?? "";
  const theme = params.get("theme") ?? "";
  const q = (params.get("q") ?? "").slice(0, MAX_QUERY);
  const sort = sortOf(params);
  const filtered = Boolean(type || category || theme || q);

  const query = { type, category, theme, q, sort: sort.key, dir: sort.dir };
  const key = JSON.stringify(query);
  const meta = useLoad("fund-meta", fundsApi.meta);
  const list = useLoad(key, () => fundsApi.list({ ...query, page: 0, size: PAGE_SIZE }));

  // 처음 20개 뒤에 이어 붙인 상품. 조건이 바뀌면 key가 달라져 저절로 버려진다.
  const [extra, setExtra] = useState<{ key: string; page: number; rows: FundRow[] }>({ key, page: 0, rows: [] });
  const more = extra.key === key ? extra : { key, page: 0, rows: [] };
  const { busy, error, setError, run } = useAction();
  const latestKey = useRef(key);
  useEffect(() => { latestKey.current = key; }, [key]);

  const rows = [...new Map([...(list.data?.items ?? []), ...more.rows].map(row => [row.code, row])).values()];
  const total = list.data?.totalElements ?? 0;
  const none = list.data !== null && total === 0;
  const sample = meta.data?.sample || rows.some(row => row.sample);

  const loadMore = () => run(async () => {
    const next = await fundsApi.list({ ...query, page: more.page + 1, size: PAGE_SIZE });
    // 읽는 사이 조건이 바뀌었으면 앞 조건의 결과를 붙이지 않는다.
    if (latestKey.current === key) setExtra({ key, page: more.page + 1, rows: [...more.rows, ...next.items] });
  });

  // 찾기를 누르기 전까지 적고 있는 글자. 주소의 검색어가 바뀌면 그 값으로 돌아간다.
  const [draft, setDraft] = useState({ q, text: q });
  const text = draft.q === q ? draft.text : q;
  const setText = (value: string) => setDraft({ q, text: value });

  const change = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    // 검색어를 적어 두고 다른 조건을 바꿔도 적은 글자가 함께 적용된다.
    for (const [name, value] of Object.entries({ q: text.trim(), ...patch })) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setError(null);
    setParams(next, { replace: true });
  };
  const clear = () => {
    setText("");
    change({ q: "", type: "", category: "", theme: "" });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    change({});
  };

  return (
    <ShelfLayout>
      <PageHead
        title={pageLabel("/funds")}
        lead={`조건으로 좁힌 뒤 견주고 싶은 상품을 비교 칸에 표시하면, ${MAX_COMPARE}개까지 한 표로 볼 수 있어요.`}
      />
      <form className="toolbar ef-tools" role="search" onSubmit={submit}>
        <div className="ef-search">
          <input
            className="field-input"
            type="search"
            aria-label="상품 이름, 운용사, 지수로 찾기"
            placeholder="상품 이름, 운용사, 지수"
            value={text}
            maxLength={MAX_QUERY}
            onChange={event => {
              setText(event.target.value);
              if (!event.target.value && q) change({ q: "" });
            }}
          />
          <button type="submit" className="btn btn-primary">찾기</button>
        </div>
        {((meta.data?.fundCount ?? 0) > 0 || type) && (
          <select className={type ? "field-input is-on" : "field-input"} aria-label="상품 종류" value={type ?? ""} onChange={event => change({ type: event.target.value })}>
            <option value="">ETF와 펀드</option>
            <option value="ETF">ETF만</option>
            <option value="FUND">펀드만</option>
          </select>
        )}
        <select className={category ? "field-input is-on" : "field-input"} aria-label="분류" value={category} onChange={event => change({ category: event.target.value })}>
          <option value="">모든 분류</option>
          {meta.data?.categories.map(item => <option key={item.key} value={item.key}>{item.label} ({item.count})</option>)}
        </select>
        <select className={theme ? "field-input is-on" : "field-input"} aria-label="테마" value={theme} onChange={event => change({ theme: event.target.value })}>
          <option value="">모든 테마</option>
          {meta.data?.themes.map(item => <option key={item.tag} value={item.tag}>{item.tag} ({item.count})</option>)}
        </select>
        <select
          className="field-input"
          aria-label="정렬"
          value={SORTS.indexOf(sort)}
          onChange={event => {
            const picked = SORTS[Number(event.target.value)];
            change({ sort: picked.key, dir: picked.dir });
          }}
        >
          {SORTS.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}
        </select>
      </form>
      <div className="ef-notes">{sample && <SampleNotice />}</div>

      {(list.failed || meta.failed) && (
        <LoadError
          message={list.failed ? "상품을 불러오지 못했어요." : "분류와 테마 목록을 불러오지 못했어요."}
          onRetry={() => { list.reload(); meta.reload(); }}
        />
      )}
      <div className="ef-count">
        <p role="status">{list.data ? <strong>상품 {total.toLocaleString("ko-KR")}개</strong> : !list.failed && "찾고 있어요"}</p>
        {filtered && !none && <button type="button" className="ef-text" onClick={clear}>조건 모두 지우기</button>}
        {meta.data && <span>{date(meta.data.asOf)} 종가 기준</span>}
      </div>

      {!list.data && !list.failed && <PageSkeleton rows={8} label="상품을 찾는 중입니다" />}
      {none && (
        <div className="empty">
          <p>
            {!filtered ? "아직 등록된 상품이 없어요."
              : type === "FUND" && meta.data?.fundCount === 0 ? "공모펀드는 아직 준비하고 있어요. 지금은 ETF만 볼 수 있어요."
              : "조건에 맞는 상품이 없어요. 검색어를 줄이거나 조건을 지워 보세요."}
          </p>
          {filtered && <button type="button" className="btn btn-secondary" onClick={clear}>조건 모두 지우기</button>}
        </div>
      )}
      {rows.length > 0 && (
        <>
          <FundTable rows={rows} label="상품 목록" sort={sort} />
          {error && <p className="error-text" role="alert">{error}</p>}
          {rows.length < total && (
            <button type="button" className="btn btn-secondary ef-more" disabled={busy} onClick={() => void loadMore()}>
              {busy ? "불러오는 중…" : `더 보기 (${rows.length}/${total})`}
            </button>
          )}
          <p className="ef-fine">고른 기준대로 줄 세운 순서이고 추천 순서가 아니에요.</p>
        </>
      )}
      <AdSlot id="list-bottom" />
    </ShelfLayout>
  );
}
