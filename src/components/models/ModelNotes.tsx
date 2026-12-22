import type { ModelCard } from "../../api/types";
import { pct } from "../../lib/format";
import { plain } from "../diagnosis/plain";
import { NOTES } from "./notes";
import ShareBars from "./ShareBars";

/** 모델이 무엇으로 배웠고, 얼마나 맞히고, 어디서 틀리는지. 숫자는 모두 서버의 모델 카드에서 온다. */
export default function ModelNotes({ id, card }: { id: keyof typeof NOTES; card: ModelCard }) {
  const note = NOTES[id];
  const measured = <T extends { key: string }>(scores: T[]) => scores.filter(score => score.key in card.metrics);
  return (
    <>
      <section className="section" aria-labelledby={`${id}-scores`}>
        <div className="section-head">
          <h2 id={`${id}-scores`}>얼마나 맞히나요</h2>
          <p>배울 때 보지 않은 글로 시험한 점수예요.</p>
        </div>
        <dl className="stats">
          {measured(note.scores).map(({ key, label, meaning }) => (
            <div key={key}><dt>{label}</dt><dd>{pct(card.metrics[key] * 100, 0)}</dd><dd>{meaning}</dd></div>
          ))}
        </dl>
        <div className="ml-rivals">
          {note.rivals.map(({ title, mine, others }) => (
            <div key={mine}>
              <h3>{title}</h3>
              <ShareBars
                label={`다른 방법과 비교한 ${title}`}
                items={[
                  { name: "이 모델", value: card.metrics[mine] ?? 0, main: true },
                  ...others.filter(other => other.key in card.baselines).map(other => ({ name: other.label, value: card.baselines[other.key] })),
                ]}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="section ml-notes" aria-labelledby={`${id}-how`}>
        <div className="section-head"><h2 id={`${id}-how`}>어떻게 배웠고 어디서 틀리나요</h2></div>
        <p>{note.learned}</p>
        <h3>자주 틀리는 때</h3>
        <ul>{note.mistakes.map(line => <li key={line}>{line}</li>)}</ul>
        <h3>쓰는 곳</h3>
        <p>{note.use}</p>
        <details className="fold">
          <summary>만든 방법과 나머지 점수</summary>
          <dl className="facts">
            {measured(note.moreScores).map(({ key, label, meaning }) => (
              <div key={key}><dt>{label}<small>{meaning}</small></dt><dd>{pct(card.metrics[key] * 100, 1)}</dd></div>
            ))}
            <div><dt>계산 방법</dt><dd>{plain(card.algorithm)}</dd></div>
            <div><dt>배운 자료</dt><dd>{plain(card.trainingData)}</dd></div>
            <div><dt>시험한 자료</dt><dd>{plain(card.evaluationData)}</dd></div>
          </dl>
          <p>알려진 한계</p>
          <ul>{card.limitations.map(line => <li key={line}>{plain(line)}</li>)}</ul>
        </details>
      </section>
    </>
  );
}
