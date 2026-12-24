import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { locate, tabPages } from "../../content/nav";
import { useCapabilities } from "../../context/CapabilitiesContext";

/** 옆으로 더 밀 수 있는 쪽. 그쪽 끝을 옅게 해서 가려진 탭이 있다고 알린다. */
type More = "none" | "start" | "end" | "both";

function moreOf(box: HTMLElement): More {
  const start = box.scrollLeft > 4;
  const end = box.scrollLeft + box.clientWidth < box.scrollWidth - 4;
  return start && end ? "both" : start ? "start" : end ? "end" : "none";
}

/** 지금 구역에 속한 화면들. 한 줄을 넘으면 옆으로 밀어 본다. 자료가 없어 메뉴에서 뺀 화면과 다른 화면 안에서 들어가는 화면은 여기서도 뺀다. */
export default function SectionTabs() {
  const here = locate(useLocation().pathname);
  const { data } = useCapabilities();
  const list = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState<More>("none");
  const current = here?.page.within ?? here?.page.to;
  const pages = here ? tabPages(here.section, data) : [];
  const count = pages.length;

  useLayoutEffect(() => {
    const box = list.current;
    const tab = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && tab) box.scrollLeft = tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2;
    if (box) setMore(moreOf(box));
  }, [current, count]);

  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const look = () => setMore(moreOf(box));
    box.addEventListener("scroll", look, { passive: true });
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(look);
    sized?.observe(box);
    return () => {
      box.removeEventListener("scroll", look);
      sized?.disconnect();
    };
  }, [here?.section.id, count]);

  if (!here || count < 2) return null;
  return (
    <nav className="lnb" aria-label={`${here.section.label} 메뉴`}>
      <div ref={list} className="lnb-in" data-more={more}>
        {pages.map(page => (
          <Link key={page.to} to={page.to} aria-current={page === here.page ? "page" : page.to === current ? "true" : undefined}>{page.label}</Link>
        ))}
      </div>
    </nav>
  );
}
