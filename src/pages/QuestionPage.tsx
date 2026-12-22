import { api } from "../api/client";
import AssessmentAvailability from "../components/AssessmentAvailability";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import Stepper from "../components/Stepper";
import Questionnaire from "../components/diagnosis/Questionnaire";
import PageHead from "../components/ui/PageHead";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import "../styles/diagnosis.css";

/** 진단 질문에 답하는 화면 */
export default function QuestionPage() {
  const { user } = useAuth();
  const { data, failed, reload } = useLoad("diagnosis", async () => {
    const [questions, availability] = await Promise.all([api.getQuestions(), api.getAvailability()]);
    const byOrder = (a: { orderNo: number }, b: { orderNo: number }) => a.orderNo - b.orderNo;
    return { availability, questions: questions.map(question => ({ ...question, choices: [...question.choices].sort(byOrder) })) };
  });

  return (
    <main className="page">
      <PageHead title={pageLabel("/start")} back={{ to: "/start", label: "시작 화면" }} />
      <Stepper current="question" />
      {!data ? (
        failed
          ? <LoadError message="진단 질문을 불러오지 못했어요. 고른 답은 그대로 있어요." onRetry={reload} />
          : <PageSkeleton rows={5} label="진단 질문을 불러오는 중입니다" />
      ) : !data.availability.canSubmit ? (
        <AssessmentAvailability value={data.availability} />
      ) : data.questions.length === 0 ? (
        <div className="empty">
          <p>진단 질문이 아직 준비되지 않았어요. 잠시 뒤에 다시 열어 주세요.</p>
          <button type="button" className="btn btn-secondary" onClick={reload}>다시 시도</button>
        </div>
      ) : (
        <Questionnaire questions={data.questions} owner={user?.id ?? ""} onRejected={reload} />
      )}
    </main>
  );
}
