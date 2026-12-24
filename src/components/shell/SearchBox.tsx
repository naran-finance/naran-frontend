import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { linkShown, locate } from "../../content/nav";
import { useCapabilities } from "../../context/CapabilitiesContext";
import { searchSite, type SearchGroup } from "../../lib/siteSearch";
import Icon from "../Icon";
import { onOpenSearch } from "./openers";

const TYPING = "input, textarea, select, [contenteditable]";
const WAIT_MS = 180;
const hitsOf = (paths: string[]) => paths.flatMap(path => {
  const page = locate(path)?.page;
  return page ? [{ to: page.to, title: page.label, note: page.desc }] : [];
});
/** 아무것도 안 쳤을 때 보여 줄 곳. 가입하지 않아도 바로 쓰는 것을 먼저 둔다. */
const START: SearchGroup[] = [
  { label: "바로 써 보기", hits: hitsOf(["/today", "/tools", "/reader", "/market", "/market/calendar"]) },
  { label: "배우고 연습하기", hits: hitsOf(["/courses", "/glossary", "/academy/cert-lab", "/lab", "/community"]) },
];
/** 찾은 것이 없을 때 이어 갈 곳 */
const NOTHING: SearchGroup[] = [{ label: "이렇게 찾아볼 수도 있어요", hits: hitsOf(["/glossary", "/tools", "/reader", "/feedback"]) }];

/** 어느 화면에서나 용어, 개념, 상품, 화면을 찾는 창. 빗금(/)으로 연다. */
export default function SearchBox() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; groups: SearchGroup[]; partial: boolean } | null>(null);
  const wanted = query.trim();
  const { data } = useCapabilities();
  // 실제 상품 자료가 없으면 ETF 화면은 검색에 나오지 않으므로 ETF를 찾으라고 하지 않는다.
  const funds = linkShown("/funds", data);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest(TYPING)) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      dialog.current?.showModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => onOpenSearch(word => {
    setQuery(word);
    if (!dialog.current?.open) dialog.current?.showModal();
    input.current?.focus();
  }), []);

  useEffect(() => {
    if (!wanted) return;
    let current = true;
    const timer = window.setTimeout(() => {
      void searchSite(wanted, data).then(result => { if (current) setFound({ query: wanted, ...result }); });
    }, WAIT_MS);
    return () => { current = false; window.clearTimeout(timer); };
  }, [wanted, data]);

  /** 위아래 화살표로 입력칸과 결과 사이를 오간다. */
  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const stops = [input.current, ...(dialog.current?.querySelectorAll<HTMLElement>(".find-results a") ?? [])];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    const next = stops[at + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  const waiting = !!wanted && found?.query !== wanted;
  const nothing = !!wanted && !waiting && found?.groups.length === 0;
  const groups = nothing ? NOTHING : wanted ? found?.groups ?? [] : START;

  return (
    <>
      <button type="button" className="gnb-search" aria-haspopup="dialog" aria-keyshortcuts="/" onClick={() => dialog.current?.showModal()}>
        <Icon name="search" size={18} /><span>{funds ? "용어, 계산기, ETF 찾기" : "용어, 개념, 계산기 찾기"}</span><kbd aria-hidden="true">/</kbd>
      </button>

      <dialog
        ref={dialog}
        className="find"
        aria-label="통합 검색"
        onKeyDown={onKeyDown}
        onClose={() => { setQuery(""); setFound(null); }}
        onClick={event => { if (event.target === dialog.current || (event.target as Element).closest("a")) dialog.current?.close(); }}
      >
        <form
          className="find-in"
          role="search"
          onSubmit={event => {
            event.preventDefault();
            dialog.current?.querySelector<HTMLElement>(".find-results a")?.click();
          }}
        >
          <div className="find-bar">
            <Icon name="search" size={20} />
            <input
              ref={input}
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={funds ? "PER, 복리, 반도체 ETF" : "PER, 적금 이자, 환율"}
              aria-label={funds ? "용어, 개념, 계산기, ETF, 화면 이름" : "용어, 개념, 계산기, 화면 이름"}
              autoComplete="off"
              enterKeyHint="search"
            />
            <button type="button" className="gnb-icon" aria-label="검색 닫기" onClick={() => dialog.current?.close()}><Icon name="close" size={20} /></button>
          </div>
          <div className="find-results" aria-busy={waiting} data-search-pick={wanted && !nothing ? "" : undefined}>
            {nothing && <p className="find-none">'{wanted}'에 맞는 결과가 없어요. 더 짧은 낱말이나 다른 말로 찾아보세요.</p>}
            {groups.map(group => (
              <section key={group.label}>
                <h2>{group.label}</h2>
                <ul>
                  {group.hits.map(hit => <li key={hit.to}><Link to={hit.to}><strong>{hit.title}</strong><span>{hit.note}</span></Link></li>)}
                  {group.more && <li><Link className="find-more" to={group.more.to}>{group.more.label}</Link></li>}
                </ul>
              </section>
            ))}
            <p className="find-status" role="status">
              {waiting ? "찾는 중" : nothing ? <span className="sr-only">맞는 결과가 없어요</span>
                : wanted && found?.partial ? "일부 자료를 불러오지 못해 결과가 덜 나왔을 수 있어요." : ""}
            </p>
          </div>
        </form>
      </dialog>
    </>
  );
}
