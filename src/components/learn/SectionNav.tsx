import { useEffect, useRef, type MouseEvent } from "react";
import type { Section, SectionId } from "../../lib/conceptView";
import "../../styles/concept.css";

/**
 * 개념 화면 안에서 구역을 옮겨 다니는 목록. 넓은 화면에서는 본문 옆에, 좁은 화면에서는 머리글 아래 한 줄로 붙어 따라온다.
 * 지금 읽는 구역을 표시해 어디까지 왔고 확인 문제까지 얼마나 남았는지 알게 한다.
 */
export default function SectionNav({ sections, current, onPick }: {
  sections: Section[];
  current: string | null;
  onPick: (id: SectionId) => void;
}) {
  const list = useRef<HTMLOListElement>(null);

  // 좁은 화면에서는 한 줄이라 옆으로 넘친다. 지금 읽는 구역이 잘려 보이지 않게 줄을 당긴다.
  useEffect(() => {
    const bar = list.current;
    const here = bar?.querySelector<HTMLElement>("[aria-current]");
    if (!bar || !here || bar.scrollWidth <= bar.clientWidth) return;
    const [seen, item] = [bar.getBoundingClientRect(), here.getBoundingClientRect()];
    if (item.right > seen.right - 16) bar.scrollLeft += item.right - seen.right + 16;
    else if (item.left < seen.left + 16) bar.scrollLeft -= seen.left - item.left + 16;
  }, [current]);

  function pick(event: MouseEvent, id: SectionId) {
    // 새 탭으로 여는 누름은 브라우저에 맡긴다.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onPick(id);
  }

  return (
    <nav className="cp-nav" aria-label="이 개념의 구역">
      <p aria-hidden="true">이 개념에서</p>
      <ol ref={list}>
        {sections.map(section => (
          <li key={section.id}>
            <a href={`#${section.id}`} aria-current={section.id === current ? "location" : undefined} onClick={event => pick(event, section.id)}>
              {section.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
