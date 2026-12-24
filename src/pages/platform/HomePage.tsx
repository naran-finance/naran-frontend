import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { fundsApi, type SortKey } from "../../api/funds";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import AdSlot from "../../components/platform/AdSlot";
import FundTable from "../../components/platform/FundTable";
import ShelfLayout from "../../components/platform/ShelfLayout";
import { SampleNotice } from "../../components/platform/ui";
import PageHead from "../../components/ui/PageHead";
import Segmented from "../../components/ui/Segmented";
import { GUIDES } from "../../content/guides";
import { pageLabel } from "../../content/nav";
import { useLoad } from "../../hooks/useLoad";
import { date } from "../../lib/format";

/** 분류 이름만으로는 무엇을 담았는지 알기 어려워 한 줄씩 풀어 쓴다. */
const ABOUT: Record<string, string> = {
  DOMESTIC_EQUITY: "국내 회사 주식을 여러 개 모은 상품",
  OVERSEAS_EQUITY: "미국 같은 해외 주식을 모은 상품",
  BOND: "나라나 회사에 돈을 빌려주고 이자를 받는 채권을 모은 상품",
  MONEY_MARKET: "아주 짧은 기간의 금리를 따라가는 상품",
  COMMODITY: "금이나 원유 같은 원자재 가격을 따라가는 상품",
  MIXED: "주식과 채권을 한 바구니에 섞은 상품",
  LEVERAGE_INVERSE: "지수가 하루 움직인 폭의 몇 배나 반대로 움직이는 상품",
  UNCLASSIFIED: "이름만으로 분류하지 못한 상품",
};

const ORDERS: { value: string; label: string; key: SortKey; dir: "asc" | "desc" }[] = [
  { value: "trade", label: "거래대금 많은 순", key: "tradeValue", dir: "desc" },
  { value: "fee", label: "총보수 낮은 순", key: "fee", dir: "asc" },
];
const SHOWN = 5;

export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const order = ORDERS.find(item => item.value === params.get("order")) ?? ORDERS[0];
  const meta = useLoad("fund-meta", fundsApi.meta);
  const top = useLoad(`fund-top:${order.value}`, () => fundsApi.list({ sort: order.key, dir: order.dir, size: SHOWN }));
  const sample = meta.data?.sample || top.data?.items.some(row => row.sample);

  return (
    <ShelfLayout>
      <PageHead title={pageLabel("/etf")} lead="여러 종목을 한 바구니에 담아 주식처럼 사고파는 펀드, ETF를 이름이나 분류로 찾아보세요." />
      <Search />
      <div className="ef-notes">{sample && <SampleNotice />}</div>

      <section className="section" aria-labelledby="etf-category">
        <div className="section-head"><h2 id="etf-category">분류로 찾기</h2></div>
        {meta.failed && <LoadError message="분류를 불러오지 못했어요." onRetry={() => { meta.reload(); top.reload(); }} />}
        {!meta.data && !meta.failed && <PageSkeleton rows={4} label="분류를 불러오는 중이에요" />}
        {meta.data && (
          <>
            <ul className="ef-cats">
              {meta.data.categories.map(item => (
                <li key={item.key}>
                  <Link to={`/funds?category=${item.key}`}>
                    <strong>{item.label} <small>{item.count.toLocaleString("ko-KR")}개</small></strong>
                    <span>{ABOUT[item.key]}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {meta.data.themes.length > 0 && (
              <p className="ef-links">
                <span>테마로 찾기</span>
                {meta.data.themes.slice(0, 8).map(item => <Link key={item.tag} to={`/funds?theme=${encodeURIComponent(item.tag)}`}>{item.tag}</Link>)}
              </p>
            )}
          </>
        )}
      </section>

      <section className="section" aria-labelledby="etf-top">
        <div className="section-head">
          <h2 id="etf-top">숫자로 먼저 보기</h2>
          <Segmented
            label="줄 세울 숫자"
            options={ORDERS}
            value={order.value}
            onChange={value => {
              const next = new URLSearchParams(params);
              next.set("order", value);
              setParams(next, { replace: true });
            }}
          />
          <p>{meta.data && `${date(meta.data.asOf)} 종가 기준이에요. `}앞에서부터 {SHOWN}개까지이고 추천 순서가 아니에요.</p>
        </div>
        {top.failed && !top.data && <LoadError message="상품을 불러오지 못했어요." onRetry={top.reload} />}
        {!top.data && !top.failed && <PageSkeleton rows={SHOWN} label="상품을 불러오는 중이에요" />}
        {top.data && (top.data.items.length > 0 ? (
          <>
            <FundTable rows={top.data.items} label={order.label} sort={order} />
            <p className="ef-fine"><Link to={`/funds?sort=${order.key}&dir=${order.dir}`}>{pageLabel("/funds")}에서 {top.data.totalElements.toLocaleString("ko-KR")}개 모두 보기</Link></p>
          </>
        ) : <div className="empty"><p>아직 등록된 상품이 없어요. 아래 읽을거리부터 볼 수 있어요.</p></div>)}
      </section>

      <AdSlot id="home-mid" />

      <section className="section" aria-labelledby="etf-guide">
        <div className="section-head">
          <h2 id="etf-guide">고르기 전에 읽을거리</h2>
          <Link to="/guide">{pageLabel("/guide")}</Link>
        </div>
        <ul className="rows">
          {GUIDES.slice(0, 3).map(guide => (
            <li key={guide.slug}>
              <Link to={`/guide/${guide.slug}`}>
                <strong>{guide.title}</strong>
                <span>{guide.lead}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </ShelfLayout>
  );
}

function Search() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const q = text.trim();
    navigate(q ? `/funds?q=${encodeURIComponent(q)}` : "/funds");
  };
  return (
    <form className="ef-search" role="search" onSubmit={submit}>
      <input
        className="field-input"
        type="search"
        aria-label="상품 이름, 운용사, 지수로 찾기"
        placeholder="상품 이름, 운용사, 지수"
        value={text}
        maxLength={50}
        onChange={event => setText(event.target.value)}
      />
      <button type="submit" className="btn btn-primary">찾기</button>
    </form>
  );
}
