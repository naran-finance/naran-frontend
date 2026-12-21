import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import {
  DoranEmoticon,
  DoranReactionBar,
  DoranStickerPicker,
  type DoranEmoticonCode,
} from "../components/DoranEmoticon";
import {
  api,
  ApiError,
  type ChatChannel,
  type CommunityChatDto,
  type CommunityPostDetail,
  type CommunityPostSummary,
  type PostCategory,
  type StudioSavedRunDto,
} from "../api/client";
import { useAuth } from "../context/AuthContext";
import "../styles/community.css";

const POST_CATEGORIES: { key: "ALL" | PostCategory; label: string }[] = [
  { key: "ALL", label: "전체" },
  { key: "FREE", label: "자유 라운지" },
  { key: "MARKET", label: "국내주식/ETF" },
  { key: "QUANT", label: "퀀트/전략" },
  { key: "STUDY", label: "학습 노트" },
];

const CHAT_CHANNELS: { key: ChatChannel; label: string }[] = [
  { key: "LOUNGE", label: "일반 라운지" },
  { key: "MARKET", label: "시장/ETF 토론" },
  { key: "QUANT", label: "퀀트/전략 연구" },
];

function fmtTime(iso: string): string {
  try {
    const d = new Date(iso);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
  } catch {
    return iso.slice(0, 10);
  }
}

function parseMetrics(json: string): Record<string, number | boolean> {
  try {
    return JSON.parse(json) as Record<string, number | boolean>;
  } catch {
    return {};
  }
}

function sanitizePrefill(raw: string | null, maxLen: number, allowNewlines: boolean): string {
  if (!raw) return "";
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    const isAllowedWhitespace = allowNewlines && (code === 10 || code === 9);
    if (code >= 32 && code !== 127) {
      out += raw[i];
    } else if (isAllowedWhitespace) {
      out += raw[i];
    }
  }
  return out.trim().slice(0, maxLen);
}

