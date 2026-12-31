import { useRef, useState } from "react";
import type { PartyBook, ProtocolRun, ProtocolStep } from "../../api/protocol";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import FixFields from "./FixFields";
import { FATE, PARTY, clock, firstLook, gapLine, route } from "./model";

/** 오간 전문을 차례로 보여 주고, 고른 단계에서 두 장부가 무엇을 아는지 견준다. */
export default function RunView({ run, onDecode }: { run: ProtocolRun; onDecode: (raw: string) => void }) {
  const [at, setAt] = useState(() => firstLook(run.steps));
  const list = useRef<HTMLOListElement>(null);
  const step = run.steps[at];
  const { result } = run;

  /** 단추로 넘기면 목록 안에서 그 줄이 보이게 민다. 그때 화면까지 밀려 누르던 단추가 달아나면 그만큼 되돌린다(좁은 화면에서는 상세가 목록 아래에 놓인다). */
  const move = (next: number, pressed: HTMLElement) => {
    const before = pressed.getBoundingClientRect().top;
    setAt(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
    window.scrollBy(0, pressed.getBoundingClientRect().top - before);
  };

  return (
    <>
      <Notice tone={result.matched ? "good" : "warn"}>
        <strong>{result.matched ? "끝났을 때 두 장부가 같아요." : "끝났을 때 두 장부가 달라요."}</strong>{" "}
        전문 {result.messages}건이 나갔고
        {result.lost + result.broken > 0 ? ` 그 가운데 ${result.lost + result.broken}건이 사라지거나 깨졌어요.` : " 모두 도착했어요."}
        {result.resent > 0 && ` 업무 전문 ${result.resent}건을 다시 보냈어요.`}
      </Notice>
      <p className="pt-lesson">{result.lesson}</p>

      <div className="pt-run">
        <div className="pt-flow">
          <div className="pt-lanes" aria-hidden="true"><span>{PARTY.BROKER}</span><span>{PARTY.VENUE}</span></div>
          <ol ref={list} aria-label="오간 전문">
            {run.steps.map((item, index) => <Row key={item.no} step={item} on={index === at} onPick={() => setAt(index)} />)}
          </ol>
        </div>

        <section className="pt-detail" aria-label="고른 단계">
          <div className="pt-move">
            <button type="button" className="btn btn-secondary btn-small" disabled={at === 0} onClick={event => move(at - 1, event.currentTarget)}>이전 단계</button>
            <span aria-live="polite">{at + 1} / {run.steps.length}</span>
            <button type="button" className="btn btn-secondary btn-small" disabled={at === run.steps.length - 1} onClick={event => move(at + 1, event.currentTarget)}>다음 단계</button>
          </div>
          <h3>{step.title}</h3>
          <p className="pt-where">{route(step)} · {clock(step.atMillis)}{step.seq !== null && ` · 순번 ${step.seq}`}</p>
          <p>{step.summary}</p>
          {step.notes.length > 0 && (
            <div className="pt-notes">
              <h4>받은 쪽의 판단</h4>
              <ul>{step.notes.map(note => <li key={note}>{note}</li>)}</ul>
            </div>
          )}

          <h4>이 단계가 끝난 뒤의 장부</h4>
          <dl className="pt-books">
            <Book name={PARTY.BROKER} book={step.broker} />
            <Book name={PARTY.VENUE} book={step.venue} />
          </dl>
          {gapLine(step) && <p className="pt-gap">{gapLine(step)}</p>}

          {step.raw && (
            <>
              <div className="pt-raw-head">
                <h4>전문</h4>
                <button type="button" className="btn btn-secondary btn-small" onClick={() => onDecode(step.raw ?? "")}>풀이 칸에 넣어 고쳐 보기</button>
              </div>
              <pre className="pt-raw" tabIndex={0} aria-label="전문 원본">{step.raw}</pre>
              <FixFields fields={step.fields} caption={`${step.title} 전문의 필드`} />
            </>
          )}
        </section>
      </div>
    </>
  );
}

function Row({ step, on, onPick }: { step: ProtocolStep; on: boolean; onPick: () => void }) {
  const fate = FATE[step.fate];
  const kind = step.fate === "EVENT" ? "is-event" : step.from === "BROKER" ? "is-out" : "is-in";
  return (
    <li className={`${kind}${fate ? " is-trouble" : ""}`}>
      <button type="button" aria-current={on ? "step" : undefined} onClick={onPick}>
        <span className="pt-time">{clock(step.atMillis)}</span>
        <span className="pt-what">
          <span className="sr-only">{route(step)} </span>
          <strong>{step.title}</strong>
          {step.seq !== null && <em>순번 {step.seq}</em>}
          {step.resent && <Tag>다시 보냄</Tag>}
          {fate && <Tag tone={fate.tone}>{fate.label}</Tag>}
          <small>{step.summary}</small>
        </span>
        <span className="pt-arrow" aria-hidden="true" />
      </button>
    </li>
  );
}

function Book({ name, book }: { name: string; book: PartyBook }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>
        <strong>{book.filled}주</strong>
        <span>{book.filled > 0 ? `평균 ${Number(book.averagePrice).toLocaleString("ko-KR")}원` : "체결 없음"}</span>
        <span>다음에 받을 순번 {book.nextIncoming}</span>
      </dd>
    </div>
  );
}
