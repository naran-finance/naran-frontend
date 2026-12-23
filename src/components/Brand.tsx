import { Link } from "react-router-dom";

/** 나란 심볼: 키가 다른 막대 두 개와 점 하나. 나란히 놓고 차이를 재 본다는 뜻이다. */
export default function Brand() {
  return (
    <Link to="/" className="brand" aria-label="나란 홈">
      <svg className="brand-symbol" width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="3" width="6" height="18" rx="3" fill="var(--text)" />
        <rect x="14" y="9" width="6" height="12" rx="3" fill="var(--accent)" />
        <circle cx="17" cy="5" r="2" fill="var(--accent)" />
      </svg>
      <span className="brand-name">나란</span>
    </Link>
  );
}
