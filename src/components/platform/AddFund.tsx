import { useEffect, useId, useRef, useState } from "react";
import { fundsApi, type FundRow } from "../../api/funds";
import { useLoad } from "../../hooks/useLoad";
import "../../styles/etf.css";

/** 글자를 치는 동안 매번 찾지 않도록 잠깐 기다리는 시간 */
const WAIT_MS = 180;

/** 비교할 상품을 이름으로 찾아 더한다. */
export default function AddFund({ picked, onAdd }: { picked: string[]; onAdd: (fund: FundRow) => void }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(text.trim()), WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [text]);
  const { data, failed } = useLoad(term ? `add:${term}` : null, () => fundsApi.list({ q: term, size: 6 }));

  const open = text.trim() !== "" && term !== "";
  const found = (data?.items ?? []).filter(fund => !picked.includes(fund.code));
  const note = failed ? "상품을 찾지 못했어요. 잠시 뒤 다시 적어 주세요."
    : !data ? "찾고 있어요."
    : data.items.length === 0 ? "그런 이름의 상품이 없어요. 다른 말로 찾아보세요."
    : found.length === 0 ? "찾은 상품은 이미 모두 담겨 있어요."
    : `${found.length}개를 찾았어요. 누르면 담겨요.`;

  const add = (fund: FundRow) => {
    onAdd(fund);
    setText("");
    setTerm("");
    input.current?.focus();
  };

  return (
    <div className="ef-add" onKeyDown={event => { if (event.key === "Escape") setText(""); }}>
      <label className="field-label" htmlFor={id}>비교할 상품 더하기</label>
      <input
        ref={input}
        id={id}
        className="field-input"
        type="search"
        value={text}
        maxLength={50}
        autoComplete="off"
        placeholder="상품 이름, 운용사, 지수"
        onChange={event => setText(event.target.value)}
      />
      <div className={open ? "ef-found is-open" : "ef-found"}>
        <p role="status">{open && note}</p>
        {open && found.length > 0 && (
          <ul>
            {found.map(fund => (
              <li key={fund.code}>
                <button type="button" onClick={() => add(fund)}>
                  <strong>{fund.name}</strong>
                  <span>{[fund.manager, fund.category.label].filter(Boolean).join(", ")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
