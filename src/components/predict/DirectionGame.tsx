import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../api/client";
import { predictApi, type Direction, type PredictQuestion, type PredictRecorded, type PredictResult } from "../../api/predict";
import { predictRecordsApi } from "../../api/predictRecords";
import { useAuth } from "../../context/AuthContext";
import { useLoad } from "../../hooks/useLoad";
import { notifyActivity } from "../../lib/activity";
import { MARKET_EVENTS } from "../../content/marketEvents";
import { useOpening } from "../../hooks/useOpening";
import { won as price } from "../../lib/format";
import { withJosa } from "../../lib/josa";
import { dayRange, sampleName, startTurn } from "../../lib/labRecord";
import { dayFull, eventsWithin } from "../../lib/marketSeries";
import { scrollBehavior } from "../../lib/motion";
import { aheadText, movedText, periodText, ruleText, stepsOf } from "../../lib/predictRound";
import LoadError from "../LoadError";
import { Skeleton } from "../Skeleton";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import CrowdRecord from "./CrowdRecord";
import MyRecord from "./MyRecord";
import ProductCompare from "./ProductCompare";
import RoundChart from "./RoundChart";
import RoundStory from "./RoundStory";
import { addScore, averageOf, directionLabel, DIRECTIONS, HORIZONS, loadScore } from "./round";


/** 회원의 답이 계정에 어떻게 됐는지 알리는 말 */
const RECORDED: Record<PredictRecorded, string> = {
  SAVED: "이 답은 내 기록에 남았어요.",
  ALREADY: "전에 답한 문제예요. 내 기록에는 처음 낸 답이 그대로 있어요.",
  LIMIT: "오늘은 계정에 남길 수 있는 답을 다 채웠어요. 이 답은 내 기록에 넣지 않았어요.",
};

/** 가려진 차트를 보고 방향을 고르면 서버가 채점하고 그 뒤를 보내 주는 놀이. 로그인이 바뀌면 차례와 기록을 새로 정한다. */
export default function DirectionGame() {
  const { user } = useAuth();
  return <Game key={user?.id ?? "guest"} userId={user?.id ?? null} />;
}

