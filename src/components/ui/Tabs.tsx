import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";

/** 한 화면 안에서 내용을 바꿔 보는 탭. 화살표 키로도 옮긴다. 화면을 옮기는 메뉴에는 쓰지 않는다. */
export default function Tabs<T extends string>({ label, tabs, value, onChange, children }: {
  label: string;
  tabs: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  children: ReactNode;
}) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);

  // 좁은 화면에서는 탭이 옆으로 넘친다. 주소로 바로 열어도 고른 탭이 잘려 보이지 않게 당긴다.
  useEffect(() => {
    const bar = list.current;
    const chosen = bar?.querySelector("[aria-selected=true]");
    if (!bar || !chosen) return;
    const [seen, tab] = [bar.getBoundingClientRect(), chosen.getBoundingClientRect()];
    if (tab.right > seen.right) bar.scrollLeft += tab.right - seen.right;
    else if (tab.left < seen.left) bar.scrollLeft -= seen.left - tab.left;
  }, [value]);

  function move(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = (tabs.findIndex(tab => tab.value === value) + step + tabs.length) % tabs.length;
    onChange(tabs[next].value);
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[next].focus();
  }

  return (
    <>
      <div ref={list} className="tabs" role="tablist" aria-label={label} onKeyDown={move}>
        {tabs.map(tab => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`${id}-${tab.value}`}
            aria-selected={tab.value === value}
            aria-controls={`${id}-panel`}
            tabIndex={tab.value === value ? 0 : -1}
            onClick={() => onChange(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${value}`}>{children}</div>
    </>
  );
}
