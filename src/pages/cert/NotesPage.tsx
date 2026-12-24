import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { certNotesApi, type CertChapterSummary, type CertNoteHit } from "../../api/certNotes";
import type { CertSubjectCode } from "../../api/types";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import { subjectNumber } from "../../components/cert/certText";
import NoteSource from "../../components/cert/notes/NoteSource";
import { useChapterRecords, useReadChapters } from "../../components/cert/notes/useNotes";
import PageHead from "../../components/ui/PageHead";
import Segmented from "../../components/ui/Segmented";
import Tag from "../../components/ui/Tag";
import { useLoad } from "../../hooks/useLoad";
import { useParam } from "../../hooks/useParam";
import { hitPath, notePath, weakFirst, withoutKeys, type ChapterRecord } from "../../lib/certNotes";
import "../../styles/cert.css";
import "../../styles/cert-notes.css";

type Order = "exam" | "weak";
const ORDERS: { value: Order; label: string }[] = [{ value: "exam", label: "시험 순서" }, { value: "weak", label: "약한 단원부터" }];
const WAIT_MS = 250;

/** 핵심 정리의 단원 목록. 말로 찾거나, 시험 순서나 약한 단원 순서로 고른다. */
export default function NotesPage() {
  const { data, failed, reload } = useLoad("cert-notes", certNotesApi.index);
  const [q, setQ] = useParam("q");
  const [asked, setOrder] = useParam("order");
  const order: Order = asked === "weak" ? "weak" : "exam";
  const records = useChapterRecords();
  const { read } = useReadChapters();
  const query = q.trim();
  const known = [...records.values()].some(record => record.wrong > 0 || (record.solved ?? 0) > 0);
  const chapters = data?.subjects.flatMap(subject => subject.chapters.map(chapter => ({ ...chapter, subject: subject.code }))) ?? [];
  const row = (chapter: CertChapterSummary, subject?: CertSubjectCode) => (
    <ChapterRow key={chapter.slug} chapter={chapter} subject={subject} record={records.get(chapter.slug)} read={read.includes(chapter.slug)} />
  );

  return (
    <main className="page">
      <PageHead title="핵심 정리" lead="시험에 나오는 것만 단원별로 짧게 모았어요. 외울 말을 가려 두고 떠올려 볼 수 있어요." />
      {data && <NoteSource {...data} />}
      {failed && !data && <LoadError message="핵심 정리를 불러오지 못했어요." onRetry={reload} />}
      {!data && !failed && <PageSkeleton rows={6} label="핵심 정리를 불러오는 중이에요" />}
      {data && <>
        <div className="toolbar cn-tools" role="search">
          <input type="search" className="field-input" value={q} maxLength={50} placeholder="양도소득, 듀레이션, CAPM" aria-label="정리와 공식에서 찾기" onChange={event => setQ(event.target.value)} />
          {!query && <Segmented label="단원 순서" options={ORDERS} value={order} onChange={value => setOrder(value === "weak" ? value : "")} />}
        </div>
        {query ? <Found query={query} />
          : order === "weak" ? <>
            <p className="cn-count">{known ? "틀린 문제가 많은 단원, 아직 안 푼 단원, 모두 맞힌 단원 순서예요." : "아직 푼 기록이 없어서 시험 순서로 보여 드려요. 문제를 풀면 약한 단원이 위로 올라와요."}</p>
            <ul className="rows cn-chapters">{weakFirst(chapters, records).map(chapter => row(chapter, chapter.subject))}</ul>
          </> : <>
            <p className="cn-count">단원 {data.chapterCount}개{read.length > 0 && ` 중 ${chapters.filter(chapter => read.includes(chapter.slug)).length}개를 읽었어요`}</p>
            {data.subjects.map(subject => (
              <section key={subject.code} className="cn-subject" aria-labelledby={`cn-${subject.code}`}>
                <h2 id={`cn-${subject.code}`}>{subjectNumber(subject.code)} {subject.name}</h2>
                <ul className="rows cn-chapters">{subject.chapters.map(chapter => row(chapter))}</ul>
              </section>
            ))}
          </>}
      </>}
    </main>
  );
}

function recordText(record: ChapterRecord | undefined) {
  if (!record) return null;
  if (record.solved === null) return `틀린 문제 ${record.wrong}개`;
  return record.solved > 0 ? `정답률 ${Math.round(((record.solved - record.wrong) / record.solved) * 100)}%` : null;
}

function ChapterRow({ chapter, subject, record, read }: { chapter: CertChapterSummary; subject?: CertSubjectCode; record?: ChapterRecord; read: boolean }) {
  const mine = recordText(record);
  return (
    <li>
      <Link to={notePath(chapter.slug)}>
        <strong>{chapter.name}</strong>
        <span>
          {[subject && subjectNumber(subject), `외울 것 ${chapter.pointCount}개`, chapter.formulaCount > 0 && `공식 ${chapter.formulaCount}개`, `문제 ${chapter.questionIds.length}개`].filter(Boolean).join(", ")}
        </span>
      </Link>
      <div className="cn-marks">
        {mine && <span className="cn-score">{mine}</span>}
        {chapter.hasChange && <Tag tone="warn">바뀔 내용</Tag>}
        {read && <Tag tone="good">읽음</Tag>}
      </div>
    </li>
  );
}

const KIND: Record<CertNoteHit["kind"], string> = { CHAPTER: "단원", FORMULA: "공식", POINT: "외울 것", TABLE: "비교표", TRAP: "함정" };

function Found({ query }: { query: string }) {
  // 한 글자 칠 때마다 묻지 않게 잠깐 멈췄을 때 찾는다.
  const [wanted, setWanted] = useState(query);
  useEffect(() => {
    const timer = window.setTimeout(() => setWanted(query), WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [query]);
  const { data, failed, reload } = useLoad(wanted, () => certNotesApi.search(wanted));
  if (failed) return <LoadError message="찾지 못했어요." onRetry={reload} />;
  if (!data) return <PageSkeleton rows={4} label="찾는 중이에요" />;
  if (data.total === 0) return <div className="empty"><p>'{wanted}'에 맞는 정리나 공식이 없어요. 더 짧은 낱말로 찾아보세요.</p></div>;
  return (
    <>
      <p className="cn-count" role="status">{data.total > data.hits.length ? `${data.total}개 가운데 ${data.hits.length}개를 보여 드려요.` : `${data.total}개를 찾았어요.`}</p>
      <ul className="rows cn-chapters">
        {data.hits.map((hit, index) => (
          <li key={index}>
            <Link to={hitPath(hit)}>
              <strong>{hit.kind === "FORMULA" || hit.kind === "TABLE" ? hit.title : hit.chapterName}</strong>
              <span>{withoutKeys(hit.text)}</span>
            </Link>
            <div className="cn-marks"><Tag>{KIND[hit.kind]}</Tag></div>
          </li>
        ))}
      </ul>
    </>
  );
}
