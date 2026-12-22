import type { CertReference } from "../../api/types";
import "../../styles/references.css";

const isLaw = (item: CertReference) => item.kind === "LAW" || item.kind === "RULE";
const nameOf = (item: CertReference) => `${item.title}${isLaw(item) ? " " : ", "}${item.locator}`;
const day = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("ko-KR", { timeZone: "UTC", dateStyle: "long" });

/** 정답을 뒷받침하는 조문과 자료. 법령은 조문을 그대로 옮기고, 그 밖의 자료는 요약과 링크만 보여 준다. */
export default function References({ items, open }: {
  items: CertReference[];
  /** 한 문제만 보는 화면에서는 펼쳐 둔다. 여러 문제를 늘어놓을 때는 이름만 보이게 접는다. */
  open?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <details className="refs" open={open}>
      <summary><strong>근거 {items.length}개</strong><span>{items.map(nameOf).join(" / ")}</span></summary>
      <ul>
        {items.map(item => (
          <li key={nameOf(item)}>
            <a href={item.url} target="_blank" rel="noreferrer">{nameOf(item)}<span className="sr-only">(새 창)</span></a>
            {item.quote && <p><q>{item.quote}</q></p>}
            {item.note && <p>{item.note}</p>}
            <small>{isLaw(item) ? `${item.edition}, ${day(item.effective)} 시행` : `${item.publisher}, ${item.edition}`}</small>
          </li>
        ))}
      </ul>
      <p>{day(items[0].checkedOn)}에 확인한 내용이에요.</p>
    </details>
  );
}
