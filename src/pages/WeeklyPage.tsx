import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { weeklyApi } from "../api/weekly";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import PageHead from "../components/ui/PageHead";
import SectionHead from "../components/ui/SectionHead";
import StatTile, { StatTiles } from "../components/ui/StatTile";
import ShareWeek from "../components/weekly/ShareWeek";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { dayLabel } from "../lib/day";
import { conceptPath } from "../lib/learnLinks";
import { againstBefore, weekRange, weeklyPath, type WeeklyReport } from "../lib/weekly";
import "../styles/progress.css";
import "../styles/weekly.css";

const BACK = { to: "/me", label: "내 학습" };
const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

/** 끝난 한 주를 돌아보는 화면. 보고 있는 주는 주소의 ?week= 에 남아, 메일의 링크로도 그 주가 열린다. */
export default function WeeklyPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const week = params.get("week");
  const { data, failed, reload } = useLoad(user ? `${user.id} ${week ?? ""}` : null, () => weeklyApi.report(week));

  return (
    <main className="page wk-page">
      <PageHead title="주간 리포트" lead="월요일부터 일요일까지 한 주를 돌아봐요." back={BACK} />
      {failed ? (
        <LoadError message="이 주의 리포트를 불러오지 못했어요." onRetry={reload} />
      ) : !data ? <PageSkeleton rows={4} label="리포트를 불러오는 중이에요" />
        : data.report ? <Report key={data.report.start} report={data.report} />
          : (
            <EmptyState title={`첫 리포트는 ${dayLabel(data.firstReportOn, true)}에 나와요`} pose="reading"
              action={<Link className="btn btn-primary" to="/today">오늘의 학습 풀기</Link>}>
              이번 주에 공부한 것을 모아서 보여 드릴게요.
            </EmptyState>
          )}
      {failed && week && <p className="wk-foot"><Link to={weeklyPath(null)}>가장 최근 리포트 보기</Link></p>}
    </main>
  );
}

function Report({ report }: { report: WeeklyReport }) {
  const [sharing, setSharing] = useState(false);
  const { before, improved, weak } = report;
  const goal = report.goalDays === null ? null
    : report.doneDays >= report.goalDays ? `목표 ${report.goalDays}일을 채웠어요.` : `목표는 ${report.goalDays}일이에요.`;
  const more = [
    report.exams > 0 && `투운사 모의고사 ${report.exams}번`,
    report.replays > 0 && `차트 복기 ${report.replays}번`,
    report.predictions > 0 && `예측 챌린지 ${report.predictions}판`,
  ].filter(Boolean).join(", ");

  return (
    <>
      <nav className="wk-weeks" aria-label="주 옮기기">
        <WeekLink week={report.previousWeek} label="앞 주" icon="prev" />
        <strong aria-live="polite">{weekRange(report.start, report.end)}</strong>
        <WeekLink week={report.nextWeek} label="다음 주" icon="next" />
      </nav>

      <section className="wk-top" aria-labelledby="wk-headline">
        <h2 id="wk-headline">{report.headline}</h2>
        <ol className="week-strip wk-days" aria-label="요일마다 학습한 날과 푼 문제">
          {report.days.map((day, index) => (
            <li key={day.date} className={day.studied ? "is-done" : undefined}>
              <span aria-hidden="true">{WEEKDAYS[index]}</span>
              <i aria-hidden="true">{day.studied && <Icon name="check" size={18} />}</i>
              <span aria-hidden="true">{day.answered > 0 ? `${day.answered}문제` : ""}</span>
              <span className="sr-only">{dayLabel(day.date, true)}, {day.studied ? "학습함" : "쉼"}{day.answered > 0 ? `, ${day.answered}문제` : ""}</span>
            </li>
          ))}
        </ol>
        {report.studied && <button type="button" className="btn btn-secondary btn-small" onClick={() => setSharing(true)}>그림으로 자랑하기</button>}
      </section>

      {report.studied && (
        <>
          <StatTiles className="wk-stats">
            <StatTile label="학습한 날" value={report.doneDays} unit="일" note={goal ?? againstBefore(report.doneDays, before?.doneDays, "일")} />
            <StatTile label="푼 문제" value={report.answered} unit="개" note={againstBefore(report.answered, before?.answered, "개")} />
            <StatTile label="맞힌 문제" value={report.correct} unit="개" note={report.percent !== null ? `푼 문제의 ${report.percent}%예요.` : undefined} />
            <StatTile label="이어서 학습" value={report.run} unit="일" note="쉬지 않고 이어 간 날이에요." />
          </StatTiles>
          {more && <p className="wk-more">{more}도 했어요.</p>}

          {(improved || weak) && (
            <section className="section" aria-labelledby="wk-change-title">
              <SectionHead id="wk-change-title" title="나아진 것과 더 볼 것" lead="같은 문제는 그날 처음 낸 답만 셌어요." />
              <ul className="rows">
                {improved && (
                  <li>
                    <div><h3>{improved.name}, 나아졌어요</h3><p>{improved.answered}문제를 풀어 {improved.percent}%를 맞혔어요. 한 주 전에는 {improved.beforePercent}%였어요.</p></div>
                  </li>
                )}
                {weak && (
                  <li>
                    <div>
                      <h3>{weak.name}, 한 번 더 봐요</h3>
                      <p>{weak.answered}문제를 풀어 {weak.percent}%를 맞혔어요.{weak.beforePercent !== null && ` 한 주 전에는 ${weak.beforePercent}%였어요.`}</p>
                    </div>
                    <Link className="btn btn-secondary btn-small" to={weak.path} aria-label={`${weak.name} 풀어 보기`}>풀어 보기</Link>
                  </li>
                )}
              </ul>
            </section>
          )}

          {report.concepts.length > 0 && (
            <section className="section" aria-labelledby="wk-concepts-title">
              <SectionHead id="wk-concepts-title" title={`새로 통과한 개념 ${report.concepts.length}개`} />
              <ul className="wk-concepts">
                {report.concepts.map(concept => <li key={concept.slug}><Link to={conceptPath(concept.slug)}>{concept.title}</Link></li>)}
              </ul>
            </section>
          )}
        </>
      )}

      {report.todos.length > 0 && (
        <section className="section" aria-labelledby="wk-todo-title">
          <SectionHead id="wk-todo-title" title="이번 주에 할 것 세 가지" />
          <ul className="rows">
            {report.todos.map(todo => (
              <li key={todo.path}>
                <div><h3>{todo.title}</h3><p>{todo.note}</p></div>
                <Link className="btn btn-secondary btn-small" to={todo.path} aria-label={`${todo.title}, ${todo.action}`}>{todo.action}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="wk-foot">월요일 아침에 메일로도 받을 수 있어요. <Link to="/settings#more">메일 설정 열기</Link></p>
      {sharing && <ShareWeek report={report} onClose={() => setSharing(false)} />}
    </>
  );
}

function WeekLink({ week, label, icon }: { week: string | null; label: string; icon: "prev" | "next" }) {
  if (!week) return <span className="wk-week-off" aria-hidden="true"><Icon name={icon} size={20} /></span>;
  return <Link className="wk-week" to={weeklyPath(week)} replace preventScrollReset aria-label={`${label} 리포트`}><Icon name={icon} size={20} /></Link>;
}
