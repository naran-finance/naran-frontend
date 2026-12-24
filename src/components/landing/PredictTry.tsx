import { useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../api/client";
import { predictApi, type Direction, type PredictResult } from "../../api/predict";
import { useOpening } from "../../hooks/useOpening";
import { aheadText, movedText, periodText, ruleText, stepsOf } from "../../lib/predictRound";
import { withJosa } from "../../lib/josa";
import { useLoad } from "../../hooks/useLoad";
import LoadError from "../LoadError";
import RoundChart from "../predict/RoundChart";
import { addScore, directionLabel, DIRECTIONS, HORIZONS, loadScore } from "../predict/round";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import DemoWait from "./DemoWait";
import "../../styles/predict.css";

const DAYS = HORIZONS[1];

/** 예측 챌린지 한 판. 푼 횟수는 예측 챌린지 화면과 함께 세어서, 그 화면에 가면 다음 차트부터 나온다. */
export default function PredictTry() {
  const [turn] = useState(() => loadScore().played + 1);
  const question = useLoad(`${turn}`, () => predictApi.question(turn));
  const [answer, setAnswer] = useState<{ picked: Direction; result: PredictResult } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const { opened, start } = useOpening();

  if (!question.data) {
    return question.failed ? <LoadError message="차트를 불러오지 못했어요." onRetry={question.reload} /> : <DemoWait />;
  }
  const { id, sample, step, measure, flatWithin, reach } = question.data;
  const judged = stepsOf(DAYS, step);
  const end = sample ? judged : reach;

  async function pick(direction: Direction) {
    if (sending || answer) return;
    setSending(true);
    setError("");
    try {
      const result = await predictApi.answer(id, DAYS, direction);
      setAnswer({ picked: direction, result });
      start(judged, end, () => {});
      addScore(loadScore(), result.correct);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.");
    } finally {
      setSending(false);
    }
  }

  const known = answer !== null && opened >= judged;
  const reveal = answer !== null && opened >= end ? answer.result.reveal : null;
  return (
    <div className="lp-predict">
      <RoundChart question={question.data} result={answer?.result} opened={opened} days={DAYS} average />
      <div role="status">
        <h4>{known ? (answer.result.correct ? "맞혔어요" : "빗나갔어요") : answer ? "뒤를 열고 있어요" : `${aheadText(DAYS, step)} 어떻게 될까요?`}</h4>
        {known && (
          <>
            <p className="lp-predict-result">
              {aheadText(DAYS, step)} {movedText(answer.result.changePct, measure)}.
              {reveal && ` ${periodText(answer.result.from, reveal.points[reveal.points.length - 1].date)}, ${withJosa(answer.result.name, "이었어요/였어요")}.`}
            </p>
            <dl className="facts">
              <div><dt>내 답</dt><dd>{directionLabel(answer.picked)}</dd></div>
              <div><dt>실제</dt><dd>{directionLabel(answer.result.actual)}</dd></div>
              {sample && <div><dt>종목</dt><dd>{answer.result.name}</dd></div>}
            </dl>
          </>
        )}
      </div>
      {answer
        ? <Link className="btn btn-secondary" to="/predict">다음 차트 풀러 가기</Link>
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
      <p className="lp-demo-foot">
        {sample ? <><Tag>예시 자료</Tag> 만들어 낸 시세예요.</> : <><Tag>실제 자료</Tag> 실제로 있었던 환율이나 금리예요.</>}
        {!answer && " 무엇의 차트인지는 답을 고르면 보여 드려요."}
      </p>
    </div>
  );
}
