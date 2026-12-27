import { useEffect, useState } from "react";
import { ApiError } from "../api/client";
import { dailyApi, type DailyQuestion, type DailyToday, type DailyTrack } from "../api/daily";
import { useAuth } from "../context/AuthContext";
import { notifyActivity } from "../lib/activity";
import { guestTrack, saveGuestAnswer, withGuestAnswers } from "../lib/guestDaily";

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : "연결이 원활하지 않아요. 잠시 뒤 다시 시도해 주세요.";

/** 오늘의 문제를 받고 답을 기록한다. 회원은 서버에, 비회원은 이 브라우저에 남긴다. */
export function useDaily() {
  const { isAuthenticated } = useAuth();
  const [track, setTrack] = useState<DailyTrack | undefined>(() => (isAuthenticated ? undefined : guestTrack()));
  const [today, setToday] = useState<DailyToday | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    dailyApi.today(isAuthenticated, track, { signal: controller.signal })
      .then(data => setToday(isAuthenticated ? data : withGuestAnswers(data)))
      .catch(reason => { if (!controller.signal.aborted) setError(messageOf(reason)); });
    return () => controller.abort();
  }, [isAuthenticated, track, retry]);

  const clear = () => { setToday(null); setError(null); };

  return {
    today,
    error,
    reload: () => { clear(); setRetry(value => value + 1); },
    changeTrack: (next: DailyTrack) => { clear(); setTrack(next); },
    answer: async (question: DailyQuestion, choiceId: string | null) => {
      if (!today) return;
      const response = await dailyApi.answer(isAuthenticated, {
        date: today.date, track: today.track, questionId: question.id, choiceId,
      });
      const stats = isAuthenticated ? response.stats : saveGuestAnswer(today, question.id, response.result);
      setToday({
        ...today,
        stats,
        questions: today.questions.map(item => (item.id === question.id ? { ...item, result: response.result } : item)),
      });
      if (isAuthenticated) notifyActivity("daily");
    },
  };
}

/** 아직 안 푼 첫 문제의 자리. 다 풀었으면 문제 수를 돌려준다. */
export function firstOpen(questions: DailyQuestion[]): number {
  const found = questions.findIndex(question => !question.result);
  return found === -1 ? questions.length : found;
}
