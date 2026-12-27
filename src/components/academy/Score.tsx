import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useMembership } from "../../context/MembershipContext";
import { useToast } from "../../hooks/useToast";
import { scrollBehavior } from "../../lib/motion";

/** 점수, 연속 정답, 맞힌 문제 수와 기록이 남는 곳. 기록을 지울 때는 한 번 더 묻는다. */
export default function Score({ correct, total, onReset }: {
  /** 지금 보는 탭에서 맞힌 문제 수 */
  correct: number;
  total: number;
  onReset: () => void;
}) {
  const { score, streak, quizzes, offers, resetProgress } = useMembership();
  const { user } = useAuth();
  const [asking, setAsking] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const started = Object.keys(quizzes).length + Object.keys(offers).length > 0;

  useEffect(() => {
    if (!asking) return;
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, [asking]);

  function close() {
    setAsking(false);
    row.current?.focus({ preventScroll: true });
  }

  function reset() {
    resetProgress();
    onReset();
    close();
    toast.show("푼 기록을 지웠어요");
  }

  return (
    <>
      <div ref={row} className="ac-score" role="group" aria-label="내 기록" tabIndex={-1}>
        <dl>
          <div><dt>점수</dt><dd>{score.toLocaleString("ko-KR")}점</dd></div>
          <div><dt>연속 정답</dt><dd>{streak}번</dd></div>
          <div><dt>맞힌 문제</dt><dd>{correct} / {total}</dd></div>
        </dl>
        {started && !asking && <button type="button" className="ac-link" onClick={() => setAsking(true)}>기록 지우기</button>}
        <p className="ac-basis">
          {user ? "점수와 푼 기록은 계정에 저장되지 않고 이 브라우저에만 남아요. 로그아웃하면 지워져요." : "점수와 푼 기록은 이 브라우저에만 남아요."}
        </p>
      </div>
      {asking && (
        <div ref={box} className="panel ac-confirm" role="group" aria-labelledby="ac-confirm-title" tabIndex={-1}>
          <h2 id="ac-confirm-title">푼 기록을 모두 지울까요?</h2>
          <p>점수와 연속 정답, 단계별 퀴즈와 투자 사기 가려내기에서 맞힌 문제가 모두 지워져요. 되돌릴 수 없어요.</p>
          <div className="ac-actions">
            <button type="button" className="btn btn-danger" onClick={reset}>기록 지우기</button>
            <button type="button" className="btn btn-secondary" onClick={close}>그대로 두기</button>
          </div>
        </div>
      )}
      {toast.node}
    </>
  );
}
