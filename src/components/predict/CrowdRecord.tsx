import { useState } from "react";
import { api } from "../../api/client";
import { useLoad } from "../../hooks/useLoad";
import { pct } from "../../lib/format";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import { DIRECTIONS } from "./round";

/**
 * 이 화면을 쓴 모두의 선택. 번호가 바뀔 때마다 방금 고른 답까지 담아 다시 읽는다.
 * 표본이 모자라면 서버가 비율을 주지 않는다. 그때는 구역을 통째로 그리지 않는다. 처음 읽는 동안에도 자리를 잡지 않는다.
 * 읽지 못하면 다시 시도하는 단추를 둔다. 제한 시간이 짧아 서버가 막 깨는 동안에는 실패할 수 있다.
 */
export default function CrowdRecord({ turn }: { turn: number }) {
  const summary = useLoad(`${turn}`, () => api.getInsightSummary());
  const [retried, setRetried] = useState(false);
  if (!summary.data && (summary.failed || retried)) {
    return (
      <section className="section" aria-labelledby="pr-crowd-title">
        <div className="section-head"><h2 id="pr-crowd-title">모두의 기록</h2></div>
        {summary.failed
          ? <LoadError message="모두의 기록을 불러오지 못했어요." onRetry={() => { setRetried(true); summary.reload(); }} />
          : <PageSkeleton rows={2} label="모두의 기록을 불러오는 중이에요" />}
      </section>
    );
  }
  const crowd = summary.data?.byType.find(item => item.experimentType === "PREDICT_CHALLENGE");
  if (!crowd || crowd.successRatePct === null) return null;

  // 서버는 "방향 / 상품"을 한 묶음으로 센다. 화면에서는 방향끼리 다시 더한다.
  const picks = DIRECTIONS.map(direction => {
    const parts = crowd.topPatterns.filter(pattern => pattern.key.split(" / ")[0] === `DIRECTION_${direction.key}`);
    const judged = parts.filter(part => part.successRatePct !== null);
    const tries = judged.reduce((sum, part) => sum + part.count, 0);
    return {
      ...direction,
      count: parts.reduce((sum, part) => sum + part.count, 0),
      hitPct: tries > 0 ? judged.reduce((sum, part) => sum + part.count * (part.successRatePct ?? 0), 0) / tries : null,
    };
  }).filter(pick => pick.count > 0).sort((a, b) => b.count - a.count);
  const most = picks[0]?.count ?? 1;

  return (
    <section className="section" aria-labelledby="pr-crowd-title">
      <div className="section-head">
        <h2 id="pr-crowd-title">모두의 기록</h2>
        <p>누가 골랐는지는 모으지 않고, 고른 방향과 결과만 세요.</p>
      </div>
      <dl className="stats">
        <div><dt>모두의 적중률</dt><dd>{pct(crowd.successRatePct, 0)}</dd><dd>지금까지 {crowd.totalCount.toLocaleString("ko-KR")}번</dd></div>
        <div><dt>아무거나 골랐을 때</dt><dd>33%</dd><dd>셋 가운데 하나를 찍는 경우</dd></div>
      </dl>
      {picks.length > 0 && (
        <ul className="pr-picks" aria-label="많이 고른 방향">
          {picks.map(pick => (
            <li key={pick.key}>
              <span>{pick.label}</span>
              <i style={{ width: `${(pick.count / most) * 100}%` }} />
              <span>{pick.count.toLocaleString("ko-KR")}번{pick.hitPct !== null && `, ${pct(pick.hitPct, 0)} 맞힘`}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