function Game({ userId }: { userId: string | null }) {
  const [score, setScore] = useState(loadScore);
  // 회원이 계정에 남긴 답. 답이 새로 적히면 다시 받는다.
  const record = useLoad(userId ? `predict-record:${userId}` : null, predictRecordsApi.summary);
  // 풀어 본 횟수 다음 차례부터 낸다. 늘 처음부터면 다시 올 때마다 답을 아는 차트가 나온다.
  // 회원은 계정 기록을 받은 뒤에 정한다. 다른 기기에서 푼 차례를 건너뛰려는 것이다. 받지 못하면 이 기기에서 센 횟수로 시작한다.
  const [turn, setTurn] = useState<number | null>(() => (userId ? null : startTurn(score.played)));
  if (turn === null && (record.data || record.failed)) setTurn(startTurn(score.played, record.data?.total));
  const [horizon, setHorizon] = useState(`${HORIZONS[1]}`);
  const [average, setAverage] = useState(true);
  const [answer, setAnswer] = useState<{ picked: Direction; result: PredictResult } | null>(null);
  // 뒤를 여는 도중에 화면을 떠나도 채점은 끝난 것이다.
  const { opened, start, finish, reset } = useOpening(() => notifyActivity("predict"));
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  const question = useLoad(turn === null ? null : `${turn}`, () => predictApi.question(turn ?? 1));
  const days = Number(horizon);
  const step = question.data?.step ?? "WEEK";
  const judged = answer !== null && opened >= stepsOf(days, step);

  // 누른 단추가 사라지므로 초점을 다음 단추로 옮긴다. 여는 동안에는 차트가, 다 열리면 결과가 화면 안에 들어오게 한다.
  useEffect(() => {
    if (!answer) return;
    (done ? next : skip).current?.focus({ preventScroll: true });
    (done ? side : panel).current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [answer, done]);

  async function pick(direction: Direction) {
    if (!question.data || sending) return;
    setSending(true);
    setError(null);
    try {
      const result = await predictApi.answer(question.data.id, days, direction);
      const scored = addScore(score, result.correct);
      setAnswer({ picked: direction, result });
      // 맞힌 횟수와 도토리는 뒤가 다 열린 다음에 바꾼다. 먼저 바꾸면 차트가 열리기 전에 답을 알게 된다.
      start(stepsOf(days, step), question.data.sample ? stepsOf(days, step) : question.data.reach, () => {
        setDone(true);
        setScore(scored);
        // 채점이 끝났다고 알린다. 도토리와 배지를 보여 주는 쪽이 이 신호를 듣고 진도를 다시 받는다.
        notifyActivity("predict");
        // 계정에 새로 적힌 답이 있을 때만 내 기록이 달라진다.
        if (result.recorded === "SAVED") record.reload();
      });
    } catch (reason) {
      // 받아 둔 지 오래된 문제는 채점하지 못한다. 같은 차례의 문제를 새로 받는다.
      if (reason instanceof ApiError && reason.status === 404) question.reload();
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.");
    } finally {
      setSending(false);
    }
  }

  function move() {
    setAnswer(null);
    setDone(false);
    reset();
    setError(null);
    setTurn(value => (value ?? 0) + 1);
    heading.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }

  const reveal = answer?.result.reveal ?? null;
  const events = reveal ? eventsWithin(MARKET_EVENTS, reveal.points[0].date, reveal.points[reveal.points.length - 1].date) : [];
  const recorded = answer?.result.recorded ?? null;
  return (
    <>
      <section ref={panel} className="panel pr-game" aria-labelledby="pr-question">
        <div className="pr-chart">
          {question.data && <RoundChart question={question.data} result={answer?.result} opened={opened} days={days} average={average} events={events} />}
          {!question.data && question.failed && <LoadError message="차트를 불러오지 못했어요." onRetry={question.reload} />}
          {!question.data && !question.failed && <div role="status" aria-label="차트를 불러오는 중이에요"><Skeleton height="var(--pr-wait)" radius={8} /></div>}
        </div>

        <div ref={side} className="pr-side">
          <div role="status">
            <h2 id="pr-question" ref={heading} tabIndex={-1}>
              {judged ? (answer!.result.correct ? "맞혔어요" : "빗나갔어요") : answer ? "뒤를 열고 있어요" : `${aheadText(days, step)} 어떻게 될까요?`}
            </h2>
            {answer && !judged && <p className="pr-moved">내 답은 ‘{directionLabel(answer.picked)}’예요.</p>}
            {judged && question.data && <Result question={question.data} result={answer!.result} picked={answer!.picked} days={days} done={done} />}
          </div>
          {answer
            ? done
              ? <button ref={next} type="button" className="btn btn-primary btn-block" onClick={move}>다음 차트</button>
              : <button ref={skip} type="button" className="btn btn-secondary btn-block" onClick={finish}>바로 다 보기</button>
            : <>
              <Segmented label="언제를 맞힐지" options={HORIZONS.map(value => ({ value: `${value}`, label: aheadText(value, step) }))} value={horizon} onChange={setHorizon} disabled={sending} />
              <div className="pr-directions" role="group" aria-label="방향 고르기" aria-busy={sending}>
                {DIRECTIONS.map(direction => (
                  <button key={direction.key} type="button" disabled={!question.data || sending} onClick={() => void pick(direction.key)}>
                    <strong>{direction.label}</strong>
                    <span>{question.data ? ruleText(direction.key, question.data.measure, question.data.flatWithin) : "\u00a0"}</span>
                  </button>
                ))}
              </div>
              {error && <Notice tone="danger">{error}</Notice>}
              <button type="button" className="pr-skip" disabled={sending || (!question.data && !question.failed)} onClick={move}>다른 차트 보기</button>
            </>}
        </div>

        <div className="pr-extra">
          <label><input type="checkbox" checked={average} onChange={event => setAverage(event.target.checked)} />{averageOf(step)}{step === "WEEK" ? "주" : "일"} 평균선</label>
          {question.data && (
            <p>
              {question.data.sample ? <><Tag>예시 자료</Tag> 만들어 낸 시세예요.</> : <><Tag>실제 자료</Tag> {step === "WEEK" ? "실제로 있었던 환율이나 금리예요." : "지나간 실제 시세예요."}</>}
              {!answer && " 무엇의 차트인지, 언제였는지는 답을 고르면 보여 드려요."}
            </p>
          )}
          {done && (
            <p>
              {recorded
                ? RECORDED[recorded]
                : `이 기기에서 지금까지 ${score.played}번 중 ${score.wins}번 맞혔어요.${score.streak > 1 ? ` ${score.streak}번 연속이에요.` : ""}`}
            </p>
          )}
        </div>
      </section>

      {done && answer && reveal && <RoundStory result={answer.result} reveal={reveal} events={events} />}
      {/* 배수 상품은 날마다 배수를 다시 맞춘다. 주마다 한 점인 실제 기록으로는 계산할 수 없어 예시 시세에서만 보여 준다. */}
      {done && answer && step === "DAY" && <ProductCompare closes={answer.result.closes} days={days} />}
      <MyRecord signedIn={userId !== null} record={record} score={score} />
      {done && turn !== null && <CrowdRecord turn={turn} />}
    </>
  );
}

function Result({ question, result, picked, days, done }: { question: PredictQuestion; result: PredictResult; picked: Direction; days: number; done: boolean }) {
  const { closes, changePct, actual, reveal } = result;
  const { measure, flatWithin, step } = question;
  return (
    <>
      <p className="pr-moved">{aheadText(days, step)} {movedText(changePct, measure)}.{actual === "FLAT" && ` ${ruleText("FLAT", measure, flatWithin)}이라 횡보예요.`}</p>
      {done && reveal && <p className="pr-was"><strong>{periodText(result.from, reveal.points[reveal.points.length - 1].date)}</strong>, {withJosa(result.name, "이었어요/였어요")}.</p>}
      {done && <dl className="facts">
        <div><dt>내 답</dt><dd>{directionLabel(picked)}</dd></div>
        <div><dt>실제</dt><dd>{directionLabel(actual)}</dd></div>
        {/* 예시 시세는 이름과 날짜도 지어낸 것이다. 이름 앞의 "예시"를 표시로 바꿔 눈에 띄게 하고, 날짜 대신 며칠째인지만 적는다. */}
        {!reveal && <div><dt>종목</dt><dd>{result.sample ? <><Tag>예시</Tag> {sampleName(result.name)}</> : result.name}</dd></div>}
        {!reveal && <div><dt>종가</dt><dd>{price(closes[0])}에서 {price(closes[closes.length - 1])}</dd></div>}
        {result.sample
          ? <div><dt>기간</dt><dd>{dayRange(days)}</dd></div>
          : <div><dt>날짜</dt><dd>{dayFull(result.from)}부터 {dayFull(result.to)}까지</dd></div>}
      </dl>}
    </>
  );
}
