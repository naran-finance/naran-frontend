import Icon, { type IconName } from "../Icon";
import type { CatTone } from "./tone";

/** 분류 색 바탕에 아이콘 하나. 목록과 카드 앞에 붙여 무엇인지 한눈에 알게 한다. 장식이라 화면 낭독기는 읽지 않는다. */
export default function IconTile({ icon, tone = "slate", size = 44 }: {
  icon: IconName;
  /** 분류 색. "plain"은 옅은 회색 면이다. */
  tone?: CatTone | "plain";
  size?: 36 | 44 | 56;
}) {
  return (
    <span className={`icon-tile tone-${tone}`} style={{ width: size, height: size }} aria-hidden="true">
      <Icon name={icon} size={size === 56 ? 28 : size === 44 ? 22 : 18} />
    </span>
  );
}
