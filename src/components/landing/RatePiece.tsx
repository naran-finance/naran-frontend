import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { MarketSeriesHistory } from "../../api/types";
import { copyOf } from "../../content/marketSeries";
import { useInView } from "../../hooks/useInView";
import { useLoad } from "../../hooks/useLoad";
import { against, dayFull, formatValue } from "../../lib/marketSeries";
import SeriesChart from "../market/SeriesChart";
import "../../styles/indicators.css";

const ID = "USD_KRW";

type Copy = NonNullable<ReturnType<typeof copyOf>>;

/** 실제 원/달러 환율 한 해치. 받은 값이 없으면 자리를 차지하지 않는다. */
export default function RatePiece() {
  const { data } = useLoad("landing-rate", () => api.getMarketSeriesHistory(ID, "1y"));
  const copy = copyOf(ID);
  if (!copy || !data || data.points.length < 2) return null;
  const { value, asOf } = data.series;
  return value === null || asOf === null ? null : <Rate data={data} copy={copy} value={value} asOf={asOf} />;
}

/** 보일 때 왼쪽부터 그려진다. 지켜볼 자리가 처음부터 있어야 해서 불러오는 쪽과 나눈다. */
function Rate({ data, copy, value, asOf }: { data: MarketSeriesHistory; copy: Copy; value: number; asOf: string }) {
  const { series, points, high, low } = data;
  const [ref, seen] = useInView<HTMLElement>("0px 0px -20% 0px");
  const year = against(series, series.yearAgo, copy.digits);
  const won = (amount: number) => Math.round(amount).toLocaleString("ko-KR");

  return (
    <article ref={ref} className={`lp-rate${seen ? " is-in" : ""}`}>
      <div className="lp-rate-now">
        <h3><span>1달러에</span> <strong>{won(value)}</strong>원</h3>
        <p>
          {year && year.direction !== "flat" ? `1년 전보다 ${formatValue(year.diff, 0)}원 ${year.direction === "up" ? "비싸졌어요" : "싸졌어요"}. ` : ""}
          선을 짚으면 그날 값이 나와요.
        </p>
        <Link className="lp-go" to="/market">환율, 금리, 물가 모두 보기</Link>
        <p className="lp-rate-from">{series.sourceName}, {dayFull(asOf)} 값</p>
      </div>
      <SeriesChart
        name={series.name}
        points={points}
        high={high}
        low={low}
        events={[]}
        monthly={false}
        digits={copy.digits}
        before={copy.before}
        unit={copy.unit}
      />
    </article>
  );
}
