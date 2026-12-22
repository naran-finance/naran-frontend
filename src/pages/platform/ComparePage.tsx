import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { fundsApi, type Compare, type FundRow } from "../../api/funds";
import Icon from "../../components/Icon";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import AddFund from "../../components/platform/AddFund";
import CompareTable from "../../components/platform/CompareTable";
import FeeCost from "../../components/platform/FeeCost";
import { FIRST_TERMS } from "../../components/platform/fee";
import { useLineTones, type LineTone } from "../../components/platform/lines";
import PriceChart, { LineKey } from "../../components/platform/PriceChart";
import ShelfLayout from "../../components/platform/ShelfLayout";
import { SampleNotice } from "../../components/platform/ui";
import Notice from "../../components/ui/Notice";
import PageHead from "../../components/ui/PageHead";
import { pageLabel } from "../../content/nav";
import { MAX_COMPARE, useShelf } from "../../context/ShelfContext";
import { useLoad } from "../../hooks/useLoad";
import { date } from "../../lib/format";

const codesOf = (text: string) => [...new Set(text.split(",").map(code => code.trim().toUpperCase()).filter(Boolean))].slice(0, MAX_COMPARE);

/** 하나라도 없는 코드가 있으면 서버가 전부 거절한다. 빼고 다시 볼 수 있게 실패와 나눠서 알린다. */
const loadCompare = (codes: string[]) => fundsApi.compare(codes, 180).catch((reason: unknown) => {
  if (reason instanceof ApiError && reason.status === 404) return "missing" as const;
  throw reason;
});

