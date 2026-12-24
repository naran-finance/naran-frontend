import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { GlossaryTermSummary } from "../../api/types";
import { sampleOf, SAMPLE_NOTICE } from "../../content/readerSamples";
import { cleanArticle, MAX_CHARS, pastedText } from "../../lib/reader/clean";
import type { Lexicon } from "../../lib/reader/lexicon";
import { readArticle, type Found } from "../../lib/reader/match";
import type { ReaderText } from "../../lib/reader/session";
import { scrollBehavior } from "../../lib/motion";
import type { Catalog } from "../glossary/terms";
import { useSavedTerms } from "../glossary/useSavedTerms";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import FoundTerms from "./FoundTerms";
import ReaderQuiz from "./ReaderQuiz";
import SuggestWords from "./SuggestWords";
import TermPopover from "./TermPopover";
import { FONT_SIZES, useFontSize } from "./useFontSize";

/** 글에서 찾은 용어 하나와 사전의 뜻 */
export type FoundTerm = Found & { term: GlossaryTermSummary };

interface Spot {
  slug: string;
  top: number;
  left: number;
  width: number;
}

const POP_WIDTH = 380;

const cssNumber = (name: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

/** 누른 말과 열린 뜻이 함께 보이게 화면을 옮긴다. 말이 가려지지 않는 만큼만 움직인다. */
function reveal(word: HTMLElement, pop: HTMLElement) {
  const top = word.getBoundingClientRect().top;
  const bottom = pop.getBoundingClientRect().bottom;
  const head = cssNumber("--header-height") + 72;
  const room = window.innerHeight - cssNumber("--dock-height") - 16;
  const by = top < head ? top - head : bottom > room ? Math.min(bottom - room, top - head) : 0;
  if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: scrollBehavior() });
}

