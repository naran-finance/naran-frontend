import { Link } from "react-router-dom";
import type { SignupAgreements } from "../api/client";
import { SIGNUP_TRANSFER_SUMMARY } from "../content/legal";
import "../styles/auth.css";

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
  const items: { key: keyof SignupAgreements; label: string; desc?: string; to?: string; toLabel?: string }[] = [
    { key: "terms", label: "이용약관 동의", to: "/terms", toLabel: "이용약관" },
    {
      key: "privacy", label: "개인정보 수집, 이용 동의", to: "/privacy", toLabel: "개인정보 처리방침",
      desc: `${privacySummary.items}, ${privacySummary.purpose}, ${privacySummary.retention}`,
    },
    { key: "overseasTransfer", label: "개인정보 국외 이전 동의", to: "/privacy#outsourcing", toLabel: "국외 이전 내용", desc: SIGNUP_TRANSFER_SUMMARY },
    { key: "ageOver14", label: "만 14세 이상입니다" },
  ];

  return (
    <fieldset className="consent" aria-describedby={allAgreed ? undefined : "consent-hint"}>
      <legend className="sr-only">가입 동의(모두 필수)</legend>
      <label className="consent-all">
        <input
          type="checkbox"
          checked={allAgreed}
          onChange={e => onChange({ terms: e.target.checked, privacy: e.target.checked, overseasTransfer: e.target.checked, ageOver14: e.target.checked })}
        />
        <span>필수 항목에 모두 동의</span>
      </label>
      <ul>
        {items.map(item => (
          <li key={item.key}>
            <label>
              <input
                type="checkbox"
                checked={value[item.key]}
                onChange={e => onChange({ ...value, [item.key]: e.target.checked })}
                aria-describedby={item.desc && `consent-${item.key}`}
                required
              />
              <span>{item.label}</span>
            </label>
            {item.to && <Link to={item.to} target="_blank" rel="noopener" aria-label={`${item.toLabel} 보기(새 창)`}>보기</Link>}
            {item.desc && <p id={`consent-${item.key}`}>{item.desc}</p>}
          </li>
        ))}
      </ul>
      {!allAgreed && <p id="consent-hint" className="consent-hint">네 가지 모두 필수예요. 동의하면 가입할 수 있어요.</p>}
    </fieldset>
  );
}
