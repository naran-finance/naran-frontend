import { useState } from "react";
import { api } from "../../api/client";
import type { NarrativeSignal } from "../../api/types";
import StyleResult from "../models/StyleResult";
import { useAsk } from "../models/useAsk";
import Notice from "../ui/Notice";
import { gapMessage } from "./gap";
import { plain } from "./plain";

const MIN_LENGTH = 12;

/** 글에서 읽은 성향을 설문 결과와 비교한다. 진단할 때 글을 함께 냈으면 그 기록을, 건너뛰었으면 지금 적어 볼 칸을 보여 준다. */
export default function WritingCheck({ signal, grade }: { signal: NarrativeSignal | null; grade: number }) {
  if (!signal) return <TryNow grade={grade} />;
  const gap = gapMessage({ mismatch: signal.mismatch, read: signal.grade ?? grade, asked: grade });
  return (
    <section className="section dg-text" aria-labelledby="dg-written">
      <div className="section-head"><h2 id="dg-written">함께 적은 글과 비교하면</h2></div>
      {signal.status === "INSUFFICIENT" ? (
        <p>손실을 얼마나 견딜 수 있는지나 돈이 언제 필요한지가 글에 충분히 드러나지 않아서, 모델이 성향을 짐작하지 않았어요. 진단 결과에는 영향이 없어요.</p>
      ) : (
        <>
          <p>글은 <strong>{signal.profileLabel}</strong>에 가까웠어요. {!signal.mismatch && gap}</p>
          {signal.tags.length > 0 && <p>글에서 읽은 관심사: {signal.tags.map(tag => plain(tag.label)).join(", ")}</p>}
          <p className="dg-aside">모델이 확신하는 정도는 {Math.round(signal.confidence * 100)}%예요. 성향 등급은 설문 답으로만 정해요.</p>
          {signal.mismatch && <Notice tone="warn">{gap}</Notice>}
        </>
      )}
    </section>
  );
}

function TryNow({ grade }: { grade: number }) {
  const [text, setText] = useState("");
  const { busy, result, error, send } = useAsk(value => api.checkStyle(value, grade));
  return (
    <details className="fold dg-try">
      <summary>글로 적어서 설문 결과와 비교하기</summary>
      <div>
        <p id="dg-try-help">이 진단에는 함께 적은 글이 없어요. 지금 적으면 설문 결과와 다른 점이 있는지 알려 드려요. 적은 글과 결과는 저장하지 않고, 진단에서 받은 등급도 바뀌지 않아요.</p>
        <form onSubmit={event => { event.preventDefault(); void send(text); }}>
          <label className="field-label" htmlFor="dg-try">투자에 대한 생각</label>
          <textarea
            id="dg-try"
            className="field-input"
            value={text}
            onChange={event => setText(event.target.value)}
            maxLength={1000}
            aria-describedby="dg-try-help"
            placeholder="손실을 어느 정도 견딜 수 있는지, 돈이 언제 필요한지 적어 보세요."
            required
          />
          <button type="submit" className="btn btn-secondary" disabled={busy || text.trim().length < MIN_LENGTH}>{busy ? "읽는 중" : "설문 결과와 비교하기"}</button>
        </form>
        <div role="status">
          {error && <p className="error-text">{error}</p>}
          {result && <StyleResult result={result} />}
        </div>
      </div>
    </details>
  );
}
