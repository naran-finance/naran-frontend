import { changeText, type TrendSeries } from "../../lib/biasReport";

/** 날짜별 점수 추이. 차트로 바꿀 때도 null은 0으로 그리지 않고, outdated 점은 같은 선으로 잇지 않는다. */
export default function BiasTrend({ series }: { series: TrendSeries[] }) {
  if (!series.some(item => item.points.length > 0)) {
    return <div className="card glossary-message">아직 저장한 기록이 없습니다. 오늘 기록을 저장하면 날짜별 변화를 볼 수 있습니다.</div>;
  }
  return (
    <div className="my-list">
      {series.map(item => (
        <article key={item.key} className="card my-item">
          <div>
            <h3>{item.name}</h3>
            <p>{changeText(item.change)}</p>
            <ul>
              {item.points.map(point => (
                <li key={point.date}>
                  {point.date}: {point.score === null ? "표본 부족" : `${point.score}점`} (표본 {point.sampleCount})
                  {point.outdated && " 이전 계산식"}
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </div>
  );
}
