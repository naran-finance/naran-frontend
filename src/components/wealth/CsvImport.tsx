import { useState } from "react";
import type { WealthHoldingInput } from "../../api/client";
import Notice from "../ui/Notice";
import { ASSET_CLASSES, parseHoldings } from "./holdings";

/** 여러 자산을 한꺼번에 표로 옮긴다. 저장은 하지 않는다. */
export default function CsvImport({ replaces, onImport }: { replaces: boolean; onImport: (rows: WealthHoldingInput[]) => void }) {
  const [text, setText] = useState("");
  const [outcome, setOutcome] = useState<ReturnType<typeof parseHoldings> | null>(null);

  const apply = () => {
    const next = parseHoldings(text);
    setOutcome(next);
    if (next.rows.length > 0) onImport(next.rows);
  };

  return (
    <details className="fold we-paste">
      <summary>여러 개를 한 번에 붙여넣기(CSV)</summary>
      <p>
        한 줄에 자산 하나씩, 코드, 이름, 자산군, 평가금액, 연 보수(%) 순서로 쉼표를 넣어 적어요. 엑셀에서 칸을 복사해 그대로 붙여도 돼요.
        자산군은 {ASSET_CLASSES.map(item => item.label).join(", ")} 가운데 하나로 적어 주세요.
      </p>
      <div>
        <label className="field-label" htmlFor="we-paste-text">붙여넣을 내용</label>
        <textarea
          id="we-paste-text"
          className="field-input"
          rows={4}
          value={text}
          placeholder="069500, KODEX 200, 국내주식, 15000000, 0.15"
          onChange={event => { setText(event.target.value); setOutcome(null); }}
        />
      </div>
      <div className="we-paste-actions">
        <button type="button" className="btn btn-secondary btn-small" disabled={!text.trim()} onClick={apply}>표에 넣기</button>
        {replaces && <span>지금 표에 있는 줄은 지우고 새로 넣어요.</span>}
      </div>
      {outcome && (outcome.rows.length === 0
        ? <Notice tone="danger">표에 넣을 줄을 찾지 못했어요. 한 줄에 코드, 이름, 자산군, 평가금액이 모두 있는지 확인해 주세요.</Notice>
        : (
          <Notice tone={outcome.skipped + outcome.guessed > 0 ? "warn" : "good"}>
            {outcome.rows.length}개를 표에 넣었어요. 저장은 아직 하지 않았어요.
            {outcome.skipped > 0 && ` 읽지 못한 ${outcome.skipped}줄은 뺐어요.`}
            {outcome.guessed > 0 && ` 자산군을 알 수 없는 ${outcome.guessed}줄은 국내주식으로 넣었으니 확인해 주세요.`}
          </Notice>
        ))}
    </details>
  );
}
