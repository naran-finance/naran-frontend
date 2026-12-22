import type { FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, type PostCategory } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { PageSkeleton } from "../Skeleton";
import PageHead from "../ui/PageHead";
import StickerField from "./StickerField";
import { CATEGORIES, type Draft } from "./community";

const TITLE_MAX = 160;
const BODY_MAX = 4000;

/** 글을 새로 쓰거나 고친다. 쓰던 내용(draft)은 화면이 들고 있어 목록에 다녀와도 남는다. */
export default function PostForm({ editing, draft, onDraft, back, onSave }: {
  /** 이미 올린 글을 고치는 중. 붙인 전략은 바꿀 수 없다. */
  editing?: boolean;
  draft: Draft;
  onDraft: (next: Draft) => void;
  back: { to: string; label: string };
  onSave: (values: Draft) => Promise<void>;
}) {
  const { user, checkingSession } = useAuth();
  const { pathname, search } = useLocation();
  const { busy, error, setError, run } = useAction();
  const head = <PageHead title={editing ? "글 고치기" : "글쓰기"} back={back} />;

  if (!user) {
    return (
      <>
        {head}
        {checkingSession ? <PageSkeleton variant="article" label="로그인을 확인하는 중입니다" /> : (
          <div className="empty">
            <p>글을 쓰려면 로그인이 필요해요. 로그인하면 이 화면으로 돌아와요.</p>
            <Link className="btn btn-primary" to="/login" state={{ from: pathname + search }}>로그인</Link>
          </div>
        )}
      </>
    );
  }

  const set = (change: Partial<Draft>) => onDraft({ ...draft, ...change });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const title = draft.title.trim();
    const body = draft.body.trim();
    if (!title || !body) {
      setError(title ? "내용을 적어 주세요." : "제목을 적어 주세요.");
      return;
    }
    void run(() => onSave({ ...draft, title, body }));
  }

  return (
    <>
      {head}
      <form className="cm-form" onSubmit={submit}>
        <label>
          <span className="field-label">분류</span>
          <select className="field-input" value={draft.category} onChange={event => set({ category: event.target.value as PostCategory })}>
            {CATEGORIES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label>
          <span className="field-label">제목</span>
          <input className="field-input" value={draft.title} maxLength={TITLE_MAX} placeholder="예: 괴리율이 왜 생기는지 정리해 봤어요" onChange={event => set({ title: event.target.value })} />
        </label>
        <div>
          <label>
            <span className="field-label">내용</span>
            <textarea className="field-input" rows={12} value={draft.body} maxLength={BODY_MAX} placeholder="오늘 배운 것, 막힌 문제와 지금까지 해 본 풀이, 검증해 본 결과를 적어 보세요." onChange={event => set({ body: event.target.value })} />
          </label>
          <div className="cm-under">
            <StickerField value={draft.sticker} onChange={sticker => set({ sticker })} />
            <span className="cm-count">{draft.body.length.toLocaleString("ko-KR")} / {BODY_MAX.toLocaleString("ko-KR")}자</span>
          </div>
          <p className="cm-hint">종목 추천, 투자 권유, 수익 보장, 리딩방 홍보, 전화번호 같은 개인정보는 올리지 말아 주세요. 신고된 글은 확인해서 가릴 수 있어요.</p>
        </div>
        {!editing && <StrategyField userId={user.id} value={draft.runId} onChange={runId => set({ runId })} />}
        <div>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "올리는 중" : editing ? "고친 글 올리기" : "글 올리기"}</button>
          {error && <p className="error-text" role="alert">{error}</p>}
        </div>
      </form>
    </>
  );
}

function StrategyField({ userId, value, onChange }: { userId: string; value: string; onChange: (runId: string) => void }) {
  const { data } = useLoad(userId, api.getStudioRuns);
  const saved = data?.items ?? [];
  if (saved.length === 0 && !value) {
    return data && <p className="cm-hint"><Link to="/studio">전략 백테스트</Link>에서 결과를 저장하면 글에 붙일 수 있어요.</p>;
  }
  return (
    <label>
      <span className="field-label">붙일 전략</span>
      <select className="field-input" value={value} onChange={event => onChange(event.target.value)}>
        <option value="">붙이지 않음</option>
        {value && !saved.some(item => item.id === value) && <option value={value}>방금 저장한 전략</option>}
        {saved.map(item => <option key={item.id} value={item.id}>{item.name} ({item.strategyLabel})</option>)}
      </select>
    </label>
  );
}
