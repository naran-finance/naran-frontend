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
    <section className="mex-panel" aria-labelledby="cert-exam-intro-title">
      <div className="mex-head">
        <div className="mex-head-copy">
          <div className="mex-head-badges">
            <span className="cert-pill is-accent">{blueprint.referenceYear}</span>
            <span className="cert-pill">4지선다 실전 형식</span>
          </div>
          <h2 id="cert-exam-intro-title" className="mex-title">투자자산운용사 실전 모의고사</h2>
          <p className="mex-subtitle">
            {blueprint.durationMinutes}분 동안 4지선다 {blueprint.paperCount}문항을 풉니다.
            과목마다 {criteria.subjectMinPercent}% 이상 맞히고 전체 {criteria.averagePassPercent}% 이상 맞히면 합격입니다.
          </p>
        </div>
      </div>

      <div className="mex-metric-strip" role="group" aria-label="시험 기본 구성">
        <div className="mex-metric-cell">
          <span className="mex-metric-label">시험 시간</span>
          <strong className="mex-metric-value">{blueprint.durationMinutes}분</strong>
          <span className="mex-metric-note">종료 후 {blueprint.submitGraceSeconds}초 유예</span>
        </div>
        <div className="mex-metric-cell">
          <span className="mex-metric-label">출제 문항</span>
          <strong className="mex-metric-value">{blueprint.paperCount}문항</strong>
          <span className="mex-metric-note">
            {blueprint.complete ? "계획 문항 수 충족" : `계획 ${blueprint.plannedCount}문항`}
          </span>
        </div>
        <div className="mex-metric-cell">
          <span className="mex-metric-label">전체 합격 기준</span>
          <strong className="mex-metric-value">{criteria.averagePassPercent}% 이상</strong>
          <span className="mex-metric-note">전체 정답 비율 기준</span>
        </div>
        <div className="mex-metric-cell">
          <span className="mex-metric-label">과목 과락 기준</span>
          <strong className="mex-metric-value">{criteria.subjectMinPercent}% 미만</strong>
          <span className="mex-metric-note">과목별 최저 정답률</span>
        </div>
      </div>

      {!blueprint.complete && (
        <div className="mex-alert is-warn" role="status">
          <span>문항이 부족해 계획한 {blueprint.plannedCount}문항 대신 {blueprint.paperCount}문항으로 봅니다. 같은 문항을 반복해 채우지 않습니다.</span>
        </div>
      )}

      <div className="mex-section-head">
        <h3 className="mex-section-title">과목별 출제 구성</h3>
        <span className="mex-section-meta">세부 단원별 배정 문항 수</span>
      </div>

      <div className="mex-blueprint-list">
        {blueprint.subjects.map(subject => (
          <article key={subject.code} className="mex-blueprint-row">
            <div className="mex-blueprint-top">
              <div className="mex-blueprint-name">
                <span className="cert-pill is-accent">{subject.code}</span>
                <h3>{subject.name}</h3>
              </div>
              <div className="mex-blueprint-counts">
                <span>문항 수 <strong>{subject.paperCount}문항</strong>{subject.paperCount !== subject.plannedCount ? ` (계획 ${subject.plannedCount})` : ""}</span>
                <span>비중 <strong>{subject.paperSharePercent}%</strong></span>
              </div>
            </div>
            <div className="cert-bar-track" aria-hidden="true">
              <i style={{ width: `${subject.paperSharePercent}%` }} />
            </div>
            <div className="mex-unit-tags" aria-label={`${subject.name} 세부 단원`}>
              {subject.units.map(unit => (
                <span key={unit.code} className="mex-unit-tag">
                  <span>{unit.name}</span>
                  <strong>{unit.paperCount}문항</strong>
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div className="mex-rules-box">
        <h3 className="mex-section-title">응시 전 유의사항</h3>
        <ul className="mex-rules-list">
          <li>시작하면 시간이 멈추지 않습니다. 새로고침해도 답안과 남은 시간이 이어집니다.</li>
          <li>화면을 열어 두면 시간이 끝날 때 자동으로 제출합니다. 화면을 닫아 두었다면 종료 {blueprint.submitGraceSeconds}초 뒤부터는 채점만 하고 합격 여부를 판정하지 않습니다.</li>
          <li>종료 후 {blueprint.lateReviewHours}시간이 지나면 채점할 수 없습니다.</li>
          <li>
            {isAuthenticated
              ? "제시간에 낸 첫 제출만 내 기록에 저장합니다."
              : "로그인하지 않으면 성적은 저장하지 않고, 틀린 문항만 이 브라우저의 오답 노트에 남깁니다."}
          </li>
        </ul>
        <p className="mex-footnote">{blueprint.notice}</p>
      </div>

      {!blueprint.available && (
        <div className="mex-alert is-danger" role="status">
          <span>지금은 실전 모의고사를 이용할 수 없습니다. 연습 문제는 그대로 풀 수 있습니다.</span>
        </div>
      )}
      {hasUnfinished && (
        <div className="mex-alert is-warn" role="status">
          <span>불러오지 못한 응시가 남아 있습니다. 새로 시작하면 그 답안은 지워집니다.</span>
        </div>
      )}

      <div className="mex-intro-cta">
        <span className="mex-intro-cta-note">
          시작 버튼을 누르면 서버 기준으로 시험 시간이 즉시 시작됩니다.
        </span>
        <button type="button" className="btn btn-primary" disabled={starting || !blueprint.available} onClick={onStart}>
          {starting ? "시험지를 만드는 중..." : `${blueprint.durationMinutes}분 모의고사 시작`}
        </button>
      </div>
    </section>
  );
}
