import { useState } from "react";
import { Link } from "react-router-dom";
import { api, type CommunityPostDetail } from "../../api/client";
import { officialApi } from "../../api/communityOfficial";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { ADMIN_ENABLED } from "../../lib/adminEnabled";
import { whenLabel } from "../../lib/day";
import { share } from "../../lib/share";
import { DoranEmoticon } from "../DoranEmoticon";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import BookmarkButton from "../notebook/BookmarkButton";
import Notice from "../ui/Notice";
import PageHead from "../ui/PageHead";
import Tag from "../ui/Tag";
import AskTwice from "./AskTwice";
import AttachedStrategy from "./AttachedStrategy";
import BlockButton from "./BlockButton";
import Comments from "./Comments";
import { ReactionButton, ReactionList } from "./Reactions";
import ReportForm from "./ReportForm";
import TopicChip from "./TopicChip";
import { categoryName, commentPages, goneText, loadPost } from "./community";
import { useReactions } from "./useReactions";

/** 글 하나와 댓글. 목록에서 들어오면 제목은 먼저 보여 준다. */
export default function PostView({ id, title, listUrl, editUrl, onChanged, onLeft, notify }: {
  id: string;
  title?: string;
  listUrl: string;
  editUrl: string;
  /** 댓글이나 반응 수가 바뀌어 목록도 다시 읽어야 할 때 */
  onChanged: () => void;
  /** 지웠거나 신고, 차단해서 더 볼 수 없는 글이 됐을 때. 알릴 말을 함께 넘긴다. */
  onLeft: (text: string) => void;
  notify: (text: string) => void;
}) {
  const { user, checkingSession, can } = useAuth();
  const [pages, setPages] = useState(1);
  const [reporting, setReporting] = useState(false);
  // 로그인하거나 나가면 내 글인지, 볼 수 있는 글인지가 달라져 다시 읽는다.
  const { data, failed, reload } = useLoad(`${id}/${user?.id ?? ""}`, () => loadPost(id, pages));
  const back = { to: listUrl, label: "글 목록" };

  if (data === "missing") {
    return (
      <>
        <PageHead title="볼 수 없는 글" back={back} />
        <div className="empty">
          <p>지워졌거나 가려진 글이에요. 내가 신고하거나 차단한 사람의 글도 보이지 않아요.</p>
          <Link className="btn btn-primary" to={listUrl}>다른 글 보기</Link>
        </div>
      </>
    );
  }
  if (!data) {
    return (
      <>
        <PageHead title={title ?? "커뮤니티 글"} back={back} />
        {failed ? <LoadError message="글을 불러오지 못했어요." onRetry={reload} /> : <PageSkeleton variant="article" label="글을 불러오는 중이에요" />}
      </>
    );
  }

  const { post, comments } = data;
  const show = (count: number) => {
    setPages(count);
    reload();
  };
  // 운영팀 글은 신고와 차단을 받지 않는다(서버도 거절한다). 운영자가 쓴 글이면 쓴 사람은 그대로 고치고 지울 수 있다.
  const actions = post.isDemo || checkingSession || (post.isOfficial && !post.isMine) ? null : !user ? (
    <Link className="cm-quiet" to="/feedback" state={{ from: "/community", target: { kind: "post", id: post.id } }}>신고</Link>
  ) : post.isMine ? (
    <>
      {!post.hidden && <Link className="cm-quiet" to={editUrl}>고치기</Link>}
      <AskTwice label="삭제" question="글과 댓글이 모두 지워지고 되돌릴 수 없어요." onConfirm={async () => { await api.deleteCommunityPost(post.id); onLeft("글을 지웠어요."); }} />
    </>
  ) : (
    <>
      <button type="button" className="cm-quiet" aria-expanded={reporting} onClick={() => setReporting(!reporting)}>신고</button>
      <BlockButton type="POST" id={post.id} onBlocked={() => onLeft(goneText("글을", "blocked"))} />
    </>
  );
  return (
    <article>
      <PageHead
        title={post.title}
        back={back}
        lead={
          <span className="cm-meta">
            {post.isOfficial && <Tag>운영팀</Tag>}
            {post.isMine && <Tag>내 글</Tag>}
            {post.isDemo && <Tag>예시 글</Tag>}
            {post.topic && <TopicChip topic={post.topic} />}
            <span>{categoryName(post.category)}</span>
            <span>{post.authorName}</span>
            <time dateTime={post.createdAt}>{whenLabel(post.createdAt)}</time>
            {post.editedAt && <time dateTime={post.editedAt}>{whenLabel(post.editedAt)}에 고침</time>}
          </span>
        }
        actions={actions}
      />
      {reporting && <ReportForm type="POST" id={post.id} onReported={blocked => onLeft(goneText("글을", blocked ? "both" : "reported"))} onCancel={() => setReporting(false)} />}
      {ADMIN_ENABLED && can("COMMUNITY_MODERATE") && !post.isDemo && !post.hidden && (
        <OfficialTools post={post} onChanged={() => { reload(); onChanged(); }} notify={notify} />
      )}
      {post.hidden && (
        <Notice tone="warn" action={<Link className="btn btn-secondary btn-small" to="/feedback">의견 보내기</Link>}>
          신고가 들어왔거나 운영 원칙에 맞지 않아 가려진 글이에요. 지금은 나에게만 보이고 고칠 수 없어요. 잘못 가렸다면 알려 주세요.
        </Notice>
      )}
      {post.stickerCode && <DoranEmoticon code={post.stickerCode} size={64} sticker />}
      <p className="cm-text">{post.body}</p>
      <PostReactions post={post} onChanged={onChanged} notify={notify} />
      {post.attachedStrategy && <AttachedStrategy strategy={post.attachedStrategy} />}
      <Comments
        postId={post.id}
        comments={comments}
        total={post.totalComments}
        failed={failed}
        onRetry={reload}
        onMore={() => show(pages + 1)}
        onAdded={() => { show(commentPages(post.totalComments + 1)); onChanged(); }}
        onChanged={reload}
        onRemoved={() => { reload(); onChanged(); }}
        notify={notify}
      />
    </article>
  );
}

