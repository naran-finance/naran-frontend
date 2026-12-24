import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { GlossaryTermSummary } from "../../api/types";
import { hideName, type Answer } from "../../lib/cards/deck";
import { decide, flightMs, reach, spring, velocityOf, type Sample } from "../../lib/cards/swipe";
import Icon from "../Icon";
import { levelName } from "../glossary/terms";

export type Front = "meaning" | "term";

/** 이보다 적게 움직이면 민 것이 아니라 누른 것으로 본다. */
const SLOP = 6;

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pose = (x: number, tilt: number) => `translate3d(${x}px, ${Math.abs(x) * 0.05}px, 0) rotate(${x * 0.05 * tilt}deg)`;

/**
 * 겹쳐 놓은 카드 한 묶음. 맨 위 카드를 누르면 뒤집히고, 옆으로 밀면 손을 따라오다가 놓을 때의 기세로 넘어가거나 돌아온다.
 * 미는 동안의 자리는 React를 거치지 않고 바로 그린다. 뒤의 카드가 올라오는 정도는 CSS 변수(--p)로 따라간다.
 * 카드는 눈으로 보는 것이라 화면 낭독기에는 숨기고, 같은 내용을 글(aria-live)과 단추로 준다.
 */
export default function CardDeck({ cards, front, hint, onAnswer, onUndo, onFinish }: {
  cards: GlossaryTermSummary[];
  front: Front;
  /** 처음 온 사람에게 카드를 밀 수 있다는 것을 살짝 흔들어 알린다. */
  hint: boolean;
  onAnswer: (answer: Answer) => void;
  onUndo: () => void;
  onFinish: () => void;
}) {
  const [answers, setAnswers] = useState<boolean[]>([]);
  /** 카드마다 돌린 각도. 누른 쪽으로 돌아가게 하려고 앞뒤가 아니라 각도로 둔다. */
  const [turns, setTurns] = useState<Record<number, number>>({});
  const [touched, setTouched] = useState(false);
  const index = answers.length;
  const card = cards[index] as GlossaryTermSummary | undefined;
  const flipped = ((turns[index] ?? 0) / 180) % 2 !== 0;

  const root = useRef<HTMLDivElement>(null);
  const bodies = useRef<(HTMLDivElement | null)[]>([]);
  /** 넘어간 카드가 날아간 자리. 되돌릴 때 그 자리에서 돌아온다. */
  const gone = useRef(new Map<number, { flight: Animation; to: string }>());
  const coming = useRef<Animation | null>(null);
  const frame = useRef(0);
  const finishing = useRef<number | undefined>(undefined);
  const hand = useRef<{ id: number; startX: number; startY: number; from: number; moving: boolean; samples: Sample[] } | null>(null);
  const at = useRef({ x: 0, tilt: 1 });

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    window.clearTimeout(finishing.current);
  }, []);

  /** 맨 위 카드를 x만큼 옮겨 그리고, 뒤의 카드와 표시와 단추가 따라오게 한다. */
  function paint(x: number) {
    at.current.x = x;
    const body = bodies.current[index];
    const box = root.current;
    if (!body || !box) return;
    body.style.transform = x === 0 ? "" : pose(x, calm() ? 0 : at.current.tilt);
    const part = Math.min(1, Math.abs(x) / reach(body.offsetWidth));
    box.style.setProperty("--p", String(part));
    box.style.setProperty("--know", String(x > 0 ? part : 0));
    box.style.setProperty("--unsure", String(x < 0 ? part : 0));
    box.dataset.lean = part < 1 ? "" : x > 0 ? "know" : "unsure";
  }

  function settle(velocity: number) {
    if (calm()) { paint(0); return; }
    let state = { x: at.current.x, velocity };
    let before: number | null = null;
    const tick = (now: number) => {
      const next = spring(state.x, state.velocity, before === null ? 16 : now - before);
      before = now;
      state = next;
      paint(next.x);
      if (!next.done) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  function answer(known: boolean, velocity = 0) {
    if (!card) return;
    cancelAnimationFrame(frame.current);
    hand.current = null;
    root.current?.classList.remove("is-held");
    const body = bodies.current[index];
    const from = at.current.x;
    if (body && !calm()) {
      const side = known ? 1 : -1;
      const far = side * (Math.min(window.innerWidth, 1200) / 2 + body.offsetWidth * 0.7);
      const thrown = Math.abs(velocity) > 0.35 || from !== 0;
      const tilt = at.current.tilt;
      const to = pose(far, tilt);
      const flight = body.animate(
        [{ transform: pose(from, tilt), opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: to, opacity: 0 }],
        {
          duration: flightMs(Math.abs(far - from), velocity) + (thrown ? 0 : 60),
          // 손으로 던진 카드는 처음부터 빠르고, 단추로 넘긴 카드는 밀려 나가듯 천천히 떠난다.
          easing: thrown ? "cubic-bezier(.2, .55, .5, 1)" : "cubic-bezier(.5, 0, .75, .6)",
          fill: "forwards",
        },
      );
      gone.current.set(index, { flight, to });
    }
    paint(0);
    at.current.tilt = 1;
    setTouched(true);
    setAnswers(before => [...before, known]);
    onAnswer({ slug: card.slug, known });
    if (index === cards.length - 1) finishing.current = window.setTimeout(onFinish, calm() ? 0 : 420);
  }

  function undo() {
    if (index === 0) return;
    window.clearTimeout(finishing.current);
    cancelAnimationFrame(frame.current);
    paint(0);
    const last = gone.current.get(index - 1);
    gone.current.delete(index - 1);
    last?.flight.cancel();
    if (last && !calm()) {
      coming.current = bodies.current[index - 1]?.animate(
        [{ transform: last.to, opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: pose(0, 1), opacity: 1 }],
        { duration: 340, easing: "cubic-bezier(.2, .7, .3, 1)" },
      ) ?? null;
    }
    setAnswers(before => before.slice(0, -1));
    onUndo();
  }

  const flip = (side: 1 | -1 = 1) => {
    setTouched(true);
    setTurns(before => ({ ...before, [index]: (before[index] ?? 0) + side * 180 }));
  };

  // 어디에 초점이 있든 방향키로 넘긴다. 단추 위의 스페이스는 그 단추를 누르는 것이라 건드리지 않는다.
  const keys = useRef<(event: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    keys.current = event => {
      const target = event.target as HTMLElement | null;
      if (!card || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
      if (target?.closest?.("input, select, textarea, [contenteditable='true'], [role='dialog'], dialog")) return;
      if (event.key === "ArrowRight") answer(true);
      else if (event.key === "ArrowLeft") answer(false);
      else if (event.key === " " && !target?.closest?.("button, a, summary")) flip();
      else return;
      event.preventDefault();
    };
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  function down(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    // 돌아오는 중인 카드를 다시 잡으면 그 자리에서 이어진다.
    cancelAnimationFrame(frame.current);
    coming.current?.cancel();
    const box = event.currentTarget.getBoundingClientRect();
    // 아래쪽을 잡고 밀면 종이처럼 반대로 기운다.
    if (at.current.x === 0) at.current.tilt = event.clientY > box.top + box.height * 0.6 ? -1 : 1;
    hand.current = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY, from: at.current.x,
      moving: at.current.x !== 0, samples: [{ x: event.clientX, at: event.timeStamp }],
    };
    setTouched(true);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const now = hand.current;
    if (!now || now.id !== event.pointerId) return;
    const dx = event.clientX - now.startX;
    if (!now.moving) {
      if (Math.abs(dx) < SLOP || Math.abs(dx) < Math.abs(event.clientY - now.startY)) return;
      now.moving = true;
      // 잡아낸 만큼에서 시작해 카드가 갑자기 튀지 않게 한다.
      now.startX = event.clientX;
    }
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
    root.current?.classList.add("is-held");
    now.samples = [...now.samples.slice(-11), { x: event.clientX, at: event.timeStamp }];
    paint(now.from + event.clientX - now.startX);
  }

  function up(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const now = hand.current;
    if (!now || now.id !== event.pointerId) return;
    hand.current = null;
    root.current?.classList.remove("is-held");
    if (!now.moving) {
      if (cancelled) return;
      const box = event.currentTarget.getBoundingClientRect();
      flip(event.clientX < box.left + box.width / 2 ? -1 : 1);
      return;
    }
    const velocity = cancelled ? 0 : velocityOf(now.samples, event.timeStamp);
    const way = cancelled ? 0 : decide(at.current.x, velocity, event.currentTarget.offsetWidth);
    if (way === 0) settle(velocity);
    else answer(way > 0, velocity);
  }

  const meaningUp = (front === "meaning") !== flipped;
  const spoken = !card ? "" : flipped
    ? `${card.term}. ${card.definition}`
    : meaningUp ? `뜻: ${hideName(card.definition, [card.term, card.fullName, card.english])}` : `말: ${card.term}`;

  return (
    <div ref={root} className="fc">
      <div className="fc-top">
        <p><strong>{Math.min(index + 1, cards.length)}</strong> / {cards.length}</p>
        <ol className="fc-pips" aria-hidden="true">
          {cards.map((item, order) => (
            <li key={item.slug} className={order < index ? (answers[order] ? "is-know" : "is-unsure") : order === index ? "is-now" : undefined} />
          ))}
        </ol>
        <button type="button" className="fc-undo" aria-disabled={index === 0} onClick={undo}><Icon name="replay" size={16} />되돌리기</button>
      </div>

      <div className="sr-only" aria-live="polite">{card && <p>{index + 1}번째 카드. {spoken}</p>}</div>

      <div className="fc-stage" aria-hidden="true">
        <div className="fc-pile">
          {cards.map((item, order) => {
            const depth = order - index;
            const top = depth === 0;
            const state = depth < 0 ? ` is-gone ${answers[order] ? "is-know" : "is-unsure"}` : top ? ` is-top${hint && order === 0 && !touched ? " is-hint" : ""}` : depth > 2 ? " is-deep" : "";
            return (
              <div key={item.slug} className={`fc-slot${state}`} style={{ "--d": Math.min(3, Math.max(0, depth)), "--i": Math.min(3, order), zIndex: cards.length - depth } as CSSProperties}>
                <div
                  ref={node => { bodies.current[order] = node; }}
                  className="fc-body"
                  {...(top ? { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: (event: PointerEvent<HTMLDivElement>) => up(event, true) } : {})}
                >
                  <div className="fc-flip" style={{ transform: `rotateY(${turns[order] ?? 0}deg)` }}>
                    <Face item={item} show={front} />
                    <Face item={item} show={front === "meaning" ? "term" : "meaning"} back />
                  </div>
                  <span className="fc-stamp is-know">알아요</span>
                  <span className="fc-stamp is-unsure">헷갈려요</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="fc-actions" role="group" aria-label="이 카드를">
        <button type="button" className="fc-act is-unsure" aria-disabled={!card} onClick={() => answer(false)}><Icon name="repeat" size={20} />헷갈려요</button>
        <button type="button" className="fc-act" aria-disabled={!card} onClick={() => { if (card) flip(); }}>뒤집기</button>
        <button type="button" className="fc-act is-know" aria-disabled={!card} onClick={() => answer(true)}><Icon name="check" size={20} />알아요</button>
      </div>
      <p className="fc-keys">카드를 누르면 뒤집히고, 옆으로 밀면 넘어가요.<span> 자판으로는 스페이스로 뒤집고 왼쪽, 오른쪽 방향키로 넘겨요.</span></p>
    </div>
  );
}

/** 카드의 한 면. 앞면에는 하나만, 뒷면에는 답을 크게 적고 앞면의 글도 작게 다시 적는다. */
function Face({ item, show, back = false }: { item: GlossaryTermSummary; show: Front; back?: boolean }) {
  const names = [item.fullName, item.english].filter((name): name is string => !!name && name !== item.term);
  return (
    <div className={`fc-face${back ? " is-back" : ""}`}>
      <p className="fc-kind"><span>{show === "meaning" ? "뜻" : "말"}</span><span>{levelName(item.level)}</span></p>
      <div className="fc-text">
        {show === "term" ? (
          <>
            <p className="fc-term">{item.term}</p>
            {back && names.length > 0 && <p className="fc-names">{names.join(", ")}</p>}
            {back && <p className="fc-small">{item.definition}</p>}
          </>
        ) : (
          <>
            {back && <p className="fc-small">{item.term}</p>}
            <p className="fc-def">{back ? item.definition : hideName(item.definition, [item.term, item.fullName, item.english])}</p>
          </>
        )}
      </div>
    </div>
  );
}
