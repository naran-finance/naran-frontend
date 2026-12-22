import type { ProfileResponse } from "../../api/types";
import { PROFILES, profileOf } from "./profiles";
import { diagnosedOn } from "./when";

/** 성향 이름과 한 줄 뜻, 다섯 단계에서의 자리 */
export default function Outcome({ profile, answeredAt }: { profile: ProfileResponse; answeredAt: string }) {
  return (
    <section className="panel dg-outcome" aria-labelledby="dg-outcome">
      <h2 id="dg-outcome">{profile.profileLabel}</h2>
      <p>{profileOf(profile.profileType)?.meaning}</p>
      <ol className="dg-scale" aria-label="다섯 단계에서 내 자리">
        {PROFILES.map(({ grade, label }) => (
          <li key={grade} aria-current={grade === profile.profileGrade ? "true" : undefined}><i /><span>{label}</span></li>
        ))}
      </ol>
      <dl className="facts">
        <div><dt>등급</dt><dd>{PROFILES.length}단계 중 {profile.profileGrade}등급</dd></div>
        <div><dt>성향 점수</dt><dd>100점 만점에 {profile.totalScore}점</dd></div>
        <div><dt>답한 날</dt><dd>{diagnosedOn(answeredAt)}</dd></div>
      </dl>
      <p className="dg-aside">등급은 숫자가 작을수록, 점수는 클수록 위험을 더 받아들이는 쪽이에요. 점수가 높다고 더 좋은 결과는 아니에요.</p>
    </section>
  );
}
