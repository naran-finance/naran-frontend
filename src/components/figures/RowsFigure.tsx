import type { CSSProperties } from "react";
import type { Scene } from "../../lib/figures/types.ts";

/** 가로 막대 줄. 폭포(다리), 쌓은 막대, 눈금과 문턱을 같은 틀로 그린다. 이름이 왼쪽, 값이 오른쪽이라 좁은 화면에서도 글자가 겹치지 않는다. */
export default function RowsFigure({ scene }: { scene: Scene; width: number }) {
  if (scene.kind !== "rows") return null;
  const span = scene.max - scene.min || 1;
  const at = (value: number) => ((Math.min(scene.max, Math.max(scene.min, value)) - scene.min) / span) * 100;
  const zero = scene.min < 0 && scene.max > 0 ? at(0) : null;

  return (
    <div className="fr">
      {scene.big && (
        <p className="fr-big" data-tone={scene.big.tone}>
          <span>{scene.big.label}</span>
          <strong>{scene.big.value}</strong>
        </p>
      )}
      <ol className="fr-rows">
        {scene.rows.map((row, index) => {
          const named = row.segs.filter(seg => seg.name);
          const side = row.mark ? (at(row.mark.at) > 66 ? "end" : at(row.mark.at) < 34 ? "start" : "mid") : undefined;
          return (
            <li key={index} className={`fr-row${row.strong ? " is-strong" : ""}${row.dim ? " is-dim" : ""}${row.mark ? " has-mark" : ""}`}>
              <span className="fr-label">{row.label}</span>
              <span className="fr-value">{row.value}</span>
              <span className="fr-track">
                {zero !== null && <i className="fr-zero" style={{ left: `${zero}%` }} />}
                {row.segs.map((seg, segIndex) => {
                  const from = at(Math.min(seg.from, seg.to));
                  const to = at(Math.max(seg.from, seg.to));
                  return <i key={segIndex} className={`fr-seg fg-m${seg.soft ? " is-soft" : ""}`} data-tone={seg.tone}
                    style={{ left: `${from}%`, width: `${Math.max(0, to - from)}%`, ["--i" as string]: index } as CSSProperties} />;
                })}
                {row.mark && (
                  <i className="fr-mark" data-side={side} style={{ left: `${at(row.mark.at)}%` }}><em>{row.mark.label}</em></i>
                )}
              </span>
              {named.length > 0 && (
                <span className="fr-names">
                  {named.map((seg, segIndex) => <span key={segIndex}><i className={`fr-chip${seg.soft ? " is-soft" : ""}`} data-tone={seg.tone} />{seg.name}</span>)}
                </span>
              )}
            </li>
          );
        })}
        {scene.ticks && (
          <li className="fr-row fr-axis" aria-hidden="true">
            <span className="fr-label" />
            <span className="fr-value" />
            <span className="fr-track">
              {scene.ticks.map(tick => {
                const position = at(tick.at);
                return <em key={tick.at} data-side={position > 92 ? "end" : position < 8 ? "start" : "mid"} style={{ left: `${position}%` }}>{tick.label}</em>;
              })}
            </span>
          </li>
        )}
      </ol>
    </div>
  );
}
