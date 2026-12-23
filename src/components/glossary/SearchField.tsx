import { useEffect, useRef, useState } from "react";

const WAIT_MS = 250;

/** 입력을 멈추면 찾기 시작하는 칸. 찾는 말이 밖에서 바뀌면(머리글 검색, 뒤로 가기) 입력칸도 따라간다. */
export default function SearchField({ value, onSearch, label, placeholder }: {
  value: string;
  onSearch: (word: string) => void;
  label: string;
  placeholder: string;
}) {
  const [draft, setDraft] = useState(value);
  const sent = useRef(value);

  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setDraft(value);
  }, [value]);

  useEffect(() => {
    const word = draft.trim();
    if (word === sent.current) return;
    const timer = window.setTimeout(() => {
      if (word === sent.current) return;
      sent.current = word;
      onSearch(word);
    }, WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [draft, onSearch]);

  return (
    <form
      role="search"
      onSubmit={event => {
        event.preventDefault();
        const word = draft.trim();
        if (word === sent.current) return;
        sent.current = word;
        onSearch(word);
      }}
    >
      <input
        className="field-input"
        type="search"
        value={draft}
        onChange={event => setDraft(event.target.value)}
        maxLength={100}
        placeholder={placeholder}
        aria-label={label}
      />
    </form>
  );
}