/**
 * 운영팀 글 표시와 목록 맨 위 고정. 운영 화면을 켠 빌드에서 커뮤니티 관리 권한이 있는 사람에게만 보인다.
 * 운영진이 쓴 글에만 표시할 수 있고 고정은 세 개까지다. 안 되는 까닭은 서버가 알려 준다.
 */
function OfficialTools({ post, onChanged, notify }: { post: CommunityPostDetail; onChanged: () => void; notify: (text: string) => void }) {
  const { busy, error, run } = useAction();
  const mark = (official: boolean, pinned: boolean, done: string) => void run(async () => {
    await officialApi.mark(post.id, official, pinned);
    notify(done);
    onChanged();
  });
  return (
    <div className="cm-staff" role="group" aria-label="운영자 도구">
      <span>운영자 도구</span>
      {post.isOfficial ? (
        <>
          <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => mark(true, !post.pinned, post.pinned ? "고정을 풀었어요." : "목록 맨 위에 고정했어요.")}>
            {post.pinned ? "고정 풀기" : "맨 위에 고정"}
          </button>
          <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => mark(false, false, "운영팀 글 표시를 껐어요.")}>운영팀 글 표시 끄기</button>
          <Link className="btn btn-secondary btn-small" to={`/admin/community?post=${encodeURIComponent(post.id)}`}>글 고치기</Link>
        </>
      ) : (
        <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => mark(true, false, "운영팀 글로 표시했어요.")}>운영팀 글로 표시</button>
      )}
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  );
}

function PostReactions({ post, onChanged, notify }: { post: CommunityPostDetail; onChanged: () => void; notify: (text: string) => void }) {
  const reactions = useReactions("POST", post.id, post.reactions, onChanged);
  return (
    <div className="cm-post-reactions">
      <ReactionButton state={reactions} />
      {!post.hidden && (
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void share(post.title, `/community/${post.id}`).then(text => { if (text) notify(text); })}>공유하기</button>
      )}
      {!post.hidden && !post.isDemo && <BookmarkButton type="COMMUNITY_POST" itemKey={post.id} label={post.title} />}
      <ReactionList state={reactions} />
    </div>
  );
}
