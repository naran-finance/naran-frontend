import {
  ApiError,
  request,
  type ChatChannel,
  type CommunityCommentDto,
  type CommunityPostDetail,
  type CommunityPostSummary,
  type PostCategory,
} from "../../api/client";
import { topicFrom, type TopicKey } from "../../lib/communityTopic";
import { getDoranEmoticonMeta, type DoranEmoticonCode } from "../DoranEmoticon";

export const CATEGORIES: { value: PostCategory; label: string }[] = [
  { value: "QUESTION", label: "질문" },
  { value: "STUDY", label: "학습 노트" },
  { value: "MARKET", label: "주식과 ETF" },
  { value: "QUANT", label: "전략 검증" },
  { value: "FREE", label: "자유 글" },
];

export const ROOMS: { value: ChatChannel; label: string }[] = [
  { value: "LOUNGE", label: "자유 대화" },
  { value: "MARKET", label: "주식과 ETF" },
  { value: "QUANT", label: "전략 검증" },
];

export const categoryName = (category: PostCategory) => CATEGORIES.find(item => item.value === category)?.label ?? "";

export type PostSort = "latest" | "reactions";

export interface PostFilter {
  category: PostCategory | "";
  sort: PostSort;
  q: string;
  /** 내가 쓴 글만 */
  mine: boolean;
  /** 이 주제에 묶인 글만 */
  topic: TopicKey | null;
}

/** 질문하는 법을 적은 운영팀 글. 서버가 처음 뜰 때 넣는다(CommunityOfficialSeeder). 넣지 않은 곳도 있어 링크를 걸기 전에 있는지 본다. */
export const GUIDE_POST = "post-official-asking";

/** 댓글과 대화 한 줄에 담는 것 */
export interface Message {
  body: string;
  stickerCode: DoranEmoticonCode | null;
}

export const COMMENT_MAX = 1500;

/** 신고나 차단으로 나에게 보이지 않게 된 까닭 */
export type Gone = "reported" | "blocked" | "both";

/** @param what 조사까지 붙인 이름. 예: "댓글을" */
export const goneText = (what: string, how: Gone) =>
  how === "blocked" ? "차단했어요. 설정에서 풀 수 있어요."
    : how === "both" ? `${what} 신고하고 쓴 사람을 차단했어요.`
      : `${what} 신고했어요. 확인이 끝날 때까지 보이지 않아요.`;

const POSTS = 20;
const COMMENTS = 50;

const unique = <T extends { id: string }>(items: T[]): T[] => [...new Map(items.map(item => [item.id, item])).values()];

/** 앞에서부터 pages쪽까지. 읽는 사이 새 글이 올라오면 쪽이 밀려 같은 글이 두 번 올 수 있어 한 번만 남긴다. */
export async function loadPosts({ category, sort, q, mine, topic }: PostFilter, pages: number) {
  const query = new URLSearchParams({ sort, size: String(POSTS) });
  if (category) query.set("category", category);
  if (q) query.set("q", q);
  if (mine) query.set("mine", "true");
  if (topic) {
    query.set("topicType", topic.type);
    query.set("topicKey", topic.key);
  }
  const got = await Promise.all(Array.from({ length: pages }, (_, page) =>
    request<{ items: CommunityPostSummary[]; total: number; hasNext: boolean }>(`/community/posts?${query}&page=${page}`)));
  return { items: unique(got.flatMap(page => page.items)), total: got[0].total, hasNext: got[got.length - 1].hasNext, pages };
}

/** 글과 앞에서부터 pages쪽까지의 댓글. 지워졌거나 나에게 보이지 않는 글은 통신 실패와 구분해 알린다. */
export async function loadPost(id: string, pages: number) {
  const path = `/community/posts/${encodeURIComponent(id)}`;
  try {
    const [post, ...rest] = await Promise.all([
      request<CommunityPostDetail>(path),
      ...Array.from({ length: pages - 1 }, (_, index) => request<{ items: CommunityCommentDto[] }>(`${path}/comments?size=${COMMENTS}&page=${index + 1}`)),
    ]);
    return { post, comments: unique([...post.comments, ...rest.flatMap(page => page.items)]) };
  } catch (reason) {
    if (reason instanceof ApiError && reason.status === 404) return "missing" as const;
    throw reason;
  }
}

/** 마지막 댓글까지 보려면 몇 쪽이 필요한지 */
export const commentPages = (total: number) => Math.max(1, Math.ceil(total / COMMENTS));

export interface Draft {
  category: PostCategory;
  title: string;
  body: string;
  sticker: DoranEmoticonCode | null;
  /** 글에 붙일 내 전략. 붙이지 않으면 빈 값 */
  runId: string;
}

export const draftOf = (post: CommunityPostDetail): Draft =>
  ({ category: post.category, title: post.title, body: post.body, sticker: getDoranEmoticonMeta(post.stickerCode ?? "")?.code ?? null, runId: "" });

/** 다른 화면이 주소로 넘긴 글감. 제어 문자를 걷어 내고 길이를 맞춘다. */
function clean(raw: string | null, max: number, lines: boolean): string {
  const kept = [...(raw ?? "")].filter(letter => {
    const code = letter.charCodeAt(0);
    return (code >= 32 && code !== 127) || (lines && (code === 10 || code === 9));
  });
  return kept.join("").trim().slice(0, max);
}

/** 전략 백테스트와 차트 작도의 결과를 글로 쓰러 올 때 주소에 붙는 값 */
export const HANDOVER = ["shareRun", "prefillTitle", "prefillBody"];

/** 주제를 묶어 쓰러 왔으면 분류는 질문에서 시작한다. 묶는 주제는 글감이 아니라 주소에 남는다(topicFrom). */
export function draftFrom(params: URLSearchParams): Draft {
  const handed = HANDOVER.some(name => params.has(name));
  const category = CATEGORIES.find(item => item.value === params.get("category"))?.value;
  return {
    category: handed ? "QUANT" : category ?? (topicFrom(params) ? "QUESTION" : "FREE"),
    title: clean(params.get("prefillTitle"), 160, false),
    body: clean(params.get("prefillBody"), 4000, true),
    sticker: null,
    runId: params.get("shareRun") ?? "",
  };
}
