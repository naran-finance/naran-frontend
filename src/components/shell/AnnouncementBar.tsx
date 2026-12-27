import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { announcementsApi, type Announcement } from "../../api/announcements";
import { addClosed, parseClosed, pickBanner, showsNow } from "../../lib/announcements";
import AnnouncementStrip from "./AnnouncementStrip";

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
  const close = () => {
    try {
      localStorage.setItem(CLOSED_KEY, addClosed(readClosed(), item.id));
    } catch {
      /* 저장하지 못하면 이번에만 닫힌다. */
    }
    // 누른 닫기 단추가 사라지므로 초점을 본문 처음(건너뛰기 링크가 가는 곳)으로 옮긴다.
    document.getElementById("content")?.focus({ preventScroll: true });
    setFound(null);
  };

  return <AnnouncementStrip item={item} onClose={close} />;
}
