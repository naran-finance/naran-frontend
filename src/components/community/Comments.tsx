import { Link, useLocation } from "react-router-dom";
import { api, type CommunityCommentDto } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { whenLabel } from "../../lib/day";
import LoadError from "../LoadError";
import Notice from "../ui/Notice";
import Composer from "./Composer";
import Entry from "./Entry";
import { COMMENT_MAX, goneText } from "./community";

export default function Comments({ postId, comments, total, failed, onRetry, onMore, onAdded, onChanged, onRemoved, notify }: {
  postId: string;
  comments: CommunityCommentDto[];
  /** 아직 불러오지 않은 댓글까지 더한 수 */
  total: number;
  failed: boolean;
  onRetry: () => void;
  onMore: () => void;
  onAdded: () => void;
  onChanged: () => void;
  /** 지웠거나 신고, 차단해서 나에게 보이지 않게 됐을 때 */
  onRemoved: () => void;
  notify: (text: string) => void;
}) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  return (
    <section className="section">
      <div className="section-head"><h2>댓글{total > 0 && ` ${total}개`}</h2></div>
      {comments.length > 0 ? (
        <ul className="cm-entries">
          {comments.map(comment => (
            <Entry
              key={comment.id}
              kind="COMMENT"
              item={comment}
              time={whenLabel(comment.createdAt)}
              onEdit={async message => { await api.editCommunityComment(comment.id, message); onChanged(); }}
              onDelete={async () => { await api.deleteCommunityComment(comment.id); onRemoved(); }}
              onGone={how => { onRemoved(); notify(goneText("댓글을", how)); }}
            />
          ))}
        </ul>
      ) : <p className="cm-none">아직 댓글이 없어요.</p>}
      {failed ? <LoadError message="댓글을 새로 불러오지 못했어요." onRetry={onRetry} />
        : comments.length < total && <button type="button" className="btn btn-secondary btn-block" onClick={onMore}>댓글 더 보기</button>}
      {user ? (
        <Composer
          label="댓글 쓰기"
          placeholder="댓글을 적어 주세요"
          maxLength={COMMENT_MAX}
          submitLabel="댓글 올리기"
          onSend={async message => { await api.createCommunityComment(postId, message); onAdded(); }}
        />
      ) : (
        <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: pathname + search }}>로그인</Link>}>
          로그인하면 댓글과 반응을 남길 수 있어요.
        </Notice>
      )}
    </section>
  );
}
