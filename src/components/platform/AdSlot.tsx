/**
 * 광고 자리. 지금은 광고가 없어서 아무것도 그리지 않고, 개발 화면에만 자리를 글로 적어 둔다.
 * 켜기 전에 확인할 일은 omf-docs/product/naran-info-platform-and-ad-bm.md의 ADS 게이트에 있다.
 * 표와 차트 사이에는 두지 않고, 광고가 상품 순서나 계산에 끼어들지 않게 한다.
 */
export const ADS_ENABLED = false;

export default function AdSlot({ id }: { id: string }) {
  if (import.meta.env.DEV) return <p className="ef-ad" data-ad-slot={id}>광고 자리({id}). 개발 화면에만 보여요.</p>;
  if (!ADS_ENABLED) return null;
  // 게이트를 통과하면 광고 코드를 여기에 넣는다.
  return null;
}
