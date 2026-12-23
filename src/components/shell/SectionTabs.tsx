import { useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { locate } from "../../content/nav";

/** 지금 구역에 속한 화면들. 한 줄을 넘으면 옆으로 밀어 본다. */
export default function SectionTabs() {
  const here = locate(useLocation().pathname);
  const list = useRef<HTMLDivElement>(null);
  const current = here?.page.to;

  useLayoutEffect(() => {
    const box = list.current;
    const tab = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && tab) box.scrollLeft = tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2;
  }, [current]);

  if (!here || here.section.pages.length < 2) return null;
  return (
    <nav className="lnb" aria-label={`${here.section.label} 메뉴`}>
      <div ref={list} className="lnb-in">
        {here.section.pages.map(page => (
          <Link key={page.to} to={page.to} aria-current={page === here.page ? "page" : undefined}>{page.label}</Link>
        ))}
      </div>
    </nav>
  );
}
