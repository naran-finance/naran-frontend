import { useEffect, useId, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { notebookApi, type NotebookHas, type NotebookItem, type NotebookPage, type NotebookQuery, type NotebookSort } from "../../api/notebook";
import AskTwice from "../../components/community/AskTwice";
import SearchField from "../../components/glossary/SearchField";
import LoadError from "../../components/LoadError";
import BookmarkButton from "../../components/notebook/BookmarkButton";
import { NoteEditor } from "../../components/notebook/NoteBox";
import { PageSkeleton } from "../../components/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import SectionHead from "../../components/ui/SectionHead";
import Segmented from "../../components/ui/Segmented";
import { useAction } from "../../hooks/useAction";
import { useBookmarks } from "../../hooks/useBookmarks";
import { useLoad } from "../../hooks/useLoad";
import { savedPracticePath } from "../../lib/certNotes";
import { todayKst, whenLabel } from "../../lib/day";
import type { Note } from "../../lib/noteWriter";
import { appendItems, notesMarkdown, readNotebookQuery } from "../../lib/notebook";
import { STUDY_TYPES, studyHref, studyId, studyName, type StudyRef } from "../../lib/studyItem";
import "../../styles/community.css";
import "../../styles/notebook.css";

const HAS: { value: NotebookHas; label: string }[] = [
  { value: "ALL", label: "전체" },
  { value: "NOTE", label: "메모" },
  { value: "BOOKMARK", label: "책갈피" },
];

const number = (value: number) => value.toLocaleString("ko-KR");

/** 노트: 내가 쓴 메모와 담은 책갈피. 거른 조건과 찾는 말은 주소에 남아 다녀와도 그대로다. */
export default function MyNotes({ userId }: { userId: string }) {
  const [params, setParams] = useSearchParams();
  const query = readNotebookQuery(params);
  const { type, has, q, sort } = query;
  const first = useLoad(`${userId}|${type}|${has}|${sort}|${q}`, () => notebookApi.page(query));
  // 조건을 바꾸는 동안에도 거르는 칸은 그대로 둔다. 종류마다의 수는 조건과 상관없어 앞서 받은 것을 쓴다.
  const [counts, setCounts] = useState<NotebookPage["counts"] | null>(null);
  if (first.data && first.data.counts !== counts) setCounts(first.data.counts);

  const change = (changes: Record<string, string>) => setParams(before => {
    const next = new URLSearchParams(before);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    return next;
  }, { replace: true, preventScrollReset: true });

  if (!counts) {
    return first.failed ? <LoadError message="노트를 불러오지 못했어요." onRetry={first.reload} /> : <PageSkeleton rows={5} label="노트를 불러오는 중이에요" />;
  }
  if (Object.keys(counts).length === 0) {
    return (
      <EmptyState title="아직 노트가 비어 있어요" action={<><Link className="btn btn-primary" to="/courses">학습 과정 보기</Link><Link className="btn btn-secondary" to="/glossary">용어 사전 보기</Link></>}>
        개념, 용어, 투운사 문제에서 책갈피에 담거나 메모를 쓰면 여기에 모여요. 메모는 나만 볼 수 있어요.
      </EmptyState>
    );
  }
  return (
    <>
      <ReviewSaved />
      <section aria-labelledby="my-notes-title">
        <SectionHead id="my-notes-title" title="메모와 책갈피" lead="메모는 나만 볼 수 있어요."><Download /></SectionHead>
        <div className="toolbar nb-tools" role="group" aria-label="노트 거르기">
          <SearchField value={q} onSearch={word => change({ q: word.slice(0, 50) })} label="노트에서 찾기" placeholder="메모나 이름으로 찾기" />
          <select className="field-input" aria-label="종류" value={type} onChange={event => change({ type: event.target.value === "ALL" ? "" : event.target.value })}>
            <option value="ALL">모든 종류</option>
            {STUDY_TYPES.filter(item => counts[item] || item === type).map(item => <option key={item} value={item}>{studyName(item)} ({number(counts[item] ?? 0)})</option>)}
          </select>
          <select className="field-input" aria-label="차례" value={sort} onChange={event => change({ sort: event.target.value === "ADDED" ? "ADDED" : "" })}>
            {([["UPDATED", "최근 고친 순"], ["ADDED", "담은 순"]] satisfies [NotebookSort, string][]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <Segmented label="메모와 책갈피" options={HAS} value={has} onChange={value => change({ has: value === "ALL" ? "" : value })} />
        </div>
        {first.failed ? <LoadError message="노트를 불러오지 못했어요." onRetry={first.reload} />
          : !first.data ? <PageSkeleton rows={4} label="노트를 불러오는 중이에요" />
          : first.data.items.length === 0 ? (
            <div className="empty">
              <p>{q ? `‘${q}’에 맞는 것이 없어요.` : "이 조건에 맞는 것이 없어요."}</p>
              <button type="button" className="btn btn-secondary" onClick={() => change({ type: "", has: "", q: "" })}>조건 지우기</button>
            </div>
          ) : <Items key={`${type}|${has}|${sort}|${q}`} userId={userId} query={query} first={first.data} />}
      </section>
    </>
  );
}

/** 노트로 복습하기. 담은 문제와 용어만 지금 있는 풀기 화면으로 연다. */
function ReviewSaved() {
  const { items } = useBookmarks();
  const count = (type: StudyRef["type"]) => items?.filter(item => item.type === type).length ?? 0;
  const [questions, terms] = [count("CERT_QUESTION"), count("TERM")];
  if (questions === 0 && terms === 0) return null;
  return (
    <section className="nb-review" aria-labelledby="my-notes-review">
      <SectionHead id="my-notes-review" title="노트로 복습하기" lead="책갈피한 것만 다시 풀어 봐요." />
      <div className="btn-row">
        {questions > 0 && <Link className="btn btn-primary" to={savedPracticePath}>책갈피한 문제 {number(questions)}개 풀기</Link>}
        {terms > 0 && <Link className={questions > 0 ? "btn btn-secondary" : "btn btn-primary"} to="/glossary?tab=quiz&category=saved">책갈피한 용어 {number(terms)}개 확인하기</Link>}
        {terms > 0 && <Link className="btn btn-secondary" to="/glossary/cards?deck=saved">카드로 외우기</Link>}
      </div>
    </section>
  );
}

function Download() {
  const { busy, error, run } = useAction();
  const save = () => run(async () => {
    const today = todayKst();
    const items = await notebookApi.notes();
    if (items.length === 0) throw new Error("아직 쓴 메모가 없어요.");
    const url = URL.createObjectURL(new Blob([notesMarkdown(items, window.location.origin, today)], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `naran-notes-${today}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  return (
    <div className="nb-download">
      <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={() => void save()}>{busy ? "만드는 중" : "메모 내려받기(.md)"}</button>
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  );
}

/** 목록. 첫 쪽은 받아 온 것을 쓰고, 단추를 누를 때마다 마지막으로 본 것 다음부터 이어 붙인다. */
function Items({ userId, query, first }: { userId: string; query: NotebookQuery; first: NotebookPage }) {
  const [items, setItems] = useState(first.items);
  const [cursor, setCursor] = useState(first.nextCursor);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  /** 방금 이어 붙인 첫 줄. 자판으로 보던 사람이 새로 나온 곳에서 이어 읽게 초점을 옮긴다. */
  const [focusId, setFocusId] = useState<string | null>(null);
  const focusRow = useRef<HTMLLIElement>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (focusId) focusRow.current?.focus(); }, [focusId]);

  const more = () => {
    if (!cursor || status === "loading") return;
    setStatus("loading");
    notebookApi.page(query, cursor).then(
      page => {
        if (!alive.current) return;
        const joined = appendItems(items, page.items);
        setItems(before => appendItems(before, page.items));
        setCursor(page.nextCursor);
        setFocusId(joined[items.length] ? studyId(joined[items.length]) : null);
        setStatus("idle");
      },
      () => { if (alive.current) setStatus("failed"); },
    );
  };
  const noted = (ref: StudyRef, note: Note | null) =>
    setItems(before => before.map(item => (studyId(item) === studyId(ref) ? { ...item, note } : item)));

  return (
    <>
      <p className="nb-total" role="status">{number(first.total)}개 {items.length < first.total && `가운데 ${number(items.length)}개를 보고 있어요.`}</p>
      <ul className="rows nb-items">
        {items.map(item => (
          <li key={studyId(item)} ref={studyId(item) === focusId ? focusRow : undefined} tabIndex={studyId(item) === focusId ? -1 : undefined}>
            <Row userId={userId} item={item} onNote={note => noted(item, note)} />
          </li>
        ))}
      </ul>
      <div className="my-more">
        {status === "failed" ? <LoadError message="다음 노트를 불러오지 못했어요." onRetry={more} />
          : cursor && <button type="button" className="btn btn-secondary btn-block" disabled={status === "loading"} onClick={more}>{status === "loading" ? "불러오는 중이에요" : "더 보기"}</button>}
      </div>
    </>
  );
}

function Row({ userId, item, onNote }: { userId: string; item: NotebookItem; onNote: (note: Note | null) => void }) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const { note } = item;
  const notable = item.type !== "COMMUNITY_POST" && (!item.gone || note !== null);

  async function erase() {
    const result = await notebookApi.saveNote(item, "", note?.version ?? null);
    if (result === "conflict") throw new Error("그사이 다른 기기에서 고친 메모예요. 고치기를 눌러 확인해 주세요.");
    onNote(null);
  }
  return (
    <div className="nb-item">
      <p className="nb-kind">{studyName(item.type)}, {note ? `${whenLabel(note.updatedAt)}에 메모` : `${whenLabel(item.addedAt)}에 담음`}</p>
      <h3 id={id}>{item.gone ? item.title : <Link to={studyHref(item)}>{item.title}</Link>}</h3>
      {item.gone ? <p className="nb-gone">원래 글이 없어졌어요</p> : item.summary && <p>{item.summary}</p>}
      {editing ? <div className="nb-edit"><NoteEditor owner={userId} type={item.type} itemKey={item.key} labelledBy={id} onSaved={onNote} /></div>
        : note && <p className="nb-body">{note.body}</p>}
      <div className="nb-act">
        <BookmarkButton type={item.type} itemKey={item.key} label={item.title} />
        {notable && <button type="button" className="btn btn-secondary btn-small" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? "메모 닫기" : note ? "메모 고치기" : "메모 쓰기"}</button>}
        {note && !editing && <AskTwice label="메모 지우기" question="지운 메모는 되돌릴 수 없어요." onConfirm={erase} />}
      </div>
    </div>
  );
}
