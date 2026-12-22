import type { AdminAnalytics, AdminOverview } from "../../api/types";
import { dayLabel } from "../../lib/day";
import Segmented from "../ui/Segmented";
import DayBars from "./DayBars";
import { count } from "./text";
import { useAddress } from "./useAddress";

const SPANS = [
  { value: "7", label: "7일" },
  { value: "14", label: "14일" },
  { value: "30", label: "30일" },
];

/** 날짜별 가입과 학습. 한 번에 30일을 받아 두고 고른 기간만큼 잘라 보여 준다. */
export default function Activity({ trend, overview }: { trend: AdminAnalytics; overview: AdminOverview | null }) {
  const { params, change } = useAddress();
  const span = SPANS.find(item => item.value === params.get("days"))?.value ?? "14";
  const series = trend.series.slice(-Number(span));
  const valuesOf = (name: "signups" | "quizAttempts" | "assessments") => series.map(day => ({ date: day.date, value: day[name] }));

  return (
    <section className="section">
      <div className="section-head">
        <h2>날짜별 가입과 학습</h2>
        <Segmented label="기간" options={SPANS} value={span} onChange={value => change({ days: value === "14" ? null : value })} />
        <p>
          문제 풀이는 회원이 채점받은 횟수예요. 오늘의 학습은 하루치를 다 풀면 한 번, 투운사 시험은 한 문제씩 바로 채점하면 문제마다 한 번으로 세고, 단계별 퀴즈와 비회원의 풀이는 세지 않아요.
          {overview && ` 지금까지 문제 풀이 ${count(overview.quizAttempts, "회")}, 성향 진단 ${count(overview.completedAssessments, "회")}예요.`}
        </p>
      </div>
      <div className="ad-charts">
        <DayBars title="가입" unit="명" days={valuesOf("signups")} />
        <DayBars title="문제 풀이" unit="회" days={valuesOf("quizAttempts")} />
        <DayBars title="성향 진단" unit="회" days={valuesOf("assessments")} />
      </div>
      <details className="fold">
        <summary>날짜별 숫자 보기</summary>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="날짜별 숫자">
          <table className="table">
            <thead><tr><th scope="col">날짜</th><th scope="col">가입</th><th scope="col">문제 풀이</th><th scope="col">성향 진단</th><th scope="col">받은 의견</th></tr></thead>
            <tbody>
              {series.toReversed().map(day => (
                <tr key={day.date}>
                  <th scope="row">{dayLabel(day.date, true)}</th>
                  <td>{count(day.signups)}</td>
                  <td>{count(day.quizAttempts)}</td>
                  <td>{count(day.assessments)}</td>
                  <td>{count(day.inquiries)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
