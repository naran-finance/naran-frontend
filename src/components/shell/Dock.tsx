import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { SECTIONS, locate, type NavSection } from "../../content/nav";
import { useAuth } from "../../context/AuthContext";
import { useProgress } from "../../context/progressValue";
import { DOCK_KEY, dockChanged, dockFor, dockMark } from "../../lib/dock";
import Icon, { type IconName } from "../Icon";
import { openMenu } from "./openers";

const ICONS: Partial<Record<NavSection["id"], IconName>> = {
  today: "calendar", learn: "book", cert: "award", lab: "flask", tools: "tools", market: "stock",
};

function lastSeen(): string | null {
  try {
    return localStorage.getItem(DOCK_KEY);
  } catch {
    return null;
  }
}

/** 좁은 화면 아래쪽 메뉴. 학습 목표에 맞는 네 구역과, 모든 기능을 펼치는 전체 단추. 이름은 머리글과 같은 짧은 이름을 쓴다. */
export default function Dock() {
  const { user } = useAuth();
  const { summary } = useProgress();
  const here = locate(useLocation().pathname);
  const ids = dockFor(user ? summary?.goal.focus : null);
  const elsewhere = !!here && !ids.includes(here.section.id);

  return (
    <>
      {user && summary && <Changed key={dockMark(ids)} ids={ids} />}
      <nav className="dock" aria-label="빠른 메뉴">
        {ids.map(id => {
          const section = SECTIONS.find(item => item.id === id)!;
          return (
            <Link key={id} to={section.pages[0].to} aria-current={here?.section === section ? "true" : undefined}>
              <Icon name={ICONS[id] ?? "menu"} size={22} />{section.short}
            </Link>
          );
        })}
        <button type="button" aria-haspopup="dialog" className={elsewhere ? "is-here" : undefined} onClick={openMenu}>
          <Icon name="menu" size={22} />전체
        </button>
      </nav>
    </>
  );
}

/** 목표를 바꿔 아래 메뉴의 차례가 달라졌다고 한 번만 알린다. 아래 메뉴가 없는 넓은 화면에서는 알린 것으로 치지 않는다. */
function Changed({ ids }: { ids: readonly NavSection["id"][] }) {
  const [open, setOpen] = useState(() => dockChanged(lastSeen(), ids));
  const box = useRef<HTMLDivElement>(null);
  const mark = dockMark(ids);

  useEffect(() => {
    if (open && !box.current?.offsetParent && box.current?.getClientRects().length === 0) return;
    try {
      localStorage.setItem(DOCK_KEY, mark);
    } catch {
      /* 적지 못하면 다음에 한 번 더 알릴 뿐이다. */
    }
  }, [open, mark]);

  if (!open) return null;
  return (
    <div ref={box} className="dock-note" role="status">
      <p>학습 목표에 맞춰 아래 메뉴를 바꿨어요. 여기에 없는 것은 전체에 있어요.</p>
      <button type="button" onClick={() => setOpen(false)}>알겠어요</button>
    </div>
  );
}
