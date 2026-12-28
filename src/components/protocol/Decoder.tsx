import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { protocolApi, type DecodedMessage } from "../../api/protocol";
import Notice from "../ui/Notice";
import FixFields from "./FixFields";

const MAX = 4000;

/** 붙여 넣은 전문 한 줄을 풀이한다. 숫자를 하나 고쳐 보면 체크섬이 왜 있는지 알 수 있다. */
export default function Decoder({ text, onText, example }: { text: string; onText: (text: string) => void; example: string | null }) {
  const [decoded, setDecoded] = useState<DecodedMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return setError("풀어 볼 전문을 넣어 주세요.");
    setBusy(true);
    setError("");
    try {
      setDecoded(await protocolApi.decode(text));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "풀어 보지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} className="pt-decode" aria-busy={busy}>
        <label htmlFor="pt-text" className="field-label">FIX 전문 한 줄</label>
        <textarea id="pt-text" className="field-input" rows={4} maxLength={MAX} spellCheck={false} value={text} onChange={event => onText(event.target.value)}
          aria-describedby="pt-text-help" placeholder="8=FIX.4.4|9=…|35=D|…" />
        <p id="pt-text-help">구분자는 |, ^A, &lt;SOH&gt; 가운데 무엇이든 돼요. 넣은 글은 풀이하는 데만 쓰고 저장하지 않아요. 실제 계좌 번호는 넣지 마세요.</p>
        <div className="pt-actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>풀어 보기</button>
          {example && <button className="btn btn-secondary" type="button" onClick={() => onText(example)}>위에서 보낸 주문 넣기</button>}
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
      </form>
      {decoded && (
        <div className="pt-decoded">
          <div role="status">
            {decoded.title && <h3>{decoded.title}</h3>}
            {decoded.summary && <p>{decoded.summary}</p>}
            {decoded.problems.length === 0 && <p>길이와 체크섬이 모두 맞아요.</p>}
          </div>
          {decoded.problems.length > 0 && <Notice tone="warn"><ul className="pt-problems">{decoded.problems.map(problem => <li key={problem}>{problem}</li>)}</ul></Notice>}
          {decoded.fields.length > 0 && <FixFields fields={decoded.fields} caption="풀어 본 전문의 필드" />}
        </div>
      )}
    </>
  );
}
