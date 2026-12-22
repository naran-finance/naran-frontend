import { useState } from "react";
import { Link } from "react-router-dom";
import type { MockExamResult } from "../../api/certExam";

interface Props {
  result: MockExamResult;
  isAuthenticated: boolean;
  onClose: () => void;
  onOpenWrongNotes: () => void;
}

const VERDICT_LABEL: Record<MockExamResult["verdict"], string> = {
  PASS: "합격 기준 통과",
  FAIL: "합격 기준 미달",
  NOT_JUDGED: "판정하지 않음 (시간 초과)",
};

function reasonText(result: MockExamResult) {
  const { criteria } = result;
  if (result.verdict === "PASS") return "모든 과목과 전체 점수가 기준을 넘었습니다.";
  return result.failReasons.map(reason => {
    if (reason === "TIME_EXCEEDED") return "종료 시각이 지난 뒤 제출해 복습용으로만 채점했습니다.";
    if (reason === "SUBJECT_MINIMUM") {
      const failed = result.subjects.filter(s => s.failed).map(s => s.name).join(", ");
      return `과목 최저 기준 ${criteria.subjectMinPercent}%에 못 미친 과목: ${failed}.`;
    }
    return `전체 점수가 합격선 ${criteria.averagePassPercent}%에 못 미쳤습니다.`;
  }).join(" ");
}

function savedText(result: MockExamResult, isAuthenticated: boolean) {
  if (result.alreadySubmitted) return "이미 제출한 응시라 처음 제출한 답안의 결과를 보여 줍니다.";
  if (result.persisted) return "내 학습 기록에 저장했습니다.";
  if (isAuthenticated) return "시간이 지난 제출이라 기록에 저장하지 않았습니다.";
  return "로그인하지 않아 성적은 저장하지 않았습니다. 틀린 문항은 최근 60개까지 이 브라우저의 오답 노트에 남습니다.";
}

export default function MockExamReport({ result, isAuthenticated, onClose, onOpenWrongNotes }: Props) {
  const [onlyWrong, setOnlyWrong] = useState(true);
  const items = result.items
    .map((item, idx) => ({ item, number: idx + 1 }))
    .filter(({ item }) => !onlyWrong || !item.correct);
  const wrongCount = result.total - result.correctCount;

  return (
    <section className="cert-summary-panel" aria-labelledby="cert-exam-report-title">
      <div className="cert-summary-head">
        <div>
          <span className={`cert-pill ${result.verdict === "PASS" ? "is-good" : "is-warn"}`}>{VERDICT_LABEL[result.verdict]}</span>
          <h2 id="cert-exam-report-title">실전 모의고사 성적표</h2>
          <p>
            전체 {result.total}문항 중 {result.answered}문항 응답, {result.correctCount}문항 정답
            (합격선 {result.minimumCorrect}문항)
          </p>
          <p>{reasonText(result)}</p>
        </div>
        <div className="cert-score-big">{result.scorePercent}%</div>
      </div>

      <div className="cert-notice-banner" role="status">
        <span>{savedText(result, isAuthenticated)}</span>
        {!isAuthenticated && <Link to="/login" className="btn btn-secondary btn-small">로그인</Link>}
      </div>

      <div className="cert-review-list" role="group" aria-label="과목별 성적">
        {result.subjects.map(subject => (
          <article key={subject.code} className="cert-review-item">
            <div className="cert-stage-badges">
              <span className={`cert-pill ${subject.failed ? "is-warn" : "is-good"}`}>
                {subject.failed ? "과락" : "과목 기준 통과"}
              </span>
            </div>
            <h3>{subject.name}</h3>
            <div className="cert-review-answers">
              <span>정답 <strong>{subject.correctCount} / {subject.total}</strong></span>
              <span>득점률 <strong>{subject.scorePercent}%</strong></span>
              <span>과락 기준 {subject.minimumCorrect}문항</span>
            </div>
            <div
              className="cert-bar-track"
              role="progressbar"
              aria-label={`${subject.name} 득점률`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={subject.scorePercent}
            >
              <i style={{ width: `${subject.scorePercent}%` }} />
            </div>
            <p>{subject.units.map(unit => `${unit.name} ${unit.correctCount}/${unit.total}`).join(", ")}</p>
          </article>
        ))}
      </div>
      <p>{result.notice}</p>

      <div className="cert-seg-group" role="group" aria-label="해설 보기 범위">
        <button type="button" className={`cert-chip-btn${onlyWrong ? " is-active" : ""}`} aria-pressed={onlyWrong} onClick={() => setOnlyWrong(true)}>
          틀린 문항 ({wrongCount})
        </button>
        <button type="button" className={`cert-chip-btn${onlyWrong ? "" : " is-active"}`} aria-pressed={!onlyWrong} onClick={() => setOnlyWrong(false)}>
          전체 문항 ({result.total})
        </button>
      </div>

      {items.length === 0 ? (
        <div className="cert-empty-box"><h3>틀린 문항이 없습니다</h3></div>
      ) : (
        <div className="cert-review-list">
          {items.map(({ item, number }) => (
            <article key={item.questionId} className="cert-review-item">
              <div className="cert-stage-badges">
                <span className="cert-pill">Q{number}</span>
                <span className="cert-pill">{item.topic}</span>
                <span className={`cert-pill ${item.correct ? "is-good" : "is-warn"}`}>
                  {item.correct ? "정답" : item.selectedChoiceId ? "오답" : "미응답"}
                </span>
              </div>
              <h3>{item.prompt}</h3>
              <div className="cert-review-answers">
                <span>내 선택: <strong>{item.selectedChoiceText ?? "미응답"}</strong></span>
                <span>정답: <strong>{item.correctChoiceText}</strong></span>
              </div>
              <p>{item.explanation}</p>
              <div className="cert-takeaway"><strong>핵심 정리:</strong> {item.keyTakeaway}</div>
              {item.lawBasis && (
                <div className="cert-law-basis"><strong>적용 기준 ({result.referenceYear}):</strong> {item.lawBasis}</div>
              )}
              {item.simulatorLink && (
                <Link to={item.simulatorLink} className="cert-sim-link">
                  이 원리를 나란 시뮬레이터에서 확인하기 ({item.simulatorLabel ?? "열기"})
                </Link>
              )}
            </article>
          ))}
        </div>
      )}

      <div className="cert-stage-actions">
        <button type="button" className="btn btn-primary" onClick={onClose}>새 모의고사 준비하기</button>
        <button type="button" className="btn btn-secondary" onClick={onOpenWrongNotes}>오답 복습 노트 보기</button>
      </div>
    </section>
  );
}
