import type { SceneView } from "../../api/scenes";
import { ticks } from "../../lib/chart";
import { dayFull } from "../../lib/marketSeries";
import { openedLine, weeksBetween } from "../../lib/scene";
import Plot from "../replay/Plot";
import { eventsShown, valueText } from "./words";

const month = (day: string) => day.split("-").slice(0, 2).map(Number).join(".");

/**
 * 실제 장면의 차트. 받은 값만 그리고 세로 눈금도 열린 값으로만 정한다.
 * 가로축은 끝나는 날까지로 고정해, 기한이 얼마나 남았는지 보여 준다.
 */
export default function SceneChart({ view, upto }: {
  view: SceneView;
  /** 몇 칸까지 열렸는지. 여는 도중에는 칸 사이의 값도 된다. */
  upto: number;
}) {
  const { points, scene, decisions } = view;
  const start = points[0].date;
  const at = (day: string) => weeksBetween(start, day);
  const last = Math.min(Math.floor(upto), points.length - 1);
  const line = openedLine(points, upto, point => point.value);
  const soft = scene.secondId ? openedLine(points, upto, point => point.second) : [];
  const heights = [...line, ...soft].map(point => point.y);
  const low = Math.min(...heights);
  const high = Math.max(...heights);
  const margin = (high - low || high || 1) * 0.08;
  const range: [number, number] = [low - margin, high + margin];
  const end = at(scene.end);
  const tip = line[line.length - 1];
  const finished = view.status === "COMPLETED" && upto >= points.length - 1;
  const events = eventsShown(points, last);
  const shown = points.slice(0, last + 1);
  const weekOf = new Map(shown.map((point, index) => [at(point.date), index]));
  const near = tip.x / end > 0.62;

  function read(x: number) {
    const index = weekOf.get(x);
    if (index === undefined) return "";
    const point = shown[index];
    const event = events.find(item => item.date <= point.date && (index === 0 || item.date > shown[index - 1].date));
    const second = scene.secondId && point.second !== null ? `, 변동금리 바탕 ${valueText(scene.secondId, point.second)}` : "";
    return `${dayFull(point.date)} ${valueText(scene.seriesId, point.value)}${second}${event ? `. ${event.text}` : ""}`;
  }

  return (
    <>
      <Plot
        label={`${dayFull(start)}부터 ${dayFull(shown[last].date)}까지의 ${scene.seriesName} 차트. 처음 ${valueText(scene.seriesId, points[0].value)}, 가장 높을 때 ${valueText(scene.seriesId, Math.max(...shown.map(point => point.value)))}, 가장 낮을 때 ${valueText(scene.seriesId, Math.min(...shown.map(point => point.value)))}, 마지막 ${valueText(scene.seriesId, shown[last].value)}. 주마다의 값은 표에서 볼 수 있어요.`}
        x={[0, Math.max(end, tip.x)]}
        y={range}
        lines={[{ kind: "soft", points: soft }, { kind: "main", points: line }]}
        xTicks={[
          { at: 0, label: month(start), align: "start" },
          { at: tip.x, label: finished ? month(scene.end) : `${month(shown[last].date)}, 지금`, align: near ? "end" : undefined },
          ...(near ? [] : [{ at: end, label: month(scene.end), align: "end" as const }]),
        ]}
        yTicks={ticks(...range).map(value => ({ at: value, label: value.toLocaleString("ko-KR", { maximumFractionDigits: 2 }) }))}
        hidden={finished ? undefined : [tip.x, end]}
        marks={decisions.map(decision => ({ at: at(decision.date), label: `${decision.step + 1}` }))}
        spots={[
          ...events.map(event => ({ kind: "event" as const, x: at(event.date), y: range[0] })),
          { kind: "main", ...tip },
        ]}
        rest={read(at(shown[last].date))}
        read={read}
      />
      <ul className="rp-key" aria-hidden="true">
        <li><i />{scene.seriesName}</li>
        {soft.length > 0 && <li><i className="is-soft" />{scene.secondName}</li>}
        {decisions.length > 0 && <li><i className="is-mark" />내 판단</li>}
        {events.length > 0 && <li><i className="is-event" />목록에 적은 일이 있던 날</li>}
        {!finished && <li><i className="is-hide" />가려진 날</li>}
      </ul>
    </>
  );
}

/** 차트와 같은 범위의 표. 최근 주가 위에 온다. */
export function SceneTable({ view }: { view: SceneView }) {
  const { points, scene } = view;
  const decided = new Set(view.decisions.map(decision => decision.at));
  return (
    <div className="table-wrap rp-table" tabIndex={0} role="region" aria-label="주마다의 값 표">
      <table className="table">
        <thead>
          <tr><th scope="col">날</th><th scope="col">{scene.seriesName}</th>{scene.secondId && <th scope="col">{scene.secondName}</th>}</tr>
        </thead>
        <tbody>
          {points.map((point, index) => (
            <tr key={point.date}>
              <th scope="row">{dayFull(point.date)}{decided.has(index) && <span>판단</span>}</th>
              <td>{valueText(scene.seriesId, point.value)}</td>
              {scene.secondId && <td>{point.second === null ? "-" : valueText(scene.secondId, point.second)}</td>}
            </tr>
          )).reverse()}
        </tbody>
      </table>
    </div>
  );
}
