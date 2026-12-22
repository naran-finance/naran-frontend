import type { ReplayBar, ReplayDecisionResult, ReplayEvent } from "../api/types";
import { won } from "../lib/format";
import Plot from "./replay/Plot";
import { ticks } from "../lib/chart";
import { plain } from "./replay/words";

const count = (value: number) => value.toLocaleString("ko-KR");

/**
 * 차트 복기의 종가 차트. 서버가 보낸 공개 구간만 그리고, 세로 눈금도 공개된 값으로만 정한다.
 * 가로축은 전체 기간으로 고정해 남은 날이 얼마나 되는지 보여 준다.
 */
export default function ReplayChart({ bars, events, decisions, totalDays }: {
  bars: ReplayBar[];
  events: ReplayEvent[];
  decisions: ReplayDecisionResult[];
  totalDays: number;
}) {
  if (bars.length === 0) return null;
  const first = bars[0];
  const last = bars[bars.length - 1];
  const averages = bars.flatMap(bar => (bar.ma20 === null ? [] : [{ x: bar.day, y: bar.ma20 }]));
  const values = [...bars.map(bar => bar.close), ...averages.map(point => point.y)];
  const low = Math.min(...values);
  const high = Math.max(...values);
  const margin = (high - low || high || 1) * 0.07;
  const range: [number, number] = [low - margin, high + margin];
  const byDay = new Map(bars.map(bar => [bar.day, bar]));
  const open = last.day >= totalDays;
  // "지금"이 오른쪽에 가까우면 좁은 화면에서 마지막 날 글자와 겹친다. 그때는 마지막 날을 적지 않는다.
  const near = last.day / totalDays > 0.62;

  function read(day: number) {
    const bar = byDay.get(day);
    if (!bar) return "";
    const event = events.find(item => item.publishedDay === day);
    return [`${day}일째 종가 ${won(bar.close)}`, bar.ma20 !== null && `20일 평균 ${won(bar.ma20)}`, event && plain(event.title)].filter(Boolean).join(", ");
  }

  return (
    <>
      <Plot
        label={`1일째부터 ${last.day}일째까지의 종가 차트. 처음 ${won(first.close)}, 가장 높을 때 ${won(Math.max(...bars.map(bar => bar.close)))}, 가장 낮을 때 ${won(Math.min(...bars.map(bar => bar.close)))}, 마지막 ${won(last.close)}. 날짜별 값은 표에서 볼 수 있어요.`}
        x={[1, Math.max(totalDays, last.day)]}
        y={range}
        lines={[
          { kind: "soft", points: averages },
          { kind: "main", points: bars.map(bar => ({ x: bar.day, y: bar.close })) },
        ]}
        xTicks={[
          { at: 1, label: "1일째", align: "start" },
          { at: last.day, label: open ? `${last.day}일째` : `${last.day}일째, 지금`, align: near ? "end" : undefined },
          ...(near ? [] : [{ at: totalDays, label: `${totalDays}일째`, align: "end" as const }]),
        ]}
        yTicks={ticks(...range).map(value => ({ at: value, label: count(value) }))}
        hidden={open ? undefined : [last.day, totalDays]}
        marks={decisions.map(decision => ({ at: decision.decisionDay, label: `${decision.step + 1}` }))}
        spots={[
          ...events.map(event => ({ kind: "event" as const, x: event.publishedDay, y: range[0] })),
          { kind: "main", x: last.day, y: last.close },
        ]}
        rest={read(last.day)}
        read={read}
      />
      <ul className="rp-key" aria-hidden="true">
        <li><i />종가</li>
        {averages.length > 1 && <li><i className="is-soft" />20일 평균</li>}
        {decisions.length > 0 && <li><i className="is-mark" />내 판단</li>}
        {events.length > 0 && <li><i className="is-event" />공시가 나온 날</li>}
        {!open && <li><i className="is-hide" />가려진 날</li>}
      </ul>
    </>
  );
}

/** 차트와 같은 범위의 표. 최근 날이 위에 온다. */
export function ReplayTable({ bars, events, decisions }: { bars: ReplayBar[]; events: ReplayEvent[]; decisions: ReplayDecisionResult[] }) {
  const decided = new Set(decisions.map(decision => decision.decisionDay));
  const told = new Set(events.map(event => event.publishedDay));
  return (
    <div className="table-wrap rp-table" tabIndex={0} role="region" aria-label="날짜별 시세 표">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">날</th>
            <th scope="col">시가</th>
            <th scope="col">고가</th>
            <th scope="col">저가</th>
            <th scope="col">종가</th>
            <th scope="col">20일 평균</th>
            <th scope="col">거래량</th>
          </tr>
        </thead>
        <tbody>
          {[...bars].reverse().map(bar => (
            <tr key={bar.day}>
              <th scope="row">{bar.day}일째{decided.has(bar.day) && <span>판단</span>}{told.has(bar.day) && <span>공시</span>}</th>
              <td>{count(bar.open)}</td>
              <td>{count(bar.high)}</td>
              <td>{count(bar.low)}</td>
              <td>{count(bar.close)}</td>
              <td>{bar.ma20 === null ? "-" : count(bar.ma20)}</td>
              <td>{count(bar.volume)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
