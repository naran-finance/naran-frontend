import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { AdminInquiry } from "../../api/types";
import { useReadingScroll } from "../../hooks/useReadingScroll";
import Icon from "../Icon";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import InquiryDetail, { type ReplyDraft } from "./InquiryDetail";
import InquiryTag from "./InquiryTag";
import { KINDS, kindName, pageOf, senderOf, type MailState } from "./inquiry";
import { agoLabel, count } from "./text";
import { useAddress } from "./useAddress";

const STATES = [
  { value: "PENDING", label: "답하지 않음" },
  { value: "REPLIED", label: "답함" },
  { value: "ARCHIVED", label: "보관" },
  { value: "ALL", label: "전체" },
] as const;

export type ReplyDrafts = Record<string, ReplyDraft | undefined>;

/** 받은 의견 목록. 하나를 고르면 같은 자리에서 내용을 읽고 답한다. */
export default function Inquiries({ items, mail, drafts, onDrafts, onChanged }: {
  items: AdminInquiry[];
  mail: MailState;
  drafts: ReplyDrafts;
  onDrafts: (change: (before: ReplyDrafts) => ReplyDrafts) => void;
  onChanged: () => void;
}) {
  const { params, urlWith, change } = useAddress();
  const [word, setWord] = useState("");
  const [removed, setRemoved] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const id = params.get("inquiry");
  useReadingScroll(id !== null, id, body);

  if (id !== null) {
    const item = items.find(other => other.id === id);
    const next = items.find(other => other.status === "PENDING" && other.id !== id);
    return (
      <div ref={body} className="ad-read" tabIndex={-1}>
        <Link className="page-back" to={urlWith({ inquiry: null })}><Icon name="prev" size={18} />의견 목록</Link>
        {item ? (
          <InquiryDetail
            key={item.id}
            given={item}
            mail={mail}
            draft={drafts[item.id]}
            onDraft={draft => onDrafts(before => ({ ...before, [item.id]: draft }))}
            nextUrl={next ? urlWith({ inquiry: next.id }) : null}
            onChanged={onChanged}
            onRemoved={() => { setRemoved(true); change({ inquiry: null }); onChanged(); }}
          />
        ) : <div className="empty"><p>찾는 의견이 없어요. 이미 삭제했을 수 있어요.</p></div>}
      </div>
    );
  }

  const state = STATES.find(item => item.value === params.get("state"))?.value ?? "PENDING";
  const kind = KINDS.find(item => item.value === params.get("kind"))?.value ?? "";
  const pick = (changes: Record<string, string | null>) => { change(changes); setRemoved(false); };
  const q = word.trim().toLocaleLowerCase();
  const visible = items.filter(item =>
    (state === "ALL" || item.status === state)
    && (!kind || item.kind === kind)
    && `${item.subject} ${item.message} ${item.senderName} ${item.senderEmail ?? ""}`.toLocaleLowerCase().includes(q));

  if (items.length === 0) return <div className="empty"><p>아직 받은 의견이 없어요. 의견 보내기 화면에서 온 글이 여기에 모여요.</p></div>;
  return (
    <>
      {removed && <div className="ad-notice"><Notice tone="good">의견을 삭제했어요.</Notice></div>}
      <div className="toolbar">
        <Segmented
          label="의견 상태"
          options={STATES.map(item => ({ value: item.value, label: `${item.label} ${count(items.filter(other => item.value === "ALL" || other.status === item.value).length)}` }))}
          value={state}
          onChange={value => pick({ state: value === "PENDING" ? null : value })}
        />
        <select className="field-input" aria-label="의견 종류" value={kind} onChange={event => pick({ kind: event.target.value })}>
          <option value="">모든 종류</option>
          {KINDS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <input className="field-input" type="search" aria-label="의견 찾기" placeholder="내용, 이름, 이메일" value={word} onChange={event => setWord(event.target.value)} />
      </div>
      {visible.length > 0 ? (
        <ul className="rows">
          {visible.map(item => (
            <li key={item.id}>
              <Link to={urlWith({ inquiry: item.id })} onClick={() => setRemoved(false)}>
                <strong>{item.subject}</strong>
                <span>{[kindName(item), pageOf(item), senderOf(item), agoLabel(item.createdAt)].filter(Boolean).join(", ")}</span>
              </Link>
              <InquiryTag item={item} brief={state !== "ALL"} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <p>{q || kind ? "조건에 맞는 의견이 없어요. 찾는 말이나 종류를 바꿔 보세요."
            : state === "PENDING" ? "답하지 않은 의견이 없어요. 새 의견이 오면 여기에 보여요."
            : state === "REPLIED" ? "아직 답한 의견이 없어요."
            : "보관한 의견이 없어요. 답하지 않고 넘길 의견을 보관하면 여기에 모여요."}</p>
        </div>
      )}
    </>
  );
}
