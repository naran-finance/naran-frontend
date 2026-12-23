import type { CertOverviewResponse, CertSubjectCode, CertUnitSummary } from "../../api/types";
import { DIFFICULTY_LABEL, subjectNumber } from "./certText";
import { SIZES, type PracticeQuery } from "./practiceQuery";

const SUBJECTS: CertSubjectCode[] = ["S1", "S2", "S3"];

/** 과목, 단원, 형식, 난이도와 한 번에 풀 문제 수를 고른다. */
export default function PracticeFilters({ query, overview, onChange, onShuffle }: {
  query: PracticeQuery;
  overview: CertOverviewResponse | null;
  onChange: (changes: Record<string, string>) => void;
  onShuffle: () => void;
}) {
  const units = overview?.units.filter(unit => query.subject === "ALL" || unit.subject === query.subject) ?? [];
  const countOf = (unit: CertUnitSummary) => (query.format === "OX" ? unit.oxCount : query.format === "CHOICE" ? unit.choiceCount : unit.totalCount);
  const subjectName = (code: CertSubjectCode) => [subjectNumber(code), overview?.subjects.find(item => item.code === code)?.shortName].filter(Boolean).join(" ");
  const unitOptions = (list: CertUnitSummary[]) => list.map(unit => (
    <option key={unit.code} value={unit.code} disabled={countOf(unit) === 0}>{unit.name} ({countOf(unit)}문제)</option>
  ));

  return (
    <div className="toolbar ct-filters" role="group" aria-label="문제 조건">
      <label>
        <span className="sr-only">과목</span>
        <select className="field-input" value={query.subject} onChange={event => onChange({ subject: event.target.value, unit: "ALL" })}>
          <option value="ALL">전체 과목</option>
          {SUBJECTS.map(code => <option key={code} value={code}>{subjectName(code)}</option>)}
        </select>
      </label>
      <label>
        <span className="sr-only">단원</span>
        <select className="field-input" value={query.unit} disabled={!overview} onChange={event => onChange({ unit: event.target.value })}>
          <option value="ALL">전체 단원{overview && ` (${units.reduce((sum, unit) => sum + countOf(unit), 0)}문제)`}</option>
          {query.subject === "ALL"
            ? SUBJECTS.map(code => <optgroup key={code} label={subjectName(code)}>{unitOptions(units.filter(unit => unit.subject === code))}</optgroup>)
            : unitOptions(units)}
        </select>
      </label>
      <label>
        <span className="sr-only">형식</span>
        <select className="field-input" value={query.format} onChange={event => onChange({ format: event.target.value })}>
          <option value="ALL">모든 형식</option>
          <option value="OX">OX</option>
          <option value="CHOICE">4지선다</option>
        </select>
      </label>
      <label>
        <span className="sr-only">난이도</span>
        <select className="field-input" value={query.difficulty} onChange={event => onChange({ difficulty: event.target.value })}>
          <option value="ALL">모든 난이도</option>
          {Object.entries(DIFFICULTY_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>
        <span className="sr-only">한 번에 풀 문제 수</span>
        <select className="field-input" value={query.size} onChange={event => onChange({ size: event.target.value })}>
          {SIZES.map(size => <option key={size} value={size}>{size}문제씩</option>)}
        </select>
      </label>
      <button type="button" className="btn btn-secondary" onClick={onShuffle}>새로 섞기</button>
    </div>
  );
}
