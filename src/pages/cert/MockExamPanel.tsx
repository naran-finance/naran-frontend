import { useEffect, useRef } from "react";
import type { CertGradedItem } from "../../api/types";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import Notice from "../../components/ui/Notice";
import { useToast } from "../../hooks/useToast";
import MockExamIntro from "./MockExamIntro";
import MockExamReport from "./MockExamReport";
import MockExamRunner from "./MockExamRunner";
import { useMockExam } from "./useMockExam";

interface Props {
  /** 다른 탭을 보는 동안에도 시간은 흐르므로 숨겨 둘 뿐 지우지 않는다. */
  active: boolean;
  isAuthenticated: boolean;
  onSubmitted: (items: CertGradedItem[]) => void;
  onRunningChange: (running: boolean) => void;
  /** 성적표를 보여 주기 시작하거나 닫을 때 부른다. */
  onReportChange: (shown: boolean) => void;
  onOpenWrongNotes: () => void;
}

/** 실전 모의고사: 안내, 응시, 성적표를 차례로 보여 준다. */
export default function MockExamPanel({ active, isAuthenticated, onSubmitted, onRunningChange, onReportChange, onOpenWrongNotes }: Props) {
  const exam = useMockExam({ onSubmitted });
  const { loading } = exam;
  const running = exam.paper !== null;
  const reported = !running && exam.result !== null;
  const jump = useRef(false);
  const toast = useToast();

  // 이어 볼 시험을 읽는 동안에는 시험 중인지 아직 모르므로 알리지 않는다.
  useEffect(() => {
    if (!loading) onRunningChange(running);
  }, [loading, running, onRunningChange]);

  useEffect(() => onReportChange(reported), [reported, onReportChange]);

  const problem = exam.error && (
    <Notice
      tone="danger"
      action={(exam.resumeFailed || !exam.blueprint) && !loading
        && <button type="button" className="btn btn-secondary btn-small" onClick={exam.reload}>다시 불러오기</button>}
    >
      {exam.error}
    </Notice>
  );

  return (
    <div className="ct-tab" hidden={!active}>
      {!exam.paper && problem}
      {loading ? <PageSkeleton variant="article" label="모의고사를 불러오는 중입니다" />
        : exam.paper ? (
          <MockExamRunner
            active={active}
            paper={exam.paper}
            answers={exam.answers}
            currentIdx={exam.currentIdx}
            remainingMs={exam.remainingMs}
            timeUp={exam.timeUp}
            submitting={exam.submitting}
            saveFailed={exam.saveFailed}
            problem={problem}
            jump={jump}
            onSelect={exam.selectAnswer}
            onGoTo={exam.goTo}
            onSubmit={exam.submit}
            onAbandon={() => {
              if (!exam.abandon()) return;
              toast.show("기록을 남기지 않고 모의고사를 그만뒀어요");
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
          />
        ) : exam.result ? (
          <MockExamReport
            result={exam.result}
            isAuthenticated={isAuthenticated}
            onClose={() => { exam.closeResult(); window.scrollTo({ top: 0, behavior: "instant" }); }}
            onOpenWrongNotes={onOpenWrongNotes}
          />
        ) : exam.blueprint ? (
          <MockExamIntro
            blueprint={exam.blueprint}
            isAuthenticated={isAuthenticated}
            starting={exam.starting}
            hasUnfinished={exam.resumeFailed}
            onStart={() => {
              jump.current = true;
              // 시험지가 열릴 때 바로 알려 페이지 머리말이 함께 접히게 한다. 접힌 뒤의 자리로 옮겨야 첫 문제 글이 가려지지 않는다.
              void exam.start(() => onRunningChange(true));
            }}
          />
        ) : !problem && <LoadError message="모의고사 안내를 불러오지 못했어요." onRetry={exam.reload} />}
      {toast.node}
    </div>
  );
}
