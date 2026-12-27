import type { Scene, Token } from "../../lib/figures/types.ts";

const ROW = 112;
const STEP = 28;
const PER_LINE = 4;

function Glyph({ type }: { type: Token["type"] }) {
  if (type === "money") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M7.5 9l2 7 2.5-6 2.5 6 2-7M7 12h10" /></svg>;
  if (type === "paper") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5h10l4 4v15H5z" /><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 9v12" /></svg>;
}

/**
 * 돈과 증권이 누구에게 있는지 그린다. 단계가 바뀌면 같은 토큰이 새 주인에게 옮겨 가서 오가는 것이 움직임으로 보인다.
 * 움직임을 줄이도록 설정한 사람에게는 옮겨진 자리에 바로 놓인다.
 */
export default function FlowFigure({ scene, width }: { scene: Scene; width: number }) {
  if (scene.kind !== "flow") return null;
  const cell = width / scene.cols;
  const perLine = Math.max(2, Math.min(PER_LINE, Math.floor((cell - 8) / STEP)));
  const held = new Map<string, Token[]>();
  for (const token of scene.tokens) held.set(token.at, [...(held.get(token.at) ?? []), token]);
  const spot = (token: Token) => {
    const actor = scene.actors.find(item => item.id === token.at) ?? scene.actors[0];
    const mine = held.get(token.at) ?? [];
    const index = mine.indexOf(token);
    const line = Math.floor(index / perLine);
    const inLine = Math.min(perLine, mine.length - line * perLine);
    const x = (actor.col + 0.5) * cell + (index % perLine - (inLine - 1) / 2) * STEP - 12;
    const y = actor.row * ROW + 32 - line * STEP;
    return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };
  const types = (["money", "paper", "thing"] as const).filter(type => scene.names[type]);

  return (
    <div className="ff">
      {scene.stamp && <p className="ff-stamp">{scene.stamp}</p>}
      <div className="ff-stage" style={{ height: scene.rows * ROW }}>
        {scene.actors.map(actor => (
          <div key={actor.id} className="ff-actor" style={{ left: actor.col * cell, top: actor.row * ROW, width: cell }}>
            <span className="ff-shelf" />
            <span className="ff-name">{actor.name}</span>
          </div>
        ))}
        {scene.tokens.map(token => (
          <span key={token.id} className={`ff-token is-${token.type}${token.moved ? " is-moved" : ""}`} style={{ transform: spot(token) }}><Glyph type={token.type} /></span>
        ))}
      </div>
      <ul className="fg-keys">
        {types.map(type => <li key={type}><span className={`ff-token is-${type} is-key`}><Glyph type={type} /></span>{scene.names[type]}</li>)}
      </ul>
    </div>
  );
}
