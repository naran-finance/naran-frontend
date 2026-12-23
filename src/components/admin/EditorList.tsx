import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SHOWS, showOf, shows, type Publishable } from "./publish";
import StateTags from "./StateTags";
import { count } from "./text";
import { useAddress } from "./useAddress";

export interface EditorItem extends Publishable {
  slug: string;
  title: string;
  note: string;
  /** 학습 개념의 레벨. 깊을수록 들여 쓴다. */
  level?: number;
}

/** 고치는 화면의 왼쪽 목록. 이름으로 찾고 공개 상태로 거른다. */
export default function EditorList({ label, items, picked, urlOf }: {
  label: string;
  items: EditorItem[];
  picked: string | null;
  urlOf: (slug: string) => string;
}) {
  const { params, change } = useAddress();
  const [word, setWord] = useState("");
  const pane = useRef<HTMLElement>(null);
  const show = showOf(params.get("show"), "all");
  const q = word.trim().toLocaleLowerCase();
  const found = items.filter(item => shows(show, item) && `${item.title} ${item.note} ${item.slug}`.toLocaleLowerCase().includes(q));

  // 주소로 바로 들어왔을 때 고른 줄이 보이게 한다. 목록 칸만 움직이고 화면은 그대로 둔다.
  useEffect(() => {
    const row = pane.current?.querySelector<HTMLElement>("[aria-current]");
    if (!pane.current || !row) return;
    const gap = row.getBoundingClientRect().top - pane.current.getBoundingClientRect().top;
    if (gap < 0 || gap + row.offsetHeight > pane.current.clientHeight) pane.current.scrollTop += gap - pane.current.clientHeight / 3;
  }, [picked]);

  return (
    <div className="ad-side">
      <input className="field-input" type="search" aria-label={`${label} 찾기`} placeholder={`${label} 찾기`} value={word} onChange={event => setWord(event.target.value)} />
      <select className="field-input" aria-label="공개 상태" value={show} onChange={event => change({ show: event.target.value === "all" ? null : event.target.value })}>
        {SHOWS.map(item => <option key={item.value} value={item.value}>{item.label} {count(items.filter(other => shows(item.value, other)).length, "개")}</option>)}
      </select>
      <nav ref={pane} className="ad-pane" aria-label={`${label} 목록`}>
        {found.length === 0 && <p className="ad-note" role="status">{q ? "맞는 이름이 없어요. 다른 말로 찾아보세요." : "이 상태인 항목이 없어요."}</p>}
        <ul>
          {found.map(item => (
            <li key={item.slug} className={item.level && !q ? `is-level-${item.level}` : undefined}>
              <Link to={urlOf(item.slug)} aria-current={item.slug === picked ? "page" : undefined}>
                <strong>{item.title}</strong>
                <span>{item.note}</span>
                <StateTags item={item} />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
