import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { PredictSummary } from "../../api/predictRecords";
import { whenLabel } from "../../lib/day";
import { tone } from "../../lib/format";
import { rateLabel, tallyLabel, type Tally } from "../../lib/labRecord";
import { signedChange } from "../../lib/predictRound";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import Notice from "../ui/Notice";
import ProgressBar from "../ui/ProgressBar";
import Tag from "../ui/Tag";
import LuckCheck from "./LuckCheck";
import { directionLabel, type Score } from "./round";

/** 최근 기록에서 처음에 보여 주는 줄 수 */
const SHOWN = 5;

export interface RecordLoad {
  data: PredictSummary | null;
  failed: boolean;
  reload: () => void;
}

/** 내 기록. 회원은 계정에 남은 답을, 비회원은 이 기기에서 센 횟수를 본다. */
export default function MyRecord({ signedIn, record, score }: { signedIn: boolean; record: RecordLoad; score: Score }) {
  return (
    <section className="section pr-mine" aria-labelledby="pr-mine-title">
      <div className="section-head">
        <h2 id="pr-mine-title">내 기록{signedIn && record.data?.sampleOnly && record.data.total > 0 && <Tag>예시 자료</Tag>}</h2>
        {signedIn && <p>로그인한 채로 낸 답만 세요. 같은 문제에 다시 답해도 처음 낸 답만 남아요.</p>}
      </div>
      {signedIn ? <Account record={record} /> : <Device score={score} />}
      <p className="pr-fine">이 기기에서 센 횟수는 로그인해도 계정으로 옮기지 않아요. 서버에 남은 기록이 아니라서 맞는지 확인할 수 없어요.{signedIn && " 로그아웃하면 지워져요."}</p>
    </section>
  );
}

function Device({ score }: { score: Score }) {
  const { pathname, search } = useLocation();
  return (
    <>
    <LuckCheck total={score.played} correct={score.wins} />
    <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: pathname + search }}>로그인</Link>}>
      {score.played > 0
        ? <>이 기기에서 <strong>{score.played.toLocaleString("ko-KR")}번 중 {score.wins.toLocaleString("ko-KR")}번</strong> 맞혔어요. </>
        : "아직 푼 문제가 없어요. "}
      로그인하면 계정에 남아요. 정답률과 방향별, 기간별 기록을 어느 기기에서나 볼 수 있어요.
    </Notice>
    </>
  );
}

function Account({ record }: { record: RecordLoad }) {
  const [all, setAll] = useState(false);
  const { data } = record;
  if (!data) {
    return record.failed
      ? <LoadError message="내 기록을 불러오지 못했어요." onRetry={record.reload} />
      : <PageSkeleton rows={2} label="내 기록을 불러오는 중이에요" />;
  }
  if (data.total === 0) {
    return <div className="empty"><p>아직 계정에 남은 답이 없어요. 위 차트에서 방향을 고르면 여기에 쌓여요.</p></div>;
  }
  const recent = all ? data.recent : data.recent.slice(0, SHOWN);
  const mixed = data.byData.every(row => row.total > 0);
  return (
    <>
      <LuckCheck total={data.total} correct={data.correct} />
      <dl className="stats">
        <div>
          <dt>정답률</dt>
          {data.rate === null ? (
            <>
              <dd className="pr-soon">{data.minForRate}번을 채우면 보여 드려요</dd>
              <dd className="pr-fill">
                <ProgressBar value={data.total} max={data.minForRate} label="정답률을 보여 드리기까지 푼 문제" />
                <span>{data.minForRate}번 중 {data.total}번 풀었어요</span>
              </dd>
            </>
          ) : (
            <>
              <dd>{rateLabel(data.rate)}</dd>
              <dd>{tallyLabel(data)} 맞혔어요</dd>
            </>
          )}
        </div>
        <div>
          <dt>이어서 맞힌 횟수</dt>
          <dd>{data.streak.current}번</dd>
          <dd>가장 길 때는 {data.streak.best}번이었어요</dd>
        </div>
      </dl>

      <div className="pr-split">
        <Breakdown title="방향별" rows={data.byDirection.map(row => ({ ...row, label: directionLabel(row.direction) }))} />
        <Breakdown title="기간별" rows={data.byDays.map(row => ({ ...row, label: `${row.bucket / 5}주 뒤` }))} />
        {mixed && <Breakdown title="자료별" rows={data.byData.map(row => ({ ...row, label: row.sample ? "예시" : "실제" }))} />}
      </div>

      <h3 className="pr-sub">최근 기록</h3>
      <ol className="rows pr-recent">
        {recent.map((item, index) => (
          <li key={`${item.answeredAt}-${index}`}>
            <div>
              <strong>{item.sample ? `${item.days}일` : `${item.days / 5}주`} 뒤 {directionLabel(item.direction)} {mixed && item.sample && <Tag>예시</Tag>}</strong>
              <span>{whenLabel(item.answeredAt)}</span>
            </div>
            <span className="pr-actual">실제 <span className={`chg ${tone(item.changePct)}`}>{signedChange(item.changePct, item.measure)}</span></span>
            <Tag tone={item.correct ? "good" : "danger"}>{item.correct ? "맞힘" : "틀림"}</Tag>
          </li>
        ))}
      </ol>
      {!all && data.recent.length > SHOWN && (
        <button type="button" className="btn btn-secondary btn-small pr-all" onClick={() => setAll(true)}>최근 {data.recent.length}개 모두 보기</button>
      )}
    </>
  );
}

/** 묶음마다 몇 번 중 몇 번 맞혔는지. 막대는 맞힌 비율이다. */
function Breakdown({ title, rows }: { title: string; rows: (Tally & { label: string })[] }) {
  return (
    <div>
      <h3 className="pr-sub">{title}</h3>
      <ul className="pr-tally">
        {rows.map(row => (
          <li key={row.label}>
            <span>{row.label}</span>
            <ProgressBar thin tone="slate" value={row.correct} max={Math.max(row.total, 1)} label={`${row.label} 맞힌 비율`} />
            <span>{tallyLabel(row)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
