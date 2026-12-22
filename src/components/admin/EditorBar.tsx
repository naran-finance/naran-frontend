import Notice from "../ui/Notice";
import ConfirmButton from "./ConfirmButton";
import { isPublic, type Publishable } from "./publish";

/** 폼 아래에 붙어 다니는 저장과 게시 단추. 저장할 것이 있으면 저장이, 없으면 게시가 주 단추다. */
export default function EditorBar({ item, place, dirty, busy, done, error, onPublish, onUnpublish, onDiscard }: {
  item: Publishable;
  /** 게시하면 나오는 화면 */
  place: string;
  dirty: boolean;
  busy: boolean;
  /** 방금 끝낸 일 */
  done: string | null;
  error: string | null;
  onPublish: () => void;
  onUnpublish: () => void;
  onDiscard: () => void;
}) {
  const open = isPublic(item);
  const now = dirty ? "저장하지 않은 내용이 있어요. 초안으로 저장해야 게시할 수 있어요."
    : done ? done
    : item.hasDraft ? `저장한 초안이에요. 게시하면 ${place}에 나와요.`
    : open ? `지금 ${place}에 나온 내용이에요.`
    : `비공개예요. 게시하면 ${place}에 나와요.`;

  return (
    <div className="ad-bar">
      {error && <Notice tone="danger">{error}</Notice>}
      <p role="status">{busy ? "처리하는 중이에요." : now}</p>
      <div className="ad-actions">
        <button type="submit" className={`btn btn-small ${dirty ? "btn-primary" : "btn-secondary"}`} disabled={busy || !dirty}>초안 저장</button>
        <button type="button" className={`btn btn-small ${dirty ? "btn-secondary" : "btn-primary"}`} disabled={busy || dirty || (open && !item.hasDraft)} onClick={onPublish}>게시하기</button>
        {open && <button type="button" className="btn btn-secondary btn-small" disabled={busy || dirty} onClick={onUnpublish}>공개 내리기</button>}
        {item.hasDraft && (
          <ConfirmButton label="초안 버리기" question="버린 초안은 되돌릴 수 없어요. 초안을 만들기 전 내용으로 돌아가요." confirm="버리기" disabled={busy} onConfirm={onDiscard} />
        )}
      </div>
    </div>
  );
}
