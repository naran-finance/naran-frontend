import { useEffect, useRef, useState } from "react";
import { api } from "../../api/client";
import { useLoad } from "../../hooks/useLoad";
import { won as price } from "../../lib/format";
import { scrollBehavior } from "../../lib/motion";
import LoadError from "../LoadError";
import { Skeleton } from "../Skeleton";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import CrowdRecord from "./CrowdRecord";
import ProductCompare from "./ProductCompare";
import RoundChart from "./RoundChart";
import { addScore, directionLabel, DIRECTIONS, judge, loadRound, loadScore, usable, type Direction, type Outcome, type Round } from "./round";

const HORIZONS = ["5", "10", "15"].map(value => ({ value, label: `${value}일 뒤` }));
const fullDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });

/** 가려진 차트를 보고 방향을 고르면 바로 결과를 여는 놀이. */
export default function DirectionGame() {
  const [score, setScore] = useState(loadScore);
  // 풀어 본 횟수 다음 번호부터 낸다. 늘 1번부터면 다시 올 때마다 답을 아는 차트가 나온다.
  const [number, setNumber] = useState(() => score.played + 1);
  const [horizon, setHorizon] = useState("10");
  const [picked, setPicked] = useState<Direction | null>(null);
  const [average, setAverage] = useState(true);
  /** 익명 집계에 담긴 마지막 회차. 담긴 뒤에 읽어야 방금 고른 답이 들어 있다. */
  const [counted, setCounted] = useState<number | null>(null);
  const panel = useRef<HTMLElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  const symbols = useLoad("symbols", async () => usable((await api.getStudioSymbols()).items ?? []));
  const loaded = useLoad(symbols.data && symbols.data.length > 0 ? `${number}` : null, () => loadRound(symbols.data ?? [], number));
  const round = loaded.data?.playable ? loaded.data : null;
  const outcome = round && judge(round, Number(horizon));

  // 누른 단추가 사라지므로 초점을 다음 단추로 옮기고, 결과가 화면 안에 들어오는 만큼만 움직인다.
  useEffect(() => {
    if (!picked) return;
    next.current?.focus({ preventScroll: true });
    side.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [picked]);

  function pick(direction: Direction) {
    if (!outcome || picked) return;
    const hit = outcome.actual === direction;
    setPicked(direction);
    setScore(addScore(score, hit));
    // 상품은 결과에서 한꺼번에 견주므로 집계에는 기본값인 1배로 보낸다.
    void api.postInsightEvent({
      experimentType: "PREDICT_CHALLENGE",
      categoryKey: `DIRECTION_${direction}`,
      subKey: "STRUCTURE_SPOT_1X",
      success: hit,
    }).then(() => setCounted(number));
  }

  function move() {
    setPicked(null);
    setNumber(value => value + 1);
    question.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }

  if (symbols.failed) return <LoadError message="차트를 불러오지 못했어요." onRetry={symbols.reload} />;
  if (symbols.data?.length === 0) return <p className="empty">지금은 낼 수 있는 차트가 없어요. 잠시 뒤 다시 들러 주세요.</p>;

  return (
    <>
      <section ref={panel} className="panel pr-game" aria-labelledby="pr-question">
        <div className="pr-chart">
          {round && outcome && <RoundChart round={round} days={outcome.days} open={picked !== null} average={average} />}
          {!round && loaded.failed && <LoadError message="차트를 불러오지 못했어요." onRetry={loaded.reload} />}
          {!round && loaded.data && <p className="pr-short">이 차트는 구간이 짧아 문제로 낼 수 없어요. 다른 차트를 골라 주세요.</p>}
          {!loaded.data && !loaded.failed && <div role="status" aria-label="차트를 불러오는 중입니다"><Skeleton height="var(--pr-wait)" radius={8} /></div>}
        </div>

        <div ref={side} className="pr-side">
          <div role="status">
            <h2 id="pr-question" ref={question} tabIndex={-1}>{picked && outcome ? (outcome.actual === picked ? "맞혔어요" : "빗나갔어요") : `${outcome?.days ?? horizon}거래일 뒤 가격은 어떻게 될까요?`}</h2>
            {picked && round && outcome && <Result round={round} outcome={outcome} picked={picked} />}
          </div>
          {picked
            ? <button ref={next} type="button" className="btn btn-primary btn-block" onClick={move}>다음 차트</button>
            : <>
              <Segmented label="며칠 뒤를 맞힐지" options={HORIZONS} value={horizon} onChange={setHorizon} />
              <div className="pr-directions" role="group" aria-label="방향 고르기">
                {DIRECTIONS.map(direction => (
                  <button key={direction.key} type="button" disabled={!round} onClick={() => pick(direction.key)}>
                    <strong>{direction.label}</strong>
                    <span>{direction.rule}</span>
                  </button>
                ))}
              </div>
              <button type="button" className="pr-skip" disabled={!loaded.data && !loaded.failed} onClick={move}>다른 차트 보기</button>
            </>}
        </div>

        <div className="pr-extra">
          <label><input type="checkbox" checked={average} onChange={event => setAverage(event.target.checked)} />20일 평균선</label>
          {round && (
            <p>
              {round.source === "SAMPLE" ? <><Tag>예시 데이터</Tag> 만들어 낸 시세예요.</> : "실제 과거 시세예요."}
              {!picked && " 종목과 날짜는 답을 고르면 보여 드려요."}
            </p>
          )}
          {picked && <p>지금까지 {score.played}번 중 {score.wins}번 맞혔어요.{score.streak > 1 && ` ${score.streak}번 연속이에요.`}</p>}
        </div>
      </section>

      {picked && outcome && <ProductCompare closes={outcome.closes} days={outcome.days} />}
      {picked && counted === number && <CrowdRecord turn={counted} score={score} />}
    </>
  );
}

function Result({ round, outcome, picked }: { round: Round; outcome: Outcome; picked: Direction }) {
  const { closes, days, changePct, actual } = outcome;
  const last = closes[closes.length - 1];
  const moved = Math.abs(changePct) < 0.005 ? "가격이 그대로였어요." : `${Math.abs(changePct).toFixed(2)}% ${changePct > 0 ? "올랐어요" : "내렸어요"}.`;
  return (
    <>
      <p className="pr-moved">{days}거래일 뒤 {moved}{actual === "FLAT" && " 위아래 1% 안이라 횡보예요."}</p>
      <dl className="facts">
        <div><dt>내 답</dt><dd>{directionLabel(picked)}</dd></div>
        <div><dt>실제</dt><dd>{directionLabel(actual)}</dd></div>
        <div><dt>종목</dt><dd>{round.name}</dd></div>
        <div><dt>종가</dt><dd>{price(closes[0])}에서 {price(last)}</dd></div>
        <div><dt>날짜</dt><dd>{fullDate(round.points[round.split].date)}부터 {fullDate(round.points[round.split + days].date)}까지</dd></div>
      </dl>
    </>
  );
}
