import type { MockExamBlueprint } from "../../api/certExam";

interface Props {
  blueprint: MockExamBlueprint;
  isAuthenticated: boolean;
  starting: boolean;
  /** 이어 풀 시험이 있는데 불러오지 못한 상태. 새로 시작하면 그 답안은 사라진다. */
  hasUnfinished: boolean;
  onStart: () => void;
}

export default function MockExamIntro({ blueprint, isAuthenticated, starting, hasUnfinished, onStart }: Props) {
  const { criteria } = blueprint;
  return (
    <section className="cert-summary-panel" aria-labelledby="cert-exam-intro-title">
      <div className="cert-summary-head">
        <div>
          <span className="cert-pill is-accent">{blueprint.referenceYear}</span>
          <h2 id="cert-exam-intro-title">실전 모의고사</h2>
          <p>
            {blueprint.durationMinutes}분 동안 4지선다 {blueprint.paperCount}문항을 풉니다.
            과목마다 {criteria.subjectMinPercent}% 이상 맞히고 전체 {criteria.averagePassPercent}% 이상 맞히면 합격입니다.
          </p>
        </div>
      </div>

      {!blueprint.complete && (
        <div className="cert-notice-banner">
          <span>문항이 부족해 계획한 {blueprint.plannedCount}문항 대신 {blueprint.paperCount}문항으로 봅니다. 같은 문항을 반복해 채우지 않습니다.</span>
        </div>
      )}

      <div className="cert-review-list">
        {blueprint.subjects.map(subject => (
          <article key={subject.code} className="cert-review-item">
            <h3>{subject.name}</h3>
            <div className="cert-review-answers">
              <span>문항 수 <strong>{subject.paperCount}</strong> / 계획 {subject.plannedCount}</span>
              <span>비중 <strong>{subject.paperSharePercent}%</strong></span>
            </div>
            <p>{subject.units.map(unit => `${unit.name} ${unit.paperCount}`).join(", ")}</p>
          </article>
        ))}
      </div>

      <ul>
        <li>시작하면 시간이 멈추지 않습니다. 새로고침해도 답안과 남은 시간이 이어집니다.</li>
        <li>화면을 열어 두면 시간이 끝날 때 자동으로 제출합니다. 화면을 닫아 두었다면 종료 {blueprint.submitGraceSeconds}초 뒤부터는 채점만 하고 합격 여부를 판정하지 않습니다.</li>
        <li>종료 후 {blueprint.lateReviewHours}시간이 지나면 채점할 수 없습니다.</li>
        <li>
          {isAuthenticated
            ? "제시간에 낸 첫 제출만 내 기록에 저장합니다."
            : "로그인하지 않으면 성적은 저장하지 않고, 틀린 문항만 이 브라우저의 오답 노트에 남깁니다."}
        </li>
      </ul>
      <p>{blueprint.notice}</p>

      {!blueprint.available && (
        <div className="cert-notice-banner" role="status">
          <span>지금은 실전 모의고사를 이용할 수 없습니다. 연습 문제는 그대로 풀 수 있습니다.</span>
        </div>
      )}
      {hasUnfinished && (
        <div className="cert-notice-banner" role="status">
          <span>불러오지 못한 응시가 남아 있습니다. 새로 시작하면 그 답안은 지워집니다.</span>
        </div>
      )}
      <div className="cert-stage-actions">
        <button type="button" className="btn btn-primary" disabled={starting || !blueprint.available} onClick={onStart}>
          {starting ? "시험지를 만드는 중..." : `${blueprint.durationMinutes}분 모의고사 시작`}
        </button>
      </div>
    </section>
  );
}
