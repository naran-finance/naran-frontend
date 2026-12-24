import { Link } from "react-router-dom";
import { deckValue, ROUND } from "../../lib/cards/deck";
import Icon from "../Icon";
import { LEVELS, type Catalog } from "../glossary/terms";
import SectionHead from "../ui/SectionHead";
import Segmented from "../ui/Segmented";
import type { Front } from "./CardDeck";

/** 어떤 묶음을 넘길지 고르는 화면. 다시 볼 것과 저장한 것이 먼저 오고, 난이도와 분야는 누구나 고를 수 있다. */
export default function DeckPicker({ catalog, member, due, later, saved, front, onFront, deckUrl }: {
  catalog: Catalog;
  member: boolean;
  /** 오늘 다시 볼 말의 수. 아직 모르면 null */
  due: number | null;
  /** 헷갈렸지만 아직 다시 볼 날이 아닌 말의 수 */
  later: number | null;
  saved: number | null;
  front: Front;
  onFront: (front: Front) => void;
  deckUrl: (value: string) => string;
}) {
  const reviewNote = due ? `오늘 다시 볼 말이 ${due}개 있어요.`
    : later ? `오늘 볼 것은 없어요. 헷갈린 말 ${later}개가 다음 복습을 기다려요.`
    : due === null ? "헷갈렸거나 틀린 말을 다시 봐요."
    : "카드를 넘기다 헷갈려요를 고르면 다음 날 여기에 나와요.";
  const mine = [
    { to: "review", icon: "repeat" as const, title: "오늘의 복습", note: reviewNote, count: due || null },
    {
      to: "saved", icon: "book" as const, title: "저장한 용어",
      note: !member ? "로그인하면 저장해 둔 용어를 카드로 넘길 수 있어요." : saved === 0 ? "아직 저장한 용어가 없어요. 용어 사전이나 기사 읽기에서 저장해 보세요." : "최근에 저장한 것부터 나와요.",
      count: saved || null,
    },
    { to: "all", icon: "seed" as const, title: "전체에서 섞어서", note: `용어 사전에서 아무 말이나 ${ROUND}장을 뽑아요.`, count: catalog.terms.length },
  ];

  return (
    <div className="fc-pick">
      <div className="fc-front">
        <span aria-hidden="true">앞면에 보일 것</span>
        <Segmented<Front> label="카드 앞면에 보일 것" options={[{ value: "meaning", label: "뜻 먼저" }, { value: "term", label: "말 먼저" }]} value={front} onChange={onFront} />
      </div>

      <ul className="rows fc-decks">
        {mine.map(item => (
          <li key={item.to}>
            <Link to={deckUrl(item.to)}>
              <Icon name={item.icon} size={22} />
              <div><strong>{item.title}</strong><span>{item.note}</span></div>
              {item.count !== null && <b>{item.count}개</b>}
              <Icon name="next" size={18} />
            </Link>
          </li>
        ))}
      </ul>

      <section className="section" aria-labelledby="fc-level">
        <SectionHead id="fc-level" title="난이도로 고르기" />
        <ul className="fc-chips">
          {LEVELS.map(level => (
            <li key={level.value}>
              <Link to={deckUrl(deckValue({ kind: "level", level: level.value }))}>
                {level.label}<small>{catalog.terms.filter(term => term.level === level.value).length}개</small>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="fc-category">
        <SectionHead id="fc-category" title="분야로 고르기" />
        <ul className="fc-chips">
          {catalog.categories.filter(item => item.termCount > 0).map(item => (
            <li key={item.id}>
              <Link to={deckUrl(deckValue({ kind: "category", id: item.id }))}>{item.name}<small>{item.termCount}개</small></Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
