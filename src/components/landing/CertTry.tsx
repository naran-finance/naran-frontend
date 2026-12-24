import { useState } from "react";
import { api, ApiError } from "../../api/client";
import type { CertGradedItem } from "../../api/types";
import { useLoad } from "../../hooks/useLoad";
import { todayKst } from "../../lib/day";
import Choices from "../cert/Choices";
import Explanation from "../cert/Explanation";
import LoadError from "../LoadError";
import Notice from "../ui/Notice";
import DemoWait from "./DemoWait";
import "../../styles/cert.css";

/** 같은 날에는 누구에게나 같은 문제가 나온다. */
const seedOfToday = () => Math.floor(Date.parse(`${todayKst()}T00:00:00Z`) / 86_400_000);

/** 투운사 기초 문제 하나를 풀고 그 자리에서 해설과 근거를 본다. */
export default function CertTry() {
  const set = useLoad("cert-try", () => api.getCertQuestions({ limit: 1, difficulty: "BASIC", seed: seedOfToday() }));
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<CertGradedItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const question = set.data?.questions[0];
  if (!question) {
    return set.data || set.failed ? <LoadError message="투운사 문제를 불러오지 못했어요." onRetry={set.reload} /> : <DemoWait />;
  }

  async function choose(choiceId: string) {
    if (!question || busy || result) return;
    setPicked(choiceId);
    setBusy(true);
    setError("");
    try {
      const graded = await api.gradeCertQuestions({ subject: question.subject, answers: [{ questionId: question.id, choiceId }] });
      setResult(graded.items[0] ?? null);
    } catch (reason) {
      setPicked(null);
      setError(reason instanceof ApiError ? reason.message : "채점하지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="lp-cert">
      <p className="ct-meta"><strong>{question.unitName}</strong><span>{question.topic}</span></p>
      <h4 className="lp-cert-prompt">{question.prompt}</h4>
      <Choices
        format={question.format}
        choices={question.choices}
        selected={picked}
        correct={result?.correctChoiceId}
        disabled={busy}
        onChoose={id => void choose(id)}
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <div aria-live="polite">
        {result && (
          <section className={`ct-outcome ${result.correct ? "is-correct" : "is-wrong"}`}>
            <h4>{result.correct ? "맞았어요" : "다른 답이에요"}</h4>
            <Explanation item={result} />
          </section>
        )}
      </div>
      <p className="lp-demo-foot">나란이 직접 만든 문제예요. 기출문제가 아니고, 아직 전문가 검수를 마치지 않은 문제도 있어요.</p>
    </article>
  );
}
