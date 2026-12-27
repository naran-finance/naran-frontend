import type { Scene } from "../../lib/figures/types.ts";

/** 달력 한두 주. 날마다 번호표를 달고, 번호가 무엇인지는 아래에 글로 적는다. 주말은 좁은 회색 띠다. */
export default function DaysFigure({ scene }: { scene: Scene; width: number }) {
  if (scene.kind !== "days") return null;
  return (
    <div className="fd">
      <ol className="fd-days" style={{ gridTemplateColumns: scene.days.map(day => (day.off ? "14px" : "minmax(0, 1fr)")).join(" ") }}>
        {scene.days.map((day, index) => day.off ? <li key={index} className="fd-off" /> : (
          <li key={index} className={day.marks.length ? "fd-day is-on" : "fd-day"}>
            <span className="fd-name">{day.name}</span>
            <span className="fd-marks">
              {day.marks.map(mark => <b key={mark.n} className="fd-mark fg-m" data-tone={mark.tone} style={{ ["--i" as string]: mark.n }}>{mark.n}</b>)}
            </span>
          </li>
        ))}
      </ol>
      <ol className="fd-keys">
        {scene.keys.map(key => (
          <li key={key.n}><b className="fd-mark" data-tone={key.tone}>{key.n}</b><span>{key.text}</span></li>
        ))}
      </ol>
      {scene.days.some(day => day.off) && <p className="fd-note">회색 띠는 주말이에요.</p>}
    </div>
  );
}
