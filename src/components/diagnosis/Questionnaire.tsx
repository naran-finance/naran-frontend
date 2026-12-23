import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiError } from "../../api/client";
import type { QuestionResponse } from "../../api/types";
import { clearDraft, readDraft, saveDraft, type Answers } from "./draft";
import WritingStep from "./WritingStep";

/** 아직 답하지 않은 첫 질문. 모두 답했으면 질문 수와 같다. */
function firstOpen(questions: QuestionResponse[], answers: Answers): number {
  const index = questions.findIndex(question => !question.choices.some(choice => choice.id === answers[question.id]));
  return index === -1 ? questions.length : index;
}

/**
 * 한 번에 한 질문씩 답하고, 마지막에 글을 덧붙이거나 건너뛰고 낸다.
 * 몇 번째 질문인지는 주소(?q=)에 있어서 뒤로 가기를 누르면 화면을 떠나지 않고 앞 질문으로 돌아간다.
 */
export default function Questionnaire({ questions, owner, onRejected }: {
  questions: QuestionResponse[];
  owner: string;
  /** 서버가 답을 받지 않았을 때. 이번 달에 이미 냈거나 질문이 바뀌었을 수 있으므로 다시 읽는다. */
  onRejected: () => void;
}) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [params] = useSearchParams();
  const [answers, setAnswers] = useState(() => readDraft(owner));
  const [resumeAt] = useState(() => firstOpen(questions, answers));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 주소가 답하지 않은 질문을 건너뛰었으면 그 질문부터 보여 준다.
  const open = firstOpen(questions, answers);
  const wanted = Math.floor(Number(params.get("q")));
  const step = Math.min(wanted >= 1 ? wanted - 1 : resumeAt, open);

  const title = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    title.current?.focus();
  }, [step]);

  // 결과를 기다리다 다른 화면으로 나간 사람을 다시 데려오지 않는다.
  const here = useRef(false);
  useEffect(() => {
    here.current = true;
    return () => { here.current = false; };
  }, []);

  function next() {
    setError("");
    navigate(`/diagnosis?q=${step + 2}`, { state: { stepped: true } });
  }

  function back() {
    setError("");
    // 앞 질문에서 넘어왔으면 방문 기록을 되돌리고, 이어서 답하러 바로 들어왔으면 주소만 바꾼다.
    if ((state as { stepped?: boolean } | null)?.stepped) navigate(-1);
    else navigate(`/diagnosis?q=${step}`, { replace: true });
  }

  function choose(questionId: string, choiceId: string) {
    const chosen = { ...answers, [questionId]: choiceId };
    setAnswers(chosen);
    saveDraft(owner, chosen);
    setError("");
  }

  const openResult = (id: string) => { if (here.current) navigate(`/result/${id}`, { replace: true }); };

  async function submit(writing?: string) {
    setBusy(true);
    setError("");
    try {
      const result = await api.submitAssessment(questions.map(question => ({ questionId: question.id, choiceId: answers[question.id] })), writing);
      clearDraft();
      openResult(result.id);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status > 0) {
        setError(reason.status === 400 ? "질문이 바뀌어서 다시 불러왔어요. 답을 확인하고 다시 내 주세요." : reason.message);
        onRejected();
      } else {
        // 답은 서버에 닿았는데 응답만 끊겼을 수 있다. 이미 받았으면 그 결과로 간다.
        const accepted = await api.getAvailability().then(now => now.currentAssessmentId, () => null);
        if (accepted) openResult(accepted);
        else setError("결과를 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요. 고른 답은 그대로 있어요.");
      }
    } finally {
      setBusy(false);
    }
  }

  const question = questions[step];
  const last = step === questions.length - 1;
  return (
    <div className="dg-ask">
      <div className="dg-progress">
        <p id="dg-step">{question ? `질문 ${step + 1} / ${questions.length}` : "마지막, 선택 사항"}</p>
        <div className="bar-track" aria-hidden="true"><i style={{ width: `${(Math.min(step + 1, questions.length) / questions.length) * 100}%` }} /></div>
      </div>
      {question ? (
        <form onSubmit={event => { event.preventDefault(); next(); }}>
          <h2 id="dg-question" ref={title} tabIndex={-1} aria-describedby="dg-step">{question.content}</h2>
          <div className="dg-choices" role="radiogroup" aria-labelledby="dg-question">
            {question.choices.map(choice => (
              <label key={choice.id} className="dg-choice">
                <input type="radio" name={question.id} checked={answers[question.id] === choice.id} onChange={() => choose(question.id, choice.id)} />
                {choice.label}
              </label>
            ))}
          </div>
          <div className="dg-move">
            <button type="button" className="btn btn-secondary" disabled={step === 0} onClick={back}>이전</button>
            <button type="submit" className="btn btn-primary" disabled={open <= step}>{last ? "마지막 단계로" : "다음"}</button>
          </div>
        </form>
      ) : (
        <WritingStep titleRef={title} questionCount={questions.length} text={text} onText={setText} busy={busy} onBack={back} onSubmit={submit} />
      )}
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  );
}
