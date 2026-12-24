import { Link, useLocation, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import CardRun from "../components/cards/CardRun";
import type { Front } from "../components/cards/CardDeck";
import DeckPicker from "../components/cards/DeckPicker";
import { levelName, loadCatalog, type Catalog } from "../components/glossary/terms";
import { useSavedTerms } from "../components/glossary/useSavedTerms";
import EmptyState from "../components/ui/EmptyState";
import PageHead from "../components/ui/PageHead";
import { useAuth } from "../context/AuthContext";
import { useLoad } from "../hooks/useLoad";
import { deckValue, parseDeck, pickedSlugs, reviewTerms, shuffled, type Deck } from "../lib/cards/deck";
import { dueUnsure, readUnsure } from "../lib/cards/unsure";
import { todayKst } from "../lib/day";
import "../styles/cards.css";
import "../styles/glossary.css";

const LEAD = "뜻을 보고 말을 떠올린 다음 카드를 뒤집어 확인해요. 헷갈린 말만 모아 다시 볼 수 있어요.";

const deckTitle = (deck: Deck, catalog: Catalog | null): string => {
  switch (deck.kind) {
    case "review": return "오늘의 복습";
    case "saved": return "저장한 용어";
    case "picked": return "골라 온 말";
    case "all": return "전체에서 섞어서";
    case "level": return `${levelName(deck.level)} 용어`;
    case "category": return catalog?.categories.find(item => item.id === deck.id)?.name ?? "분야별 용어";
  }
};

/**
 * 용어를 카드로 넘기며 외우는 화면. 어떤 묶음인지와 앞면은 주소에 남아 뒤로 가기와 공유가 된다.
 * 다른 화면(기사 읽기, 오늘의 용어)에서 골라 온 말은 주소에 적지 않고 이동할 때 함께 받는다.
 */
export default function CardsPage() {
  const { user, checkingSession } = useAuth();
  const [params, setParams] = useSearchParams();
  const { state, key } = useLocation();
  const catalog = useLoad("catalog", loadCatalog);
  const saved = useSavedTerms();
  const wrong = useLoad(user && !checkingSession ? user.id : null, api.getWrongAnswers);
  const picked = pickedSlugs(state);
  const deck = parseDeck(params.get("deck")) ?? (picked.length > 0 ? { kind: "picked" as const } : null);
  const front: Front = params.get("front") === "term" ? "term" : "meaning";

  const home = front === "term" ? "/glossary/cards?front=term" : "/glossary/cards";
  const deckUrl = (value: string) => `/glossary/cards?deck=${encodeURIComponent(value)}${front === "term" ? "&front=term" : ""}`;
  const review = () => {
    if (user) return wrong.data ? reviewTerms(wrong.data.items, todayKst()) : null;
    const list = readUnsure();
    const due = dueUnsure(list, todayKst());
    return { due, later: list.map(item => item.slug).filter(slug => !due.includes(slug)) };
  };

  const waiting = !catalog.data || checkingSession;
  const known = (slugs: string[]) => slugs.filter(slug => catalog.data?.bySlug.has(slug));

  function body() {
    if (catalog.failed && !catalog.data) return <LoadError message="용어 사전을 불러오지 못했어요." onRetry={catalog.reload} />;
    if (waiting || !catalog.data) return <PageSkeleton rows={4} variant="article" label="단어 카드를 준비하는 중이에요" />;
    const all = catalog.data;
    const marked = review();
    if (!deck) {
      return (
        <DeckPicker
          catalog={all}
          member={!!user}
          due={marked ? known(marked.due).length : null}
          later={marked ? known(marked.later).length : null}
          saved={user ? saved.terms?.length ?? null : null}
          front={front}
          onFront={next => setParams(next === "term" ? { front: next } : {}, { replace: true })}
          deckUrl={deckUrl}
        />
      );
    }

    let slugs: string[] = [];
    let later: string[] = [];
    if (deck.kind === "review") {
      if (!marked) return wrong.failed ? <LoadError message="복습할 용어를 불러오지 못했어요." onRetry={wrong.reload} /> : <PageSkeleton rows={4} variant="article" label="복습할 용어를 불러오는 중이에요" />;
      slugs = known(marked.due);
      later = known(marked.later);
    } else if (deck.kind === "saved") {
      if (!user) {
        return (
          <EmptyState title="저장한 용어는 로그인하면 볼 수 있어요" action={<><Link className="btn btn-primary" to="/login" state={{ from: deckUrl("saved") }}>로그인</Link><Link className="btn btn-secondary" to={home}>다른 묶음 고르기</Link></>}>
            분야별, 난이도별 카드는 로그인하지 않아도 넘길 수 있어요.
          </EmptyState>
        );
      }
      if (!saved.terms) return saved.failed ? <LoadError message="저장한 용어를 불러오지 못했어요." onRetry={saved.reload} /> : <PageSkeleton rows={4} variant="article" label="저장한 용어를 불러오는 중이에요" />;
      slugs = known(saved.terms.map(term => term.slug));
    } else if (deck.kind === "picked") {
      slugs = known(picked);
    } else {
      slugs = all.terms
        .filter(term => deck.kind === "all" || (deck.kind === "level" ? term.level === deck.level : term.categoryId === deck.id))
        .map(term => term.slug);
    }

    return (
      // 이동할 때마다(key) 묶음을 새로 만든다. 넘기는 사이 저장 목록이나 복습 일정이 바뀌어도 하던 묶음은 그대로다.
      <CardRun
        key={`${deckValue(deck)}/${user?.id ?? ""}/${key}`}
        slugs={slugs}
        later={later}
        arrange={deck.kind === "all" || deck.kind === "level" || deck.kind === "category" ? shuffled : undefined}
        deck={deck}
        catalog={all}
        front={front}
        home={home}
        onSaved={wrong.reload}
      />
    );
  }

  return (
    <main className={deck ? "page fc-page" : "page"}>
      <PageHead
        title={deck ? deckTitle(deck, catalog.data) : "단어 카드"}
        lead={deck ? undefined : LEAD}
        back={deck ? { to: home, label: "단어 카드" } : { to: "/glossary", label: "용어 사전" }}
      />
      {body()}
    </main>
  );
}
