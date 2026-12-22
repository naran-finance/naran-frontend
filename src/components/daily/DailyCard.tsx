import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { dailyApi, type DailySummary } from "../../api/daily";
import { useAuth } from "../../context/AuthContext";
import { guestSummary } from "../../lib/guestDaily";
import "../../styles/daily.css";

/** 홈에서 오늘의 학습으로 들어가는 자리. 어디까지 했는지와 며칠 이어졌는지만 보여 준다. */
export default function DailyCard() {
  const { isAuthenticated } = useAuth();
  const [summary, setSummary] = useState<DailySummary | null>(() => (isAuthenticated ? null : guestSummary()));

  useEffect(() => {
    if (!isAuthenticated) {
      setSummary(guestSummary());
      return;
    }
    const controller = new AbortController();
    dailyApi.summary({ signal: controller.signal, skipAuthHandler: true })
      .then(setSummary)
      .catch(() => undefined);
    return () => controller.abort();
  }, [isAuthenticated]);

  const answered = summary?.answered ?? 0;
  const total = summary?.total ?? 5;
  const completed = summary?.completed ?? false;
  const streak = summary?.stats.streak ?? 0;
  const correct = summary?.correct ?? 0;
  const result = correct === total
    ? `${total}문제를 모두 맞혔어요. 내일 새 문제로 만나요.`
    : `${total}문제 중 ${correct}개를 맞혔어요. ${isAuthenticated ? "틀린 문제는 내일 다시 나와요." : "로그인하면 틀린 문제를 다시 내 드려요."}`;

  return (
    <section className="daily-card" aria-labelledby="daily-card-title">
      <div className="daily-card-text">
        <h2 id="daily-card-title">{completed ? "오늘 학습을 마쳤어요" : answered > 0 ? "풀던 문제가 남아 있어요" : "오늘의 학습"}</h2>
        <p>
          {completed ? result
            : answered > 0 ? `${total}문제 중 ${answered}개를 풀었어요.`
            : `하루 ${total}문제, 3분이면 끝나요. 용어와 개념을 번갈아 풀고 바로 해설을 봐요.`}
        </p>
      </div>
      <div className="daily-card-side">
        <ol className="daily-dots" aria-label={`${total}문제 중 ${answered}개 완료`}>
          {Array.from({ length: total }, (_, index) => <li key={index} className={index < answered ? "is-done" : undefined} />)}
        </ol>
        <span className="daily-card-streak">{streak > 0 ? `${streak}일 연속` : "오늘부터 시작"}</span>
        <Link className="btn btn-primary" to="/today">{completed ? "결과 보기" : answered > 0 ? "이어서 풀기" : "시작하기"}</Link>
      </div>
    </section>
  );
}