/** 커뮤니티 라운지 (/community) — 게시판 + 3.5초 폴링 대화방 + 도란 커스텀 이모티콘 8종. */
export default function CommunityPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const shareRunParam = searchParams.get("shareRun");
  const prefillTitle = useMemo(() => sanitizePrefill(searchParams.get("prefillTitle"), 160, false), [searchParams]);
  const prefillBody = useMemo(() => sanitizePrefill(searchParams.get("prefillBody"), 4000, true), [searchParams]);
  const hasPrefill = Boolean(shareRunParam || prefillTitle || prefillBody);

  const [mobilePane, setMobilePane] = useState<"board" | "chat">("board");
  const [category, setCategory] = useState<"ALL" | PostCategory>("ALL");
  const [sort, setSort] = useState<"latest" | "reactions">("latest");
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState<CommunityPostSummary[]>([]);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CommunityPostDetail | null>(null);
  const [boardErr, setBoardErr] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  // 글 작성 폼
  const [showCompose, setShowCompose] = useState(hasPrefill);
  const [newCat, setNewCat] = useState<PostCategory>(hasPrefill ? "QUANT" : "FREE");
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newSticker, setNewSticker] = useState<DoranEmoticonCode | null>(null);
  const [newRunId, setNewRunId] = useState<string>(shareRunParam ?? "");
  const [myRuns, setMyRuns] = useState<StudioSavedRunDto[]>([]);
  const [submittingPost, setSubmittingPost] = useState(false);

  // 댓글 폼
  const [cmtBody, setCmtBody] = useState("");
  const [cmtSticker, setCmtSticker] = useState<DoranEmoticonCode | null>(null);
  const [showCmtStickers, setShowCmtStickers] = useState(false);

  // 대화방
  const [channel, setChannel] = useState<ChatChannel>("LOUNGE");
  const [chatItems, setChatItems] = useState<CommunityChatDto[]>([]);
  const [chatBody, setChatBody] = useState("");
  const [chatSticker, setChatSticker] = useState<DoranEmoticonCode | null>(null);
  const [showChatStickers, setShowChatStickers] = useState(false);
  const [pollingPaused, setPollingPaused] = useState(false);
  const [chatErr, setChatErr] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const loadPosts = useCallback(async () => {
    try {
      setBoardErr(null);
      const res = await api.getCommunityPosts({ category, q: query, sort });
      setPosts(res.items);
    } catch (e) {
      setBoardErr(e instanceof ApiError ? e.message : "게시글 목록을 불러오지 못했습니다.");
    }
  }, [category, query, sort]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const d = await api.getCommunityPost(id);
      setDetail(d);
    } catch (e) {
      setBoardErr(e instanceof ApiError ? e.message : "게시글 상세를 불러오지 못했습니다.");
    }
  }, []);

  const loadChat = useCallback(async () => {
    try {
      const res = await api.getCommunityChat(channel);
      setChatItems(res.items);
      setChatErr(null);
    } catch (e) {
      setChatErr(e instanceof ApiError ? e.message : "대화방 메시지를 불러오지 못했습니다.");
    }
  }, [channel]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    if (selectedPostId) loadDetail(selectedPostId);
    else setDetail(null);
  }, [selectedPostId, loadDetail]);

  useEffect(() => {
    if (user) {
      api.getStudioRuns().then(r => setMyRuns(r.items)).catch(() => setMyRuns([]));
    } else {
      setMyRuns([]);
    }
  }, [user]);

  useEffect(() => {
    if (shareRunParam) {
      setShowCompose(true);
      setNewCat("QUANT");
      setNewRunId(shareRunParam);
    } else if (prefillTitle || prefillBody) {
      setShowCompose(true);
      setNewCat("QUANT");
      if (prefillTitle) setNewTitle(prefillTitle);
      if (prefillBody) setNewBody(prefillBody);
    }
  }, [shareRunParam, prefillTitle, prefillBody]);

  useEffect(() => {
    loadChat();
    if (pollingPaused) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadChat();
      }
    }, 3500);
    return () => window.clearInterval(id);
  }, [loadChat, pollingPaused]);

  const attachedMetrics = useMemo(
    () => (detail?.attachedStrategy ? parseMetrics(detail.attachedStrategy.metricsJson) : null),
    [detail],
  );

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!newTitle.trim() || !newBody.trim()) {
      setBoardErr("제목과 본문을 입력해 주세요.");
      return;
    }
    setSubmittingPost(true);
    setBoardErr(null);
    try {
      const created = await api.createCommunityPost({
        category: newCat,
        title: newTitle.trim(),
        body: newBody.trim(),
        stickerCode: newSticker,
        strategyRunId: newRunId || null,
      });
      setNewTitle("");
      setNewBody("");
      setNewSticker(null);
      setNewRunId("");
      setShowCompose(false);
      if (shareRunParam || prefillTitle || prefillBody) {
        const next = new URLSearchParams(searchParams);
        next.delete("shareRun");
        next.delete("prefillTitle");
        next.delete("prefillBody");
        setSearchParams(next, { replace: true });
      }
      await loadPosts();
      setSelectedPostId(created.id);
      setDetail(created);
      setNoticeMsg("게시글이 등록되었습니다.");
    } catch (err) {
      setBoardErr(err instanceof ApiError ? err.message : "게시글 등록에 실패했습니다.");
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    try {
      await api.deleteCommunityPost(id);
      setSelectedPostId(null);
      setDetail(null);
      await loadPosts();
      setNoticeMsg("게시글을 삭제했습니다.");
    } catch (err) {
      setBoardErr(err instanceof ApiError ? err.message : "게시글 삭제에 실패했습니다.");
    }
  };

  const handleReportPost = async (id: string) => {
    if (!user) return;
    try {
      const res = await api.reportCommunityPost(id);
      setNoticeMsg(res.message);
      await loadDetail(id);
    } catch (err) {
      setBoardErr(err instanceof ApiError ? err.message : "신고 접수에 실패했습니다.");
    }
  };

  const handleCreateComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !detail) return;
    if (!cmtBody.trim() && !cmtSticker) {
      setBoardErr("댓글 내용이나 도란 스티커를 선택해 주세요.");
      return;
    }
    try {
      await api.createCommunityComment(detail.id, { body: cmtBody.trim(), stickerCode: cmtSticker });
      setCmtBody("");
      setCmtSticker(null);
      setShowCmtStickers(false);
      await loadDetail(detail.id);
      await loadPosts();
    } catch (err) {
      setBoardErr(err instanceof ApiError ? err.message : "댓글 등록에 실패했습니다.");
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!detail) return;
    try {
      await api.deleteCommunityComment(commentId);
      await loadDetail(detail.id);
      await loadPosts();
    } catch (err) {
      setBoardErr(err instanceof ApiError ? err.message : "댓글 삭제에 실패했습니다.");
    }
  };

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!chatBody.trim() && !chatSticker) {
      setChatErr("메시지나 도란 스티커를 선택해 주세요.");
      return;
    }
    try {
      await api.postCommunityChat({ channel, body: chatBody.trim(), stickerCode: chatSticker });
      setChatBody("");
      setChatSticker(null);
      setShowChatStickers(false);
      await loadChat();
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      setChatErr(err instanceof ApiError ? err.message : "메시지 전송에 실패했습니다.");
    }
  };

  const handleDeleteChat = async (id: string) => {
    try {
      await api.deleteCommunityChat(id);
      await loadChat();
    } catch (err) {
      setChatErr(err instanceof ApiError ? err.message : "메시지 삭제에 실패했습니다.");
    }
  };

  const handleToggleReaction = async (
    targetType: "POST" | "COMMENT" | "CHAT",
    targetId: string,
    emoticonCode: DoranEmoticonCode,
  ) => {
    if (!user) {
      setNoticeMsg("도란 이모티콘 반응은 로그인 후 남길 수 있습니다.");
      return;
    }
    try {
      const res = await api.toggleCommunityReaction({ targetType, targetId, emoticonCode });
      if (targetType === "POST") {
        setPosts(prev => prev.map(p => {
          if (p.id !== targetId) return p;
          const totalReactions = res.reactions.reduce((acc, r) => acc + r.count, 0);
          return { ...p, reactions: res.reactions, totalReactions };
        }));
        setDetail(prev => (prev && prev.id === targetId ? { ...prev, reactions: res.reactions } : prev));
      } else if (targetType === "COMMENT") {
        setDetail(prev => prev
          ? { ...prev, comments: prev.comments.map(c => (c.id === targetId ? { ...c, reactions: res.reactions } : c)) }
          : prev);
      } else {
        setChatItems(prev => prev.map(m => (m.id === targetId ? { ...m, reactions: res.reactions } : m)));
      }
    } catch (err) {
      setBoardErr(err instanceof ApiError ? err.message : "반응 처리에 실패했습니다.");
    }
  };

  return (
    <div className="app-page cm-shell">
      <Header />
      <main className="cm-body">
        <section className="cm-hero">
          <div className="cm-hero-copy">
            <div className="cm-hero-title">
              <h1>커뮤니티 라운지</h1>
              <span className="cm-tag is-demo">데모 예시 포함</span>
              <span className="cm-tag">도란 이모티콘 8종</span>
            </div>
            <p className="cm-hero-desc">
              종목 매수 권유나 수익 보장 대신 금융 구조, ETF 비용, 전략 검증 결과를 나누는 학습 라운지입니다.
            </p>
            <p className="cm-hero-desc">
              게시글과 댓글, 대화방에 도란 커스텀 스티커와 반응을 붙일 수 있습니다.
            </p>
          </div>
          <Mascot pose="hello" width={92} />
        </section>

        <section className="cm-rules-wrap" aria-label="커뮤니티 운영 원칙 및 비유료 개방 안내">
          <div className="cm-rules">
            <div className="cm-rules-head">
              <span className="cm-tag is-live">무료 전체 개방</span>
              <strong>비유료 학습 라운지 운영 원칙</strong>
            </div>
            <p className="cm-rules-lead">
              커뮤니티와 대화방은 모든 무료 회원에게 동일하게 열려 있으며 유료 멤버십(Pro) 전용 소통방을 운영하지 않습니다.
            </p>
            <ul className="cm-rules-list">
              <li>종목 추천, 매매 리딩, 수익 보장 표현, 1:1 개별 투자 상담과 리딩방 홍보를 금지합니다.</li>
              <li>위반 게시글은 신고 기능으로 접수되며, 운영 원칙에 따라 검토 후 삭제 또는 이용 제한 조치가 이뤄질 수 있습니다.</li>
              <li>커뮤니티의 모든 내용은 학습 참고용이며, 실제 투자 판단과 원금 손실의 책임은 이용자 본인에게 귀속됩니다.</li>
            </ul>
          </div>
        </section>

        {!user && (
          <div className="cm-notice">
            <div className="cm-notice-copy">
              <p>글 읽기와 대화방 열람은 비회원도 가능합니다.</p>
              <p>글쓰기, 채팅, 도란 이모티콘 반응은 로그인 후 이용할 수 있습니다.</p>
            </div>
            <Link to="/login" className="cm-btn is-primary">로그인 / 회원가입</Link>
          </div>
        )}
        {noticeMsg && (
          <div className="cm-notice">
            <span>{noticeMsg}</span>
            <button type="button" className="cm-icon-del" onClick={() => setNoticeMsg(null)}>닫기</button>
          </div>
        )}

        <div className="cm-mobile-switch" role="tablist" aria-label="커뮤니티 영역 전환">
          <button
            type="button"
            className={mobilePane === "board" ? "is-active" : ""}
            onClick={() => setMobilePane("board")}
          >
            게시판 ({posts.length})
          </button>
          <button
            type="button"
            className={mobilePane === "chat" ? "is-active" : ""}
            onClick={() => setMobilePane("chat")}
          >
            대화방
          </button>
        </div>

        <div className={`cm-grid show-${mobilePane}`}>
          {/* 좌측 게시판 */}
          <section className="cm-board" aria-label="커뮤니티 게시판">
            <div className="cm-toolbar">
              <div className="cm-tabs" role="tablist">
                {POST_CATEGORIES.map(c => (
                  <button
                    key={c.key}
                    type="button"
                    role="tab"
                    aria-selected={category === c.key}
                    className={`cm-tab${category === c.key ? " is-active" : ""}`}
                    onClick={() => { setCategory(c.key); setSelectedPostId(null); }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="cm-controls">
                <input
                  className="cm-input"
                  type="search"
                  placeholder="제목/내용 검색"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  style={{ width: 136 }}
                />
                <select
                  className="cm-select"
                  value={sort}
                  onChange={e => setSort(e.target.value as "latest" | "reactions")}
                  aria-label="정렬 기준"
                >
                  <option value="latest">최신순</option>
                  <option value="reactions">반응순</option>
                </select>
                {user && (
                  <button
                    type="button"
                    className={`cm-btn${showCompose ? "" : " is-primary"}`}
                    onClick={() => { setShowCompose(v => !v); setSelectedPostId(null); }}
                  >
                    {showCompose ? "작성 닫기" : "새 글"}
                  </button>
                )}
              </div>
            </div>

            {boardErr && <div style={{ padding: "10px 18px 0" }}><div className="cm-error">{boardErr}</div></div>}

            {showCompose && user && (
              <form className="cm-compose" onSubmit={handleCreatePost}>
                <div className="cm-compose-row">
                  <select
                    className="cm-select"
                    value={newCat}
                    onChange={e => setNewCat(e.target.value as PostCategory)}
                    aria-label="게시글 분류"
                  >
                    {POST_CATEGORIES.filter(c => c.key !== "ALL").map(c => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    className="cm-input cm-compose-title"
                    placeholder="제목을 입력하세요 (최대 160자)"
                    maxLength={160}
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                  />
                </div>
                <textarea
                  className="cm-textarea"
                  placeholder="학습한 구조, ETF 비용 비교, 전략 스튜디오 OOS 검증 메모 등을 자유롭게 남겨 보세요. (종목 추천, 리딩방 홍보, 수익 보장 표현 금지)"
                  maxLength={4000}
                  value={newBody}
                  onChange={e => setNewBody(e.target.value)}
                />
                <p className="cm-input-hint">종목 추천, 리딩방 홍보, 수익 보장 표현 금지</p>
                <div className="cm-compose-row">
                  <select
                    className="cm-select"
                    value={newRunId}
                    onChange={e => setNewRunId(e.target.value)}
                    aria-label="전략 스냅샷 첨부"
                    style={{ maxWidth: 280 }}
                  >
                    <option value="">전략 스냅샷 첨부 안 함</option>
                    {myRuns.map(r => (
                      <option key={r.id} value={r.id}>{r.name} ({r.strategyLabel})</option>
                    ))}
                  </select>
                  <span className="cm-post-meta">
                    {newSticker ? `선택된 스티커: ${newSticker}` : "도란 스티커를 고르면 글 상단에 표시됩니다."}
                  </span>
                </div>
                <DoranStickerPicker selected={newSticker} onSelect={setNewSticker} />
                <div className="cm-compose-foot">
                  <Link to="/studio" className="cm-btn">전략 스튜디오 열기</Link>
                  <button type="submit" className="cm-btn is-primary" disabled={submittingPost}>
                    {submittingPost ? "등록 중" : "게시글 등록"}
                  </button>
                </div>
              </form>
            )}

            {detail ? (
              <article className="cm-detail">
                <div className="cm-detail-head">
                  <div>
                    <div className="cm-post-meta">
                      <span className="cm-tag">{detail.categoryLabel}</span>
                      {detail.isDemo && <span className="cm-tag is-demo">데모 예시</span>}
                      <strong>{detail.authorName}</strong>
                      <span>{fmtTime(detail.createdAt)}</span>
                    </div>
                    <h2 className="cm-detail-title">{detail.title}</h2>
                  </div>
                  <div className="cm-controls">
                    <button type="button" className="cm-btn" onClick={() => setSelectedPostId(null)}>목록</button>
                    {user && !detail.isMine && (
                      <button type="button" className="cm-btn" onClick={() => handleReportPost(detail.id)}>
                        신고 {detail.reportCount > 0 ? `(${detail.reportCount})` : ""}
                      </button>
                    )}
                    {detail.isMine && (
                      <button type="button" className="cm-btn is-danger" onClick={() => handleDeletePost(detail.id)}>
                        삭제
                      </button>
                    )}
                  </div>
                </div>

                <div className="cm-detail-body">
                  {detail.stickerCode && <DoranEmoticon code={detail.stickerCode} size={60} sticker />}
                  <div className="cm-detail-text">{detail.body}</div>
                </div>

                {detail.attachedStrategy && attachedMetrics && (
                  <div className="cm-strategy-card">
                    <div className="cm-strategy-head">
                      <span>첨부 전략: {detail.attachedStrategy.name} ({detail.attachedStrategy.symbolName})</span>
                      <span className="cm-tag">{detail.attachedStrategy.strategyLabel}</span>
                    </div>
                    <div className="cm-post-meta">
                      <span>예측 모델: {detail.attachedStrategy.forecastLabel}</span>
                      <span>출처: {detail.attachedStrategy.dataSource}</span>
                      {Boolean(attachedMetrics.overfitWarning) && <span className="cm-tag is-demo">과적합 주의</span>}
                    </div>
                    <div className="cm-strategy-metrics">
                      <div><span>총수익률</span><strong>{Number(attachedMetrics.totalReturnPct ?? 0).toFixed(2)}%</strong></div>
                      <div><span>OOS 수익률</span><strong>{Number(attachedMetrics.oosReturnPct ?? 0).toFixed(2)}%</strong></div>
                      <div><span>MDD</span><strong>{Number(attachedMetrics.mddPct ?? 0).toFixed(2)}%</strong></div>
                      <div><span>적중률</span><strong>{Number(attachedMetrics.hitRatePct ?? 0).toFixed(1)}%</strong></div>
                    </div>
                  </div>
                )}

                <DoranReactionBar
                  reactions={detail.reactions}
                  onToggle={code => handleToggleReaction("POST", detail.id, code)}
                  disabled={!user}
                />

                <div className="cm-comments">
                  <strong style={{ fontSize: 13 }}>댓글 {detail.comments.length}</strong>
                  {detail.comments.map(c => (
                    <div key={c.id} className="cm-comment-row">
                      <div className="cm-chat-msg-head">
                        <span><strong>{c.authorName}</strong> {fmtTime(c.createdAt)}</span>
                        {c.isMine && (
                          <button type="button" className="cm-icon-del" onClick={() => handleDeleteComment(c.id)}>
                            삭제
                          </button>
                        )}
                      </div>
                      <div className="cm-comment-main">
                        {c.stickerCode && <DoranEmoticon code={c.stickerCode} size={46} sticker />}
                        {c.body && <span>{c.body}</span>}
                      </div>
                      <DoranReactionBar
                        reactions={c.reactions}
                        onToggle={code => handleToggleReaction("COMMENT", c.id, code)}
                        disabled={!user}
                      />
                    </div>
                  ))}
                  {user && (
                    <form onSubmit={handleCreateComment} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {showCmtStickers && (
                        <DoranStickerPicker selected={cmtSticker} onSelect={setCmtSticker} compact />
                      )}
                      <div className="cm-chat-form">
                        <button
                          type="button"
                          className="cm-btn"
                          onClick={() => setShowCmtStickers(v => !v)}
                        >
                          {cmtSticker ? <DoranEmoticon code={cmtSticker} size={20} /> : "도란"}
                        </button>
                        <input
                          className="cm-input"
                          placeholder="댓글 입력 또는 도란 스티커 첨부 (종목 추천, 리딩방 홍보 금지)"
                          maxLength={1500}
                          value={cmtBody}
                          onChange={e => setCmtBody(e.target.value)}
                        />
                        <button type="submit" className="cm-btn is-primary">등록</button>
                      </div>
                      <p className="cm-input-hint">종목 추천, 리딩방 홍보, 수익 보장 표현 금지</p>
                    </form>
                  )}
                </div>
              </article>
            ) : (
              <div className="cm-post-list">
                {posts.length === 0 ? (
                  <div className="cm-empty">
                    <p>조건에 맞는 게시글이 없습니다.</p>
                    <p>첫 글을 남겨 보세요.</p>
                  </div>
                ) : (
                  posts.map(p => (
                    <div
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      className={`cm-post-row${selectedPostId === p.id ? " is-selected" : ""}`}
                      onClick={() => setSelectedPostId(p.id)}
                      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setSelectedPostId(p.id); }}
                    >
                      <div className="cm-post-head">
                        <div className="cm-post-title-wrap">
                          <div className="cm-post-meta">
                            <span className="cm-tag">{p.categoryLabel}</span>
                            {p.isDemo && <span className="cm-tag is-demo">데모 예시</span>}
                            {p.strategyRunId && <span className="cm-tag is-live">전략 첨부</span>}
                            <span>{p.authorName}</span>
                            <span>{fmtTime(p.createdAt)}</span>
                          </div>
                          <h3 className="cm-post-title">{p.title}</h3>
                          <p className="cm-post-excerpt">{p.excerpt}</p>
                        </div>
                        {p.stickerCode && <DoranEmoticon code={p.stickerCode} size={46} sticker />}
                      </div>
                      <div className="cm-post-foot" onClick={e => e.stopPropagation()}>
                        <DoranReactionBar
                          reactions={p.reactions}
                          onToggle={code => handleToggleReaction("POST", p.id, code)}
                          disabled={!user}
                        />
                        <span className="cm-post-meta">댓글 {p.commentCount}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>

          {/* 우측 대화방 */}
          <aside className="cm-chat" aria-label="커뮤니티 대화방">
            <div className="cm-chat-head">
              <div className="cm-chat-top">
                <h2>대화방</h2>
                <div className="cm-controls">
                  <span className={`cm-tag${pollingPaused ? "" : " is-live"}`}>
                    {pollingPaused ? "일시중지" : "3.5초 폴링 동기화"}
                  </span>
                  <button
                    type="button"
                    className="cm-btn"
                    style={{ minHeight: 24, padding: "0 8px", fontSize: 11 }}
                    onClick={() => setPollingPaused(v => !v)}
                  >
                    {pollingPaused ? "재개" : "멈춤"}
                  </button>
                </div>
              </div>
              <div className="cm-tabs" role="tablist">
                {CHAT_CHANNELS.map(ch => (
                  <button
                    key={ch.key}
                    type="button"
                    role="tab"
                    aria-selected={channel === ch.key}
                    className={`cm-tab${channel === ch.key ? " is-active" : ""}`}
                    onClick={() => setChannel(ch.key)}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            {chatErr && <div style={{ padding: "8px 14px 0" }}><div className="cm-error">{chatErr}</div></div>}

            <div className="cm-chat-stream">
              {chatItems.length === 0 ? (
                <div className="cm-empty">
                  <p>아직 대화가 없습니다.</p>
                  <p>첫 인사를 남겨 보세요.</p>
                </div>
              ) : (
                chatItems.map(m => (
                  <div key={m.id} className={`cm-chat-msg${m.isMine ? " is-mine" : ""}`}>
                    <div className="cm-chat-msg-head">
                      <span>
                        <strong>{m.authorName}</strong>{" "}
                        {m.isDemo && <span className="cm-tag is-demo" style={{ marginLeft: 4 }}>예시</span>}{" "}
                        {fmtTime(m.createdAt)}
                      </span>
                      {m.isMine && (
                        <button type="button" className="cm-icon-del" onClick={() => handleDeleteChat(m.id)}>
                          삭제
                        </button>
                      )}
                    </div>
                    <div className="cm-chat-msg-body">
                      {m.stickerCode && <DoranEmoticon code={m.stickerCode} size={50} sticker />}
                      {m.body && <span>{m.body}</span>}
                    </div>
                    <DoranReactionBar
                      reactions={m.reactions}
                      onToggle={code => handleToggleReaction("CHAT", m.id, code)}
                      disabled={!user}
                    />
                  </div>
                ))
              )}
              <div ref={chatBottomRef} />
            </div>

            <div className="cm-chat-composer">
              {user ? (
                <form onSubmit={handleSendChat} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {showChatStickers && (
                    <DoranStickerPicker selected={chatSticker} onSelect={setChatSticker} compact />
                  )}
                  <div className="cm-chat-form">
                    <button
                      type="button"
                      className="cm-btn"
                      onClick={() => setShowChatStickers(v => !v)}
                      title="도란 스티커 첨부"
                    >
                      {chatSticker ? <DoranEmoticon code={chatSticker} size={22} /> : "스티커"}
                    </button>
                    <input
                      className="cm-input"
                      placeholder="대화 메시지 입력 (최대 600자, 추천 및 리딩 금지)"
                      maxLength={600}
                      value={chatBody}
                      onChange={e => setChatBody(e.target.value)}
                    />
                    <button type="submit" className="cm-btn is-primary">전송</button>
                  </div>
                  <p className="cm-input-hint">종목 추천, 리딩방 홍보, 수익 보장 표현 금지</p>
                </form>
              ) : (
                <div className="cm-post-meta" style={{ justifyContent: "space-between" }}>
                  <span>채팅 전송과 반응은 로그인 후 가능합니다.</span>
                  <Link to="/login" className="cm-btn is-primary">로그인</Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
