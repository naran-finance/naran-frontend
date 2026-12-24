import { useState, type FormEvent } from "react";
import { certPlanApi, type CertPlanStatus } from "../../../api/certPlan";
import { useAction } from "../../../hooks/useAction";
import { useToast } from "../../../hooks/useToast";
import { addDays, todayKst } from "../../../lib/day";
import Notice from "../../ui/Notice";
import { dayOf } from "../certText";

const GOALS = [5, 10, 20, 30, 40, 50, 70, 100];
const SCHEDULE = "https://license.kofia.or.kr/";

/** 시험일과 하루 목표. 아직 정하지 않았으면 정하는 칸을 먼저 보여 준다. */
export default function PlanSummary({ status, onSaved }: { status: CertPlanStatus; onSaved: () => void }) {
  const { today, totalQuestions, solvedQuestions, wrongQuestions, perDay } = status;
  const [editing, setEditing] = useState(!today.saved);
  const toast = useToast();
  const left = totalQuestions - solvedQuestions;

  return (
    <section aria-labelledby="ct-plan-title">
      <div className="section-head">
        <h2 id="ct-plan-title">{today.daysLeft === null ? "시험 계획" : today.daysLeft === 0 ? "오늘이 시험일이에요" : `시험까지 ${today.daysLeft}일 남았어요`}</h2>
        {!editing && <button type="button" className="btn btn-secondary btn-small" onClick={() => setEditing(true)}>계획 바꾸기</button>}
      </div>
      {editing && (
        <PlanForm
          status={status}
          onDone={saved => {
            setEditing(false);
            if (!saved) return;
            toast.show("시험 계획을 저장했어요");
            onSaved();
          }}
        />
      )}
      <dl className="stats">
        <div>
          <dt>오늘 푼 문제</dt>
          <dd className={today.solvedToday >= today.dailyGoal ? "is-good" : undefined}>{today.solvedToday} / {today.dailyGoal}</dd>
          <dd>{today.solvedToday >= today.dailyGoal ? "오늘 목표를 채웠어요." : `목표까지 ${today.dailyGoal - today.solvedToday}문제 남았어요.`}</dd>
        </div>
        <div>
          <dt>한 번이라도 푼 문제</dt>
          <dd>{solvedQuestions} / {totalQuestions}</dd>
          <dd>{left === 0 ? "모든 문제를 풀어 봤어요." : perDay === null ? `${left}문제가 남았어요.` : `하루 ${perDay}문제씩 풀면 시험 전에 한 번씩 다 볼 수 있어요.`}</dd>
        </div>
        <div>
          <dt>오답 복습에 남은 문제</dt>
          <dd>{wrongQuestions}</dd>
          <dd>마지막으로 풀었을 때 틀린 문제예요.</dd>
        </div>
        <div>
          <dt>시험일</dt>
          <dd className="ct-plan-date">{today.examDate ? dayOf(today.examDate) : "아직 없음"}</dd>
          <dd>{today.examDate && today.daysLeft === null ? "지난 날짜예요. 다음 시험일로 바꿔 주세요."
            : <a href={SCHEDULE} target="_blank" rel="noreferrer">금융투자협회에서 일정 보기</a>}</dd>
        </div>
      </dl>
      <p className="ct-plan-note">푼 문제와 오답 복습에 남은 문제는 답을 고른 문제만 세요. 모의고사에서 답하지 않고 낸 문제는 들어가지 않아요.</p>
      {toast.node}
    </section>
  );
}

function PlanForm({ status, onDone }: { status: CertPlanStatus; onDone: (saved: boolean) => void }) {
  const { today } = status;
  const min = todayKst();
  const { busy, error, run } = useAction();
  const goals = GOALS.includes(today.dailyGoal) ? GOALS : [...GOALS, today.dailyGoal].sort((a, b) => a - b);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const examDate = String(form.get("examDate") ?? "") || null;
    if (await run(() => certPlanApi.save({ examDate, dailyGoal: Number(form.get("dailyGoal")) }))) onDone(true);
  };

  return (
    <form className="panel ct-plan-form" onSubmit={submit} aria-busy={busy}>
      <label>
        <span className="field-label">시험일(선택)</span>
        <input className="field-input" type="date" name="examDate" min={min} max={addDays(min, 729)} defaultValue={today.daysLeft === null ? "" : today.examDate ?? ""} />
      </label>
      <label>
        <span className="field-label">하루 목표</span>
        <select className="field-input" name="dailyGoal" defaultValue={today.dailyGoal}>
          {goals.map(goal => <option key={goal} value={goal}>{goal}문제</option>)}
        </select>
      </label>
      <div className="ct-plan-actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "저장하는 중…" : "계획 저장"}</button>
        {today.saved && <button className="btn btn-secondary" type="button" onClick={() => onDone(false)}>취소</button>}
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
    </form>
  );
}
