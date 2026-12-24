import { useEffect, useState } from "react";
import { progressApi } from "../../api/progress";
import LoadError from "../../components/LoadError";
import BadgeTile from "../../components/progress/BadgeTile";
import { PageSkeleton } from "../../components/Skeleton";
import { useProgress } from "../../context/ProgressContext";
import { useLoad } from "../../hooks/useLoad";
import { groupBadges } from "../../lib/badges";

const number = (value: number) => value.toLocaleString("ko-KR");

/** 배지: 받은 것은 또렷하게와 받은 날, 아직인 것은 흐리게와 조건, 지금까지 한 만큼 */
export default function MyBadges({ userId }: { userId: string }) {
  const { summary, markBadgesSeen } = useProgress();
  const badges = useLoad(userId, () => progressApi.badges());
  // 봤다고 적으면 요약의 새 배지에서 빠진다. 이 탭에 머무는 동안에는 새 배지 표시를 남겨 둔다.
  const [fresh, setFresh] = useState<string[]>(() => summary?.badges.fresh.map(badge => badge.code) ?? []);
  const arrived = summary?.badges.fresh.filter(badge => !fresh.includes(badge.code)).map(badge => badge.code) ?? [];
  if (arrived.length > 0) setFresh([...fresh, ...arrived]);

  const loaded = badges.data !== null;
  const codes = fresh.join(",");
  useEffect(() => {
    if (loaded && codes) markBadgesSeen(codes.split(","));
  }, [loaded, codes, markBadgesSeen]);

  if (!badges.data) {
    return badges.failed
      ? <LoadError message="배지를 불러오지 못했어요." onRetry={badges.reload} />
      : <PageSkeleton rows={4} variant="cards" label="배지를 불러오는 중입니다" />;
  }

  const all = badges.data.badges;
  const earned = all.filter(badge => badge.earned).length;
  return (
    <>
      <div className="my-tab-head">
        <h2>{earned > 0 ? `배지 ${number(all.length)}개 가운데 ${number(earned)}개를 받았어요` : `받을 수 있는 배지가 ${number(all.length)}개 있어요`}</h2>
        <p>{earned === 0 ? "첫 문제를 풀면 첫 배지를 받아요. 배지마다 받는 조건을 적어 두었어요."
          : "아직 받지 못한 배지에는 받는 조건과 지금까지 한 만큼을 적어 두었어요."}</p>
      </div>
      {groupBadges(all).map(group => (
        <section key={group.id} className="my-badge-group" aria-labelledby={`my-badges-${group.id}`}>
          <h3 id={`my-badges-${group.id}`}>
            {group.title}
            <span>{number(group.badges.filter(badge => badge.earned).length)} / {number(group.badges.length)}</span>
          </h3>
          <ul className="badge-grid">
            {group.badges.map(badge => <BadgeTile key={badge.code} badge={badge} fresh={badge.earned && fresh.includes(badge.code)} />)}
          </ul>
        </section>
      ))}
    </>
  );
}
