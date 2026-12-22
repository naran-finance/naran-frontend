import { Link } from "react-router-dom";
import type { CertOverviewResponse, CertSubjectCode } from "../../api/types";
import Tag from "../ui/Tag";
import type { SetLink } from "./SetResult";

/** 시험 과목 소개. 로그인했으면 과목마다 얼마나 풀었는지도 보여 준다. */
export default function SubjectList({ overview, current, linkTo }: {
  overview: CertOverviewResponse;
  /** 지금 고른 과목. 전체면 "ALL" */
  current: string;
  linkTo: (subject: CertSubjectCode) => SetLink;
}) {
  const { authenticated, solvedQuestionCount, totalQuestions, overallAccuracyPercent } = overview;
  return (
    <section className="section" aria-labelledby="ct-subjects-title">
      <div className="section-head">
        <h2 id="ct-subjects-title">{authenticated ? "과목별 진도" : "시험 과목"}</h2>
        {authenticated && (
          <p>{solvedQuestionCount > 0 ? `전체 ${totalQuestions}문제 가운데 ${solvedQuestionCount}문제를 풀었고, 정답률은 ${overallAccuracyPercent ?? 0}%예요.` : `전체 ${totalQuestions}문제가 있어요. 풀기 시작하면 과목별 진도가 여기에 쌓여요.`}</p>
        )}
      </div>
      <ul className="rows ct-subjects">
        {overview.subjects.map(subject => {
          const percent = subject.totalCount > 0 ? Math.round((subject.solvedCount / subject.totalCount) * 100) : 0;
          return (
            <li key={subject.code}>
              <div>
                <h3>{subject.name}</h3>
                <p>{subject.description}</p>
                <p>{subject.examWeightInfo}</p>
                {authenticated && (
                  <div className="ct-progress">
                    <div className="bar-track" role="progressbar" aria-label={`${subject.name} 진도`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                      <i style={{ width: `${percent}%` }} />
                    </div>
                    <span>{subject.solvedCount} / {subject.totalCount}문제{subject.wrongPendingCount > 0 && `, 틀린 문제 ${subject.wrongPendingCount}개`}</span>
                  </div>
                )}
              </div>
              {current === subject.code ? <Tag>푸는 중</Tag> : <Link className="btn btn-secondary btn-small" {...linkTo(subject.code)}>이 과목 풀기</Link>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
