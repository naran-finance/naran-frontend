import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { ReviewFilter, ReviewPage, ReviewStatus } from "../../api/certReview";
import Tag from "../ui/Tag";
import { STATUS_LABELS, STATUS_TONES } from "./certReview";
import Loaded, { type Source } from "./Loaded";
import { count } from "./text";
import { useAddress } from "./useAddress";

const STATUSES: { value: ReviewStatus; of: (page: ReviewPage) => number }[] = [
  { value: "WAITING", of: page => page.summary.waiting },
  { value: "CHANGED", of: page => page.summary.changed },
  { value: "NEEDS_FIX", of: page => page.summary.needsFix },
  { value: "APPROVED", of: page => page.summary.approved },
];

/** 검수할 문항 목록. 문항이 많아 서른 개씩 받고, 조건은 주소에 남긴다. */
export default function CertQuestionList({ filter, from, picked, onPick }: {
  filter: ReviewFilter;
  from: Source<ReviewPage>;
  picked: string | null;
  onPick: () => void;
}) {
  const { urlWith, change } = useAddress();
  const [word, setWord] = useState(filter.find ?? "");
  // 목록을 새로 받는 동안에도 조건의 숫자가 사라지지 않게 마지막으로 받은 것을 쓴다.
  const [known, setKnown] = useState(from.data);
  if (from.data && from.data !== known) setKnown(from.data);
  const search = (event: FormEvent) => {
    event.preventDefault();
    change({ find: word.trim() || null, page: null });
  };
  const number = (value: number | undefined) => (value === undefined ? "" : ` ${count(value, "개")}`);

  return (
    <div className="ad-side">
      <form role="search" onSubmit={search}>
        <input className="field-input" type="search" aria-label="문항 찾기" placeholder="번호, 주제, 지문으로 찾기" value={word} onChange={event => { setWord(event.target.value); if (!event.target.value && filter.find) change({ find: null, page: null }); }} />
      </form>
      <select className="field-input" aria-label="검수 상태" value={filter.status ?? "all"} onChange={event => change({ status: event.target.value === "WAITING" ? null : event.target.value, page: null })}>
        {STATUSES.map(item => <option key={item.value} value={item.value}>{STATUS_LABELS[item.value]}{number(known ? item.of(known) : undefined)}</option>)}
        <option value="all">전체{number(known?.summary.total)}</option>
      </select>
      <select className="field-input" aria-label="단원" value={filter.unit ?? ""} onChange={event => change({ unit: event.target.value || null, page: null })}>
        <option value="">모든 단원</option>
        {known?.units.map(unit => <option key={unit.code} value={unit.code}>{unit.name} ({unit.approved}/{unit.total})</option>)}
      </select>
      <nav className="ad-pane" aria-label="문항 목록">
        <Loaded from={from} what="문항을" rows={8}>
          {page => page.items.length === 0
            ? <p className="ad-note" role="status">{filter.find ? "맞는 문항이 없어요. 다른 말로 찾아보세요." : "이 조건에 남은 문항이 없어요."}</p>
            : (
              <ul>
                {page.items.map(item => (
                  <li key={item.id}>
                    <Link to={urlWith({ question: item.id })} aria-current={item.id === picked ? "page" : undefined} onClick={onPick}>
                      <strong>{item.topic}</strong>
                      <span>{item.unitName}, {item.id}</span>
                      {filter.status !== item.status && <span className="ad-tags"><Tag tone={STATUS_TONES[item.status]}>{STATUS_LABELS[item.status]}</Tag></span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
        </Loaded>
      </nav>
      {known && known.totalPages > 1 && (
        <div className="ad-pages">
          <button type="button" className="btn btn-secondary btn-small" disabled={filter.page === 0} onClick={() => change({ page: filter.page > 1 ? String(filter.page - 1) : null })}>이전</button>
          <span>{filter.page + 1} / {known.totalPages}쪽</span>
          <button type="button" className="btn btn-secondary btn-small" disabled={filter.page + 1 >= known.totalPages} onClick={() => change({ page: String(filter.page + 1) })}>다음</button>
        </div>
      )}
    </div>
  );
}
