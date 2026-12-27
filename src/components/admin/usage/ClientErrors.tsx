import { useState } from "react";
import { usageApi, type ClientErrorRow } from "../../../api/usage";
import { useAction } from "../../../hooks/useAction";
import { DEFAULT_ERROR_SPAN, DEVICE_LABELS, ERROR_SPANS, type ErrorSpan } from "../../../lib/usageStats";
import Notice from "../../ui/Notice";
import Segmented from "../../ui/Segmented";
import Tag from "../../ui/Tag";
import ConfirmButton from "../ConfirmButton";
import Loaded, { type Source } from "../Loaded";
import { count, stampLabel } from "../text";
import { useAddress } from "../useAddress";
import "../../../styles/admin-usage.css";

const SPANS = ERROR_SPANS.map(span => ({ value: String(span), label: span === 1 ? "24시간" : `${span}일` }));
/** 화면이 멈춰 오류 안내가 뜬 것(boundary)이 가장 무겁다. */
const KINDS: Record<ClientErrorRow["kind"], string> = { error: "스크립트 오류", unhandledrejection: "처리하지 못한 실패", boundary: "화면이 멈춤" };
/** 서버가 한 번에 주는 줄 수 */
const SERVER_ROWS = 200;
const PAGE = 30;

/** 방문자의 브라우저에서 난 오류. 같은 오류는 한 줄로 모여 있고, 누가 겪었는지는 기록에 없다. */
export default function ClientErrors({ source, span }: { source: Source<ClientErrorRow[]>; span: ErrorSpan }) {
  const { change } = useAddress();
  return (
    <section className="section">
      <div className="section-head">
        <h2>화면 오류</h2>
        <Segmented label="마지막으로 난 때" options={SPANS} value={String(span)} onChange={value => change({ recent: value === String(DEFAULT_ERROR_SPAN) ? null : value })} />
        <p>
          방문자의 브라우저에서 난 오류를 같은 것끼리 모았어요. 누가 겪었는지는 남기지 않아요.
          30일 동안 다시 나지 않은 오류는 저절로 지워져요.
        </p>
      </div>
      <Loaded from={source} what="화면 오류를" rows={4}>
        {items => <Rows key={span} items={items} onChanged={source.reload} />}
      </Loaded>
    </section>
  );
}

function Rows({ items, onChanged }: { items: ClientErrorRow[]; onChanged: () => void }) {
  const [limit, setLimit] = useState(PAGE);
  const { busy, error, run } = useAction();
  if (items.length === 0) return <div className="empty"><p>이 기간에 난 화면 오류가 없어요.</p></div>;

  const remove = (id: number) => void run(() => usageApi.removeClientError(id)).then(ok => { if (ok) onChanged(); });

  return (
    <>
      <p className="ad-count us-error-count">
        오류 {count(items.length, "종류")}{items.length >= SERVER_ROWS && `(최근 ${count(SERVER_ROWS, "종류")}까지만 보여요)`}, 모두 {count(items.reduce((sum, row) => sum + row.hits, 0), "번")}
      </p>
      {error && <div className="ad-notice"><Notice tone="danger">{error}</Notice></div>}
      <ul className="us-errors">
        {items.slice(0, limit).map(row => (
          <li key={row.id}>
            <div className="us-error-head">
              <Tag tone={row.kind === "boundary" ? "danger" : undefined}>{KINDS[row.kind] ?? row.kind}</Tag>
              <strong>{row.message}</strong>
            </div>
            <ConfirmButton label="지우기" question="이 오류 기록을 지울까요? 같은 오류가 다시 나면 새로 쌓여요." confirm="지우기" disabled={busy} onConfirm={() => remove(row.id)} />
            <dl className="us-error-facts">
              <div><dt>화면</dt><dd>{row.path ? <code>{row.path}</code> : "알 수 없음"}</dd></div>
              <div><dt>횟수</dt><dd>{count(row.hits, "번")}</dd></div>
              <div><dt>처음</dt><dd>{stampLabel(row.firstSeen)}</dd></div>
              <div><dt>마지막</dt><dd>{stampLabel(row.lastSeen)}</dd></div>
              <div><dt>기기</dt><dd>{DEVICE_LABELS[row.device] ?? row.device}</dd></div>
              {row.release && <div><dt>배포</dt><dd><code>{row.release}</code></dd></div>}
            </dl>
            {row.stack && (
              <details className="us-stack">
                <summary>스택 보기</summary>
                <pre tabIndex={0}>{row.stack}</pre>
              </details>
            )}
          </li>
        ))}
      </ul>
      {items.length > limit && (
        <button type="button" className="btn btn-secondary btn-small btn-block ad-more" onClick={() => setLimit(limit + PAGE)}>더 보기</button>
      )}
    </>
  );
}
