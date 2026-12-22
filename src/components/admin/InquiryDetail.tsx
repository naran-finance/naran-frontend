import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError, api } from "../../api/client";
import type { AdminInquiry } from "../../api/types";
import { pageLabel } from "../../content/nav";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { targetIn } from "../../lib/feedbackTarget";
import Notice from "../ui/Notice";
import ConfirmButton from "./ConfirmButton";
import InquiryTag from "./InquiryTag";
import { deliveryOf, kindName, pageOf, routeOf, senderOf, type MailState } from "./inquiry";
import { stampLabel } from "./text";

const SUBJECT_MAX = 200;
const BODY_MAX = 4000;

export interface ReplyDraft {
  subject: string;
  body: string;
}

/** 제목은 보통 서버가 내용 첫 줄로 만든 것이라, 보낸 사람이 따로 적었을 때만 보여 준다. */
const hasOwnSubject = (item: AdminInquiry) => !item.message.trimStart().startsWith(item.subject.replace(/…$/, ""));

/** 의견 한 건. 적던 답(draft)은 위에서 들고 있어 탭을 옮기거나 목록을 새로고침해도 남는다. */
export default function InquiryDetail({ given, mail, draft, onDraft, nextUrl, onChanged, onRemoved }: {
  given: AdminInquiry;
  mail: MailState;
  draft: ReplyDraft | undefined;
  onDraft: (draft: ReplyDraft | undefined) => void;
  /** 답하지 않은 다른 의견. 없으면 null */
  nextUrl: string | null;
  onChanged: () => void;
  onRemoved: () => void;
}) {
  // 목록을 다시 받을 때까지는 서버가 방금 돌려준 내용을 보여 준다.
  const [changed, setChanged] = useState<{ given: AdminInquiry; item: AdminInquiry } | null>(null);
  const item = changed?.given === given ? changed.item : given;
  const [writing, setWriting] = useState(item.status === "PENDING" || draft !== undefined);
  const { busy, error, run } = useAction();
  const { can } = useAuth();
  const target = targetIn(item.message);

  const saved = (next: AdminInquiry, keepWriting: boolean) => {
    setChanged({ given, item: next });
    setWriting(keepWriting);
    onChanged();
  };
  const archive = () => run(async () => saved(await api.archiveAdminInquiry(item.id), false));
  const reopen = () => run(async () => saved(await api.reopenAdminInquiry(item.id), !item.replyBody));
  const remove = () => run(async () => {
    await api.deleteAdminInquiry(item.id);
    onRemoved();
  });

  return (
    <article>
      <header className="ad-head">
        <h2>{senderOf(item)}의 의견</h2>
        <span role="status"><InquiryTag item={item} /></span>
      </header>
      <div className="split ad-letter">
        <div>
          {hasOwnSubject(item) && <h3>{item.subject}</h3>}
          <p className="ad-text">{item.message}</p>
          {item.replyBody && <SentReply item={item} />}
          {writing ? (
            <ReplyForm
              item={item}
              mail={mail}
              draft={draft}
              onDraft={onDraft}
              onSent={next => { onDraft(undefined); saved(next, false); }}
              onClose={item.replyBody ? () => setWriting(false) : undefined}
            />
          ) : (
            <div className="ad-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setWriting(true)}>{item.replyBody ? "다시 답하기" : "답장 쓰기"}</button>
              {nextUrl && <Link className="btn btn-secondary" to={nextUrl}>답하지 않은 다음 의견</Link>}
            </div>
          )}
        </div>
        <aside aria-label="보낸 사람과 처리">
          <dl className="facts">
            <div><dt>보낸 사람</dt><dd>{item.member ? "회원" : "비회원"}</dd></div>
            <div><dt>이메일</dt><dd className="break-anywhere">{item.senderEmail ?? "없음"}</dd></div>
            <div><dt>종류</dt><dd>{kindName(item)}</dd></div>
            <div><dt>화면</dt><dd>{item.pagePath && pageLabel(item.pagePath) ? <Link to={item.pagePath}>{pageOf(item)}</Link> : pageOf(item) ?? "고르지 않음"}</dd></div>
            {target?.kind === "question" && <div><dt>투운사 문항</dt><dd>{can("CERT_REVIEW") ? <Link to={`/admin/cert?status=all&question=${target.id}`}>{target.id}</Link> : target.id}</dd></div>}
            {target?.kind === "post" && <div><dt>신고한 글</dt><dd><Link to={`/community?post=${target.id}`}>글 열기</Link></dd></div>}
            <div><dt>보낸 때</dt><dd>{stampLabel(item.createdAt)}</dd></div>
          </dl>
          <div className="ad-actions">
            {item.status === "ARCHIVED"
              ? <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => void reopen()}>다시 열기</button>
              : <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => void archive()}>보관하기</button>}
            <ConfirmButton
              label="삭제하기"
              question={item.member ? "삭제하면 되돌릴 수 없고, 보낸 회원의 목록에서도 사라져요." : "삭제하면 되돌릴 수 없어요."}
              confirm="삭제"
              disabled={busy}
              onConfirm={() => void remove()}
            />
          </div>
          {error && <Notice tone="danger">{error}</Notice>}
        </aside>
      </div>
    </article>
  );
}

