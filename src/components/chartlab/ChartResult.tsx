import type { ChartDrawingItem, ChartLabAnalysisResult } from "../../api/client";
import { price, signedPct, tone } from "../../lib/format";
import Notice from "../ui/Notice";
import { exitRule, isLine, nameOf, rangeLabel, testedLine, winsOf } from "./drawings";

/** 결과를 낼 때 쓴 선과 조건. 그 뒤에 차트를 고쳐도 결과표의 이름과 설명이 어긋나지 않게 함께 둔다. */
export interface Asked {
  drawings: ChartDrawingItem[];
  feeBps: number;
  horizonBars: number;
}

const WHERE: Record<string, string> = {
  "상방 돌파": "선 위로 벗어남",
  "하방 이탈": "선 아래로 벗어남",
  "빗각 수렴": "선 근처",
  "선 위 지지": "선 위",
  "선 아래 저항": "선 아래",
  "선 근접 테스트": "선 근처",
  "61.8% 되돌림 구간": "61.8% 선 근처",
  "61.8% 상단": "61.8% 선 위",
  "61.8% 하단": "61.8% 선 아래",
};

const Change = ({ value }: { value: number | null }) => <span className={`chg ${tone(value)}`}>{signedPct(value)}</span>;

/** 과거에 몇 번 있었고 얼마나 맞았는지 먼저, 지금 가격과 비슷한 과거는 그다음에 보여 준다. */
export default function ChartResult({ analysis, asked, stale }: { analysis: ChartLabAnalysisResult; asked: Asked; stale: boolean }) {
  const { backtest } = analysis;
  const count = backtest.tradeCount;
  const wins = winsOf(backtest);
  const outcome = wins === 0 ? "비용을 빼면 이익으로 끝난 적이 없어요"
    : wins === count ? "모두 비용을 빼고도 이익으로 끝났어요"
    : `그중 ${wins}번은 비용을 빼고도 이익으로 끝났어요`;
  return (
    <div className="cl-result">
      {stale && <Notice tone="warn">선이나 조건을 바꿨어요. 아래는 바꾸기 전 결과예요.</Notice>}
      <div role="status">
        {count === 0 ? (
          <>
            <p className="cl-answer">과거에 같은 신호가 한 번도 없어서 맞았는지 말할 수 없어요.</p>
            <p className="cl-rule">선의 기울기나 높이를 바꾸거나 다른 봉 간격에서 다시 확인해 보세요.</p>
          </>
        ) : (
          <p className="cl-answer">
            과거에 같은 신호가 {count}번 있었고, {outcome}. 모두 따라 샀다면 <Change value={backtest.totalReturnPct} />예요.
          </p>
        )}
        <Rule analysis={analysis} asked={asked} />
      </div>
      {count > 0 && (
        <>
          <Notice tone="warn">
            {count < 3 ? `신호가 ${count}번뿐이라 이 결과는 믿기 어려워요. ` : count < 30 ? `신호가 ${count}번이면 적은 편이라 우연일 수 있어요. ` : ""}
            이미 본 차트에 맞춰 그은 선이라 실제보다 잘 맞아 보일 수 있어요.
          </Notice>
          <dl className="stats">
            <div><dt>같은 신호</dt><dd>{count}번</dd></div>
            <div><dt>이익으로 끝난 비율</dt><dd>{backtest.winRatePct.toFixed(1)}%</dd><dd>{count}번 가운데 {wins}번</dd></div>
            <div><dt>모두 따라 샀다면</dt><dd className={`chg ${tone(backtest.totalReturnPct)}`}>{signedPct(backtest.totalReturnPct)}</dd><dd>한 번에 평균 {signedPct(backtest.avgReturnPct)}</dd></div>
            <div><dt>가장 크게 줄었을 때</dt><dd>{signedPct(backtest.mddPct)}</dd><dd>가장 높았던 때와 견준 값</dd></div>
            {backtest.riskRewardRatio !== null && <div><dt>손익비</dt><dd>{backtest.riskRewardRatio.toFixed(2)}</dd><dd>목표까지의 폭을 손절까지의 폭으로 나눈 값</dd></div>}
          </dl>
        </>
      )}
      <Gaps analysis={analysis} asked={asked} />
      <Similar analysis={analysis} />
      <Ahead analysis={analysis} />
      <details className="fold">
        <summary>어떻게 계산했나요</summary>
        <ul>
          <li>신호가 난 봉의 다음 봉 시작 가격에 산 것으로 계산해요. 그때 알 수 없던 가격은 쓰지 않아요.</li>
          <li>살 때와 팔 때 거래 비용을 {(asked.feeBps / 100).toFixed(2)}%씩 뺐어요.</li>
          <li>봉의 시가, 고가, 저가는 종가로 어림한 값이에요. 실제 거래된 값과 달라요.</li>
          <li>비슷한 모양은 최근 20봉의 종가 흐름을 과거 구간과 견주어 가장 닮은 것을 골라요.</li>
        </ul>
      </details>
    </div>
  );
}

