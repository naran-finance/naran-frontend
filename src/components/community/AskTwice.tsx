import { useState } from "react";
import { useAction } from "../../hooks/useAction";

/** 되돌릴 수 없는 일을 하기 전에 그 자리에서 한 번 더 묻는 단추. */
export default function AskTwice({ label, question, onConfirm }: { label: string; question: string; onConfirm: () => Promise<unknown> }) {
  // 아직 묻지 않았으면 null. 취소하고 돌아오면 원래 단추에 초점을 되돌린다.
  const [asking, setAsking] = useState<boolean | null>(null);
  const { busy, error, run } = useAction();

  if (!asking) return <button type="button" className="cm-quiet" autoFocus={asking === false} onClick={() => setAsking(true)}>{label}</button>;
  return (
    <div className="cm-ask" role="group" aria-label={question}>
      <span role="alert">{error ?? question}</span>
      <button type="button" className="btn btn-danger btn-small" disabled={busy} onClick={() => void run(onConfirm)}>{label}</button>
      {/* 두 번 눌러도 지워지지 않도록 처음 단추가 있던 오른쪽 끝에는 취소를 둔다. */}
      <button type="button" className="btn btn-secondary btn-small" autoFocus disabled={busy} onClick={() => setAsking(false)}>취소</button>
    </div>
  );
}
