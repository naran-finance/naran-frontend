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

const VERDICT_SHORT: Record<MockExamResult["verdict"], string> = {
  PASS: "합격",
  FAIL: "불합격",
  NOT_JUDGED: "판정 제외",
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
  const unansweredCount = result.total - result.answered;
  const failedSubjectCount = result.subjects.filter(subject => subject.failed).length;
  const isPass = result.verdict === "PASS";

  return (
    <section className="mex-panel" aria-labelledby="cert-exam-report-title">
      <div className="mex-head">
        <div className="mex-head-copy">
          <div className="mex-head-badges">
            <span className={`cert-pill ${isPass ? "is-good" : "is-warn"}`}>{VERDICT_LABEL[result.verdict]}</span>
            <span className="cert-pill">{result.referenceYear}</span>
            {result.timing === "LATE" && <span className="cert-pill is-warn">시간 초과 제출</span>}
          </div>
          <h2 id="cert-exam-report-title" className="mex-title">실전 모의고사 성적표</h2>
          <p className="mex-verdict-reason">{reasonText(result)}</p>
        </div>

        <div className="mex-report-score">
          <div className={`mex-report-score-num ${isPass ? "is-good" : "is-warn"}`}>{result.scorePercent}%</div>
          <span className="mex-report-score-sub">
            {result.correctCount} / {result.total}문항 (합격선 {result.criteria.averagePassPercent}%, {result.minimumCorrect}문항)
          </span>
        </div>
      </div>

      <div className="mex-metric-strip" role="group" aria-label="성적 요약">
        <div className="mex-metric-cell">
          <span className="mex-metric-label">최종 판정</span>
          <strong className={`mex-metric-value ${isPass ? "is-good" : "is-warn"}`}>{VERDICT_SHORT[result.verdict]}</strong>
          <span className="mex-metric-note">{VERDICT_LABEL[result.verdict]}</span>
        </div>
        <div className="mex-metric-cell">
          <span className="mex-metric-label">전체 득점률</span>
          <strong className="mex-metric-value">{result.scorePercent}%</strong>
          <span className="mex-metric-note">합격 기준 {result.criteria.averagePassPercent}% 이상</span>
        </div>
        <div className="mex-metric-cell">
          <span className="mex-metric-label">정답 / 응답</span>
          <strong className="mex-metric-value">{result.correctCount} / {result.total}</strong>
          <span className="mex-metric-note">응답 {result.answered}문항, 미응답 {unansweredCount}문항</span>
        </div>
        <div className="mex-metric-cell">
          <span className="mex-metric-label">과목 과락 판정</span>
          <strong className={`mex-metric-value ${failedSubjectCount > 0 ? "is-warn" : "is-good"}`}>
            {failedSubjectCount > 0 ? `과락 ${failedSubjectCount}과목` : "과락 없음"}
          </strong>
          <span className="mex-metric-note">과목 최저 {result.criteria.subjectMinPercent}% 미만 과락</span>
        </div>
      </div>

      <div className="mex-alert" role="status">
        <span>{savedText(result, isAuthenticated)}</span>
        {!isAuthenticated && <Link to="/login" className="btn btn-secondary btn-small">로그인</Link>}
      </div>

      <div className="mex-section-head">
        <h3 className="mex-section-title">과목별 성적 및 과락 판정</h3>
        <span className="mex-section-meta">과목별 {result.criteria.subjectMinPercent}% 미만 시 과락</span>
      </div>

      <div className="mex-subject-report-grid" role="group" aria-label="과목별 성적">
        {result.subjects.map(subject => (
          <article key={subject.code} className={`mex-subject-report-card${subject.failed ? " is-failed" : ""}`}>
            <div className="mex-subject-report-top">
              <span className="cert-pill is-accent">{subject.code}</span>
              <span className={`cert-pill ${subject.failed ? "is-warn" : "is-good"}`}>
                {subject.failed ? "과락 (기준 미달)" : "과목 기준 통과"}
              </span>
            </div>

            <h3>{subject.name}</h3>

            <div className="mex-subject-score-row">
              <strong>{subject.scorePercent}%</strong>
              <span>정답 {subject.correctCount} / {subject.total}문항</span>
            </div>

            <div
              className="mex-bar-wrap"
              role="progressbar"
              aria-label={`${subject.name} 득점률`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={subject.scorePercent}
            >
              <i className={`mex-bar-fill${subject.failed ? " is-failed" : ""}`} style={{ width: `${subject.scorePercent}%` }} />
              <span
                className="mex-bar-threshold"
                style={{ left: `${result.criteria.subjectMinPercent}%` }}
                aria-hidden="true"
              />
            </div>

            <div className="mex-subject-cutoff">
              <span>과락 기준 {result.criteria.subjectMinPercent}% ({subject.minimumCorrect}문항)</span>
              <span>{subject.failed ? "과락" : "통과"}</span>
            </div>

            <ul className="mex-unit-score-list" aria-label={`${subject.name} 세부 단원 점수`}>
              {subject.units.map(unit => (
                <li key={unit.code} className="mex-unit-score-row">
                  <span>{unit.name}</span>
                  <strong>{unit.correctCount}/{unit.total} ({unit.scorePercent}%)</strong>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <p className="mex-footnote">{result.notice}</p>

      <div className="mex-review-toolbar">
        <h3 className="mex-section-title">문항별 해설</h3>
        <div className="cert-seg-group" role="group" aria-label="해설 보기 범위">
          <button type="button" className={`cert-chip-btn${onlyWrong ? " is-active" : ""}`} aria-pressed={onlyWrong} onClick={() => setOnlyWrong(true)}>
            틀린 문항 ({wrongCount})
          </button>
          <button type="button" className={`cert-chip-btn${onlyWrong ? "" : " is-active"}`} aria-pressed={!onlyWrong} onClick={() => setOnlyWrong(false)}>
            전체 문항 ({result.total})
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="cert-empty-box"><h3>틀린 문항이 없습니다</h3></div>
      ) : (
        <div className="cert-review-list">
          {items.map(({ item, number }) => (
            <article key={item.questionId} className="cert-review-item">
              <div className="cert-stage-badges">
                <span className="cert-pill">Q{number}</span>
                <span className="cert-pill">{item.subjectName}</span>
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
              <p className="mex-review-explanation">{item.explanation}</p>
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