function SentReply({ item }: { item: AdminInquiry }) {
  const delivery = deliveryOf(item);
  const usedMail = item.deliveryStatus === "MAILED" || item.deliveryStatus === "MAIL_FAILED";
  return (
    <section className="ad-sent" aria-labelledby="ad-sent-title">
      <h3 id="ad-sent-title">보낸 답</h3>
      <Notice tone={delivery.tone}>{delivery.text}</Notice>
      <p className="ad-note">
        {[item.repliedAt && stampLabel(item.repliedAt), item.repliedBy, usedMail && `메일 제목 "${item.replySubject}"`].filter(Boolean).join(", ")}
      </p>
      <p className="ad-text">{item.replyBody}</p>
    </section>
  );
}

function ReplyForm({ item, mail, draft, onDraft, onSent, onClose }: {
  item: AdminInquiry;
  mail: MailState;
  draft: ReplyDraft | undefined;
  onDraft: (draft: ReplyDraft) => void;
  onSent: (saved: AdminInquiry) => void;
  onClose?: () => void;
}) {
  const { busy, error, run } = useAction();
  const route = routeOf(item, mail);
  const reply = draft ?? {
    subject: item.replySubject ?? `Re: ${item.subject}`.slice(0, SUBJECT_MAX),
    body: item.replyBody ?? "",
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      try {
        onSent(await api.replyAdminInquiry(item.id, reply.subject, reply.body));
      } catch (reason) {
        if (!(reason instanceof ApiError && reason.code === "TIMEOUT")) throw reason;
        // 응답이 늦어도 서버는 답을 마저 저장한다. 확인 없이 다시 보내면 같은 메일이 두 번 간다.
        throw new Error("응답이 늦어서 답이 저장됐는지 확인하지 못했어요. 새로고침해서 위에 보낸 답이 보이면 저장된 것이고, 없으면 다시 보내 주세요.");
      }
    });
  };

  return (
    <form className="ad-reply" onSubmit={send} aria-busy={busy}>
      <h3>{item.replyBody ? "다시 답하기" : "답장 쓰기"}</h3>
      {route.mail && (
        <label>
          <span className="field-label">메일 제목</span>
          <input className="field-input" value={reply.subject} maxLength={SUBJECT_MAX} onChange={event => onDraft({ ...reply, subject: event.target.value })} required />
        </label>
      )}
      <label>
        <span className="field-label">답장 내용</span>
        <textarea className="field-input" rows={8} value={reply.body} maxLength={BODY_MAX} onChange={event => onDraft({ ...reply, body: event.target.value })} aria-describedby="ad-route" required />
      </label>
      <p id="ad-route" className="ad-note">{route.text}{item.replyBody && " 앞서 보낸 답은 이 내용으로 바뀌어요."}</p>
      {error && <Notice tone="danger">{error}</Notice>}
      <div className="ad-actions">
        <button type="submit" className="btn btn-primary" disabled={busy || !reply.body.trim() || !reply.subject.trim()}>
          {busy ? "보내는 중…" : route.reaches ? "답장 보내기" : "답 기록하기"}
        </button>
        {onClose && <button type="button" className="btn btn-secondary" disabled={busy} onClick={onClose}>그만두기</button>}
      </div>
    </form>
  );
}
