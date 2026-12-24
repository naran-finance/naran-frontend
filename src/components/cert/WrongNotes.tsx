import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../../api/client";
import type { CertGradedItem, CertWrongNoteItem } from "../../api/types";
import { useLoad } from "../../hooks/useLoad";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import Choices from "./Choices";
import Explanation from "./Explanation";
import { GUEST_NOTES_MAX } from "./guestWrongNotes";
import ReviewChapters from "./notes/ReviewChapters";
import { useGrading } from "./questionHooks";

const PAGE = 20;
const date = (value: string) => new Date(value).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

/** 틀린 문제 다시 풀기. 로그인했으면 계정의 오답을, 아니면 이 브라우저에 남은 오답을 보여 준다. */
export default function WrongNotes({ isAuthenticated, guestItems, onGraded, onPractice }: {
  isAuthenticated: boolean;
  guestItems: CertGradedItem[];
  onGraded: (items: CertGradedItem[]) => void;
  onPractice: () => void;
}) {
  return (
    <div className="ct-tab">
      {isAuthenticated ? <MemberNotes onGraded={onGraded} onPractice={onPractice} /> : <GuestNotes items={guestItems} onPractice={onPractice} />}
    </div>
  );
}

function MemberNotes({ onGraded, onPractice }: { onGraded: (items: CertGradedItem[]) => void; onPractice: () => void }) {
  // 맞힌 문제도 해설을 읽을 수 있게 이 탭을 보는 동안에는 남겨 두고, 다시 열 때 새로 받는다.
  const notes = useLoad("wrong-notes", api.getCertWrongNotes);
  const [shown, setShown] = useState(PAGE);
  if (notes.failed) return <LoadError message="틀린 문제를 불러오지 못했어요." onRetry={notes.reload} />;
  if (!notes.data) return <PageSkeleton variant="article" label="틀린 문제를 불러오는 중이에요" />;
  const { items } = notes.data;
  if (items.length === 0) return <Empty text="다시 풀 문제가 없어요. 문제를 풀다 틀리면 여기에 모여요." onPractice={onPractice} />;
  return (
    <>
      <div className="section-head"><h2>틀린 문제</h2><p>다시 풀어 맞히면 다음에 열 때 목록에서 빠져요.</p></div>
      <ul className="ct-list">
        {items.slice(0, shown).map(item => <WrongQuestion key={item.questionId} item={item} onGraded={onGraded} />)}
      </ul>
      {items.length > shown && (
        <button type="button" className="btn btn-secondary ct-more" onClick={() => setShown(count => count + PAGE)}>더 보기 ({items.length - shown}문제 남음)</button>
      )}
      <ReviewChapters wrongIds={items.map(item => item.questionId)} />
    </>
  );
}

function WrongQuestion({ item, onGraded }: { item: CertWrongNoteItem; onGraded: (items: CertGradedItem[]) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<CertGradedItem | null>(null);
  const [peeked, setPeeked] = useState(false);
  const { busy, error, grade } = useGrading(onGraded);

  async function choose(choiceId: string) {
    setPicked(choiceId);
    const response = await grade(item.subject, [{ questionId: item.questionId, choiceId }]);
    if (response) setResult(response.items[0] ?? null);
  }

  return (
    <li>
      <p className="ct-meta">
        <strong>{item.subjectName}</strong>
        <span>{item.topic}</span>
        <span>{date(item.lastAttemptedAt)}에 틀림</span>
        {item.reviewed && <Tag tone="good">검수 완료</Tag>}
      </p>
      <h3>{item.prompt}</h3>
      <Choices
        format={item.format}
        choices={item.choices}
        selected={peeked ? item.selectedChoiceId : picked}
        correct={result?.correctChoiceId ?? (peeked ? item.correctChoiceId : undefined)}
        disabled={busy}
        onChoose={id => void choose(id)}
      />
      {error && <Notice tone="danger">{error}</Notice>}
      <div aria-live="polite">
        {(result || peeked) && (
          <div className={`ct-outcome${result ? (result.correct ? " is-correct" : " is-wrong") : ""}`}>
            {result && <h4>{result.correct ? "맞혔어요. 오답에서 뺄게요" : "다른 답이에요"}</h4>}
            <Explanation item={result ?? item} />
          </div>
        )}
      </div>
      {!result && !peeked && <button type="button" className="ct-link" disabled={busy} onClick={() => setPeeked(true)}>정답과 해설 보기</button>}
      {(peeked || (result && !result.correct)) && (
        <button type="button" className="ct-link" onClick={() => { setPicked(null); setResult(null); setPeeked(false); }}>다시 풀기</button>
      )}
    </li>
  );
}

function GuestNotes({ items, onPractice }: { items: CertGradedItem[]; onPractice: () => void }) {
  const { pathname, search } = useLocation();
  if (items.length === 0) return <Empty text="문제를 풀다 틀리면 여기에 모여요." onPractice={onPractice} />;
  return (
    <>
      <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: pathname + search }}>로그인</Link>}>
        최근에 틀린 {GUEST_NOTES_MAX}문제까지 이 브라우저에만 남아요. 로그인할 때 계정으로 옮기면 보기를 골라 다시 풀 수 있어요.
      </Notice>
      <div className="section-head"><h2>틀린 문제</h2><p>같은 문제가 나왔을 때 맞히면 목록에서 빠져요.</p></div>
      <ul className="ct-list">
        {[...items].reverse().map(item => (
          <li key={item.questionId}>
            <p className="ct-meta"><strong>{item.subjectName}</strong><span>{item.topic}</span></p>
            <h3>{item.prompt}</h3>
            <details className="ct-peek">
              <summary>정답과 해설 보기</summary>
              <dl className="ct-answers">
                <div><dt>내 답</dt><dd>{item.selectedChoiceText ?? "고르지 않았어요"}</dd></div>
                <div><dt>정답</dt><dd>{item.correctChoiceText}</dd></div>
              </dl>
              <Explanation item={item} />
            </details>
          </li>
        ))}
      </ul>
      <ReviewChapters wrongIds={items.map(item => item.questionId)} />
    </>
  );
}

function Empty({ text, onPractice }: { text: string; onPractice: () => void }) {
  return (
    <div className="empty">
      <p>{text}</p>
      <button type="button" className="btn btn-secondary" onClick={onPractice}>문제 풀기</button>
    </div>
  );
}
