import type { FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, type PostCategory } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import type { TopicType } from "../../lib/communityTopic";
import { PageSkeleton } from "../Skeleton";
import PageHead from "../ui/PageHead";
import StickerField from "./StickerField";
import TopicChip from "./TopicChip";
import { CATEGORIES, type Draft } from "./community";

const TITLE_MAX = 160;
const BODY_MAX = 4000;

/** 글에 묶는 주제. 새 글은 주소에 적힌 주제를, 고치는 글은 올릴 때 묶은 주제를 보여 준다. */
export interface FormTopic {
  type: TopicType;
  key: string;
  /** 서버가 알려 준 주제 이름. 아직 모르면 null */
  label: string | null;
  /** 서버에 없는 주제. 주제 없이 올라간다. */
  missing?: boolean;
  /** 주제 이름을 읽지 못했다. 글은 그대로 이 주제에 묶여 올라간다. */
  failed?: boolean;
  /** 주제를 뺀다. 올린 글의 주제는 바꿀 수 없어 주지 않는다. */
  onRemove?: () => void;
}

/** 글을 새로 쓰거나 고친다. 쓰던 내용(draft)은 화면이 들고 있어 목록에 다녀와도 남는다. */
export default function PostForm({ editing, draft, topic, onDraft, back, onSave }: {
  /** 이미 올린 글을 고치는 중. 붙인 전략과 묶은 주제는 바꿀 수 없다. */
  editing?: boolean;
  draft: Draft;
  topic?: FormTopic | null;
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

  const asking = draft.category === "QUESTION";

  return (
    <>
      {head}
      <form className="cm-form" onSubmit={submit}>
        {topic && <TopicField topic={topic} />}
        <label>
          <span className="field-label">분류</span>
          <select className="field-input" value={draft.category} onChange={event => set({ category: event.target.value as PostCategory })}>
            {CATEGORIES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label>
          <span className="field-label">제목</span>
          <input className="field-input" value={draft.title} maxLength={TITLE_MAX} placeholder={asking ? "예: ETF 총보수는 언제 빠져나가나요" : "예: 괴리율이 왜 생기는지 정리해 봤어요"} onChange={event => set({ title: event.target.value })} />
        </label>
        <div>
          <label>
            <span className="field-label">내용</span>
            <textarea className="field-input" rows={12} value={draft.body} maxLength={BODY_MAX} placeholder={asking ? "어디까지 이해했고 어디서 막혔는지 적어 보세요." : "오늘 배운 것, 막힌 문제와 지금까지 해 본 풀이, 검증해 본 결과를 적어 보세요."} onChange={event => set({ body: event.target.value })} />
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

/** 주제는 칩으로만 보여 준다. 제목에 주제 이름을 머리말로 넣지 않는다. */
function TopicField({ topic }: { topic: FormTopic }) {
  const { label, missing, failed, onRemove } = topic;
  return (
    <div role="group" aria-labelledby="cm-topic-label">
      <span className="field-label" id="cm-topic-label">주제</span>
      <div className="cm-topic-pick">
        {missing ? <span>지금은 없는 주제예요.</span>
          : label === null ? <span>{failed ? "주제 이름을 불러오지 못했어요." : "주제를 확인하는 중이에요."}</span>
          : <TopicChip topic={{ ...topic, label }} plain />}
        {onRemove && <button type="button" className="cm-quiet" onClick={onRemove}>주제 빼기</button>}
      </div>
      <p className="cm-hint">
        {missing ? "주제 없이 올라가요."
          : onRemove ? "이 주제를 배우는 화면에도 글이 함께 보여요."
          : "주제는 글을 올린 뒤에는 바꿀 수 없어요."}
      </p>
    </div>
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
