import type { BadgeView } from "../../api/progress";
import { badgeLook } from "../../lib/badges";
import { dayLabel, dayOf, todayKst } from "../../lib/day";
import IconTile from "../ui/IconTile";
import ProgressBar from "../ui/ProgressBar";
import Tag from "../ui/Tag";
import "../../styles/progress.css";

/** 올해 받은 것은 "12월 24일", 그 전은 "2025.12.24". */
function earnedDay(earnedAt: string): string {
  const day = dayOf(earnedAt);
  return day.slice(0, 4) === todayKst().slice(0, 4) ? dayLabel(day) : day.replaceAll("-", ".");
}

/** 배지의 그림. 아이콘과 분류 색 면으로만 만든다. 얻지 못한 것은 회색 면이다. */
export function BadgeMark({ code, earned = true, size = 44 }: { code: string; earned?: boolean; size?: 36 | 44 | 56 }) {
  const look = badgeLook(code);
  return <IconTile icon={look.icon} tone={earned ? look.tone : "plain"} size={size} />;
}

/** 배지 한 칸. 얻은 것은 얻은 날을, 못 얻은 것은 조건과 지금까지 한 만큼을 보여 준다. fresh는 아직 보지 않은 새 배지다. */
export default function BadgeTile({ badge, fresh = false }: { badge: BadgeView; fresh?: boolean }) {
  const look = badgeLook(badge.code);
  const { current, target } = badge.progress;
  return (
    <li className={`badge-tile${badge.earned ? "" : " is-locked"}`}>
      <BadgeMark code={badge.code} earned={badge.earned} />
      <div>
        <h4>{badge.title}{fresh && <Tag tone="good">새로 받음</Tag>}</h4>
        {badge.earned ? <>
          <p>{badge.description}</p>
          {badge.earnedAt && <p className="badge-date">{earnedDay(badge.earnedAt)}에 받았어요</p>}
        </> : <>
          <p>{look.condition ?? badge.description}</p>
          {target > 1 && (
            <div className="badge-meter">
              <ProgressBar value={current} max={target} label={`${badge.title}까지 한 만큼`} thin />
              <span>{Math.min(current, target).toLocaleString("ko-KR")} / {target.toLocaleString("ko-KR")}</span>
            </div>
          )}
        </>}
      </div>
    </li>
  );
}