/** 무엇을 신호로 보고 언제 팔았는지 */
function Rule({ analysis, asked }: { analysis: ChartLabAnalysisResult; asked: Asked }) {
  const tested = testedLine(asked.drawings);
  const { up, down } = exitRule(asked.drawings, analysis.currentPrice);
  const name = tested && nameOf(tested, asked.drawings);
  const buy = !tested ? "종가가 바로 앞 봉의 고가를 넘으면"
    : tested.type === "FIBONACCI" ? `가격이 ${name}의 61.8% 선까지 내려왔다가 그 위에서 끝나면`
    : `종가가 ${name} 위로 올라서면`;
  return (
    <p className="cl-rule">
      {buy} 다음 봉에 사고, {up}% 오르거나 {down}% 내리면 팔았어요. 둘 다 아니면 10봉 뒤에 팔았어요.
      {!tested && " 선을 그으면 그 선을 넘을 때 사는 규칙으로 확인해요."}
      {tested && asked.drawings.filter(isLine).length > 1 && " 선이 여러 개면 하나로만 확인해요. 다른 선을 보려면 이 선을 지우고 다시 눌러 주세요."}
    </p>
  );
}

function Gaps({ analysis, asked }: { analysis: ChartLabAnalysisResult; asked: Asked }) {
  const title = (id: string, label: string) => {
    const item = asked.drawings.find(one => one.id === id);
    return item ? nameOf(item, asked.drawings) : label;
  };
  return (
    <section>
      <h3>지금 가격과 내 선의 차이</h3>
      {analysis.gapReports.length === 0 ? <p>추세선, 수평선, 피보나치를 그으면 지금 가격이 선에서 얼마나 떨어졌는지 보여 드려요.</p> : (
        <>
          <p>지금 가격은 {price(analysis.currentPrice)}원이에요.</p>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">선</th><th scope="col">선이 가리키는 가격</th><th scope="col">차이</th><th scope="col">지금 자리</th><th scope="col">과거에 닿은 횟수</th><th scope="col">닿고 5봉 뒤 평균</th></tr></thead>
              <tbody>
                {analysis.gapReports.map(gap => (
                  <tr key={gap.drawingId}>
                    <th scope="row">{title(gap.drawingId, gap.label)}</th>
                    <td>{price(gap.expectedPriceNow)}</td>
                    <td><Change value={gap.gapPct} /></td>
                    <td>{WHERE[gap.state] ?? gap.state}</td>
                    <td>{gap.type === "FIBONACCI" ? "세지 않음" : `${gap.touchOrCrossCount}번`}</td>
                    <td>{gap.avgFwd5ReturnPct === null ? "없음" : <Change value={gap.avgFwd5ReturnPct} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Similar({ analysis }: { analysis: ChartLabAnalysisResult }) {
  const matches = analysis.similarMatches;
  const rose = matches.filter(match => match.fwd20Pct > 0).length;
  return (
    <section>
      <h3>과거의 비슷한 모양</h3>
      {matches.length === 0 ? <p>견주어 볼 과거 시세가 짧아서 찾지 못했어요.</p> : (
        <>
          <p>최근 20봉과 가장 닮은 구간 {matches.length}개 가운데 {rose}개가 20봉 뒤에 올라 있었어요. 구간끼리 겹칠 수 있고 수가 적어서 참고만 해 주세요.</p>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th scope="col">과거 구간</th><th scope="col">닮은 정도</th><th scope="col">5봉 뒤</th><th scope="col">10봉 뒤</th><th scope="col">20봉 뒤</th></tr></thead>
              <tbody>
                {matches.map(match => (
                  <tr key={match.startLabel}>
                    <th scope="row">{rangeLabel(match.startLabel, match.endLabel)}</th>
                    <td>{match.similarityPct.toFixed(1)}%</td>
                    <td><Change value={match.fwd5Pct} /></td>
                    <td><Change value={match.fwd10Pct} /></td>
                    <td><Change value={match.fwd20Pct} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Ahead({ analysis }: { analysis: ChartLabAnalysisResult }) {
  const end = analysis.forecast.at(-1);
  if (!end) return null;
  return (
    <section>
      <h3>{end.step}봉 뒤 어림 범위</h3>
      <p>지금까지 움직인 크기로 어림한 폭이에요. 오르내릴 방향을 맞힌 값이 아니에요.</p>
      <dl className="facts">
        <div><dt>세 번에 두 번꼴로 드는 범위</dt><dd>{price(end.low68)} ~ {price(end.high68)}</dd></div>
        <div><dt>스무 번에 열아홉 번꼴로 드는 범위</dt><dd>{price(end.low95)} ~ {price(end.high95)}</dd></div>
        {end.userLinePrice !== null && <div><dt>내 추세선이 가리키는 가격</dt><dd>{price(end.userLinePrice)}</dd></div>}
        {end.similarAvgPrice !== null && <div><dt>비슷한 모양이 지나간 길의 평균</dt><dd>{price(end.similarAvgPrice)}</dd></div>}
      </dl>
    </section>
  );
}
