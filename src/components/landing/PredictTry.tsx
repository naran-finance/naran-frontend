import { useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../api/client";
import { predictApi, type Direction, type PredictResult } from "../../api/predict";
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

  if (!question.data) {
    return question.failed ? <LoadError message="차트를 불러오지 못했어요." onRetry={question.reload} /> : <DemoWait />;
  }
  const { id, past, sample } = question.data;

  async function pick(direction: Direction) {
    if (sending || answer) return;
    setSending(true);
    setError("");
    try {
      const result = await predictApi.answer(id, DAYS, direction);
      setAnswer({ picked: direction, result });
      addScore(loadScore(), result.correct);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.");
    } finally {
      setSending(false);
    }
  }

  const change = answer?.result.changePct ?? 0;
  return (
    <div className="lp-predict">
      <RoundChart values={past} closes={answer?.result.closes} days={DAYS} average />
      <div role="status">
        <h4>{answer ? (answer.result.correct ? "맞혔어요" : "빗나갔어요") : `${DAYS}거래일 뒤 가격은 어떻게 될까요?`}</h4>
        {answer && (
          <>
            <p className="lp-predict-result">
              {DAYS}거래일 뒤 {Math.abs(change) < 0.005 ? "가격이 그대로였어요." : `${Math.abs(change).toFixed(2)}% ${change > 0 ? "올랐어요" : "내렸어요"}.`}
            </p>
            <dl className="facts">
              <div><dt>내 답</dt><dd>{directionLabel(answer.picked)}</dd></div>
              <div><dt>실제</dt><dd>{directionLabel(answer.result.actual)}</dd></div>
              <div><dt>종목</dt><dd>{answer.result.name}</dd></div>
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
                <span>{direction.rule}</span>
              </button>
            ))}
          </div>
        )}
      {error && <Notice tone="danger">{error}</Notice>}
      <p className="lp-demo-foot">
        {sample ? <><Tag>예시 데이터</Tag> 만들어 낸 시세예요.</> : "실제 과거 시세예요."}
        {!answer && " 종목과 날짜는 답을 고르면 보여 드려요."}
      </p>
    </div>
  );
}
