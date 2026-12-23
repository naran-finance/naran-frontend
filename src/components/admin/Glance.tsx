import type { ReportedItem } from "../../api/moderation";
import type { AdminAnalytics, AdminInquiry, AdminOverview } from "../../api/types";
import LoadError from "../LoadError";
import { Skeleton } from "../Skeleton";
import type { Source } from "./Loaded";
import { agoLabel, count } from "./text";

/** 화면을 열자마자 볼 숫자. 자료가 따로따로 도착하므로 칸마다 따로 채우고, 맡지 않은 일의 칸은 두지 않는다. */
export default function Glance({ overview, trend, inquiries, reports }: {
  overview: Source<AdminOverview>;
  trend: Source<AdminAnalytics>;
  /** 새 의견부터 온다. */
  inquiries: Source<AdminInquiry[]> | null;
  /** 아직 확인하지 않은 신고 */
  reports: Source<ReportedItem[]> | null;
}) {
  const waiting = inquiries?.data?.filter(item => item.status === "PENDING");
  const oldest = waiting?.at(-1);
  const hidden = reports?.data?.filter(item => item.hidden).length;
  const [yesterday, today] = trend.data?.series.slice(-2) ?? [];
  const lost = [overview, trend].filter(source => source.failed);

  return (
    <div className="ad-glance">
      <dl className="stats">
        {inquiries && <Cell name="답하지 않은 의견" from={inquiries} value={waiting && count(waiting.length, "건")} note={oldest && `가장 오래된 것은 ${agoLabel(oldest.createdAt)}`} />}
        {reports && <Cell name="확인할 신고" from={reports} value={reports.data ? count(reports.data.length, "건") : undefined} note={hidden ? `자동으로 가린 것 ${count(hidden, "건")}` : undefined} />}
        <Cell name="오늘 가입" from={trend} value={today && count(today.signups, "명")} note={yesterday && `어제 ${count(yesterday.signups, "명")}`} />
        <Cell name="오늘 푼 문제" from={trend} value={today && count(today.answeredQuestions, "개")} note={yesterday && `어제 ${count(yesterday.answeredQuestions, "개")}`} />
        <Cell name="전체 회원" from={overview} value={overview.data ? count(overview.data.users, "명") : undefined} note={overview.data ? `관리자 ${count(overview.data.admins, "명")}` : undefined} />
      </dl>
      {lost.length > 0 && <LoadError message="가입과 학습 숫자를 새로 불러오지 못했어요." onRetry={() => lost.forEach(source => source.reload())} />}
    </div>
  );
}

function Cell({ name, from, value, note }: { name: string; from: Source<unknown>; value?: string; note?: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{value ?? (from.failed ? "알 수 없음" : <Skeleton width={64} height={30} radius={6} />)}</dd>
      {note && <dd>{note}</dd>}
    </div>
  );
}
