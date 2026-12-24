import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { topicsApi } from "../api/communityTopics";
import Board from "../components/community/Board";
import ChatRoom from "../components/community/ChatRoom";
import EditPost from "../components/community/EditPost";
import PostForm from "../components/community/PostForm";
import PostView from "../components/community/PostView";
import { CATEGORIES, HANDOVER, ROOMS, draftFrom, type Draft, type PostFilter } from "../components/community/community";
import { usePosts } from "../components/community/usePosts";
import { useLoad } from "../hooks/useLoad";
import { useReadingScroll } from "../hooks/useReadingScroll";
import LeaveGuard from "../components/ui/LeaveGuard";
import PageHead from "../components/ui/PageHead";
import Tabs from "../components/ui/Tabs";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../hooks/useToast";
import { topicFrom } from "../lib/communityTopic";
import "../styles/community.css";

/** 주소에서 주제를 지울 때 paramsWith에 넘기는 값 */
const NO_TOPIC = { topicType: "", topicKey: "" };

type Tab = "board" | "chat";
const TABS: { value: Tab; label: string }[] = [
  { value: "board", label: "게시판" },
  { value: "chat", label: "대화방" },
];

/**
 * 게시판과 대화방. 탭, 읽는 글, 찾는 조건이 모두 주소에 남아 뒤로 가기와 공유가 된다.
 * 주소의 주제(topicType, topicKey)는 목록을 그 주제로 거르고, 글쓰기에서는 새 글을 그 주제에 묶는다.
 */
