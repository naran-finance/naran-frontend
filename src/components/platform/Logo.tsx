/**
 * 나란 로고. 키가 다른 막대 두 개와 점 하나: 나란히 놓고 차이를 재 본다.
 * 색은 테마 토큰(--logo-ink, --brand)을 따른다. 그라데이션, 외곽선 없음.
 */
export function LogoSymbol({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="logo-symbol">
      <rect x="4" y="3" width="6" height="18" rx="3" fill="var(--logo-ink)" />
      <rect x="14" y="9" width="6" height="12" rx="3" fill="var(--brand-fill)" />
      <circle cx="17" cy="5" r="2" fill="var(--brand-fill)" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="logo">
      <LogoSymbol size={26} />
      <span className="logo-word">나란</span>
    </span>
  );
}