export default function ComparePage() {
  const [params, setParams] = useSearchParams();
  const { basket, toggleBasket, clearBasket } = useShelf();
  const [terms, setTerms] = useState(FIRST_TERMS);
  // 주소에 codes가 있으면(비어 있어도) 주소가 기준이고, 없을 때만 비교함을 쓴다.
  const codes = codesOf(params.get("codes") ?? basket.map(item => item.code).join(","));
  const tones = useLineTones(codes);
  const { data, failed, reload } = useLoad(codes.length > 0 ? codes.join(",") : null, () => loadCompare(codes));
  const compare = data === "missing" ? null : data;

  const show = (next: string[]) => {
    const search = new URLSearchParams(params);
    search.set("codes", next.join(","));
    setParams(search, { replace: true });
  };
  const add = (fund: FundRow) => {
    show([...codes, fund.code]);
    if (basket.length < MAX_COMPARE && !basket.some(item => item.code === fund.code)) toggleBasket({ code: fund.code, name: fund.name });
  };
  const remove = (code: string) => {
    show(codes.filter(item => item !== code));
    const kept = basket.find(item => item.code === code);
    if (kept) toggleBasket(kept);
  };
  const removeAll = () => {
    show([]);
    // 받은 링크를 보던 중이면 내가 담아 둔 다른 상품은 남긴다.
    if (basket.every(item => codes.includes(item.code))) clearBasket();
  };

  return (
    <ShelfLayout rail={false} tray={false}>
      <PageHead title={pageLabel("/compare")} lead={`상품을 ${MAX_COMPARE}개까지 골라 보수, 크기, 등락을 같은 기준일 숫자로 견줘 보세요.`} />
      <div className="ef-choose">
        {codes.length < MAX_COMPARE
          ? <AddFund picked={codes} onAdd={add} />
          : <p>{MAX_COMPARE}개를 모두 골랐어요. 다른 상품을 보려면 하나를 빼 주세요.</p>}
        {codes.length > 0 && <button type="button" className="ef-text" onClick={removeAll}>모두 빼기</button>}
      </div>
      <div className="ef-notes">{compare?.sample && <SampleNotice />}</div>

      {codes.length === 0 && (
        <div className="empty">
          <p>아직 고른 상품이 없어요. 위에서 이름으로 찾아 더하거나, {pageLabel("/funds")}에서 비교 칸에 표시해 담아 주세요.</p>
          <Link className="btn btn-primary" to="/funds">{pageLabel("/funds")}</Link>
        </div>
      )}
      {codes.length > 0 && !data && !failed && <PageSkeleton rows={8} label="고른 상품을 불러오는 중입니다" />}
      {(data === "missing" || (failed && !data)) && (
        <>
          {failed
            ? <LoadError message="고른 상품을 불러오지 못했어요." onRetry={reload} />
            : <Notice tone="danger">목록에 없는 상품이 섞여 있어요. 아래에서 그 상품을 빼 주세요.</Notice>}
          <ul className="rows ef-codes">
            {codes.map(code => {
              const name = basket.find(item => item.code === code)?.name ?? code;
              return (
                <li key={code}>
                  <div>{name}</div>
                  <button type="button" className="ef-x" aria-label={`${name} 빼기`} onClick={() => remove(code)}><Icon name="close" size={18} /></button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {compare && (
        <>
          <CompareTable funds={compare.funds} tones={tones} onRemove={remove} />
          <p className="ef-fine">
            {date(compare.asOf)} 기준이고 등락은 종가로 계산해 분배금을 넣지 않았어요. {compare.funds.length === 1 && "하나 더 고르면 옆 칸에 나란히 보여요."}
          </p>
          <Trend compare={compare} tones={tones} />
          <section className="section" aria-labelledby="compare-fee">
            <div className="section-head">
              <h2 id="compare-fee">보수 계산기</h2>
              <p>매년 조금씩 나가는 보수도 금액이 크고 기간이 길면 차이가 커져요.</p>
            </div>
            <FeeCost
              terms={terms}
              onTerms={setTerms}
              items={compare.funds.map(fund => ({ key: fund.code, name: fund.name, rate: fund.totalExpenseRatio, tone: tones[fund.code] }))}
            />
          </section>
          <p className="ef-fine">
            가진 자산 전체의 쏠림과 보수가 궁금하면 <Link to="/wealth">{pageLabel("/wealth")}</Link>에서 볼 수 있어요.{" "}
            {compare.funds[0] && <>{compare.funds[0].name}의 가격으로 <Link to={`/studio?symbol=${encodeURIComponent(compare.funds[0].code)}`}>{pageLabel("/studio")}</Link>를 해 볼 수도 있어요.</>}
          </p>
        </>
      )}
    </ShelfLayout>
  );
}

/** 시작 가격을 100으로 맞춘 가격 흐름 */
function Trend({ compare, tones }: { compare: Compare; tones: Record<string, LineTone> }) {
  const lines = useMemo(() => compare.rebased.map(series => ({
    key: series.code,
    label: compare.funds.find(fund => fund.code === series.code)?.name ?? series.code,
    tone: tones[series.code],
    points: series.points,
  })), [compare, tones]);
  const starts = compare.rebased.flatMap(series => series.points.slice(0, 1).map(point => point.date)).sort();

  return (
    <section className="section" aria-labelledby="compare-trend">
      <div className="section-head">
        <h2 id="compare-trend">같은 출발점에서 본 가격</h2>
        {starts.length > 0 && (
          <p>
            {date(starts[0])} 종가를 100으로 맞췄어요. 110이면 그동안 10% 오른 거예요.
            {starts[0] !== starts[starts.length - 1] && " 기록이 그보다 늦게 시작한 상품은 첫 기록이 100이에요."}
            {lines.length > 1 && " 선이 겹쳐 보이면 그동안 거의 똑같이 움직였다는 뜻이에요."}
          </p>
        )}
      </div>
      <div className="panel ef-card">
        <PriceChart
          lines={lines}
          label="시작 가격을 100으로 맞춘 가격 그래프"
          format={value => value.toFixed(1)}
          axis={value => String(Number(value.toFixed(1)))}
          baseline={100}
          head={picked => (
            <div className="ef-legend">
              <p>{date(picked?.date ?? compare.asOf)}</p>
              <ul>
                {lines.map((line, index) => {
                  const value = picked ? picked.values[index] : line.points.at(-1)?.value;
                  return <li key={line.key}><LineKey tone={line.tone} /><span>{line.label}</span><strong>{value === undefined ? "-" : value.toFixed(1)}</strong></li>;
                })}
              </ul>
            </div>
          )}
        />
      </div>
    </section>
  );
}
