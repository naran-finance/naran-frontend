import { dayLabel } from "../../lib/day";
import { changeText, type TrendPoint, type TrendSeries } from "../../lib/biasReport";
import Plot from "../replay/Plot";
import { TENDENCIES } from "./words";

const DAY = 86_400_000;
const at = (point: TrendPoint) => Date.parse(point.date) / DAY;
const drawable = (point: TrendPoint) => point.score !== null && !point.outdated;

/** 날짜별 점수. 기록이 부족했던 날은 0으로 그리지 않고 선을 끊으며, 예전 계산식의 점수는 선에 잇지 않는다. */
export default function BiasTrend({ series }: { series: TrendSeries[] }) {
  const days = series[0]?.points ?? [];
  if (days.length === 0) return <p className="empty">아직 저장한 날이 없어요. 오늘 기록을 저장해 두면 다음부터 견주어 볼 수 있어요.</p>;

  const drawn = series.filter(item => item.points.filter(point => point.score !== null).length > 1);
  const outdated = drawn.some(item => item.points.some(point => point.outdated && point.score !== null));
  return (
    <>
      {drawn.length > 0 ? (
        <div className="br-trends">
          {drawn.map(item => <Trend key={item.key} item={item} />)}
        </div>
      ) : (
        <p className="br-once">{dayLabel(days[days.length - 1].date)} 기록까지 저장했어요. 점수가 있는 날이 이틀 이상이면 변화를 선으로 보여 드려요.</p>
      )}
      {outdated && <p className="br-once">속이 빈 점은 예전 계산식으로 낸 점수라 선으로 잇지 않았어요.</p>}
      <details className="fold br-days">
        <summary>날짜별 점수 표로 보기</summary>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th scope="col">날짜</th>{series.map(item => <th key={item.key} scope="col">{TENDENCIES[item.key].title}</th>)}</tr>
            </thead>
            <tbody>
              {days.map((day, index) => (
                <tr key={day.date}>
                  <th scope="row">{dayLabel(day.date)}{day.outdated && ", 예전 계산식"}</th>
                  {series.map(item => {
                    const { score } = item.points[index];
                    return <td key={item.key}>{score === null ? "기록 부족" : `${score}점`}</td>;
                  })}
                </tr>
              )).reverse()}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function Trend({ item }: { item: TrendSeries }) {
  const { points } = item;
  const first = points[0];
  const last = points[points.length - 1];
  const scored = points.filter(drawable);

  // 기록이 부족한 날이나 예전 계산식이 끼면 거기서 선을 끊는다.
  const runs = points.reduce<TrendPoint[][]>((all, point, index) => {
    if (!drawable(point)) return all;
    if (index > 0 && drawable(points[index - 1])) all[all.length - 1].push(point);
    else all.push([point]);
    return all;
  }, []);
  const spot = (point: TrendPoint) => ({ x: at(point), y: point.score ?? 0 });
  // 선으로 이어지지 않는 외딴 점과 마지막 점에만 점을 찍는다.
  const alone = runs.filter(run => run.length === 1).map(run => run[0]);
  const newest = scored[scored.length - 1];
  const dots = newest && !alone.includes(newest) ? [...alone, newest] : alone;
  const read = (x: number) => {
    const point = scored.find(entry => at(entry) === x);
    return point ? `${dayLabel(point.date)} ${point.score}점` : "";
  };

  return (
    <section aria-labelledby={`br-trend-${item.key}`}>
      <h3 id={`br-trend-${item.key}`}>{TENDENCIES[item.key].title}</h3>
      <Plot
        label={`${TENDENCIES[item.key].title} 점수의 변화. ${points.map(point => `${dayLabel(point.date)} ${point.score === null ? "기록 부족" : `${point.score}점`}${point.outdated ? "(예전 계산식)" : ""}`).join(", ")}`}
        x={[at(first), at(last)]}
        y={[0, 100]}
        lines={runs.map(run => ({ kind: "main", points: run.map(spot) }))}
        xTicks={[{ at: at(first), label: dayLabel(first.date), align: "start" }, { at: at(last), label: dayLabel(last.date), align: "end" }]}
        yTicks={[0, 50, 100].map(value => ({ at: value, label: `${value}` }))}
        spots={[
          ...points.filter(point => point.outdated && point.score !== null).map(point => ({ kind: "past" as const, ...spot(point) })),
          ...dots.map(point => ({ kind: "main" as const, ...spot(point) })),
        ]}
        rest={newest ? `${newest.score}점, ${changeText(item.change)}` : changeText(item.change)}
        read={read}
      />
    </section>
  );
}
