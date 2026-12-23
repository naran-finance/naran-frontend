import { useState, type FormEvent } from "react";
import { safetyApi, type ContentType, type ReportReason } from "../../api/communitySafety";
import { useAction } from "../../hooks/useAction";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "AD", label: "광고, 리딩방, 투자 권유" },
  { value: "ABUSE", label: "욕설, 괴롭힘, 차별" },
  { value: "PRIVACY", label: "개인정보 노출" },
  { value: "FALSE_INFO", label: "거짓 정보, 수익 보장" },
  { value: "ILLEGAL", label: "불법이거나 음란한 내용" },
  { value: "OTHER", label: "그 밖의 이유" },
];

/** 신고하는 이유를 고르는 칸. 이유를 골라야 보낼 수 있어서 잘못 누른 신고가 가지 않는다. */
export default function ReportForm({ type, id, onReported, onCancel }: {
  type: ContentType;
  id: string;
  onReported: (blocked: boolean) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState<ReportReason | "">("");
  const [detail, setDetail] = useState("");
  const [block, setBlock] = useState(false);
  const { busy, error, setError, run } = useAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!reason) {
      setError("신고하는 이유를 골라 주세요.");
      return;
    }
    void run(async () => {
      await safetyApi.report(type, id, reason, detail.trim(), block);
      onReported(block);
    });
  }

  return (
    <form className="panel cm-form cm-report" aria-label="신고하기" onSubmit={submit}>
      <label>
        <span className="field-label">신고하는 이유</span>
        <select className="field-input" autoFocus value={reason} onChange={event => { setReason(event.target.value as ReportReason); setError(null); }}>
          <option value="" disabled>골라 주세요</option>
          {REASONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
      <label>
        <span className="field-label">자세한 내용</span>
        <textarea className="field-input" rows={3} value={detail} maxLength={500} placeholder="무엇이 문제인지 적어 주시면 더 빨리 확인할 수 있어요. 비워 두어도 돼요." onChange={event => setDetail(event.target.value)} />
      </label>
      <label className="check"><input type="checkbox" checked={block} onChange={event => setBlock(event.target.checked)} />쓴 사람도 차단하기</label>
      <p className="cm-hint">신고하면 확인이 끝날 때까지 나에게 보이지 않아요. 누가 신고했는지는 알리지 않아요.</p>
      <div className="btn-row">
        <button type="submit" className="btn btn-danger" disabled={busy}>{busy ? "보내는 중" : "신고하기"}</button>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={onCancel}>취소</button>
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
    </form>
  );
}
