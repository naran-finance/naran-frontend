import { useId, type ReactNode } from "react";

export interface AccordionItem {
  title: string;
  body: ReactNode;
  /** 처음부터 펼쳐 둘지 */
  open?: boolean;
}

/** 눌러서 펼치는 목록. 자주 묻는 질문처럼 제목만 훑고 필요한 것만 읽게 할 때 쓴다. single이면 하나를 펼칠 때 나머지가 접힌다. */
export default function Accordion({ items, single = false }: { items: AccordionItem[]; single?: boolean }) {
  const group = useId();
  return (
    <div className="accordion">
      {items.map(item => (
        <details key={item.title} className="fold" name={single ? group : undefined} open={item.open}>
          <summary>{item.title}</summary>
          <div className="fold-body">{item.body}</div>
        </details>
      ))}
    </div>
  );
}
