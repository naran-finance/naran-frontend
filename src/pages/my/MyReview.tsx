import { Link } from "react-router-dom";
import { api } from "../../api/client";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import SectionHead from "../../components/ui/SectionHead";
import Tag from "../../components/ui/Tag";
import { useLoad } from "../../hooks/useLoad";
import { dayLabel, dayOf } from "../../lib/day";
import { reviewPath } from "../../lib/learnLinks";
import { CHANGED_NOTE, TARGET_LABEL, plainPrompt, reviewLine, sortSchedule, unavailableLine } from "../../lib/my";

const number = (value: number) => value.toLocaleString("ko-KR");

/** 다시 볼 것: 아직 틀린 채인 문제와, 잊을 때쯤 다시 확인하도록 잡아 둔 복습 일정 */
export default function MyReview({ userId }: { userId: string }) {
  const wrong = useLoad(userId, () => api.getWrongAnswers());
  const schedule = useLoad(userId, () => api.getReviewSchedule());

  if (!wrong.data || !schedule.data) {
    return wrong.failed || schedule.failed
      ? <LoadError message="다시 볼 것을 불러오지 못했어요." onRetry={() => { wrong.reload(); schedule.reload(); }} />
      : <PageSkeleton rows={4} label="다시 볼 것을 불러오는 중이에요" />;
  }

  const missed = wrong.data.items;
  const gone = unavailableLine(wrong.data.unavailable);
  const plan = sortSchedule(schedule.data.items);
  if (missed.length === 0 && plan.length === 0 && !gone) {
    return (
      // 오늘의 학습으로 가는 단추는 화면 머리에 이미 있어 여기에 다시 두지 않는다.
      <EmptyState title="아직 다시 볼 것이 없어요">
        문제를 풀면 틀린 문제가 여기에 모이고, 맞힌 문제도 잊을 때쯤 다시 확인할 날을 잡아 드려요.
      </EmptyState>
    );
  }

  const dueNow = plan.filter(item => item.dueNow).length;
  return (
    <>
      <section aria-labelledby="my-wrong-title">
        <SectionHead
          id="my-wrong-title"
          title={missed.length > 0 ? `아직 틀린 문제 ${number(missed.length)}개` : "아직 틀린 문제"}
          lead={missed.length > 0 ? "다시 풀어서 맞히면 여기에서 빠져요." : undefined}
        />
        {missed.length === 0 ? !gone && <p className="my-empty-line">지금은 틀린 채로 남은 문제가 없어요.</p> : (
          <ul className="rows my-wrong">
            {missed.map(item => (
              <li key={`${item.slug}-${item.questionId}`}>
                <div>
                  <p>{TARGET_LABEL[item.target]}, {item.title}, {dayLabel(dayOf(item.lastAttemptedAt))}에 풀었어요</p>
                  <h3>{plainPrompt(item.prompt, item.correctRationale)}</h3>
                  {item.contentState === "CHANGED" && <p className="my-changed">{CHANGED_NOTE}</p>}
                  <dl>
                    <div><dt>내가 고른 답</dt><dd>{item.selectedRationale}</dd></div>
                    <div><dt>맞는 답</dt><dd>{item.correctRationale}</dd></div>
                  </dl>
                  {item.takeaway && <p>{item.takeaway}</p>}
                </div>
                <Link className="btn btn-secondary btn-small" to={reviewPath(item.target, item.slug)} aria-label={`${item.title}, ${item.target === "CERT" ? "문제 풀기" : "다시 공부하기"}`}>
                  {item.target === "CERT" ? "문제 풀기" : "다시 공부하기"}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {gone && <p className="my-empty-line my-gone">{gone}</p>}
      </section>

      <section className="section" aria-labelledby="my-schedule-title">
        <SectionHead
          id="my-schedule-title"
          title="복습 일정"
          lead={dueNow > 0 ? `지금 복습할 때가 된 것이 ${number(dueNow)}개 있어요. 오늘의 학습에도 하루 두 문제까지 다시 나와요.`
            : "푼 문제는 잊을 때쯤 다시 확인해요. 때가 되면 오늘의 학습에 하루 두 문제까지 다시 나와요."}
        />
        {plan.length === 0 ? <p className="my-empty-line">아직 잡힌 복습이 없어요.</p> : (
          <ul className="rows">
            {plan.map(item => (
              <li key={`${item.target}-${item.slug}`}>
                <div>
                  <h3>{item.title}{item.dueNow && <Tag tone="warn">복습할 때</Tag>}</h3>
                  <p>{TARGET_LABEL[item.target]}, {reviewLine(item)}</p>
                </div>
                <Link className="btn btn-secondary btn-small" to={reviewPath(item.target, item.slug)} aria-label={`${item.title}, ${item.target === "CERT" ? "문제 풀기" : "다시 보기"}`}>
                  {item.target === "CERT" ? "문제 풀기" : "다시 보기"}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
