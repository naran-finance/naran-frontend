import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { certNotesApi } from "../../api/certNotes";
import type { CertSubjectCode } from "../../api/types";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import { subjectNumber } from "../../components/cert/certText";
import FormulaCard from "../../components/cert/notes/FormulaCard";
import NoteSource from "../../components/cert/notes/NoteSource";
import { usePrintOpen } from "../../components/cert/notes/usePrintOpen";
import PageHead from "../../components/ui/PageHead";
import Segmented from "../../components/ui/Segmented";
import { useLoad } from "../../hooks/useLoad";
import { useParam } from "../../hooks/useParam";
import { formulaAnchor, formulaMatches } from "../../lib/certNotes";
import "../../styles/cert.css";
import "../../styles/cert-notes.css";

const SUBJECTS: { value: "ALL" | CertSubjectCode; label: string }[] = [
  { value: "ALL", label: "전체" }, { value: "S1", label: "1과목" }, { value: "S2", label: "2과목" }, { value: "S3", label: "3과목" },
];

/** 공식집. 이름만 보고 식을 떠올린 뒤 펼친다. 인쇄하면 고른 공식이 모두 펼쳐져 A4 두 단으로 나온다. */
export default function FormulasPage() {
  const { hash } = useLocation();
  const { data, failed, reload } = useLoad("cert-formulas", certNotesApi.formulas);
  const [q, setQ] = useParam("q");
  const [asked, setSubject] = useParam("subject");
  const subject = SUBJECTS.find(item => item.value === asked)?.value ?? "ALL";
  const [all, setAll] = useState({ open: false, round: 0 });
  usePrintOpen();
  // 이 화면에 있는 채로 검색에서 다른 공식을 고르면 주소의 # 뒤만 바뀐다. 그 공식으로 옮겨 준다.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);

  const chosen = (data?.subjects ?? []).filter(item => subject === "ALL" || item.code === subject)
    .map(item => ({ ...item, chapters: item.chapters.map(chapter => ({ ...chapter, formulas: chapter.formulas.filter(formula => formulaMatches(formula, q)) })).filter(chapter => chapter.formulas.length > 0) }))
    .filter(item => item.chapters.length > 0);
  const count = chosen.reduce((sum, item) => sum + item.chapters.reduce((part, chapter) => part + chapter.formulas.length, 0), 0);

  return (
    <main className="page cn-book">
      <PageHead
        title="공식집"
        lead="이름만 보고 식을 먼저 떠올린 다음 펼쳐 보세요. 공식마다 숫자를 넣어 끝까지 푼 예가 있어요."
        actions={data && <button type="button" className="btn btn-secondary" onClick={() => window.print()}>인쇄하기</button>}
      />
      {data && <NoteSource {...data} />}
      {failed && !data && <LoadError message="공식집을 불러오지 못했어요." onRetry={reload} />}
      {!data && !failed && <PageSkeleton rows={6} label="공식집을 불러오는 중이에요" />}
      {data && <>
        <div className="toolbar cn-tools" role="search">
          <input type="search" className="field-input" value={q} placeholder="듀레이션, 샤프, 세후" aria-label="공식 찾기" onChange={event => setQ(event.target.value)} />
          <Segmented label="과목" options={SUBJECTS} value={subject} onChange={value => setSubject(value === "ALL" ? "" : value)} />
        </div>
        {count === 0 ? <div className="empty"><p>맞는 공식이 없어요. 다른 낱말로 찾거나 과목을 전체로 바꿔 보세요.</p></div> : <>
          <div className="cn-list-head">
            <p className="cn-count" role="status">공식 {count}개</p>
            <button type="button" className="ct-link" onClick={() => setAll({ open: !all.open, round: all.round + 1 })}>{all.open ? "모두 접기" : "모두 펼치기"}</button>
          </div>
          {chosen.map(item => (
            <section key={item.code} className="cn-subject" aria-labelledby={`cn-${item.code}`}>
              <h2 id={`cn-${item.code}`}>{subjectNumber(item.code)} {item.name}</h2>
              {item.chapters.map(chapter => (
                <div key={chapter.slug} className="cn-group">
                  <p className="cn-group-name">{chapter.name}</p>
                  {chapter.formulas.map(formula => (
                    <FormulaCard key={`${formula.id}:${all.round}`} formula={formula} open={all.round === 0 ? hash === `#${formulaAnchor(formula.id)}` : all.open} linkChapter />
                  ))}
                </div>
              ))}
            </section>
          ))}
        </>}
      </>}
    </main>
  );
}
