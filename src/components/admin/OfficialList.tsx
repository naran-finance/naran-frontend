import { Link } from "react-router-dom";
import type { OfficialPost } from "../../api/communityOfficial";
import { movedPin, pinnedIds } from "../../lib/officialPosts";
import { categoryName } from "../community/community";
import Icon from "../Icon";
import Tag from "../ui/Tag";
import { agoLabel } from "./text";

/** 운영팀 글 목록. 고정한 글은 커뮤니티에 보이는 순서대로 놓고 그 자리에서 위아래로 옮긴다. */
export default function OfficialList({ items, maxPinned, picked, urlOf, busy, onOrder }: {
  items: OfficialPost[];
  maxPinned: number;
  picked: string | null;
  urlOf: (id: string) => string;
  busy: boolean;
  onOrder: (ids: string[]) => void;
}) {
  const ids = pinnedIds(items);
  const row = (item: OfficialPost) => (
    <Link to={urlOf(item.id)} aria-current={item.id === picked ? "page" : undefined}>
      <strong>{item.title}</strong>
      <span>{categoryName(item.category)}, {agoLabel(item.createdAt)}</span>
      {item.hidden && <span className="ad-tags"><Tag tone="warn">내린 글</Tag></span>}
    </Link>
  );
  const others = items.filter(item => !item.pinned);
  return (
    <nav className="ad-side" aria-label="운영팀 글 목록">
      <div className="ad-pane">
        <h2 className="ad-group">맨 위에 고정한 글 <span className="ad-count">{ids.length} / {maxPinned}</span></h2>
        {ids.length === 0 && <p className="ad-note">고정한 글이 없어요. 글을 열고 맨 위에 고정해 보세요.</p>}
        <ol>
          {items.filter(item => item.pinned).map((item, at) => (
            <li key={item.id} className="ad-pinned">
              {row(item)}
              <button type="button" className="ad-move is-up" disabled={busy || at === 0} aria-label={`${item.title} 위로 옮기기`} onClick={() => onOrder(movedPin(ids, item.id, -1))}><Icon name="down" size={18} /></button>
              <button type="button" className="ad-move" disabled={busy || at === ids.length - 1} aria-label={`${item.title} 아래로 옮기기`} onClick={() => onOrder(movedPin(ids, item.id, 1))}><Icon name="down" size={18} /></button>
            </li>
          ))}
        </ol>
        <h2 className="ad-group">다른 글</h2>
        {others.length === 0 && <p className="ad-note">고정하지 않은 글이 없어요.</p>}
        <ul>{others.map(item => <li key={item.id}>{row(item)}</li>)}</ul>
      </div>
    </nav>
  );
}