/** 붙여 넣은 글을 읽는 화면. 용어에 밑줄을 긋고, 누르면 그 자리에서 뜻을 연다. */
export default function ReaderView({ text, catalog, lexicon, onChange, onLeave }: {
  text: ReaderText;
  catalog: Catalog;
  lexicon: Lexicon;
  onChange: (next: ReaderText) => void;
  onLeave: () => void;
}) {
  const saved = useSavedTerms();
  const [size, setSize] = useFontSize();
  const [open, setOpen] = useState<Spot | null>(null);
  const article = useRef<HTMLElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  const source = useMemo(() => pastedText(text.raw, ""), [text.raw]);
  const tidied = useMemo(() => cleanArticle(source, true), [source]);
  const cleaned = useMemo(() => (text.tidy ? tidied : cleanArticle(source, false)), [source, text.tidy, tidied]);
  const reading = useMemo(() => readArticle(cleaned.paragraphs, lexicon), [cleaned, lexicon]);
  const found = useMemo<FoundTerm[]>(
    () => reading.found.flatMap(item => {
      const term = catalog.bySlug.get(item.slug);
      return term ? [{ ...item, term }] : [];
    }),
    [reading, catalog],
  );
  const sample = text.sampleId ? sampleOf(text.sampleId) : undefined;
  const wordOf = (slug: string) => article.current?.querySelector<HTMLElement>(`[data-term="${CSS.escape(slug)}"]`) ?? null;

  function spotOf(slug: string): Spot | null {
    const box = article.current;
    const word = wordOf(slug);
    if (!box || !word) return null;
    const outer = box.getBoundingClientRect();
    const at = word.getBoundingClientRect();
    const width = Math.min(POP_WIDTH, outer.width);
    return { slug, top: at.bottom - outer.top + 6, left: Math.max(0, Math.min(at.left - outer.left, outer.width - width)), width };
  }

  function show(slug: string) {
    setOpen(spotOf(slug));
    if (!text.opened.includes(slug)) onChange({ ...text, opened: [...text.opened, slug] });
  }

  function close(refocus: boolean) {
    if (refocus && open) wordOf(open.slug)?.focus();
    setOpen(null);
  }

  // 열린 뜻이 글 상자 아래로 넘치면 그만큼 자리를 비워, 아래에 있는 목록과 단추를 가리지 않게 한다.
  function makeRoom() {
    const box = article.current;
    if (!box) return;
    const over = pop.current ? pop.current.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom : 0;
    box.style.marginBottom = over > 0 ? `${Math.ceil(over) + 16}px` : "";
  }
  useLayoutEffect(makeRoom);

  // 글자 크기를 바꾸거나 창 너비가 달라지면 말의 자리가 달라진다.
  useLayoutEffect(() => {
    const place = () => setOpen(before => (before ? spotOf(before.slug) : null));
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [size]);

  const shown = open?.slug ?? null;
  useEffect(() => {
    if (!shown) return;
    const word = wordOf(shown);
    if (word && pop.current) {
      pop.current.focus({ preventScroll: true });
      reveal(word, pop.current);
    }
    // 쉬운 설명과 예시가 도착하면 뜻이 길어진다.
    const grown = pop.current && typeof ResizeObserver !== "undefined" ? new ResizeObserver(makeRoom) : null;
    if (pop.current) grown?.observe(pop.current);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      wordOf(shown)?.focus();
      setOpen(null);
    };
    const onPress = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest(".rd-pop, .rd-term, .rd-found-name")) return;
      setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      grown?.disconnect();
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [shown]);

  const opened = open ? found.find(item => item.slug === open.slug) : undefined;

  return (
    <div className="rd">
      <div className="toolbar rd-bar">
        <button type="button" className="btn btn-secondary btn-small" onClick={onLeave}>{sample ? "내 글 붙여 넣기" : "글 고치기"}</button>
        <div className="rd-size">
          <span aria-hidden="true">글자 크기</span>
          <Segmented label="글자 크기" options={FONT_SIZES} value={size} onChange={setSize} />
        </div>
      </div>

      {sample && <Notice>{SAMPLE_NOTICE}</Notice>}
      {!sample && <p className="rd-private">이 글은 서버로 보내지 않았고 저장하지도 않아요. 탭을 닫거나 새로 고치면 사라져요.</p>}
      {cleaned.cut > 0 && <Notice tone="warn">글이 길어서 앞의 {MAX_CHARS.toLocaleString("ko-KR")}자만 읽었어요. 나머지는 나눠서 붙여 넣어 주세요.</Notice>}
      {tidied.removed > 0 && (
        <Notice
          action={(
            <button type="button" className="btn btn-secondary btn-small" onClick={() => { setOpen(null); onChange({ ...text, tidy: !text.tidy }); }}>
              {text.tidy ? "빼지 않고 보기" : "다시 빼기"}
            </button>
          )}
        >
          {text.tidy ? `광고나 단추 글로 보이는 줄 ${tidied.removed}개를 뺐어요.` : `광고나 단추 글로 보이는 줄 ${tidied.removed}개도 함께 보여 드리고 있어요.`}
        </Notice>
      )}

      {cleaned.paragraphs.length === 0 ? (
        <div className="empty">
          <p>읽을 글이 남지 않았어요. 광고나 단추 글만 붙여 넣었는지 확인해 주세요.</p>
          <button type="button" className="btn btn-secondary" onClick={onLeave}>글 고치기</button>
        </div>
      ) : (
        <div className="rd-cols">
          <article ref={article} className="rd-article" data-size={size}>
            {sample && <h2>{sample.title}</h2>}
            {reading.paragraphs.map((row, index) => (
              <p key={index}>
                {row.map((piece, at) => (piece.slug && catalog.bySlug.has(piece.slug) ? (
                  <button
                    key={at}
                    type="button"
                    className={`rd-term${text.opened.includes(piece.slug) ? " is-opened" : ""}`}
                    data-term={piece.slug}
                    aria-haspopup="dialog"
                    aria-expanded={shown === piece.slug}
                    onClick={() => (shown === piece.slug ? close(false) : show(piece.slug!))}
                  >
                    {piece.text}
                  </button>
                ) : piece.text))}
              </p>
            ))}
            {open && opened && (
              <TermPopover
                ref={pop}
                key={open.slug}
                found={opened}
                saved={saved}
                style={{ top: open.top, left: open.left, width: open.width }}
                onClose={() => close(true)}
              />
            )}
          </article>

          <FoundTerms found={found} opened={text.opened} saved={saved} shown={shown} onShow={show} />
        </div>
      )}

      {found.length > 0 && <ReaderQuiz found={found} opened={text.opened} catalog={catalog} />}
      {cleaned.paragraphs.length > 0 && <SuggestWords paragraphs={cleaned.paragraphs} lexicon={lexicon} />}
    </div>
  );
}
