import { useId, useState } from "react";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import Explanation from "./Explanation";
import { countOutcomes, firstScope, groupBySubject, inScope, outcomeOf, type NumberedItem, type ReviewScope, type SubjectGroup } from "./gradedItems";

/** 한 번에 펼쳐 보이는 문제 수. 해설까지 붙어 한 문제가 길다. */
const PAGE = 10;

const OUTCOME = {
  CORRECT: { text: "맞음", tone: "is-correct" },
  WRONG: { text: "틀림", tone: "is-wrong" },
  UNANSWERED: { text: "답하지 않음", tone: "is-skipped" },
};

const NONE: Record<ReviewScope, string> = {
  wrong: "틀린 문제가 없어요.",
  unanswered: "답하지 않은 문제가 없어요.",
  all: "채점한 문제가 없어요.",
};

/**
 * 채점한 문제를 해설과 함께 다시 본다. 틀린 문제, 답하지 않은 문제, 전체 가운데 골라 보고 한 번에 열 문제씩 펼친다.
 * 모의고사처럼 문제가 많으면(bySubject) 과목마다 접어 두고 고른 과목만 펼친다.
 */
export default function ReviewList({ items, bySubject = false }: { items: NumberedItem[]; bySubject?: boolean }) {
  // 문제 풀기 결과와 모의고사 성적표가 한 화면에 함께 있을 수 있어 id를 그때그때 만든다.
  const title = useId();
  const counts = countOutcomes(items);
  const [scope, setScope] = useState<ReviewScope>(() => firstScope(counts));
  const shown = items.filter(({ item }) => inScope(scope, item));
  const options: { value: ReviewScope; label: string }[] = [
    { value: "wrong", label: `틀림 ${counts.wrong}` },
    ...(counts.unanswered > 0 ? [{ value: "unanswered" as const, label: `답하지 않음 ${counts.unanswered}` }] : []),
    { value: "all", label: `전체 ${items.length}` },
  ];
  return (
    <section className="section ct-review" aria-labelledby={title}>
      <div className="section-head">
        <h2 id={title}>문제별 해설</h2>
        <Segmented label="볼 문제" options={options} value={scope} onChange={setScope} />
      </div>
      {shown.length === 0 ? <p className="empty">{NONE[scope]}</p>
        : bySubject ? groupBySubject(shown).map(group => <SubjectFold key={`${scope}:${group.code}`} group={group} />)
        : <Questions key={scope} items={shown} />}
    </section>
  );
}

/** 한 과목의 문제. 닫혀 있는 동안에는 문제를 그리지 않는다. */
function SubjectFold({ group }: { group: SubjectGroup }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="fold ct-fold" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary><span>{group.name}</span><span>{group.items.length}문제</span></summary>
      {open && <Questions items={group.items} />}
    </details>
  );
}

/** 문제를 열 개씩 펼친다. 나머지는 더 보기를 눌러야 나온다. */
function Questions({ items }: { items: NumberedItem[] }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <>
      <ol className="ct-list">
        {items.slice(0, shown).map(({ number, item }) => {
          const outcome = OUTCOME[outcomeOf(item)];
          return (
            <li key={item.questionId}>
              <p className="ct-meta">
                <strong>{number}번</strong>
                <span>{item.topic}</span>
                <span className={outcome.tone}>{outcome.text}</span>
                {item.reviewed && <Tag tone="good">검수 완료</Tag>}
              </p>
              <h3>{item.prompt}</h3>
              <dl className="ct-answers">
                {!item.correct && <div><dt>내 답</dt><dd>{item.selectedChoiceText ?? "고르지 않았어요"}</dd></div>}
                <div><dt>{item.correct ? "내 답, 정답" : "정답"}</dt><dd>{item.correctChoiceText}</dd></div>
              </dl>
              <Explanation item={item} />
            </li>
          );
        })}
      </ol>
      {items.length > shown && (
        <button type="button" className="btn btn-secondary ct-more" onClick={() => setShown(count => count + PAGE)}>더 보기 ({items.length - shown}문제 남음)</button>
      )}
    </>
  );
}
