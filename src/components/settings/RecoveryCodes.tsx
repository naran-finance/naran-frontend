import { useState } from "react";
import Notice from "../ui/Notice";

/** 복구 코드. 서버에는 해시만 남으므로 이 화면을 떠나면 다시 볼 수 없다. 적어 두었다고 표시해야 닫을 수 있다. */
export default function RecoveryCodes({ codes, first, onDone }: { codes: string[]; first: boolean; onDone: () => void }) {
  const [kept, setKept] = useState(false);
  const [copied, setCopied] = useState<boolean | null>(null);
  const text = `나란 복구 코드\n${codes.join("\n")}\n\n하나씩 한 번만 쓸 수 있어요.`;

  const copy = () => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false));

  return (
    <div className="set-form">
      <Notice tone="good">{first ? "2단계 인증을 켰어요. 다른 기기는 로그아웃했어요." : "복구 코드를 새로 만들었어요. 예전 코드는 이제 쓸 수 없어요."}</Notice>
      <p>휴대폰을 잃어버렸을 때 쓰는 코드예요. 하나씩 한 번만 쓸 수 있고, 이 화면을 닫으면 다시 볼 수 없어요. 휴대폰이 아닌 곳에 적어 두세요.</p>
      <ul className="mfa-codes">{codes.map(code => <li key={code}><code>{code}</code></li>)}</ul>
      <div className="set-actions">
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void copy()}>모두 복사</button>
        <a className="btn btn-secondary btn-small" href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`} download="naran-recovery-codes.txt">파일로 저장</a>
      </div>
      {copied !== null && <p className="set-hint" role="status">{copied ? "복사했어요. 안전한 곳에 붙여 넣어 주세요." : "복사하지 못했어요. 직접 적거나 파일로 저장해 주세요."}</p>}
      <label className="set-check">
        <input type="checkbox" checked={kept} onChange={event => setKept(event.target.checked)} />
        복구 코드를 안전한 곳에 적어 두었어요.
      </label>
      <div className="set-actions">
        <button type="button" className="btn btn-primary btn-small" disabled={!kept} onClick={onDone}>마치기</button>
      </div>
    </div>
  );
}