export default function CommunityPage() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const body = useRef<HTMLDivElement>(null);

  const tab: Tab = params.get("tab") === "chat" ? "chat" : "board";
  const room = ROOMS.find(item => item.value === params.get("room"))?.value ?? "LOUNGE";
  const postId = params.get("post") || null;
  const handed = HANDOVER.some(name => params.has(name));
  const writing = postId === null && (handed || params.get("write") === "1");
  const editing = postId !== null && params.get("edit") === "1";
  const filter: PostFilter = {
    category: CATEGORIES.find(item => item.value === params.get("category"))?.value ?? "",
    sort: params.get("sort") === "reactions" ? "reactions" : "latest",
    q: (params.get("q") ?? "").trim().slice(0, 100),
    mine: user !== null && params.get("mine") === "1",
    topic: topicFrom(params),
  };
  const { topic } = filter;
  const posts = usePosts(filter, tab === "board");
  // 주제 이름은 주소로 받지 않고 서버에 묻는다. 서버에 없는 주제에는 글을 묶지 않는다.
  const topicInfo = useLoad(topic ? `${topic.type}/${topic.key}` : null, () => topicsApi.summary(topic!));
  const topicMissing = topicInfo.data === "missing";
  const topicLabel = topicInfo.data !== null && topicInfo.data !== "missing" ? topicInfo.data.label : null;
  /** 목록 위에 알릴 주제. 이름을 읽지 못했으면 걸러진 글에 적힌 이름을 빌린다. 아직 읽는 중이면 null */
  const scope = !topic ? null
    : topicMissing ? { name: null, missing: true }
      : topicLabel !== null ? { name: topicLabel, missing: false }
        : topicInfo.failed ? { name: posts.data?.items[0]?.topic?.label ?? null, missing: false }
          : null;
  // 손대기 전에는 주소(고른 분류, 다른 화면이 넘긴 글감)를 따르고, 고친 뒤에는 고친 내용을 지킨다.
  const [edited, setEdited] = useState<Draft | null>(() => (handed ? draftFrom(params) : null));

  const shown = postId ? `${postId}${editing ? "/edit" : ""}` : writing ? "write" : null;
  useReadingScroll(shown !== null, shown, body);

  /** 지금 조건은 두고 열려 있던 글이나 글쓰기를 닫은 주소에 next를 더한다. 빈 값은 지운다. */
  function paramsWith(next: Record<string, string>) {
    const kept = new URLSearchParams(params);
    for (const name of ["post", "edit", "write", ...HANDOVER]) kept.delete(name);
    for (const [name, value] of Object.entries(next)) {
      if (value) kept.set(name, value);
      else kept.delete(name);
    }
    return kept;
  }
  function urlWith(next: Record<string, string>) {
    const query = paramsWith({ tab: "", ...next }).toString();
    return query ? `/community?${query}` : "/community";
  }
  const listUrl = urlWith({});
  /** 글을 올리거나 고친 뒤 그 글로 간다. 뒤로 가기를 눌렀을 때 쓰던 칸이 다시 나오지 않게 자리를 바꿔 놓는다. */
  const openSaved = (id: string, text: string) => {
    posts.reload();
    setParams(paramsWith({ tab: "", post: id, ...(topicMissing ? NO_TOPIC : {}) }), { replace: true });
    toast.show(text);
  };

  const reading = postId !== null && editing ? (
    <EditPost
      key={postId}
      id={postId}
      postUrl={urlWith({ post: postId })}
      onSave={async ({ category, title, body: text, sticker }) => {
        await api.editCommunityPost(postId, { category, title, body: text, stickerCode: sticker });
        openSaved(postId, "글을 고쳤어요.");
      }}
    />
  ) : postId !== null ? (
    <PostView
      key={postId}
      id={postId}
      title={posts.data?.items.find(post => post.id === postId)?.title}
      listUrl={listUrl}
      editUrl={urlWith({ post: postId, edit: "1" })}
      onChanged={posts.reload}
      onLeft={text => {
        posts.forget(postId);
        setParams(paramsWith({ tab: "" }), { replace: true });
        toast.show(text);
      }}
      notify={toast.show}
    />
  ) : writing ? (
    <PostForm
      draft={edited ?? draftFrom(params)}
      topic={topic && {
        ...topic,
        label: topicLabel,
        missing: topicMissing,
        failed: topicInfo.failed,
        // 쓰던 내용과 넘겨받은 글감은 그대로 두고 주제만 뺀다.
        onRemove: () => {
          const kept = new URLSearchParams(params);
          for (const name of Object.keys(NO_TOPIC)) kept.delete(name);
          setParams(kept, { replace: true });
        },
      }}
      onDraft={setEdited}
      back={{ to: listUrl, label: "글 목록" }}
      onSave={async ({ category, title, body: text, sticker, runId }) => {
        const bound = topicMissing ? null : topic;
        const post = await api.createCommunityPost({
          category, title, body: text, stickerCode: sticker, strategyRunId: runId || null,
          topicType: bound?.type ?? null, topicKey: bound?.key ?? null,
        });
        setEdited(null);
        openSaved(post.id, "글을 올렸어요.");
      }}
    />
  ) : null;

  return (
    <main className="page">
      <LeaveGuard when={writing && edited !== null && (edited.title.trim() !== "" || edited.body.trim() !== "")} keptOnPage />
      {reading ? <div ref={body} className="cm-read" tabIndex={-1}>{reading}</div> : (
        <>
          <PageHead title="커뮤니티" lead="공부한 것을 기록하고, 막힌 문제를 묻고, 검증한 전략을 나눌 수 있어요." />
          <Tabs label="게시판과 대화방" tabs={TABS} value={tab} onChange={next => setParams(paramsWith({ tab: next === "chat" ? next : "" }))}>
            {tab === "board" ? (
              <Board
                posts={posts}
                filter={filter}
                scope={scope}
                onFilter={next => {
                  const { category, sort, q, mine, topic: kept } = { ...filter, ...next };
                  setParams(paramsWith({ category, sort: sort === "latest" ? "" : sort, q, mine: mine ? "1" : "", topicType: kept?.type ?? "", topicKey: kept?.key ?? "" }), { replace: true });
                }}
                postUrl={id => urlWith({ post: id })}
                writeUrl={urlWith({ write: "1" })}
              />
            ) : <ChatRoom room={room} onRoom={next => setParams(paramsWith({ room: next === "LOUNGE" ? "" : next }), { replace: true })} notify={toast.show} />}
          </Tabs>
        </>
      )}
      {toast.node}
    </main>
  );
}
