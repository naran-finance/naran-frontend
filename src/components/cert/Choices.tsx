import type { CertChoiceItem, CertQuestionFormat } from "../../api/types";

/** 보기 단추. 정답(correct)을 넘기면 내 답과 정답을 표시하고 더 고르지 못하게 막는다. */
export default function Choices({ format, choices, selected, correct, disabled, onChoose }: {
  format: CertQuestionFormat;
  choices: CertChoiceItem[];
  selected: string | null;
  correct?: string;
  disabled?: boolean;
  onChoose: (choiceId: string) => void;
}) {
  return (
    <ul className={format === "OX" ? "ct-choices is-ox" : "ct-choices"}>
      {choices.map((choice, position) => {
        const mine = choice.id === selected;
        const answer = choice.id === correct;
        const state = correct ? (answer ? " is-correct" : mine ? " is-wrong" : " is-muted") : mine ? " is-mine" : "";
        return (
          <li key={choice.id}>
            <button
              type="button"
              className={`ct-choice${state}`}
              aria-pressed={correct ? undefined : mine}
              disabled={disabled || !!correct}
              onClick={() => onChoose(choice.id)}
            >
              {format === "CHOICE" && <span className="ct-choice-num" aria-hidden="true">{position + 1}</span>}
              <span>{choice.text}</span>
              {correct && (answer || mine) && <span className="ct-choice-mark">{answer ? (mine ? "내 답, 정답" : "정답") : "내 답"}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
