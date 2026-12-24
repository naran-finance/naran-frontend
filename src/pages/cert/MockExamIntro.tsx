import type { MockExamBlueprint } from "../../api/certExam";
import Notice from "../../components/ui/Notice";

interface Props {
  blueprint: MockExamBlueprint;
  isAuthenticated: boolean;
  starting: boolean;
  /** 이어 풀 시험이 있는데 불러오지 못한 상태. 새로 시작하면 그 답안은 사라진다. */
  hasUnfinished: boolean;
  onStart: () => void;
}

/** 시험을 시작하기 전에 알아야 할 것. 시간, 문제 수, 합격 기준은 모두 서버가 정한 값이다. */
export default function MockExamIntro({ blueprint, isAuthenticated, starting, hasUnfinished, onStart }: Props) {
  const { criteria } = blueprint;
  return (
    <>
      <section aria-labelledby="ct-exam-title">
        <div className="section-head"><h2 id="ct-exam-title">실제 시험처럼 시간을 재며 풀어요</h2></div>
        <dl className="stats">
          <div><dt>시험 시간</dt><dd>{blueprint.durationMinutes}분</dd><dd>시작하면 멈추지 않아요</dd></div>
          <div><dt>문제 수</dt><dd>{blueprint.paperCount}문제</dd><dd>모두 4지선다</dd></div>
          <div><dt>전체 합격선</dt><dd>{criteria.averagePassPercent}% 이상</dd><dd>모든 문제 가운데 맞힌 비율</dd></div>
          <div><dt>과목별 최저선</dt><dd>{criteria.subjectMinPercent}% 이상</dd><dd>한 과목이라도 못 미치면 불합격</dd></div>
        </dl>
        <h3 className="ct-exam-rules-title">시작하기 전에</h3>
        <ul className="ct-exam-rules">
          <li>새로고침하거나 다른 탭을 봐도 답안과 남은 시간이 이어져요.</li>
          <li>이 화면을 열어 두면 시간이 끝날 때 자동으로 제출돼요. 닫아 두었다가 {blueprint.submitGraceSeconds}초 넘게 늦으면 채점만 하고 합격 여부는 판정하지 않아요.</li>
          <li>시험이 끝나고 {blueprint.lateReviewHours}시간이 지나면 채점할 수 없어요.</li>
          <li>풀다가 그만둘 수 있어요. 그만두면 고른 답과 기록이 남지 않아요.</li>
          <li>{isAuthenticated ? "제시간에 처음 낸 답안만 내 기록에 저장돼요." : "로그인하지 않으면 성적은 저장되지 않고, 틀린 문제만 이 브라우저의 오답 복습에 남아요. 도토리는 로그인하고 시작한 시험에만 적혀요."}</li>
        </ul>
        {!blueprint.complete && <Notice tone="warn">문제가 모자라 계획한 {blueprint.plannedCount}문제 대신 {blueprint.paperCount}문제로 봐요. 같은 문제를 되풀이해 채우지 않아요.</Notice>}
        {!blueprint.available && <Notice tone="danger">지금은 실전 모의고사를 볼 수 없어요. 문제 풀기는 그대로 쓸 수 있어요.</Notice>}
        {hasUnfinished && <Notice tone="warn">불러오지 못한 시험이 남아 있어요. 새로 시작하면 그 답안은 지워져요.</Notice>}
        <div className="ct-actions">
          <button type="button" className="btn btn-primary" disabled={starting || !blueprint.available} onClick={onStart}>
            {starting ? "시험지를 만드는 중" : `${blueprint.durationMinutes}분 시험 시작하기`}
          </button>
        </div>
      </section>

      <section className="section" aria-labelledby="ct-plan-title">
        <div className="section-head"><h2 id="ct-plan-title">과목별 문제 수</h2></div>
        <ul className="tiles ct-plan">
          {blueprint.subjects.map(subject => (
            <li key={subject.code} className="tile">
              <h3>{subject.name}</h3>
              <p>{subject.paperCount}문제, 전체의 {subject.paperSharePercent}%{subject.paperCount !== subject.plannedCount && ` (계획 ${subject.plannedCount}문제)`}</p>
              <dl className="facts">
                {subject.units.map(unit => <div key={unit.code}><dt>{unit.name}</dt><dd>{unit.paperCount}문제</dd></div>)}
              </dl>
            </li>
          ))}
        </ul>
        <p className="page-note">{blueprint.notice}</p>
      </section>
    </>
  );
}
