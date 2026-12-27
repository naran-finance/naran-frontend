import { fixed } from "../../lib/figures/format.ts";
import type { Level, Scene } from "../../lib/figures/types.ts";

function Bar({ level, most, side }: { level: Level; most: number; side: "ask" | "bid" }) {
  const taken = Math.min(level.qty, level.take ?? 0);
  return (
    <span className={`fk-cell is-${side}`}>
      <span className="fk-bar">
        <i className="fk-rest fg-m" style={{ width: `${(level.qty / most) * 100}%` }} />
        {taken > 0 && <i className="fk-take" style={{ width: `${(taken / most) * 100}%` }} />}
        {level.mine ? <i className="fk-mine" style={{ width: `${(level.mine / most) * 100}%` }} /> : null}
      </span>
      <span className="fk-qty">
        {level.qty > 0 || !level.mine ? fixed(level.qty) : null}
        {taken > 0 && <b>{` 체결 ${fixed(taken)}`}</b>}
        {level.mine ? <b>{`${level.qty > 0 ? " " : ""}내 주문 ${fixed(level.mine)}`}</b> : null}
      </span>
    </span>
  );
}

/** 호가창. 가운데가 값이고 왼쪽은 팔려는 수량, 오른쪽은 사려는 수량이다(국내 화면의 차례). */
export default function BookFigure({ scene }: { scene: Scene; width: number }) {
  if (scene.kind !== "book") return null;
  const most = Math.max(...scene.asks.map(level => level.qty + (level.mine ?? 0)), ...scene.bids.map(level => level.qty + (level.mine ?? 0)), 1);
  return (
    <div className="fk">
      <div className="fk-row fk-head"><span>팔려는 수량</span><span>값</span><span>사려는 수량</span></div>
      {scene.asks.map(level => (
        <div key={`a${level.price}`} className={`fk-row${level.take ? " is-hit" : ""}`}>
          <Bar level={level} most={most} side="ask" />
          <span className="fk-price">{fixed(level.price)}{scene.last === level.price && <small>직전 체결</small>}</span>
          <span />
        </div>
      ))}
      {scene.gap && <div className="fk-gap"><span>{scene.gap}</span></div>}
      {scene.bids.map(level => (
        <div key={`b${level.price}`} className={`fk-row${level.take ? " is-hit" : ""}`}>
          <span />
          <span className="fk-price">{fixed(level.price)}{scene.last === level.price && <small>직전 체결</small>}</span>
          <Bar level={level} most={most} side="bid" />
        </div>
      ))}
    </div>
  );
}
