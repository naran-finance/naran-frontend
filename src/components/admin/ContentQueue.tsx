import { useState } from "react";
import { Link } from "react-router-dom";
import type { AdminConceptSummary, AdminGlossaryTerm } from "../../api/types";
import { levelName } from "../glossary/terms";
import Segmented from "../ui/Segmented";
import { SHOWS, isPublic, showOf, shows, type Publishable } from "./publish";
import StateTags from "./StateTags";
import { agoLabel, count } from "./text";
import { useAddress } from "./useAddress";

const STEP = 20;

export interface Content {
  terms: AdminGlossaryTerm[];
  concepts: AdminConceptSummary[];
}

interface Entry extends Publishable {
  type: "term" | "concept";
  title: string;
  note: string;
  slug: string;
  updatedAt: string;
  to: string;
}

const TYPES: { value: "" | Entry["type"]; label: string }[] = [
  { value: "", label: "전체" },
  { value: "term", label: "용어" },
  { value: "concept", label: "학습 개념" },
];

const entriesOf = ({ terms, concepts }: Content): Entry[] => [
  ...terms.map(({ slug, term, level, status, hasDraft, updatedAt }) => ({
    type: "term" as const, title: term, note: `용어, ${levelName(level)}`, slug, status, hasDraft, updatedAt,
    to: `/admin/glossary?term=${encodeURIComponent(slug)}`,
  })),
  ...concepts.map(({ slug, title, quizCount, status, hasDraft, updatedAt }) => ({
    type: "concept" as const, title, note: `학습 개념, 확인 문제 ${quizCount}개`, slug, status, hasDraft, updatedAt,
    to: `/admin/learning?concept=${encodeURIComponent(slug)}`,
  })),
];

const byName = (a: Entry, b: Entry) => a.title.localeCompare(b.title, "ko");
const byRecent = (a: Entry, b: Entry) => Number(b.hasDraft) - Number(a.hasDraft) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt);

/** 용어와 개념을 한 목록에서 훑어보고 고치는 화면으로 넘어간다. 처음에는 게시를 기다리는 초안만 보여 준다. */
export default function ContentQueue({ content }: { content: Content }) {
  const { params, change } = useAddress();
  const [word, setWord] = useState("");
  const [limit, setLimit] = useState(STEP);

  const entries = entriesOf(content);
  const type = TYPES.find(item => item.value === params.get("type"))?.value ?? "";
  const show = showOf(params.get("show"), "draft");
  const named = params.get("sort") === "name";
  const q = word.trim().toLocaleLowerCase();
  const found = entries
    .filter(item => (!type || item.type === type) && shows(show, item) && `${item.title} ${item.slug}`.toLocaleLowerCase().includes(q))
    .sort(named ? byName : byRecent);
  const left = found.length - limit;
  const pick = (changes: Record<string, string | null>) => { change(changes); setLimit(STEP); };

  return (
    <>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="용어와 학습 개념의 공개 상태">
        <table className="table">
          <thead><tr><th scope="col">종류</th><th scope="col">공개</th><th scope="col">비공개</th><th scope="col">게시할 초안</th></tr></thead>
          <tbody>
            <Counts name="용어" to="/admin/glossary" items={content.terms} />
            <Counts name="학습 개념" to="/admin/learning" items={content.concepts} />
          </tbody>
        </table>
      </div>
      <div className="toolbar ad-queue-tools">
        <input className="field-input" type="search" aria-label="용어와 개념 찾기" placeholder="용어나 개념 이름" value={word} onChange={event => { setWord(event.target.value); setLimit(STEP); }} />
        <Segmented label="종류" options={TYPES} value={type} onChange={value => pick({ type: value })} />
        <select className="field-input" aria-label="공개 상태" value={show} onChange={event => pick({ show: event.target.value === "draft" ? null : event.target.value })}>
          {SHOWS.map(item => <option key={item.value} value={item.value}>{item.value === "all" ? "모든 상태" : item.label}</option>)}
        </select>
        <select className="field-input" aria-label="순서" value={named ? "name" : ""} onChange={event => pick({ sort: event.target.value })}>
          <option value="">최근에 고친 순서</option>
          <option value="name">이름 순서</option>
        </select>
        <span className="ad-count" role="status">{count(found.length, "개")}</span>
      </div>
      {found.length > 0 ? (
        <ul className="rows">
          {found.slice(0, limit).map(item => (
            <li key={`${item.type}:${item.slug}`}>
              <Link to={item.to}>
                <strong>{item.title}</strong>
                <span>{item.note}, {agoLabel(item.updatedAt)} 고침</span>
              </Link>
              <StateTags item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <p>{show === "draft" && !q ? "게시를 기다리는 초안이 없어요." : "조건에 맞는 항목이 없어요. 찾는 말이나 상태를 바꿔 보세요."}</p>
          {show !== "all" && <button type="button" className="btn btn-secondary btn-small" onClick={() => pick({ show: "all" })}>모든 상태 보기</button>}
        </div>
      )}
      {left > 0 && <button type="button" className="btn btn-secondary btn-small btn-block ad-more" onClick={() => setLimit(limit + STEP)}>{count(Math.min(left, STEP), "개")} 더 보기</button>}
    </>
  );
}

function Counts({ name, to, items }: { name: string; to: string; items: Publishable[] }) {
  const shown = items.filter(isPublic).length;
  return (
    <tr>
      <th scope="row"><Link to={to}>{name}</Link></th>
      <td>{count(shown, "개")}</td>
      <td>{count(items.length - shown, "개")}</td>
      <td>{count(items.filter(item => item.hasDraft).length, "개")}</td>
    </tr>
  );
}
