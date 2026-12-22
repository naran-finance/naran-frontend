import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../api/client";
import { predictApi, type Direction, type PredictResult } from "../../api/predict";
import { useLoad } from "../../hooks/useLoad";
import { won as price } from "../../lib/format";
import { scrollBehavior } from "../../lib/motion";
import LoadError from "../LoadError";
import { Skeleton } from "../Skeleton";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import CrowdRecord from "./CrowdRecord";
import ProductCompare from "./ProductCompare";
import RoundChart from "./RoundChart";
import { addScore, directionLabel, DIRECTIONS, HORIZONS, loadScore } from "./round";

const DAYS = HORIZONS.map(days => ({ value: `${days}`, label: `${days}일 뒤` }));
const fullDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("ko-KR", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });

/** 가려진 차트를 보고 방향을 고르면 서버가 채점하고 그 뒤를 보내 주는 놀이. */
export default function DirectionGame() {
  const [score, setScore] = useState(loadScore);
  // 풀어 본 횟수 다음 차례부터 낸다. 늘 처음부터면 다시 올 때마다 답을 아는 차트가 나온다.
  const [turn, setTurn] = useState(() => score.played + 1);
  const [horizon, setHorizon] = useState(`${HORIZONS[1]}`);
  const [average, setAverage] = useState(true);
  const [answer, setAnswer] = useState<{ picked: Direction; result: PredictResult } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  const question = useLoad(`${turn}`, () => predictApi.question(turn));
  const days = Number(horizon);

  // 누른 단추가 사라지므로 초점을 다음 단추로 옮기고, 결과가 화면 안에 들어오는 만큼만 움직인다.
  useEffect(() => {
    if (!answer) return;
    next.current?.focus({ preventScroll: true });
    side.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [answer]);

  async function pick(direction: Direction) {
    if (!question.data || sending) return;
    setSending(true);
    setError(null);
    try {
      const result = await predictApi.answer(question.data.id, days, direction);
      setAnswer({ picked: direction, result });
      setScore(addScore(score, result.correct));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.");
    } finally {
      setSending(false);
    }
  }

  function move() {
    setAnswer(null);
    setError(null);
    setTurn(value => value + 1);
    heading.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }

  return (
    <>
      <section ref={panel} className="panel pr-game" aria-labelledby="pr-question">
        <div className="pr-chart">
          {question.data && <RoundChart values={question.data.past} closes={answer?.result.closes} days={days} average={average} />}
          {!question.data && question.failed && <LoadError message="차트를 불러오지 못했어요." onRetry={question.reload} />}
          {!question.data && !question.failed && <div role="status" aria-label="차트를 불러오는 중입니다"><Skeleton height="var(--pr-wait)" radius={8} /></div>}
        </div>

        <div ref={side} className="pr-side">
          <div role="status">
            <h2 id="pr-question" ref={heading} tabIndex={-1}>{answer ? (answer.result.correct ? "맞혔어요" : "빗나갔어요") : `${days}거래일 뒤 가격은 어떻게 될까요?`}</h2>
            {answer && <Result result={answer.result} picked={answer.picked} days={days} />}
          </div>
          {answer
            ? <button ref={next} type="button" className="btn btn-primary btn-block" onClick={move}>다음 차트</button>
            : <>
              <Segmented label="며칠 뒤를 맞힐지" options={DAYS} value={horizon} onChange={setHorizon} disabled={sending} />
              <div className="pr-directions" role="group" aria-label="방향 고르기" aria-busy={sending}>
                {DIRECTIONS.map(direction => (
                  <button key={direction.key} type="button" disabled={!question.data || sending} onClick={() => void pick(direction.key)}>
                    <strong>{direction.label}</strong>
                    <span>{direction.rule}</span>
                  </button>
                ))}
              </div>
              {error && <Notice tone="danger">{error}</Notice>}
              <button type="button" className="pr-skip" disabled={sending || (!question.data && !question.failed)} onClick={move}>다른 차트 보기</button>
            </>}
        </div>

        <div className="pr-extra">
          <label><input type="checkbox" checked={average} onChange={event => setAverage(event.target.checked)} />20일 평균선</label>
          {question.data && (
            <p>
              {question.data.sample ? <><Tag>예시 데이터</Tag> 만들어 낸 시세예요.</> : "실제 과거 시세예요."}
              {!answer && " 종목과 날짜는 답을 고르면 보여 드려요."}
            </p>
          )}
          {answer && <p>지금까지 {score.played}번 중 {score.wins}번 맞혔어요.{score.streak > 1 && ` ${score.streak}번 연속이에요.`}</p>}
        </div>
      </section>

      {answer && <ProductCompare closes={answer.result.closes} days={days} />}
      {answer && <CrowdRecord turn={turn} score={score} />}
    </>
  );
}

function Result({ result, picked, days }: { result: PredictResult; picked: Direction; days: number }) {
  const { closes, changePct, actual } = result;
  const moved = Math.abs(changePct) < 0.005 ? "가격이 그대로였어요." : `${Math.abs(changePct).toFixed(2)}% ${changePct > 0 ? "올랐어요" : "내렸어요"}.`;
  return (
    <>
      <p className="pr-moved">{days}거래일 뒤 {moved}{actual === "FLAT" && " 위아래 1% 안이라 횡보예요."}</p>
      <dl className="facts">
        <div><dt>내 답</dt><dd>{directionLabel(picked)}</dd></div>
        <div><dt>실제</dt><dd>{directionLabel(actual)}</dd></div>
        <div><dt>종목</dt><dd>{result.name}</dd></div>
        <div><dt>종가</dt><dd>{price(closes[0])}에서 {price(closes[closes.length - 1])}</dd></div>
        <div><dt>날짜</dt><dd>{fullDate(result.from)}부터 {fullDate(result.to)}까지</dd></div>
      </dl>
    </>
  );
}
