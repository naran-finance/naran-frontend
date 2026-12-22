import { useId, useState } from "react";
import type { CertGradedItem } from "../../api/types";
import Segmented from "../ui/Segmented";
import Explanation from "./Explanation";

/** 채점한 문제를 해설과 함께 다시 본다. 틀린 문제가 있으면 그것부터 보여 준다. */
export default function ReviewList({ items }: { items: { number: number; item: CertGradedItem }[] }) {
  const wrong = items.filter(({ item }) => !item.correct);
  // 문제 풀기 결과와 모의고사 성적표가 한 화면에 함께 있을 수 있어 id를 그때그때 만든다.
  const title = useId();
  const [scope, setScope] = useState<"wrong" | "all">(wrong.length > 0 ? "wrong" : "all");
  const shown = scope === "wrong" ? wrong : items;
  return (
    <section className="section" aria-labelledby={title}>
      <div className="section-head">
        <h2 id={title}>문제별 해설</h2>
        <Segmented
          label="볼 문제"
          options={[{ value: "wrong", label: `틀린 문제 ${wrong.length}개` }, { value: "all", label: `전체 ${items.length}개` }]}
          value={scope}
          onChange={setScope}
        />
      </div>
      {shown.length === 0 ? <p className="empty">틀린 문제가 없어요.</p> : (
        <ol className="ct-list">
          {shown.map(({ number, item }) => (
            <li key={item.questionId}>
              <p className="ct-meta">
                <strong>{number}번</strong>
                <span>{item.topic}</span>
                <span className={item.correct ? "is-correct" : "is-wrong"}>{item.correct ? "맞음" : item.selectedChoiceId ? "틀림" : "안 풂"}</span>
              </p>
              <h3>{item.prompt}</h3>
              <dl className="ct-answers">
                {!item.correct && <div><dt>내 답</dt><dd>{item.selectedChoiceText ?? "고르지 않았어요"}</dd></div>}
                <div><dt>{item.correct ? "내 답, 정답" : "정답"}</dt><dd>{item.correctChoiceText}</dd></div>
              </dl>
              <Explanation item={item} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
