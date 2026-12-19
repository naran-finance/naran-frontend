/**
 * 광고 자리.
 * - 개발 모드에서만 회색 자리표시자를 보여 준다.
 * - 프로덕션 빌드에서는 ADS 게이트(사이트 심사, 개인정보, 쿠키 고지, 광고 카테고리 정책, 법률 검토)를
 *   통과해 코드를 켜기 전까지 아무것도 렌더하지 않는다. docs/17 참고.
 * - 데이터 표, 비교표, 차트 안이나 그 사이에는 두지 않는다. 상품 정렬, 노출 순서에 광고가 개입하지 않는다.
 */
export const ADS_ENABLED = false;

export default function AdSlot({ id, variant = "banner" }: { id: string; variant?: "banner" | "rail" }) {
  if (import.meta.env.DEV) {
    return (
      <aside className={`ad-slot ${variant}`} data-ad-slot={id} aria-label="광고 자리 (개발 표시)">
        <span>광고</span>
        <small>{id}, 개발 모드 자리표시</small>
      </aside>
    );
  }
  if (!ADS_ENABLED) return null;
  return null;
}
