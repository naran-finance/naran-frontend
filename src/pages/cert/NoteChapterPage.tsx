import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../api/client";
import { certNotesApi, type CertChapter, type CertPoint } from "../../api/certNotes";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import References from "../../components/cert/References";
import { DIFFICULTY_LABEL, subjectNumber } from "../../components/cert/certText";
import Change from "../../components/cert/notes/Change";
import FormulaCard from "../../components/cert/notes/FormulaCard";
import KeyText from "../../components/cert/notes/KeyText";
import NoteSource from "../../components/cert/notes/NoteSource";
import NoteTable from "../../components/cert/notes/NoteTable";
import { CoverContext, useCover } from "../../components/cert/notes/cover";
import { useChapterRecords, useReadChapters } from "../../components/cert/notes/useNotes";
import { usePrintOpen } from "../../components/cert/notes/usePrintOpen";
import BookmarkButton from "../../components/notebook/BookmarkButton";
import NoteBox from "../../components/notebook/NoteBox";
import Icon from "../../components/Icon";
import Notice from "../../components/ui/Notice";
import PageHead from "../../components/ui/PageHead";
import Segmented from "../../components/ui/Segmented";
import { useLoad } from "../../hooks/useLoad";
import { NOTES_PATH, chapterPracticePath, notePath, questionPath } from "../../lib/certNotes";
import NotFoundPage from "../NotFoundPage";
import "../../styles/cert.css";
import "../../styles/cert-notes.css";

const MODES = [{ value: "read", label: "읽기" }, { value: "cover", label: "가리고 외우기" }] as const;

export default function NoteChapterPage() {
  const { slug = "" } = useParams();
  const { data, failed, reload } = useLoad(slug, () => certNotesApi.chapter(slug).catch(error => {
    if (error instanceof ApiError && error.status === 404) return "missing" as const;
    throw error;
  }));
  if (data === "missing") return <NotFoundPage />;
  if (data) return <Chapter key={data.slug} chapter={data} />;
  return (
    <main className="page">
      {failed ? <LoadError message="이 단원의 정리를 불러오지 못했어요." onRetry={reload} /> : <PageSkeleton variant="article" label="정리를 불러오는 중이에요" />}
    </main>
  );
}

function Chapter({ chapter }: { chapter: CertChapter }) {
  const { cover, change } = useCover();
  const { read, toggle } = useReadChapters();
  usePrintOpen();
  const done = read.includes(chapter.slug);
  return (
    <main className="page">
      <PageHead title={chapter.name} trail={[{ to: NOTES_PATH, label: "핵심 정리" }]} lead={chapter.asks.join(" ")} actions={<BookmarkButton type="CERT_NOTE" itemKey={chapter.slug} label={chapter.name} />} />
      <NoteSource {...chapter} />
      {chapter.change && <Notice tone="warn">{chapter.change.text}</Notice>}
      <div className="split cn-split">
        <CoverContext value={cover}>
          <article className="cn-chapter">
            <div className="cn-bar">
              <Segmented label="보는 방법" options={[...MODES]} value={cover.on ? "cover" : "read"} onChange={mode => change({ on: mode === "cover" })} />
              {cover.on && (
                <button type="button" className="btn btn-secondary btn-small" onClick={() => change({ shown: !cover.shown })}>{cover.shown ? "모두 가리기" : "모두 보기"}</button>
              )}
            </div>
            <section aria-labelledby="cn-points">
              <h2 id="cn-points">꼭 외울 것</h2>
              {cover.on && <p className="cn-count">가린 칸을 누르면 보여요. 먼저 떠올려 보고 눌러 보세요.</p>}
              <Points items={chapter.points} />
            </section>
            <section aria-labelledby="cn-tables">
              <h2 id="cn-tables">헷갈리는 것 견주기</h2>
              {chapter.tables.map(table => <NoteTable key={table.title} table={table} />)}
            </section>
            <section aria-labelledby="cn-traps">
              <h2 id="cn-traps">자주 나오는 함정</h2>
              <Points items={chapter.traps} />
            </section>
            {chapter.formulas.length > 0 && (
              <section aria-labelledby="cn-formulas">
                <h2 id="cn-formulas">이 단원의 공식</h2>
                <p className="cn-count">이름만 보고 식을 떠올린 다음 눌러서 펼쳐 보세요.</p>
                {chapter.formulas.map(formula => <FormulaCard key={formula.id} formula={formula} />)}
              </section>
            )}
          </article>
        </CoverContext>
        <Side chapter={chapter} />
      </div>
      <section className="section cn-questions" aria-labelledby="cn-questions">
        <div className="section-head">
          <h2 id="cn-questions">이 단원의 문제</h2>
          <Link className="btn btn-primary" to={chapterPracticePath(chapter.slug)}>이 단원 문제 풀기</Link>
        </div>
        <details className="fold">
          <summary>문제 {chapter.questions.length}개를 하나씩 보기</summary>
          <ul className="cn-question-list">
            {chapter.questions.map(item => (
              <li key={item.id}><Link to={questionPath(item.id)}>{item.topic}</Link><span>{item.format === "OX" ? "OX" : "4지선다"}, {DIFFICULTY_LABEL[item.difficulty]}</span></li>
            ))}
          </ul>
        </details>
      </section>
      <NoteBox type="CERT_NOTE" itemKey={chapter.slug} />
      <div className="cn-done">
        <button type="button" className={done ? "btn btn-secondary" : "btn btn-primary"} aria-pressed={done} onClick={() => toggle(chapter.slug)}>
          {done ? <><Icon name="check" size={18} />읽었어요</> : "다 읽었어요"}
        </button>
        <span>{done ? "단원 목록에 읽음으로 보여요. 다시 누르면 지워져요." : "누르면 단원 목록에 읽음으로 남아요. 이 브라우저에만 저장돼요."}</span>
      </div>
      <nav className="cn-near" aria-label="앞뒤 단원">
        {chapter.previous && <Link to={notePath(chapter.previous.slug)}><small>앞 단원</small>{chapter.previous.name}</Link>}
        {chapter.next && <Link className="is-next" to={notePath(chapter.next.slug)}><small>다음 단원</small>{chapter.next.name}</Link>}
      </nav>
    </main>
  );
}

function Points({ items }: { items: CertPoint[] }) {
  return (
    <ol className="cn-points">
      {items.map(item => (
        <li key={item.text}>
          <p><KeyText text={item.text} /></p>
          <Change change={item.change} />
          <References items={item.basis} />
        </li>
      ))}
    </ol>
  );
}

function Side({ chapter }: { chapter: CertChapter }) {
  const record = useChapterRecords().get(chapter.slug);
  const right = record?.solved ? record.solved - record.wrong : 0;
  return (
    <aside className="cn-side" aria-label="이 단원의 내 기록">
      <dl className="facts">
        <div><dt>과목</dt><dd>{subjectNumber(chapter.subject)}</dd></div>
        <div><dt>문제</dt><dd>{record?.solved ? `${chapter.questions.length}개 중 ${record.solved}개 풂` : `${chapter.questions.length}개`}</dd></div>
        {record?.solved ? <div><dt>내 정답률</dt><dd>{Math.round((right / record.solved) * 100)}%</dd></div> : null}
        {record && record.wrong > 0 && <div><dt>다시 볼 문제</dt><dd>{record.wrong}개</dd></div>}
      </dl>
      <Link className="btn btn-secondary" to={chapterPracticePath(chapter.slug)}>이 단원 문제 풀기</Link>
    </aside>
  );
}
