import { Link } from "react-router-dom";
import type { SignupAgreements } from "../api/client";
import { FEATURES } from "../content/features";
import { SIGNUP_TRANSFER_SUMMARY } from "../content/legal";
import "../styles/auth.css";

export const NO_CONSENT: SignupAgreements = { terms: false, privacy: false, overseasTransfer: false, ageOver14: false };

/** 국외 이전은 선택이라 보지 않는다. */
export function isAllAgreed(value: SignupAgreements): boolean {
  return value.terms && value.privacy && value.ageOver14;
}

/** 가입 동의. 필수 셋과, AI 설명을 켠 배포에서만 묻는 선택 하나. 이메일 가입과 간편 로그인 첫 가입이 함께 쓴다. */
export default function SignupConsentFields({ value, onChange, privacySummary }: {
  value: SignupAgreements;
  onChange: (next: SignupAgreements) => void;
  privacySummary: { items: string; purpose: string; retention: string };
}) {
  const allAgreed = isAllAgreed(value);
  const items: { key: keyof SignupAgreements; label: string; desc?: string; to?: string; toLabel?: string; optional?: boolean }[] = [
    { key: "terms", label: "이용약관 동의", to: "/terms", toLabel: "이용약관" },
    {
      key: "privacy", label: "개인정보 수집, 이용 동의", to: "/privacy", toLabel: "개인정보 처리방침",
      desc: `${privacySummary.items}, ${privacySummary.purpose}, ${privacySummary.retention}`,
    },
    { key: "ageOver14", label: "만 14세 이상입니다" },
  ];
  if (FEATURES.aiTransfer) {
    items.push({
      key: "overseasTransfer", label: "(선택) 개인정보 국외 이전 동의", to: "/privacy#outsourcing", toLabel: "국외 이전 내용",
      desc: SIGNUP_TRANSFER_SUMMARY, optional: true,
    });
  }

  return (
    <fieldset className="consent" aria-describedby={allAgreed ? undefined : "consent-hint"}>
      <legend className="sr-only">가입 동의</legend>
      <label className="consent-all">
        <input
          type="checkbox"
          checked={allAgreed}
          onChange={e => onChange({ ...value, terms: e.target.checked, privacy: e.target.checked, ageOver14: e.target.checked })}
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
                required={!item.optional}
              />
              <span>{item.label}</span>
            </label>
            {item.to && <Link to={item.to} target="_blank" rel="noopener" aria-label={`${item.toLabel} 보기(새 창)`}>보기</Link>}
            {item.desc && <p id={`consent-${item.key}`}>{item.desc}</p>}
          </li>
        ))}
      </ul>
      {!allAgreed && <p id="consent-hint" className="consent-hint">{FEATURES.aiTransfer ? "(선택) 표시가 없는 세 가지는 필수예요." : "세 가지 모두 필수예요."} 동의하면 가입할 수 있어요.</p>}
    </fieldset>
  );
}
