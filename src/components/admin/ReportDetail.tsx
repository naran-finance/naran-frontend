import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { moderationApi, type ReportedItem } from "../../api/moderation";
import { useAction } from "../../hooks/useAction";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import { reasonsOf, stateOf } from "./report";
import { count, stampLabel } from "./text";

const DAYS = [
  { value: 1, label: "하루" },
  { value: 7, label: "7일" },
  { value: 30, label: "30일" },
  { value: 365, label: "1년" },
];

/** 신고된 것 하나를 읽고 처리한다. 가리거나 되돌리면 쓴 사람에게 알림이 간다. */
export default function ReportDetail({ item, onResolved, onRestricted }: {
  item: ReportedItem;
  /** @param text 목록으로 돌아가 보여 줄 말 */
  onResolved: (text: string) => void;
  onRestricted: () => void;
}) {
  const [message, setMessage] = useState("");
  const { busy, error, run } = useAction();
  const now = stateOf(item);
  const resolve = (resolution: "HIDDEN" | "KEPT", text: string) => void run(async () => {
    await moderationApi.resolve(item, resolution, message.trim());
    onResolved(text);
  });
  // 운영자가 이미 가린 것을 다시 가리면 알림이 가지 않고 기록만 남는다.
  const canHide = item.hiddenBy !== "OPERATOR";

  return (
    <article>
      <header className="ad-head">
        <h2>신고된 {item.typeLabel}</h2>
        <span role="status"><Tag tone={now.tone}>{now.text}</Tag></span>
      </header>
      <div className="split ad-letter">
        <div>
          {item.title && <h3>{item.title}</h3>}
          <p className="ad-text">{item.body || "스티커만 있어요."}</p>
          {item.details.length > 0 && (
            <section className="ad-sent" aria-labelledby="ad-details-title">
              <h3 id="ad-details-title">신고한 사람의 설명</h3>
              <ul className="ad-details">{item.details.map((detail, index) => <li key={index} className="ad-text">{detail}</li>)}</ul>
            </section>
          )}
          <div className="ad-reply">
            <h3>처리하기</h3>
            <label>
              <span className="field-label">쓴 사람에게 전할 말</span>
              <textarea className="field-input" rows={2} value={message} maxLength={200} placeholder="비워 두면 정해진 안내만 가요." onChange={event => setMessage(event.target.value)} />
            </label>
            {error && <Notice tone="danger">{error}</Notice>}
            <div className="btn-row">
              {canHide && <button type="button" className="btn btn-danger" disabled={busy} onClick={() => resolve("HIDDEN", `${item.typeLabel} 하나를 가렸어요.`)}>{item.hidden ? "가린 채로 두기" : "가리기"}</button>}
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => resolve("KEPT", item.hidden ? "다시 보이게 했어요." : "문제없는 것으로 처리했어요.")}>{item.hidden ? "다시 보이게 하기" : "문제없음"}</button>
            </div>
          </div>
        </div>
        <aside aria-label="쓴 사람과 신고 내용">
          <dl className="facts">
            <div><dt>신고</dt><dd>{count(item.reports, "번")}</dd></div>
            <div><dt>이유</dt><dd>{reasonsOf(item).map(reason => <p key={reason}>{reason}</p>)}</dd></div>
            {item.lastReportedAt && <div><dt>마지막 신고</dt><dd>{stampLabel(item.lastReportedAt)}</dd></div>}
            <div><dt>쓴 때</dt><dd>{stampLabel(item.writtenAt)}</dd></div>
            <div><dt>쓴 사람</dt><dd>{item.authorName}</dd></div>
            <div><dt>이메일</dt><dd className="break-anywhere">{item.authorId ? item.authorEmail ?? "없음" : "탈퇴했거나 예시 글"}</dd></div>
          </dl>
          {item.postId && !item.hidden && <Link className="btn btn-secondary btn-small ad-open" to={`/community/${encodeURIComponent(item.postId)}`}>커뮤니티에서 보기</Link>}
          {item.authorId && (item.restricted
            ? <p className="ad-note ad-open">이 회원은 지금 글쓰기가 막혀 있어요. 신고 목록 아래에서 풀 수 있어요.</p>
            : <RestrictForm userId={item.authorId} onDone={onRestricted} />)}
        </aside>
      </div>
    </article>
  );
}

function RestrictForm({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [days, setDays] = useState(7);
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await moderationApi.restrict(userId, days, reason.trim());
      onDone();
    });
  };
  return (
    <details className="fold ad-open">
      <summary>글쓰기 막기</summary>
      <form className="ad-restrict" onSubmit={submit}>
        <label>
          <span className="field-label">기간</span>
          <select className="field-input" value={days} onChange={event => setDays(Number(event.target.value))}>
            {DAYS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label>
          <span className="field-label">이유</span>
          <input className="field-input" value={reason} maxLength={200} placeholder="회원에게 그대로 보여요" onChange={event => setReason(event.target.value)} required />
        </label>
        <button type="submit" className="btn btn-danger btn-small" disabled={busy || !reason.trim()}>{busy ? "막는 중" : "글쓰기 막기"}</button>
        {error && <p className="error-text" role="alert">{error}</p>}
        <p className="ad-note">글, 댓글, 대화를 쓸 수 없게 돼요. 읽기와 학습은 그대로 할 수 있어요.</p>
      </form>
    </details>
  );
}
