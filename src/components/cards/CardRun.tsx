import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { GlossaryTermSummary } from "../../api/types";
import { useAuth } from "../../context/AuthContext";
import { ROUND, type Answer, type Deck } from "../../lib/cards/deck";
import type { Catalog } from "../glossary/terms";
import EmptyState from "../ui/EmptyState";
import CardDeck, { type Front } from "./CardDeck";
import CardResult from "./CardResult";
import { useUnsure } from "./useUnsure";

const EMPTY: Partial<Record<Deck["kind"], { title: string; text: string }>> = {
  review: { title: "오늘 다시 볼 말이 없어요", text: "카드를 넘기다 헷갈려요를 고르면 다음 날부터 여기에 나와요." },
  saved: { title: "아직 책갈피한 용어가 없어요", text: "용어 사전이나 기사 읽기에서 책갈피에 담기를 누르면 카드로 넘길 수 있어요." },
  picked: { title: "골라 온 말이 없어요", text: "기사 읽기에서 모르는 말을 고르거나, 다른 묶음을 골라 주세요." },
};

/** 묶음 하나를 열 장씩 넘긴다. 차례는 시작할 때 한 번 정하고, 끝나면 결과를 보여 준다. */
export default function CardRun({ slugs, later, arrange, deck, catalog, front, home, onSaved }: {
  slugs: string[];
  /** 아직 복습할 날이 아닌 말. 오늘 볼 것이 없을 때 미리 볼 수 있다. */
  later: string[];
  arrange?: (slugs: string[]) => string[];
  deck: Deck;
  catalog: Catalog;
  front: Front;
  home: string;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const { state } = useLocation();
  const unsure = useUnsure(onSaved);
  const [queue, setQueue] = useState(() => (arrange ? arrange(slugs) : slugs));
  const [round, setRound] = useState(() => ({ no: 0, cards: queue.slice(0, ROUND), next: ROUND }));
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [done, setDone] = useState(false);

  function deal(cards: string[], next = round.next) {
    setRound(before => ({ no: before.no + 1, cards, next }));
    setAnswers([]);
    setDone(false);
  }

  function early() {
    setQueue(later);
    deal(later.slice(0, ROUND), ROUND);
  }

  if (round.cards.length === 0) {
    const empty = EMPTY[deck.kind] ?? { title: "이 묶음에는 아직 용어가 없어요", text: "다른 묶음을 골라 주세요." };
    return (
      <EmptyState
        title={empty.title}
        action={(
          <>
            {later.length > 0 && <button type="button" className="btn btn-primary" onClick={early}>헷갈린 말 {later.length}개 미리 보기</button>}
            <Link className={later.length > 0 ? "btn btn-secondary" : "btn btn-primary"} to={home}>묶음 고르기</Link>
          </>
        )}
      >
        {empty.text}
      </EmptyState>
    );
  }

  const terms = round.cards.map(slug => catalog.bySlug.get(slug)).filter((term): term is GlossaryTermSummary => term !== undefined);
  if (!done) {
    return (
      <CardDeck
        key={round.no}
        cards={terms}
        front={front}
        hint={round.no === 0}
        onAnswer={answer => { setAnswers(before => [...before, answer]); unsure.add(answer); }}
        onUndo={() => { setAnswers(before => before.slice(0, -1)); unsure.undo(); }}
        onFinish={() => { setDone(true); unsure.flush(); }}
      />
    );
  }

  const rest = queue.slice(round.next, round.next + ROUND);
  return (
    <CardResult
      answers={answers}
      terms={terms}
      catalog={catalog}
      member={!!user}
      save={unsure.state}
      onRetrySave={unsure.flush}
      left={rest.length}
      onAgain={() => deal(answers.filter(answer => !answer.known).map(answer => answer.slug))}
      onNext={() => deal(rest, round.next + ROUND)}
      onRestart={() => { const again = arrange ? arrange(slugs) : queue; setQueue(again); deal(again.slice(0, ROUND), ROUND); }}
      home={home}
      from={deck.kind === "picked" && (state as { from?: unknown } | null)?.from === "/reader" ? "/reader" : null}
    />
  );
}
