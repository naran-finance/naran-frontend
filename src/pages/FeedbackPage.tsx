import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import LeaveGuard from "../components/ui/LeaveGuard";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import Segmented from "../components/ui/Segmented";
import Tag from "../components/ui/Tag";
import { feedbackApi, type FeedbackKind, type MyFeedback } from "../api/feedback";
import { FEATURES } from "../content/features";
import { ACCOUNT, SECTIONS, SERVICE, isShown, locate, pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useCapabilities } from "../context/CapabilitiesContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { withTarget, type FeedbackTarget } from "../lib/feedbackTarget";
import "../styles/feedback.css";

const KINDS: { value: FeedbackKind; label: string }[] = [
  { value: "BUG", label: "오류나 불편" },
  { value: "SUGGESTION", label: "바라는 기능" },
  { value: "INQUIRY", label: "궁금한 점" },
  { value: "AD", label: "제휴" },
];

const HINTS: Record<FeedbackKind, string> = {
  BUG: "무엇을 하다가 어떤 일이 생겼는지 적어 주세요. 잘못된 설명이나 문제를 알려 주셔도 좋아요.",
  SUGGESTION: "무엇을 하고 싶은데 지금은 안 되는지 적어 주세요.",
  INQUIRY: "궁금한 내용을 적어 주세요. 어떤 상품을 살지 같은 투자 상담은 답해 드릴 수 없어요.",
  AD: "학교, 동아리, 회사 이름과 함께하고 싶은 일을 적어 주세요.",
};

const targetHint = ({ kind, id }: FeedbackTarget) => (kind === "question"
  ? `투운사 문항 ${id}에 대한 의견으로 보낼게요. 어디가 왜 이상한지 적어 주세요.`
  : "보던 글에 대한 신고로 보낼게요. 글이나 댓글의 무엇이 문제인지 적어 주세요.");

export default function FeedbackPage() {
  const { isAuthenticated } = useAuth();
  const { data } = useCapabilities();
  const { from, target } = (useLocation().state ?? {}) as { from?: string; target?: FeedbackTarget };
  const [kind, setKind] = useState<FeedbackKind>("BUG");
  const [page, setPage] = useState(() => (from && locate(from)?.page.to) || "");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  const mine = useLoad(isAuthenticated ? "my-feedback" : null, feedbackApi.mine);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSent(false);
    const ok = await run(() => feedbackApi.send({
      kind,
      message: target ? withTarget(target, message.trim()) : message.trim(),
      pagePath: page || undefined,
      senderEmail: (!isAuthenticated && email.trim()) || undefined,
    }));
    if (!ok) return;
    setMessage("");
    setSent(true);
    if (isAuthenticated) mine.reload();
  };

  return (
    <main className="page">
      <PageHead title="의견 보내기" lead="베타라서 고칠 곳이 많아요. 보내 주신 의견은 모두 읽고 다음에 고칠 것을 정하는 데 써요." />
      <LeaveGuard when={message.trim() !== "" && !busy} />
      <form className="fb-form" onSubmit={submit} aria-busy={busy}>
        <Segmented label="의견 종류" options={KINDS} value={kind} onChange={setKind} />
        <label>
          <span className="field-label">어느 화면인가요?(선택)</span>
          <select className="field-input" value={page} onChange={e => setPage(e.target.value)}>
            <option value="">정하지 않음</option>
            {[...SECTIONS, ACCOUNT, SERVICE].map(section => (
              <optgroup key={section.id} label={section.label}>
                {/* 메뉴에서 뺀 화면은 고르는 목록에서도 뺀다. 그 화면에서 넘어온 때만 남긴다. */}
                {section.pages.filter(item => item.to === page || isShown(item, data)).map(item => <option key={item.to} value={item.to}>{item.label}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          <span className="field-label">내용</span>
          <textarea className="field-input" value={message} onChange={e => setMessage(e.target.value)} rows={6} maxLength={3900} aria-describedby="fb-hint" required />
        </label>
        <p id="fb-hint">{target ? targetHint(target) : HINTS[kind]}</p>
        {!isAuthenticated && FEATURES.emailSignup && (
          <label>
            <span className="field-label">답장 받을 이메일(선택)</span>
            <input className="field-input" type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={200} autoComplete="email" placeholder="you@example.com" />
          </label>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        {sent && <Notice tone="good">{isAuthenticated ? "잘 받았어요. 답을 드리면 아래 목록에 보여요." : "잘 받았어요. 고마워요."}</Notice>}
        <button className="btn btn-primary" type="submit" disabled={busy || !message.trim()}>{busy ? "보내는 중…" : "보내기"}</button>
      </form>

      {isAuthenticated && (
        <section className="section" aria-labelledby="fb-mine">
          <div className="section-head"><h2 id="fb-mine">내가 보낸 의견</h2></div>
          {mine.failed && <LoadError message="보낸 의견을 불러오지 못했어요." onRetry={mine.reload} />}
          {!mine.failed && !mine.data && <PageSkeleton rows={2} label="보낸 의견을 불러오는 중이에요" />}
          {mine.data?.items.length === 0 && <div className="empty"><p>아직 보낸 의견이 없어요.</p></div>}
          {mine.data && mine.data.items.length > 0 && <ul className="fb-list">{mine.data.items.map(item => <SentItem key={item.id} item={item} />)}</ul>}
        </section>
      )}
    </main>
  );
}

function SentItem({ item }: { item: MyFeedback }) {
  const where = item.pagePath ? pageLabel(item.pagePath) : "";
  const label = KINDS.find(kind => kind.value === item.kind)?.label ?? item.kindLabel;
  return (
    <li>
      <div className="fb-meta">
        <span>{new Date(item.createdAt).toLocaleDateString("ko-KR")}</span>
        <span>{where ? `${label}, ${where}` : label}</span>
        <Tag tone={item.repliedAt ? "good" : undefined}>{item.repliedAt ? "답장 도착" : "보냄"}</Tag>
      </div>
      <p>{item.message}</p>
      {item.replyBody && (
        <div className="fb-reply">
          <strong>나란의 답</strong>
          <p>{item.replyBody}</p>
        </div>
      )}
    </li>
  );
}
