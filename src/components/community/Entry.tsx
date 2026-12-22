import { useState } from "react";
import type { CommunityChatDto, CommunityCommentDto } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { DoranEmoticon } from "../DoranEmoticon";
import Icon from "../Icon";
import Tag from "../ui/Tag";
import AskTwice from "./AskTwice";
import BlockButton from "./BlockButton";
import Composer from "./Composer";
import { ReactionButton, ReactionList } from "./Reactions";
import ReportForm from "./ReportForm";
import { COMMENT_MAX, type Gone, type Message } from "./community";
import { useReactions } from "./useReactions";

/** 댓글 하나 또는 대화 하나. 줄마다 되풀이되는 신고, 차단, 고치기, 삭제는 점 세 개 단추 뒤에 접어 둔다. */
export default function Entry({ kind, item, time, onDelete, onEdit, onGone }: {
  kind: "COMMENT" | "CHAT";
  item: CommunityCommentDto | CommunityChatDto;
  time: string;
  onDelete: () => Promise<unknown>;
  /** 대화는 고칠 수 없어 비워 둔다. */
  onEdit?: (message: Message) => Promise<unknown>;
  /** 신고하거나 차단해서 나에게 보이지 않게 됐을 때 */
  onGone: (how: Gone) => void;
}) {
  const { user } = useAuth();
  const reactions = useReactions(kind, item.id, item.reactions);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"read" | "edit" | "report">("read");
  const isDemo = "isDemo" in item && item.isDemo;
  const isEdited = "editedAt" in item && item.editedAt !== null;
  const read = () => { setMode("read"); setOpen(false); };

  return (
    <li className="cm-entry">
      <div className="cm-entry-head">
        <p className="cm-meta">
          <strong>{item.isMine ? "나" : item.authorName}</strong>
          <time dateTime={item.createdAt}>{time}</time>
          {isEdited && <span>고침</span>}
          {isDemo && <Tag>예시 글</Tag>}
          {item.hidden && <Tag tone="warn">나에게만 보임</Tag>}
        </p>
        <div className="cm-tools">
          <ReactionButton state={reactions} small />
          {open && item.isMine && (
            <>
              {onEdit && !item.hidden && <button type="button" className="cm-quiet" onClick={() => setMode("edit")}>고치기</button>}
              <AskTwice label="삭제" question="지우면 되돌릴 수 없어요." onConfirm={onDelete} />
            </>
          )}
          {open && !item.isMine && (
            <>
              <button type="button" className="cm-quiet" aria-expanded={mode === "report"} onClick={() => setMode("report")}>신고</button>
              <BlockButton type={kind} id={item.id} onBlocked={() => onGone("blocked")} />
            </>
          )}
          {user && !isDemo && (
            <button type="button" className="cm-quiet cm-more" aria-label="더 보기" aria-expanded={open} onClick={() => (open ? read() : setOpen(true))}><Icon name="more" size={18} /></button>
          )}
        </div>
      </div>
      {mode === "edit" && onEdit ? (
        <Composer
          label="댓글 고치기"
          placeholder="댓글을 적어 주세요"
          maxLength={COMMENT_MAX}
          initial={item}
          submitLabel="고치기"
          onSend={async message => { await onEdit(message); read(); }}
          onCancel={read}
        />
      ) : (
        <>
          {item.stickerCode && <DoranEmoticon code={item.stickerCode} size={56} sticker />}
          {item.body && <p className="cm-entry-text">{item.body}</p>}
        </>
      )}
      {mode === "report" && <ReportForm type={kind} id={item.id} onReported={blocked => onGone(blocked ? "both" : "reported")} onCancel={read} />}
      <ReactionList state={reactions} />
    </li>
  );
}
