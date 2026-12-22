import { useEffect } from "react";
import { PageSkeleton } from "../../components/Skeleton";
import type { CertGradedItem } from "../../api/types";
import MockExamIntro from "./MockExamIntro";
import MockExamReport from "./MockExamReport";
import MockExamRunner from "./MockExamRunner";
import { useMockExam } from "./useMockExam";
import "../../styles/cert-mock-exam.css";

interface Props {
  /** 다른 탭을 보는 동안에도 시간은 흐르므로 숨겨 둘 뿐 지우지 않는다. */
  active: boolean;
  isAuthenticated: boolean;
  onSubmitted: (items: CertGradedItem[]) => void;
  onRunningChange: (running: boolean) => void;
  onOpenWrongNotes: () => void;
}

/** 실전 모의고사: 안내, 응시, 성적표를 차례로 보여 준다. */
export default function MockExamPanel({ active, isAuthenticated, onSubmitted, onRunningChange, onOpenWrongNotes }: Props) {
  const exam = useMockExam({ onSubmitted });
  const running = exam.paper !== null;

  useEffect(() => {
    onRunningChange(running);
  }, [running, onRunningChange]);

  return (
    <div className="mex-root" hidden={!active}>
      {exam.error && (
        <div className="mex-alert is-danger" role="alert">
          <span>{exam.error}</span>
          {(exam.resumeFailed || !exam.blueprint) && !exam.loading && (
            <button type="button" className="btn btn-secondary btn-small" onClick={exam.reload}>다시 불러오기</button>
          )}
        </div>
      )}
      {exam.loading ? (
        <div className="cert-stage-card"><PageSkeleton rows={4} /></div>
      ) : exam.paper ? (
        <MockExamRunner
          active={active}
          paper={exam.paper}
          answers={exam.answers}
          currentIdx={exam.currentIdx}
          remainingMs={exam.remainingMs}
          timeUp={exam.timeUp}
          submitting={exam.submitting}
          saveFailed={exam.saveFailed}
          onSelect={exam.selectAnswer}
          onGoTo={exam.goTo}
          onSubmit={exam.submit}
        />
      ) : exam.result ? (
        <MockExamReport
          result={exam.result}
          isAuthenticated={isAuthenticated}
          onClose={exam.closeResult}
          onOpenWrongNotes={onOpenWrongNotes}
        />
      ) : exam.blueprint ? (
        <MockExamIntro
          blueprint={exam.blueprint}
          isAuthenticated={isAuthenticated}
          starting={exam.starting}
          hasUnfinished={exam.resumeFailed}
          onStart={exam.start}
        />
      ) : null}
    </div>
  );
}
