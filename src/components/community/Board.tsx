import { Link } from "react-router-dom";
import type { CommunityPostSummary, PostCategory } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useLoad } from "../../hooks/useLoad";
import { topicHref, topicKind } from "../../lib/communityTopic";
import { whenLabel } from "../../lib/day";
import { DoranEmoticon } from "../DoranEmoticon";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import SearchField from "../glossary/SearchField";
import EmptyState from "../ui/EmptyState";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import TopicChip from "./TopicChip";
import { CATEGORIES, GUIDE_POST, categoryName, loadPost, type PostFilter, type PostSort } from "./community";
import type { Posts } from "./usePosts";

const STARTERS = "오늘 배운 것, 풀다가 막힌 문제, 헷갈리는 상품 구조처럼 짧은 이야기면 충분해요.";

/** 글이 없을 때 건넬 말. 무엇으로 걸러 보다가 비었는지에 맞춘다. 찾는 말이 있을 때는 쓰지 않는다. */
function inviteText(filter: PostFilter): { title: string; body: string } {
  if (filter.mine) return { title: "아직 쓴 글이 없어요", body: `첫 글을 남겨 보세요. ${STARTERS}` };
  if (filter.topic) return { title: "이 주제에는 아직 글이 없어요", body: "첫 질문을 남겨 보세요. 어디서 막혔는지 적으면 답하기 쉬워요." };
  if (filter.category) return { title: "이 분류에는 아직 글이 없어요", body: `첫 글을 남겨 보세요. ${STARTERS}` };
  return { title: "아직 글이 없어요", body: `첫 글을 남겨 보세요. ${STARTERS}` };
}

/** 질문하는 법 글이 있는지. 목록에 보이면 그대로 믿고, look일 때만 따로 읽어 본다. */
function useGuide(look: boolean, items: CommunityPostSummary[]) {
  const listed = items.some(post => post.id === GUIDE_POST);
  const { data } = useLoad(look && !listed ? GUIDE_POST : null, () => loadPost(GUIDE_POST, 1));
  return listed || (data !== null && data !== "missing");
}

