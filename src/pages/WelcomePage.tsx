import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { GoalFocus, ProgressSummary } from "../api/progress";
import type { IconName } from "../components/Icon";
import Mascot from "../components/platform/Mascot";
import Acorn from "../components/progress/Acorn";
import { BadgeMark } from "../components/progress/BadgeTile";
import { PageSkeleton } from "../components/Skeleton";
import IconTile from "../components/ui/IconTile";
import Notice from "../components/ui/Notice";
import type { CatTone } from "../components/ui/tone";
import { useAuth } from "../context/AuthContext";
import { useProgress } from "../context/progressValue";
import { DEFAULT_GOAL, FIRST_STEP, FOCUS_OPTIONS, WEEKLY_OPTIONS, focusLabel, rememberWelcomeSkipped } from "../lib/goal";
import type { ProgressDelta } from "../lib/progress";
import "../styles/welcome.css";

const FOCUS_LOOK: Record<GoalFocus, { icon: IconName; tone: CatTone }> = {
  BASICS: { icon: "book", tone: "moss" },
  CERT: { icon: "doc", tone: "slate" },
  NEWS: { icon: "line", tone: "teal" },
  LAB: { icon: "chart", tone: "ochre" },
};

/**
 * 가입한 뒤 처음 보는 두 걸음짜리 안내. 무엇을 하러 왔는지와 한 주에 며칠 할지를 정한다.
 * 이미 정한 회원이 열면 같은 화면이 목표를 바꾸는 화면이 된다.
 */
export default function WelcomePage() {
  const { user } = useAuth();
  const { summary, loading } = useProgress();
  if (!user || loading) return <main className="page welcome"><PageSkeleton rows={4} label="학습 목표를 불러오는 중이에요" /></main>;
  // 요약을 받지 못했어도 기본값으로 정할 수 있게 둔다.
  return <GoalFlow key={user.id} userId={user.id} name={user.name} start={summary} />;
}

