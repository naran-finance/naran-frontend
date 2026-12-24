import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import type { MockExamResult } from "../../api/certExam";
import ReviewList from "../../components/cert/ReviewList";
import { subjectNumber } from "../../components/cert/certText";
import { GUEST_NOTES_MAX } from "../../components/cert/guestWrongNotes";
import Notice from "../../components/ui/Notice";
import Tag from "../../components/ui/Tag";
import { scrollBehavior } from "../../lib/motion";

interface Props {
  result: MockExamResult;
  isAuthenticated: boolean;
  onClose: () => void;
  onOpenWrongNotes: () => void;
}

const VERDICT: Record<MockExamResult["verdict"], string> = {
  PASS: "합격 기준을 넘었어요",
  FAIL: "합격 기준에 못 미쳤어요",
  NOT_JUDGED: "합격 여부는 판정하지 않았어요",
};

function reasonText(result: MockExamResult) {
  const { criteria } = result;
  if (result.verdict === "PASS") return "전체 점수와 모든 과목이 기준을 넘었어요.";
  return result.failReasons.map(reason => {
    if (reason === "TIME_EXCEEDED") return "시간이 지난 뒤 제출해 복습용으로만 채점했어요.";
    if (reason === "SUBJECT_MINIMUM") {
      const failed = result.subjects.filter(subject => subject.failed).map(subject => subjectNumber(subject.code)).join(", ");
      return `과목별 최저선 ${criteria.subjectMinPercent}%에 못 미친 과목이 있어요: ${failed}.`;
    }
    return `전체 점수가 합격선 ${criteria.averagePassPercent}%보다 낮아요.`;
  }).join(" ");
}

function savedText(result: MockExamResult, isAuthenticated: boolean) {
  if (result.alreadySubmitted) return "이미 제출한 시험이라 처음 낸 답안의 결과를 보여 드려요.";
  if (result.persisted) return "내 학습 기록에 저장했어요.";
  if (isAuthenticated) return "시간이 지난 뒤 제출해 기록에는 저장하지 않았어요.";
  return `로그인하지 않아 성적은 저장하지 않았어요. 틀린 문제는 최근 ${GUEST_NOTES_MAX}개까지 이 브라우저의 오답 복습에 남아요.`;
}

/**
 * 모의고사 성적표. 합격 여부, 과목과 단원별 점수, 문제별 해설 순서로 보여 준다.
 * 답하지 않은 문제는 틀린 문제와 따로 세어 보여 주고, 해설은 과목마다 접어 둔다.
 */
export default function MockExamReport({ result, isAuthenticated, onClose, onOpenWrongNotes }: Props) {
  const { pathname, search } = useLocation();
  const { criteria, wrongCount, unansweredCount } = result;
  // 오답 복습에는 답을 골라 틀린 문제만 모인다. 회원은 기록에 저장됐을 때만, 비회원은 이 브라우저에 남는다.
  const hasWrongNotes = wrongCount > 0 && (result.persisted || !isAuthenticated);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, []);

  return (
    <div className="ct-result">
      <h2 ref={title} tabIndex={-1}>{VERDICT[result.verdict]}</h2>
      <p>{reasonText(result)}</p>
      <dl className="stats">
        <div>
          <dt>전체 점수</dt>
          <dd className={result.scorePercent >= criteria.averagePassPercent ? "is-good" : "is-bad"}>{result.scorePercent}%</dd>
          <dd>합격선 {criteria.averagePassPercent}%</dd>
        </div>
        <div>
          <dt>맞힌 문제</dt>
          <dd>{result.correctCount} / {result.total}</dd>
          <dd>{result.minimumCorrect}문제부터 합격선</dd>
        </div>
        <div>
          <dt>틀린 문제</dt>
          <dd>{wrongCount}</dd>
          <dd>답을 골랐지만 틀린 문제예요</dd>
        </div>
        <div>
          <dt>답하지 않은 문제</dt>
          <dd>{unansweredCount}</dd>
          <dd>{unansweredCount > 0 ? "틀린 것으로 채점했지만 오답 복습에는 넣지 않았어요" : "모두 답했어요"}</dd>
        </div>
      </dl>
      <Notice action={!isAuthenticated && <Link className="btn btn-secondary btn-small" to="/login" state={{ from: pathname + search }}>로그인</Link>}>
        {savedText(result, isAuthenticated)}
      </Notice>
      <div className="ct-actions">
        {hasWrongNotes && <button type="button" className="btn btn-primary" onClick={onOpenWrongNotes}>오답 복습</button>}
        <button type="button" className={hasWrongNotes ? "btn btn-secondary" : "btn btn-primary"} onClick={onClose}>새 모의고사 준비하기</button>
      </div>

      <section className="section" aria-labelledby="ct-score-title">
        <div className="section-head">
          <h2 id="ct-score-title">과목별 점수</h2>
          <p>막대의 세로선이 과목별 최저선 {criteria.subjectMinPercent}%예요.</p>
        </div>
        <ul className="tiles ct-plan">
          {result.subjects.map(subject => (
            <li key={subject.code} className="tile">
              <h3>{subject.name}</h3>
              <p className="ct-subject-score">
                <strong>{subject.scorePercent}%</strong>
                {subject.total}문제 중 {subject.correctCount}문제
                <Tag tone={subject.failed ? "danger" : "good"}>{subject.failed ? "과락" : "통과"}</Tag>
              </p>
              <p className="ct-subject-count">틀린 문제 {subject.wrongCount}개, 답하지 않은 문제 {subject.unansweredCount}개</p>
              <div
                className={subject.failed ? "ct-score is-failed" : "ct-score"}
                role="img"
                aria-label={`${subject.name} ${subject.scorePercent}%, 최저선 ${criteria.subjectMinPercent}%(${subject.minimumCorrect}문제)`}
              >
                <div className="bar-track"><i style={{ width: `${subject.scorePercent}%` }} /></div>
                <span style={{ left: `${criteria.subjectMinPercent}%` }} />
              </div>
              <dl className="facts">
                {subject.units.map(unit => <div key={unit.code}><dt>{unit.name}</dt><dd>{unit.correctCount} / {unit.total}</dd></div>)}
              </dl>
            </li>
          ))}
        </ul>
        <p className="page-note">{result.notice}</p>
      </section>

      <ReviewList items={result.items.map((item, index) => ({ number: index + 1, item }))} bySubject />
    </div>
  );
}
