import { Link } from "react-router-dom";
import type { SignupAgreements } from "../api/client";
import { SIGNUP_TRANSFER_SUMMARY } from "../content/legal";
import "../styles/login-refinement.css";
import "../styles/oauth-auth.css";

export const NO_CONSENT: SignupAgreements = { terms: false, privacy: false, overseasTransfer: false, ageOver14: false };

export function isAllAgreed(value: SignupAgreements): boolean {
  return value.terms && value.privacy && value.overseasTransfer && value.ageOver14;
}

/** 가입 필수 동의 4항목. 이메일 가입과 간편 로그인 첫 가입이 함께 쓴다. */
export default function SignupConsentFields({ value, onChange, privacySummary }: {
  value: SignupAgreements;
  onChange: (next: SignupAgreements) => void;
  privacySummary: { items: string; purpose: string; retention: string };
}) {
  const allAgreed = isAllAgreed(value);
  const agreedCount = [value.terms, value.privacy, value.overseasTransfer, value.ageOver14].filter(Boolean).length;
  const toggle = (key: keyof SignupAgreements, checked: boolean) => onChange({ ...value, [key]: checked });
  const toggleAll = (checked: boolean) =>
    onChange({ terms: checked, privacy: checked, overseasTransfer: checked, ageOver14: checked });

  return (
    <fieldset className="signup-consent oauth-consent-group" aria-describedby={allAgreed ? undefined : "consent-hint"}>
      <legend className="sr-only">가입 동의(모두 필수)</legend>
      <label className={`consent-all${allAgreed ? " is-agreed" : ""}`}>
        <span className="consent-all-check">
          <input type="checkbox" checked={allAgreed} onChange={(e) => toggleAll(e.target.checked)} />
          <span>필수 항목에 모두 동의</span>
        </span>
        <span className="consent-count" aria-hidden="true">{agreedCount}/4</span>
      </label>
      <ul className="consent-list">
        <li>
          <label>
            <input type="checkbox" checked={value.terms} onChange={(e) => toggle("terms", e.target.checked)} required />
            <span><em>필수</em>이용약관 동의</span>
          </label>
          <Link to="/terms" target="_blank" rel="noopener" aria-label="이용약관 보기(새 창)">보기</Link>
        </li>
        <li>
          <label>
            <input type="checkbox" checked={value.privacy} onChange={(e) => toggle("privacy", e.target.checked)} aria-describedby="consent-privacy-desc" required />
            <span><em>필수</em>개인정보 수집, 이용 동의</span>
          </label>
          <Link to="/privacy" target="_blank" rel="noopener" aria-label="개인정보 처리방침 보기(새 창)">보기</Link>
          <p id="consent-privacy-desc" className="consent-desc">
            {privacySummary.items}, {privacySummary.purpose}, {privacySummary.retention}
          </p>
        </li>
        <li>
          <label>
            <input type="checkbox" checked={value.overseasTransfer} onChange={(e) => toggle("overseasTransfer", e.target.checked)} aria-describedby="consent-transfer-desc" required />
            <span><em>필수</em>개인정보 국외 이전 동의</span>
          </label>
          <Link to="/privacy#outsourcing" target="_blank" rel="noopener" aria-label="국외 이전 내용 보기(새 창)">보기</Link>
          <p id="consent-transfer-desc" className="consent-desc">{SIGNUP_TRANSFER_SUMMARY}</p>
        </li>
        <li>
          <label>
            <input type="checkbox" checked={value.ageOver14} onChange={(e) => toggle("ageOver14", e.target.checked)} required />
            <span><em>필수</em>만 14세 이상입니다</span>
          </label>
        </li>
      </ul>
      {!allAgreed && <p id="consent-hint" className="consent-hint">필수 항목에 모두 동의하면 가입할 수 있어요.</p>}
    </fieldset>
  );
}
