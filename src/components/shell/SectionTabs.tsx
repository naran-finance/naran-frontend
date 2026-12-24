import { useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { locate, shownPages } from "../../content/nav";
import { useCapabilities } from "../../context/CapabilitiesContext";

/** 지금 구역에 속한 화면들. 한 줄을 넘으면 옆으로 밀어 본다. 자료가 없어 메뉴에서 뺀 화면은 여기서도 뺀다. */
export default function SectionTabs() {
  const here = locate(useLocation().pathname);
  const { data } = useCapabilities();
  const list = useRef<HTMLDivElement>(null);
  const current = here?.page.to;

  useLayoutEffect(() => {
    const box = list.current;
    const tab = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && tab) box.scrollLeft = tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2;
  }, [current]);

  const pages = here ? shownPages(here.section, data) : [];
  if (!here || pages.length < 2) return null;
  return (
    <nav className="lnb" aria-label={`${here.section.label} 메뉴`}>
      <div ref={list} className="lnb-in">
        {pages.map(page => (
          <Link key={page.to} to={page.to} aria-current={page === here.page ? "page" : undefined}>{page.label}</Link>
        ))}
      </div>
    </nav>
  );
}
