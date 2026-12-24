import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../api/client";
import { predictApi, type Direction, type PredictQuestion, type PredictResult } from "../../api/predict";
import { useInView } from "../../hooks/useInView";
import { useLoad } from "../../hooks/useLoad";
import { useOpening } from "../../hooks/useOpening";
import { withJosa } from "../../lib/josa";
import { sampleName, startTurn } from "../../lib/labRecord";
import { roundPhase } from "../../lib/landingPieces";
import { aheadText, movedText, periodText, ruleText, stepsOf } from "../../lib/predictRound";
import RoundChart from "../predict/RoundChart";
import { addScore, directionLabel, DIRECTIONS, HORIZONS, loadScore } from "../predict/round";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import "../../styles/predict.css";

const DAYS = HORIZONS[1];

/**
 * 예측 챌린지 한 판. 차례는 예측 챌린지 화면과 함께 세어서, 풀고 그 화면에 가면 다음 차트부터 나온다.
 * 문제를 받지 못하면 자리를 차지하지 않는다.
 */
export default function PredictPiece() {
  const [turn] = useState(() => startTurn(loadScore().played));
  const { data, reload } = useLoad(`${turn}`, () => predictApi.question(turn));
  return data && <Round question={data} onStale={reload} />;
}

function Round({ question, onStale }: { question: PredictQuestion; onStale: () => void }) {
  const { id, sample, step, measure, flatWithin, reach } = question;
  const [ref, seen] = useInView<HTMLElement>("0px 0px -20% 0px");
  const [answer, setAnswer] = useState<{ picked: Direction; result: PredictResult } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { opened, start, finish } = useOpening();
  const skip = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLAnchorElement>(null);
  const judged = stepsOf(DAYS, step);
  const end = sample ? judged : reach;
  const phase = roundPhase(answer !== null, opened, judged, end);
  const done = phase === "DONE";

  // 누른 단추가 사라지면 초점을 그 자리의 다음 단추로 옮긴다. 그새 다른 곳으로 간 초점은 빼앗지 않는다.
  useEffect(() => {
    if (answer && document.activeElement === document.body) (done ? next : skip).current?.focus({ preventScroll: true });
  }, [answer, done]);

  async function pick(direction: Direction) {
    if (sending || answer) return;
    setSending(true);
    setError(null);
    try {
      const result = await predictApi.answer(id, DAYS, direction);
      addScore(loadScore(), result.correct);
      setAnswer({ picked: direction, result });
      start(judged, end, () => {});
    } catch (reason) {
      // 받아 둔 지 오래된 문제는 채점하지 못한다. 같은 차례의 문제를 새로 받는다.
      if (reason instanceof ApiError && reason.status === 404) onStale();
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.");
    } finally {
      setSending(false);
    }
  }

  return (
    <article ref={ref} className={`lp-predict${seen ? " is-in" : ""}`}>
      <h3>다음은 오를까요, 내릴까요?</h3>
      <RoundChart question={question} result={answer?.result} opened={opened} days={DAYS} average={false} />
      <div className="lp-predict-say" role="status">
        <h4>{answer && (phase === "JUDGED" || done) ? (answer.result.correct ? "맞혔어요" : "빗나갔어요") : answer ? "뒤를 열고 있어요" : `${aheadText(DAYS, step)} 어떻게 될까요?`}</h4>
        {answer && !done && <p>내 답은 ‘{directionLabel(answer.picked)}’예요.</p>}
        {answer && done && <Told question={question} picked={answer.picked} result={answer.result} />}
      </div>
      {done
        ? <Link ref={next} className="btn btn-primary" to="/predict">다음 차트 풀러 가기</Link>
        : answer
          ? <button ref={skip} type="button" className="btn btn-secondary" onClick={finish}>바로 다 보기</button>
          : (
            <div className="pr-directions" role="group" aria-label="방향 고르기" aria-busy={sending}>
              {DIRECTIONS.map(direction => (
                <button key={direction.key} type="button" disabled={sending} onClick={() => void pick(direction.key)}>
                  <strong>{direction.label}</strong>
                  <span>{ruleText(direction.key, measure, flatWithin)}</span>
                </button>
              ))}
            </div>
          )}
      {error && <Notice tone="danger">{error}</Notice>}
      <p className="lp-predict-foot">
        {sample ? <><Tag>예시 자료</Tag> 만들어 낸 시세예요.</> : <><Tag>실제 자료</Tag> 실제로 있었던 환율이나 금리예요.</>}
        {!answer && " 무엇의 차트인지는 답을 고르면 보여 드려요."}
        {done && answer?.result.reveal && ` 출처 ${answer.result.reveal.sourceName}`}
      </p>
    </article>
  );
}

/** 얼마나 움직였는지, 무엇의 언제였는지, 그리고 한 번 맞힌 것이 무엇을 뜻하지 않는지 */
function Told({ question, picked, result }: { question: PredictQuestion; picked: Direction; result: PredictResult }) {
  const { step, measure, flatWithin } = question;
  const { reveal } = result;
  return (
    <>
      <p>
        내 답은 ‘{directionLabel(picked)}’, 실제로는 {aheadText(DAYS, step)} {movedText(result.changePct, measure)}.
        {result.actual === "FLAT" && ` ${ruleText("FLAT", measure, flatWithin)}이라 횡보예요.`}
      </p>
      {reveal
        ? <p><strong>{periodText(result.from, reveal.points[reveal.points.length - 1].date)}</strong>, {withJosa(result.name, "이었어요/였어요")}.</p>
        : <p>{result.sample && <Tag>예시</Tag>} {withJosa(sampleName(result.name), "이었어요/였어요")}.</p>}
      <p className="lp-predict-luck">차트를 보지 않고 셋 중 하나를 찍어도 세 번에 한 번꼴로 맞아요. 한 번 맞힌 것으로는 실력인지 알 수 없어요.</p>
    </>
  );
}
