import { useEffect, useRef } from "react";
import type { AdminQuizOption } from "../../api/types";
import { LEVELS } from "../glossary/terms";
import Icon from "../Icon";
import Segmented from "../ui/Segmented";
import ConfirmButton from "./ConfirmButton";
import { OPTION_MAX, OPTION_MIN, QUIZ_MAX, blankQuiz, type QuizForm } from "./conceptForm";
import Field from "./Field";

/** 개념에 딸린 확인 문제. 본문과 한 초안으로 저장된다. */
export default function QuizFields({ slug, quiz, onChange }: {
  slug: string;
  quiz: QuizForm[];
  onChange: (update: (before: QuizForm[]) => QuizForm[]) => void;
}) {
  // 뺀 문항의 이름을 새 문항이 물려받지 않도록, 화면을 연 뒤로 나온 이름을 모두 모아 둔다.
  const seen = useRef(new Set<string>());
  useEffect(() => { for (const item of quiz) seen.current.add(item.id); }, [quiz]);
  const add = useRef<HTMLButtonElement>(null);

  return (
    <section className="is-wide ad-quizzes" aria-labelledby="ad-quiz-title">
      <h3 id="ad-quiz-title">확인 문제 {quiz.length}개</h3>
      {quiz.length === 0 && <p className="ad-note">문항이 없으면 개념 학습에 확인 문제 탭이 나오지 않아요.</p>}
      {quiz.map((item, index) => (
        <Quiz
          key={item.key}
          item={item}
          number={index + 1}
          onEdit={part => onChange(before => before.map(other => (other.key === item.key ? { ...other, ...part } : other)))}
          onRemove={() => {
            onChange(before => before.filter(other => other.key !== item.key));
            // 누른 단추가 문항과 함께 사라지므로 초점을 남는 단추로 옮긴다.
            add.current?.focus({ preventScroll: true });
          }}
        />
      ))}
      <button ref={add} type="button" className="btn btn-secondary btn-small" disabled={quiz.length >= QUIZ_MAX} onClick={() => onChange(before => [...before, blankQuiz(slug, [...seen.current])])}>
        {quiz.length >= QUIZ_MAX ? `문항은 ${QUIZ_MAX}개까지 만들 수 있어요` : "문항 더하기"}
      </button>
    </section>
  );
}

function Quiz({ item, number, onEdit, onRemove }: {
  item: QuizForm;
  number: number;
  onEdit: (part: Partial<QuizForm>) => void;
  onRemove: () => void;
}) {
  const { options } = item;
  const editOption = (index: number, part: Partial<AdminQuizOption>) =>
    onEdit({ options: options.map((option, at) => (at === index ? { ...option, ...part } : option)) });

  return (
    <div className="ad-quiz" role="group" aria-labelledby={`${item.key}-title`}>
      <header>
        <h4 id={`${item.key}-title`}>문항 {number}</h4>
        {!item.isNew && <span className="ad-note">{item.id}</span>}
        <ConfirmButton label="문항 빼기" question="빼면 이 문항에 적은 내용이 사라져요." confirm="빼기" onConfirm={onRemove} />
      </header>
      {item.isNew && (
        <Field label="문항 이름" help="회원의 복습 기록과 이어지는 이름이라 저장한 뒤에는 바꿀 수 없어요. 영어 소문자, 숫자, 붙임표(-)로 적어요.">
          <input
            className="field-input"
            value={item.id}
            maxLength={120}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="영어 소문자, 숫자, 붙임표(-)"
            onChange={event => onEdit({ id: event.target.value.trim().toLowerCase() })}
            required
          />
        </Field>
      )}
      <Field label="질문">
        <textarea className="field-input is-short" value={item.prompt} maxLength={500} onChange={event => onEdit({ prompt: event.target.value })} autoFocus={item.isNew} required />
      </Field>
      <Field label="난이도" group>
        <Segmented label="난이도" options={LEVELS} value={item.difficulty} onChange={difficulty => onEdit({ difficulty })} />
      </Field>
      <Field label="선택지와 풀이" group>
        {options.map((option, index) => (
          <div key={index} className="ad-option">
            <label>
              <input
                type="radio"
                name={`${item.key}-correct`}
                aria-label={`${index + 1}번 선택지가 정답`}
                checked={option.correct}
                onChange={() => onEdit({ options: options.map((other, at) => ({ ...other, correct: at === index })) })}
              />
              정답
            </label>
            <input className="field-input" aria-label={`${index + 1}번 선택지`} placeholder={`${index + 1}번 선택지`} value={option.label} maxLength={300} onChange={event => editOption(index, { label: event.target.value })} required />
            <button
              type="button"
              aria-label={`${index + 1}번 선택지 빼기`}
              disabled={option.correct || options.length <= OPTION_MIN}
              onClick={() => onEdit({ options: options.filter((_, at) => at !== index) })}
            >
              <Icon name="close" size={18} />
            </button>
            <textarea className="field-input is-short" aria-label={`${index + 1}번 선택지 풀이`} placeholder={option.correct ? "왜 맞는지" : "왜 틀렸는지"} value={option.rationale} maxLength={1000} onChange={event => editOption(index, { rationale: event.target.value })} required />
          </div>
        ))}
        <p className="ad-note">선택지는 {OPTION_MIN}개부터 {OPTION_MAX}개까지예요. 정답인 선택지는 다른 것을 정답으로 고른 뒤에 뺄 수 있어요.</p>
        <button type="button" className="btn btn-secondary btn-small" disabled={options.length >= OPTION_MAX} onClick={() => onEdit({ options: [...options, { label: "", correct: false, rationale: "" }] })}>선택지 더하기</button>
      </Field>
      <Field label="풀고 나서 기억할 점" help="맞혀도 틀려도 함께 나와요.">
        <textarea className="field-input is-short" value={item.takeaway} maxLength={1000} onChange={event => onEdit({ takeaway: event.target.value })} required />
      </Field>
    </div>
  );
}
