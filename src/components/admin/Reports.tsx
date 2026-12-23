import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { moderationApi, type ReportedItem, type Restriction } from "../../api/moderation";
import { useAction } from "../../hooks/useAction";
import { useReadingScroll } from "../../hooks/useReadingScroll";
import Icon from "../Icon";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import Loaded, { type Source } from "./Loaded";
import ReportDetail from "./ReportDetail";
import { headOf, keyOf, reasonsOf, stateOf } from "./report";
import { agoLabel, count, stampLabel } from "./text";
import { useAddress } from "./useAddress";

const STATES = [
  { value: "waiting", label: "확인할 것" },
  { value: "done", label: "처리한 것" },
] as const;

/** 신고된 글, 댓글, 대화. 하나를 골라 내용을 보고 가리거나 그대로 둔다. */
export default function Reports({ waiting, done, restrictions, onChanged }: {
  waiting: Source<ReportedItem[]>;
  done: Source<ReportedItem[]>;
  restrictions: Source<Restriction[]>;
  onChanged: () => void;
}) {
  const { params, urlWith, change } = useAddress();
  const [saved, setSaved] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const key = params.get("report");
  const state = params.get("reports") === "done" ? "done" : "waiting";
  const source = state === "done" ? done : waiting;
  useReadingScroll(key !== null, key, body);

  if (key !== null) {
    return (
      <div ref={body} className="ad-read" tabIndex={-1}>
        <Link className="page-back" to={urlWith({ report: null })}><Icon name="prev" size={18} />신고 목록</Link>
        <Loaded from={source} what="신고를" variant="article">
          {items => {
            const item = items.find(other => keyOf(other) === key);
            return item ? (
              <ReportDetail
                key={key}
                item={item}
                onRestricted={onChanged}
                onResolved={text => { setSaved(text); change({ report: null }); onChanged(); }}
              />
            ) : <div className="empty"><p>찾는 신고가 없어요. 이미 처리했거나 쓴 사람이 지웠을 수 있어요.</p></div>;
          }}
        </Loaded>
      </div>
    );
  }

  return (
    <>
      {saved && <div className="ad-notice"><Notice tone="good">{saved}</Notice></div>}
      <div className="toolbar">
        <Segmented label="신고 상태" options={[...STATES]} value={state} onChange={value => { change({ reports: value === "done" ? value : null }); setSaved(null); }} />
      </div>
      <Loaded from={source} what="신고를">
        {items => items.length > 0 ? (
          <ul className="rows">
            {items.map(item => {
              const now = stateOf(item);
              return (
                <li key={keyOf(item)}>
                  <Link to={urlWith({ report: keyOf(item) })} onClick={() => setSaved(null)}>
                    <strong className="ad-one-line">{headOf(item)}</strong>
                    <span>{item.typeLabel}, {item.lastReportedAt && `${agoLabel(item.lastReportedAt)} `}신고 {count(item.reports, "번")}: {reasonsOf(item).join(" / ")}</span>
                  </Link>
                  <Tag tone={now.tone}>{now.text}</Tag>
                </li>
              );
            })}
          </ul>
        ) : <div className="empty"><p>{state === "waiting" ? "확인할 신고가 없어요. 새 신고가 오면 여기에 보여요." : "아직 처리한 신고가 없어요."}</p></div>}
      </Loaded>
      <Restrictions from={restrictions} onChanged={onChanged} />
    </>
  );
}

function Restrictions({ from, onChanged }: { from: Source<Restriction[]>; onChanged: () => void }) {
  const { busy, error, run } = useAction();
  if (from.data === null || from.data.length === 0) return null;
  return (
    <section className="section">
      <div className="section-head"><h2>글쓰기가 막힌 회원</h2></div>
      {error && <div className="ad-notice"><Notice tone="danger">{error}</Notice></div>}
      <ul className="rows">
        {from.data.map(item => (
          <li key={item.userId}>
            <div>
              <h3>{item.name} 님</h3>
              <p>{stampLabel(item.until)}까지. 이유: {item.reason}</p>
            </div>
            <button type="button" className="btn btn-secondary btn-small" disabled={busy} aria-label={`${item.name} 님의 글쓰기 제한 풀기`} onClick={() => void run(async () => { await moderationApi.lift(item.userId); onChanged(); })}>풀기</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