/** 게시판의 글 목록. 읽기는 누구나, 쓰기는 로그인한 뒤에 한다. */
export default function Board({ posts, filter, scope, onFilter, postUrl, writeUrl }: {
  posts: Posts;
  filter: PostFilter;
  /** 목록을 거른 주제에 대해 알아낸 것. 이름을 읽지 못했으면 name이 null이다. 거르지 않았거나 아직 읽는 중이면 null */
  scope: { name: string | null; missing: boolean } | null;
  onFilter: (next: Partial<PostFilter>) => void;
  postUrl: (id: string) => string;
  writeUrl: string;
}) {
  const { user } = useAuth();
  const { data, failed, reload, more, loadingMore } = posts;
  const filtered = filter.q !== "" || filter.category !== "" || filter.mine || filter.topic !== null;
  const none = data?.total === 0;
  /** 주소의 주제가 서버에 없다. 그 주제로는 글을 쓸 수 없으니 첫 글을 권하지 않는다. */
  const gone = scope?.missing === true;
  /** 주제가 있는지 아직 모른다. 빈 목록에 무슨 말을 할지 정해질 때까지 기다린다. */
  const settling = filter.topic !== null && scope === null;
  /** 찾는 말 없이 비었으면 첫 글을 권한다. */
  const blank = none && filter.q === "" && !gone && !settling;
  /** 운영팀 글만 있는 게시판. 막 문을 연 날의 모습이다. 글 아래에서 첫 글을 권한다. */
  const onlyOfficial = !filtered && data !== null && data.total > 0 && !data.hasNext && data.items.every(post => post.isOfficial);
  const inviting = blank || onlyOfficial;
  const guide = useGuide(blank && filter.topic !== null, data?.items ?? []);
  const write = user
    ? <Link className="btn btn-primary" to={writeUrl}>글쓰기</Link>
    : <Link className="btn btn-primary" to="/login" state={{ from: writeUrl }}>로그인하고 글쓰기</Link>;
  const toGuide = guide && <Link className="btn btn-secondary" to={postUrl(GUIDE_POST)}>질문을 잘 올리는 법</Link>;
  const showAll = () => onFilter({ q: "", category: "", mine: false, topic: null });
  const invite = inviteText(filter);

  return (
    <div className="cm-board">
      {/* 이름을 읽는 동안에도 자리를 잡아 둔다. 뒤늦게 끼어들어 목록을 밀어내지 않게 하려는 것이다. */}
      {filter.topic && (
        <Notice action={<button type="button" className="btn btn-secondary btn-small" onClick={() => onFilter({ topic: null })}>모두 보기</button>}>
          {scope?.missing ? "지금은 없는 주제예요."
            : !scope?.name ? "한 주제에 대한 글만 보고 있어요."
              : <>{topicKind(filter.topic.type)} <Link to={topicHref(filter.topic)}>{scope.name}</Link>에 대한 글만 보고 있어요.</>}
        </Notice>
      )}
      <div className="toolbar cm-toolbar">
        <SearchField value={filter.q} onSearch={q => onFilter({ q })} label="글 찾기" placeholder="제목, 내용, 글쓴이" />
        <select className="field-input" value={filter.category} onChange={event => onFilter({ category: event.target.value as PostCategory | "" })} aria-label="분류">
          <option value="">전체 분류</option>
          {CATEGORIES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <select className="field-input" value={filter.sort} onChange={event => onFilter({ sort: event.target.value as PostSort })} aria-label="정렬">
          <option value="latest">최신순</option>
          <option value="reactions">반응순</option>
        </select>
        {user && <label className="check"><input type="checkbox" checked={filter.mine} onChange={event => onFilter({ mine: event.target.checked })} />내가 쓴 글만</label>}
        {/* 첫 글을 권하는 안내가 나올 때는 글쓰기 단추를 그 안에 둔다. */}
        {!inviting && write}
      </div>

      {data === null && (failed ? <LoadError message="글을 불러오지 못했어요." onRetry={reload} /> : <PageSkeleton rows={6} label="글을 불러오는 중이에요" />)}
      {blank && (
        <EmptyState
          pose="reading"
          title={invite.title}
          action={<>{write}{filter.topic && !filter.mine ? toGuide : filtered && <button type="button" className="btn btn-secondary" onClick={showAll}>전체 글 보기</button>}</>}
        >
          {invite.body}
        </EmptyState>
      )}
      {none && !blank && !settling && (
        <div className="empty" role="status">
          <p>{gone && filter.q === "" ? "이 주제로 쓴 글이 없어요." : "조건에 맞는 글이 없어요. 다른 말로 찾거나 분류를 바꿔 보세요."}</p>
          <button type="button" className="btn btn-secondary" onClick={showAll}>전체 글 보기</button>
        </div>
      )}
      {data !== null && data.items.length > 0 && (
        <>
          <p className="cm-count" role="status">{filtered ? "찾은 글" : "글"} {data.total}개</p>
          <ul className="rows cm-posts">{data.items.map(post => <PostRow key={post.id} post={post} to={postUrl(post.id)} showTopic={filter.topic === null} />)}</ul>
          {failed && <LoadError message="글을 더 불러오지 못했어요." onRetry={reload} />}
          {data.hasNext && !failed && (
            <button type="button" className="btn btn-secondary btn-block" disabled={loadingMore} onClick={more}>{loadingMore ? "불러오는 중" : "글 더 보기"}</button>
          )}
          {onlyOfficial && (
            <EmptyState pose="reading" title="첫 글을 남겨 보세요" action={<>{write}{toGuide}</>}>
              아직 회원이 쓴 글이 없어요. {STARTERS}
            </EmptyState>
          )}
        </>
      )}
    </div>
  );
}

/**
 * 글 한 줄. 제목 링크가 줄 전체를 덮어 어디를 눌러도 글이 열리고, 주제 칩만 그 위에서 따로 눌린다.
 * 맨 위에 고정한 글은 내용을 줄여 두 줄로만 보여 준다. 한 주제로 거른 목록에서는 줄마다 같은 칩을 되풀이하지 않는다.
 */
function PostRow({ post, to, showTopic }: { post: CommunityPostSummary; to: string; showTopic: boolean }) {
  return (
    <li className={post.pinned ? "is-pinned" : undefined}>
      <div className="cm-post">
        <Link className="cm-post-title" to={to}>{post.title}</Link>
        {!post.pinned && <p>{post.excerpt}</p>}
        <div className="cm-meta">
          {post.isOfficial && <Tag>운영팀</Tag>}
          {post.pinned && <span>고정</span>}
          {post.isMine && <Tag>내 글</Tag>}
          {post.isDemo && <Tag>예시 글</Tag>}
          {post.hidden && <Tag tone="warn">나에게만 보임</Tag>}
          {showTopic && post.topic && <TopicChip topic={post.topic} />}
          <span>{categoryName(post.category)}</span>
          <span>{post.authorName}</span>
          <time dateTime={post.createdAt}>{whenLabel(post.createdAt)}</time>
          {post.strategyRunId && <span>전략 붙임</span>}
          {post.commentCount > 0 && <span>댓글 {post.commentCount}</span>}
          {post.totalReactions > 0 && <span>반응 {post.totalReactions}</span>}
        </div>
      </div>
      {post.stickerCode && <DoranEmoticon code={post.stickerCode} size={44} />}
    </li>
  );
}
