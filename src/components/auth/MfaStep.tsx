import { useState } from "react";
import { ApiError } from "../../api/client";
import type { MfaTicket } from "../../api/types";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import Notice from "../ui/Notice";

/** 로그인의 두 번째 단계. 비밀번호와 간편 로그인이 함께 쓴다. */
export default function MfaStep({ ticket, onDone, onRestart }: {
  ticket: MfaTicket;
  onDone: () => void;
  /** 티켓이 끝나 처음부터 다시 해야 할 때. 알릴 말이 있으면 함께 준다. */
  onRestart: (message: string | null) => void;
}) {
  const { completeMfa } = useAuth();
  const [recovery, setRecovery] = useState(false);
  const [code, setCode] = useState("");
  const { busy, error, setError, run } = useAction();

  const submit = (value: string) => run(async () => {
    try {
      await completeMfa(ticket.ticket, value);
      onDone();
    } catch (e) {
      if (e instanceof ApiError && e.code === "MFA_TICKET_INVALID") return onRestart(e.message);
      setCode("");
      if (e instanceof ApiError && e.code === "MFA_CODE_INVALID" && recovery) throw new Error("복구 코드가 맞지 않아요. 이미 쓴 코드는 다시 쓸 수 없어요.");
      throw e;
    }
  });

  return (
    <form className="mfa-step" aria-busy={busy} onSubmit={event => { event.preventDefault(); void submit(code); }}>
      <p>{recovery ? "2단계 인증을 켤 때 적어 둔 코드 가운데 하나를 넣어 주세요. 한 번 쓴 코드는 다시 쓸 수 없어요." : "휴대폰의 인증 앱에 지금 보이는 코드를 넣으면 로그인돼요."}</p>
      <label>
        <span className="field-label">{recovery ? "복구 코드" : "인증 앱의 여섯 자리 코드"}</span>
        {recovery
          ? <input key="recovery" className="field-input" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={32} placeholder="abcde-23456" value={code} onChange={event => setCode(event.target.value)} autoFocus />
          : (
            <input
              key="app"
              className="field-input mfa-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              value={code}
              onChange={event => {
                setCode(event.target.value);
                // 여섯 자리를 다 넣으면 바로 확인한다.
                const digits = event.target.value.replace(/\D/g, "");
                if (digits.length === 6 && code.replace(/\D/g, "").length < 6) void submit(digits);
              }}
              autoFocus
            />
          )}
      </label>
      {error && <Notice tone="danger">{error}</Notice>}
      <button type="submit" className="btn btn-primary btn-block" disabled={busy || !code.trim()}>{busy ? "확인하는 중…" : "확인"}</button>
      <div className="mfa-other">
        <button type="button" onClick={() => { setRecovery(!recovery); setCode(""); setError(null); }}>{recovery ? "인증 앱 코드로 하기" : "휴대폰이 없다면 복구 코드로 하기"}</button>
        <button type="button" onClick={() => onRestart(null)}>처음으로</button>
      </div>
    </form>
  );
}
