import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { FundDetail, PricePoint } from "../../api/funds";
import { pageLabel } from "../../content/nav";
import { date, price, won } from "../../lib/format";
import LoadError from "../LoadError";
import { Skeleton } from "../Skeleton";
import Segmented from "../ui/Segmented";
import type { Line } from "./lines";
import PriceChart from "./PriceChart";
import { ChangeText } from "./ui";

const RANGES = [
  { value: "1m", label: "1개월", days: 31 },
  { value: "3m", label: "3개월", days: 92 },
  { value: "6m", label: "6개월", days: 183 },
  { value: "1y", label: "1년", days: 365 },
];
const FIRST_RANGE = RANGES[2];

/** 마지막 기록일부터 거꾸로 센 기간 안의 가격 */
function within(points: PricePoint[], days: number): PricePoint[] {
  const last = points.at(-1);
  if (!last) return [];
  const from = new Date(last.date);
  from.setDate(from.getDate() - days);
  return points.filter(point => new Date(point.date) >= from);
}

/** 상품 상세의 가격 흐름과 기간별 등락 */
export default function FundPrice({ fund, points, failed, onRetry }: {
  fund: FundDetail;
  points: PricePoint[] | null;
  failed: boolean;
  onRetry: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const range = RANGES.find(item => item.value === params.get("range")) ?? FIRST_RANGE;
  const shown = useMemo(() => within(points ?? [], range.days), [points, range.days]);
  const lines = useMemo<Line[]>(() => {
    const rose = shown.length > 1 && shown[shown.length - 1].close >= shown[0].close;
    return [{ key: fund.code, label: "종가", tone: rose ? "up" : "down", points: shown.map(point => ({ date: point.date, value: point.close })) }];
  }, [shown, fund.code]);

  const pickRange = (value: string) => {
    const next = new URLSearchParams(params);
    if (value === FIRST_RANGE.value) next.delete("range");
    else next.set("range", value);
    setParams(next, { replace: true });
  };
  const { latest, returns, range52w } = fund;
  const changes = [
    { label: "1개월", value: returns.m1 },
    { label: "3개월", value: returns.m3 },
    { label: "6개월", value: returns.m6 },
    { label: "1년", value: returns.y1 },
  ];
  const now = latest && (
    <p className="ef-price">
      <strong>{won(latest.close)}</strong> <ChangeText value={latest.changeRate} />
      <span>{date(latest.baseDate)} 종가{latest.baseDate !== fund.asOf && `, ${date(fund.asOf)}에는 거래가 없었어요`}</span>
    </p>
  );

  return (
    <section className="section" aria-labelledby="fund-price">
      <div className="section-head">
        <h2 id="fund-price">가격 흐름</h2>
        <Segmented label="그래프 기간" options={RANGES} value={range.value} onChange={pickRange} />
      </div>
      <div className="panel ef-card">
        {points ? (
          <PriceChart
            lines={lines}
            label={`${fund.name} 최근 ${range.label} 가격 그래프`}
            format={won}
            axis={price}
            head={picked => picked
              ? <p className="ef-price"><strong>{won(picked.values[0])}</strong> <span>{date(picked.date)} 종가</span></p>
              : now}
          />
        ) : (
          <>
            {now}
            {failed
              ? <LoadError message="지난 가격을 불러오지 못했어요." onRetry={onRetry} />
              : <div role="status" aria-label="지난 가격을 불러오는 중이에요"><Skeleton height={260} radius={8} /></div>}
          </>
        )}
      </div>

      <h3 className="ef-h3">기간별 등락</h3>
      <dl className="stats">
        {changes.map(change => <div key={change.label}><dt>{change.label}</dt><dd><ChangeText value={change.value} /></dd></div>)}
      </dl>
      <p className="ef-fine">
        {range52w.low !== null && range52w.high !== null && `최근 1년 종가는 ${won(range52w.low)}에서 ${won(range52w.high)} 사이였어요. `}
        등락은 종가로 계산했고 분배금은 넣지 않았어요. 지난 가격이 앞으로의 가격을 알려 주지는 않아요.
      </p>
      <p className="ef-fine">
        이 상품의 가격으로 <Link to={`/chart-lab?symbol=${encodeURIComponent(fund.code)}`}>{pageLabel("/chart-lab")}</Link>나{" "}
        <Link to={`/studio?symbol=${encodeURIComponent(fund.code)}`}>{pageLabel("/studio")}</Link>를 해 볼 수 있어요.
      </p>
    </section>
  );
}
