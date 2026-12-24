import { useEffect, useId, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { announcementsApi, type Announcement } from "../../api/announcements";
import { ANNOUNCEMENT_LEVELS, addClosed, insideLink, parseClosed, pickBanner, showsNow } from "../../lib/announcements";
import Icon from "../Icon";
import Tag from "../ui/Tag";
import "../../styles/announcement.css";

/** 이 브라우저에서 닫은 공지 번호. 닫은 공지는 다시 보이지 않는다. */
const CLOSED_KEY = "naran.announcements.closed.v1";
/** 화면을 연 뒤 이 안에 온 공지는 바로 올린다. 더 늦게 온 것은 읽던 화면을 밀지 않게 다음 화면에서 올린다. */
const GRACE_MS = 1200;

function readClosed(): string | null {
  try {
    return localStorage.getItem(CLOSED_KEY);
  } catch {
    return null;
  }
}

/**
 * 화면 맨 위의 공지 띠. 고정해 둔 공지 가운데 가장 최근 것 하나를 보여 준다.
 * 공지가 없거나 아직 받지 못했으면 아무 자리도 차지하지 않는다.
 */
export default function AnnouncementBar() {
  const { pathname } = useLocation();
  /** heldAt은 늦게 와서 미뤄 둔 공지가 도착했을 때의 화면이다. null이면 보여 준다. */
  const [found, setFound] = useState<{ item: Announcement; heldAt: string | null } | null>(null);
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  useEffect(() => {
    let alive = true;
    const asked = Date.now();
    announcementsApi.visible()
      .then(list => {
        const item = pickBanner(list.items, parseClosed(readClosed()));
        if (alive && item) setFound({ item, heldAt: showsNow(item.level, Date.now() - asked, GRACE_MS) ? null : window.location.pathname });
      })
      .catch(() => { /* 공지를 받지 못해도 화면은 그대로 쓴다. */ });
    return () => { alive = false; };
  }, []);

  // 미뤄 둔 공지는 다른 화면으로 옮긴 뒤부터 보인다.
  if (found && found.heldAt !== null && found.heldAt !== pathname) setFound({ item: found.item, heldAt: null });
  if (!found || found.heldAt !== null) return null;

  const { item } = found;
  const level = ANNOUNCEMENT_LEVELS[item.level] ?? ANNOUNCEMENT_LEVELS.INFO;
  const link = insideLink(item.linkTo);
  const close = () => {
    try {
      localStorage.setItem(CLOSED_KEY, addClosed(readClosed(), item.id));
    } catch {
      /* 저장하지 못하면 이번에만 닫힌다. */
    }
    setFound(null);
  };

  return (
    <aside className={item.level === "URGENT" ? "ann ink" : "ann"} aria-label="공지">
      <div className="ann-in">
        <Tag tone={level.tone}>{level.label}</Tag>
        <p className="ann-title">{item.title}</p>
        {(item.body || link) && (
          <div className="ann-actions">
            {item.body && (
              <button type="button" className="ann-go" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
                {open ? "접기" : "자세히"}
              </button>
            )}
            {link && <Link className="ann-go" to={link}>바로 가기<Icon name="next" size={16} /></Link>}
          </div>
        )}
        <button type="button" className="gnb-icon ann-close" aria-label="공지 닫기" onClick={close}><Icon name="close" size={18} /></button>
      </div>
      {item.body && <div className="ann-body" id={bodyId} hidden={!open}><p>{item.body}</p></div>}
    </aside>
  );
}
