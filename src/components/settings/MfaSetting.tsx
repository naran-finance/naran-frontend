import { useState, type FormEvent } from "react";
import { securityApi, type MfaEnrollment, type SecurityStatus } from "../../api/security";
import { useAction } from "../../hooks/useAction";
import Notice from "../ui/Notice";
import QrCode from "../ui/QrCode";
import RecoveryCodes from "./RecoveryCodes";
import SettingRow from "./SettingRow";

type Step =
  | { kind: "enroll"; enrollment: MfaEnrollment }
  | { kind: "codes"; codes: string[]; first: boolean }
  | { kind: "renew" }
  | { kind: "disable" };

/** 2단계 인증. 비밀번호가 새어 나가도 휴대폰 없이는 로그인할 수 없게 한다. */
export default function MfaSetting({ status, onChanged }: { status: SecurityStatus; onChanged: () => void }) {
  const [step, setStep] = useState<Step | null>(null);
  const [code, setCode] = useState("");
  const { busy, error, setError, run } = useAction();
  if (!status.mfaAvailable && !status.mfaEnabled) return null;

  const close = () => {
    setStep(null);
    setCode("");
    setError(null);
  };
  const open = (kind: "renew" | "disable") => {
    setError(null);
    setStep({ kind });
  };
  const begin = () => run(async () => setStep({ kind: "enroll", enrollment: await securityApi.enrollMfa() }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      if (step?.kind === "enroll") setStep({ kind: "codes", codes: await securityApi.confirmMfa(code), first: true });
      else if (step?.kind === "renew") setStep({ kind: "codes", codes: await securityApi.renewRecoveryCodes(code), first: false });
      else {
        await securityApi.disableMfa(code);
        setStep(null);
      }
      setCode("");
      onChanged();
    });
  };

  const note = status.mfaEnabled
    ? `로그인할 때 인증 앱의 코드를 함께 확인해요. 남은 복구 코드는 ${status.recoveryCodesLeft}개예요.`
    : status.mfaRequired ? "운영 화면에 들어가려면 꼭 켜야 해요." : `켜 두면 다른 사람이 ${status.hasPassword ? "비밀번호를" : "간편 로그인 계정을"} 알아내도 휴대폰 없이는 로그인할 수 없어요.`;

  return (
    <SettingRow
      title="2단계 인증"
      value={status.mfaEnabled ? "켜짐" : "꺼짐"}
      note={note}
      action={!step && (status.mfaEnabled ? (
        <div className="set-actions">
          <button type="button" className="btn btn-secondary btn-small" onClick={() => open("renew")}>복구 코드 새로 만들기</button>
          {!status.mfaRequired && <button type="button" className="btn btn-secondary btn-small" onClick={() => open("disable")}>끄기</button>}
        </div>
      ) : (
        <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => void begin()}>{busy ? "준비하는 중…" : "켜기"}</button>
      ))}
    >
      {step?.kind === "codes" && <RecoveryCodes codes={step.codes} first={step.first} onDone={close} />}
      {step && step.kind !== "codes" && (
        <form className="set-form" onSubmit={submit} aria-busy={busy}>
          {step.kind === "enroll" ? (
            <>
              <ol className="mfa-guide">
                <li>휴대폰에 인증 앱을 준비해 주세요. Google OTP나 Microsoft Authenticator처럼 여섯 자리 코드를 만드는 앱이면 돼요.</li>
                <li>
                  앱에서 계정을 더하고 이 그림을 찍어 주세요.
                  <QrCode text={step.enrollment.uri} label="인증 앱에 등록할 QR 코드" />
                  <span className="set-hint">찍을 수 없다면 이 값을 앱에 직접 넣어 주세요.</span>
                  <code className="mfa-secret">{step.enrollment.secret.match(/.{1,4}/g)?.join(" ")}</code>
                </li>
                <li>앱에 보이는 여섯 자리를 넣으면 켜져요.</li>
              </ol>
            </>
          ) : step.kind === "renew" ? <p>새로 만들면 전에 받은 복구 코드는 쓸 수 없어요. 인증 앱의 코드나 남은 복구 코드로 확인할게요.</p>
            : <p>끄면 {status.hasPassword ? "비밀번호" : "간편 로그인"}만으로 들어올 수 있게 돼요. 인증 앱의 코드나 복구 코드로 확인할게요.</p>}
          <label>
            <span className="field-label">{step.kind === "enroll" ? "여섯 자리 코드" : "여섯 자리 코드 또는 복구 코드"}</span>
            <input className="field-input" inputMode={step.kind === "enroll" ? "numeric" : undefined} autoComplete="one-time-code" maxLength={32} value={code} onChange={event => setCode(event.target.value)} required />
          </label>
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="set-actions">
            <button type="submit" className={step.kind === "disable" ? "btn btn-danger btn-small" : "btn btn-primary btn-small"} disabled={busy || !code.trim()}>
              {busy ? "확인하는 중…" : { enroll: "켜기", renew: "새로 만들기", disable: "끄기" }[step.kind]}
            </button>
            <button type="button" className="btn btn-secondary btn-small" onClick={close}>취소</button>
          </div>
        </form>
      )}
      {!step && error && <Notice tone="danger">{error}</Notice>}
    </SettingRow>
  );
}
