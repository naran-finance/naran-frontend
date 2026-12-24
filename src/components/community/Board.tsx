import { Link } from "react-router-dom";
import type { CommunityPostSummary, PostCategory } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { whenLabel } from "../../lib/day";
import { DoranEmoticon } from "../DoranEmoticon";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import SearchField from "../glossary/SearchField";
import EmptyState from "../ui/EmptyState";
import Tag from "../ui/Tag";
import { CATEGORIES, categoryName, type PostFilter, type PostSort } from "./community";
import type { Posts } from "./usePosts";

/** 게시판의 글 목록. 읽기는 누구나, 쓰기는 로그인한 뒤에 한다. */
export default function Board({ posts, filter, onFilter, postUrl, writeUrl }: {
  posts: Posts;
  filter: PostFilter;
  onFilter: (next: Partial<PostFilter>) => void;
  postUrl: (id: string) => string;
  writeUrl: string;
}) {
  const { user } = useAuth();
  const { data, failed, reload, more, loadingMore } = posts;
  const filtered = filter.q !== "" || filter.category !== "" || filter.mine;
  /** 게시판에 글이 하나도 없을 때는 글쓰기 단추를 안내 안에 둔다. */
  const bare = data?.total === 0 && !filtered;
  const write = user
    ? <Link className="btn btn-primary" to={writeUrl}>글쓰기</Link>
    : <Link className="btn btn-primary" to="/login" state={{ from: writeUrl }}>로그인하고 글쓰기</Link>;

  return (
    <div className="cm-board">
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
        {!bare && write}
      </div>

      {data === null && (failed ? <LoadError message="글을 불러오지 못했어요." onRetry={reload} /> : <PageSkeleton rows={6} label="글을 불러오는 중입니다" />)}
      {bare && (
        <EmptyState pose="reading" title="아직 글이 없어요" action={write}>
          오늘 배운 것, 풀다가 막힌 문제, 헷갈리는 상품 구조처럼 짧은 이야기로 시작해 보세요.
        </EmptyState>
      )}
      {data?.total === 0 && filtered && (
        <div className="empty" role="status">
          <p>{filter.mine && !filter.q && !filter.category ? "아직 쓴 글이 없어요." : "조건에 맞는 글이 없어요. 다른 말로 찾거나 분류를 바꿔 보세요."}</p>
          <button type="button" className="btn btn-secondary" onClick={() => onFilter({ q: "", category: "", mine: false })}>전체 글 보기</button>
        </div>
      )}
      {data !== null && data.items.length > 0 && (
        <>
          <p className="cm-count" role="status">{filtered ? "찾은 글" : "글"} {data.total}개</p>
          <ul className="rows cm-posts">{data.items.map(post => <PostRow key={post.id} post={post} to={postUrl(post.id)} />)}</ul>
          {failed && <LoadError message="글을 더 불러오지 못했어요." onRetry={reload} />}
          {data.hasNext && !failed && (
            <button type="button" className="btn btn-secondary btn-block" disabled={loadingMore} onClick={more}>{loadingMore ? "불러오는 중" : "글 더 보기"}</button>
          )}
        </>
      )}
    </div>
  );
}

function PostRow({ post, to }: { post: CommunityPostSummary; to: string }) {
  return (
    <li>
      <Link to={to}>
        <div className="cm-post">
          <strong>{post.title}</strong>
          <p>{post.excerpt}</p>
          <div className="cm-meta">
            {post.isMine && <Tag>내 글</Tag>}
            {post.isDemo && <Tag>예시 글</Tag>}
            {post.hidden && <Tag tone="warn">나에게만 보임</Tag>}
            <span>{categoryName(post.category)}</span>
            <span>{post.authorName}</span>
            <time dateTime={post.createdAt}>{whenLabel(post.createdAt)}</time>
            {post.strategyRunId && <span>전략 붙임</span>}
            {post.commentCount > 0 && <span>댓글 {post.commentCount}</span>}
            {post.totalReactions > 0 && <span>반응 {post.totalReactions}</span>}
          </div>
        </div>
        {post.stickerCode && <DoranEmoticon code={post.stickerCode} size={44} />}
      </Link>
    </li>
  );
}