function GoalFlow({ userId, name, start }: { userId: string; name: string; start: ProgressSummary | null }) {
  const { saveGoal, markBadgesSeen } = useProgress();
  const navigate = useNavigate();
  // 열었을 때의 상태로 정한다. 저장하고 나면 요약이 바뀌지만 이 화면의 말투는 그대로여야 한다.
  const [opened] = useState(() => ({ editing: start?.goal.chosen ?? false, hadPoints: (start?.points ?? 0) > 0 }));
  const [focus, setFocus] = useState<GoalFocus>(start?.goal.focus ?? DEFAULT_GOAL.focus);
  const [weeklyDays, setWeeklyDays] = useState(start?.goal.weeklyDays ?? DEFAULT_GOAL.weeklyDays);
  const [step, setStep] = useState<1 | 2>(1);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<ProgressDelta | null>(null);

  // 걸음이 바뀌면 새 제목으로 초점을 옮긴다. 처음 열었을 때는 옮기지 않는다.
  const title = useRef<HTMLHeadingElement>(null);
  const shown = useRef("1");
  const view = done ? "done" : String(step);
  useEffect(() => {
    if (shown.current === view) return;
    shown.current = view;
    window.scrollTo(0, 0);
    title.current?.focus();
  }, [view]);

  function skip() {
    rememberWelcomeSkipped(userId);
    navigate("/", { replace: true });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (step === 1) {
      setStep(2);
      return;
    }
    if (saving) return;
    setSaving(true);
    setFailed(false);
    try {
      const delta = await saveGoal({ weeklyDays, focus });
      // 받은 배지는 바로 아래 화면에서 보여 주므로 봤다고 적는다.
      markBadgesSeen(delta.badges.map(badge => badge.code));
      setDone(delta);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    const first = !opened.hadPoints && done.points > 0;
    const heading = opened.editing ? "목표를 바꿨어요"
      : first ? "첫 도토리를 받았어요"
        : done.points > 0 ? `도토리 ${done.points.toLocaleString("ko-KR")}개를 받았어요` : "목표를 정했어요";
    return (
      <main className="page welcome">
        <div className="welcome-done">
          <div className="welcome-art"><Mascot pose="hello" width={120} /></div>
          <p className="welcome-kicker">{opened.editing ? "학습 목표" : "학습 목표를 정했어요"}</p>
          <h1 ref={title} tabIndex={-1}>{heading}</h1>
          <p className="welcome-lead">
            {opened.editing
              ? `지금부터 한 주에 ${weeklyDays}일로 세요.${done.weekGoalMet ? " 바꾼 목표로는 이번 주를 이미 채웠어요." : ""}`
              : "도토리는 문제를 풀고 개념을 통과할 때마다 쌓여요. 모이면 레벨이 오르고 배지를 받아요."}
          </p>
          <dl className="welcome-recap">
            {done.points > 0 && <div><dt>받은 도토리</dt><dd><Acorn size={20} />+{done.points.toLocaleString("ko-KR")}</dd></div>}
            <div><dt>한 주 목표</dt><dd>{weeklyDays}일</dd></div>
            <div><dt>먼저 볼 것</dt><dd>{focusLabel(focus)}</dd></div>
          </dl>
          {!opened.editing && <p className="welcome-first">{FIRST_STEP[focus].note}</p>}
          <div className="welcome-move">
            {opened.editing
              ? <Link className="btn btn-primary btn-large" to="/me">내 학습으로 돌아가기</Link>
              : <>
                <Link className="btn btn-primary btn-large" to={FIRST_STEP[focus].to}>{FIRST_STEP[focus].label}</Link>
                <Link className="btn btn-secondary btn-large" to="/">홈으로 가기</Link>
              </>}
          </div>
          {done.badges.length > 0 && <>
            <p className="welcome-with" id="welcome-with">함께 받은 배지</p>
            <ul className="celebrate-badges" aria-labelledby="welcome-with">
              {done.badges.map(badge => (
                <li key={badge.code}>
                  <BadgeMark code={badge.code} size={36} />
                  <div><strong>{badge.title}</strong><span>{badge.description}</span></div>
                </li>
              ))}
            </ul>
          </>}
        </div>
      </main>
    );
  }

  return (
    <main className="page welcome">
      <form className="welcome-form" onSubmit={submit}>
        <div className="welcome-progress">
          <p id="welcome-step"><span>{opened.editing ? "학습 목표 바꾸기" : "학습 목표 정하기"}</span><span>{step} / 2</span></p>
          <div className="bar-track is-thin" aria-hidden="true"><i style={{ width: `${step * 50}%` }} /></div>
        </div>

        {step === 1 ? <>
          <h1 id="welcome-title" ref={title} tabIndex={-1} aria-describedby="welcome-step">무엇을 하러 오셨나요?</h1>
          <p className="welcome-lead">{name} 님이 고른 것을 홈에서 먼저 보여 드려요. 고르지 않은 것도 언제든 할 수 있어요.</p>
          <div className="welcome-choices" role="radiogroup" aria-labelledby="welcome-title">
            {FOCUS_OPTIONS.map(option => (
              <label key={option.value} className="welcome-choice">
                <input type="radio" name="welcome-focus" value={option.value} checked={focus === option.value} onChange={() => setFocus(option.value)} />
                <IconTile icon={FOCUS_LOOK[option.value].icon} tone={FOCUS_LOOK[option.value].tone} />
                <span className="welcome-choice-text"><strong>{option.title}</strong><span>{option.line}</span></span>
              </label>
            ))}
          </div>
          <div className="welcome-move">
            {opened.editing && <Link className="btn btn-secondary" to="/me">그만두기</Link>}
            <button type="submit" className="btn btn-primary">다음</button>
          </div>
        </> : <>
          <h1 id="welcome-title" ref={title} tabIndex={-1} aria-describedby="welcome-step">한 주에 며칠 할까요?</h1>
          <p className="welcome-lead">도토리를 하나라도 얻은 날이 학습한 날이에요. 오늘의 5문제만 풀어도 하루가 채워져요.</p>
          <div className="welcome-choices is-days" role="radiogroup" aria-labelledby="welcome-title">
            {WEEKLY_OPTIONS.map(option => (
              <label key={option.value} className="welcome-choice">
                <input type="radio" name="welcome-days" value={option.value} checked={weeklyDays === option.value} onChange={() => setWeeklyDays(option.value)} />
                <span className="welcome-choice-text"><strong>한 주에 {option.title}</strong><span>{option.line}</span></span>
              </label>
            ))}
          </div>
          <p className="welcome-note">나중에 바꿀 수 있어요. 내 학습의 요약에서 언제든 고쳐요.</p>
          {failed && <Notice tone="danger">목표를 저장하지 못했어요. 잠시 뒤에 다시 눌러 주세요.</Notice>}
          <div className="welcome-move">
            <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>이전</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "저장하는 중" : opened.editing ? "저장하기" : "저장하고 시작하기"}</button>
          </div>
        </>}

        {!opened.editing && (
          <p className="welcome-skip">
            <button type="button" onClick={skip}>지금은 건너뛰기</button>
            <span>건너뛰면 한 주 5일, 금융 기초부터로 시작하고 홈에서 다시 정할 수 있어요.</span>
          </p>
        )}
      </form>
    </main>
  );
}
