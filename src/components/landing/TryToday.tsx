import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { DailyQuestion as Question, DailyToday } from "../../api/daily";
import { firstOpen, useDaily } from "../../hooks/useDaily";
import DailyQuestion from "../daily/DailyQuestion";
import { Skeleton } from "../Skeleton";
import ProgressBar from "../ui/ProgressBar";

/** 홈 첫 화면의 오늘의 문제. 가입하지 않아도 바로 풀 수 있다. 이어 푸는 것은 오늘의 학습 화면에서 한다. */
export default function TryToday() {
  const { today, error, answer } = useDaily();
  if (today) return <Card key={`${today.date}:${today.track}`} today={today} onAnswer={answer} />;
  if (error) return <p className="lp-try-error" role="alert">오늘의 문제를 불러오지 못했어요. {error}</p>;
  return (
    <div role="status" aria-busy="true" aria-label="오늘의 문제를 불러오는 중이에요">
      <Skeleton width={110} height={18} />
      <Skeleton width="80%" height={26} style={{ marginTop: 30 }} />
      {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={52} style={{ marginTop: 10 }} />)}
    </div>
  );
}

/** 오늘의 문제 가운데 아직 안 푼 첫 문제 */
function Card({ today, onAnswer }: {
  today: DailyToday;
  onAnswer: (question: Question, choiceId: string | null) => Promise<void>;
}) {
  const navigate = useNavigate();
  const [index] = useState(() => firstOpen(today.questions));
  const question = today.questions[index];
  const total = today.questions.length;
  const answered = today.questions.filter(item => item.result).length;

  if (!question) {
    const correct = today.questions.filter(item => item.result?.correct).length;
    return (
      <div className="lp-try-done">
        <h2>오늘 학습을 마쳤어요</h2>
        <p>{total}문제 중 {correct}개를 맞혔어요. 가입하면 기록이 남고, 틀린 문제를 잊을 때쯤 다시 내 드려요.</p>
        <div className="lp-actions">
          <Link className="btn btn-primary" to="/login" state={{ from: "/today", tab: "signup" }} data-cta="try-signup">가입하고 기록 남기기</Link>
          <Link className="btn btn-secondary" to="/today">해설 다시 보기</Link>
        </div>
      </div>
    );
  }
  return (
    <>
      <p className="lp-try-head"><strong>오늘의 문제</strong><span>{index + 1} / {total}</span></p>
      <ProgressBar thin value={answered} max={total} label="오늘 푼 문제" />
      <DailyQuestion
        question={question}
        last={index === total - 1}
        onAnswer={choiceId => onAnswer(question, choiceId)}
        onNext={() => navigate("/today")}
        onReload={() => navigate("/today")}
      />
    </>
  );
}
