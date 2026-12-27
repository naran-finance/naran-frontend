import { useState, type FormEvent, type ReactNode } from "react";
import type { ReplayOption } from "../../api/types";
import { useAction } from "../../hooks/useAction";

/** 판단의 근거가 어땠는지 스스로 고르고 메모를 남기는 칸. 예시 시나리오와 실제 장면이 함께 쓴다. */
export default function ReflectionForm({ step, question, options, reflection, reflectionNote, verdict, onSave, children }: {
  step: number;
  question: string;
  options: ReplayOption[];
  /** 저장해 둔 평가와 메모 */
  reflection: string | null;
  reflectionNote: string | null;
  /** 저장한 평가에 붙이는 한마디. 다른 것을 고르는 동안에는 감춘다. */
  verdict?: string;
  onSave: (reflection: string, note: string) => Promise<void>;
  children?: ReactNode;
}) {
  const [picked, setPicked] = useState(reflection ?? "");
  const [note, setNote] = useState(reflectionNote ?? "");
  const [saved, setSaved] = useState(false);
  const { busy, error, setError, run } = useAction();
  const noteId = `rp-note-${step}`;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!picked) {
      setError("근거가 어땠는지 하나 골라 주세요.");
      return;
    }
    setSaved(await run(() => onSave(picked, note)));
  }

  return (
    <form onSubmit={save}>
      <fieldset disabled={busy}>
        <legend>{question}</legend>
        <div className="rp-choices">
          {options.map(option => (
            <label key={option.value} className="rp-choice">
              <input type="radio" name={`rp-reflection-${step}`} value={option.value} checked={picked === option.value} onChange={() => { setPicked(option.value); setSaved(false); }} />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="field-label" htmlFor={noteId}>메모(선택)</label>
        <textarea id={noteId} className="field-input" rows={2} maxLength={500} value={note} onChange={event => { setNote(event.target.value); setSaved(false); }} />
      </div>
      <div className="rp-save">
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn-secondary btn-small" type="submit" disabled={busy}>{busy ? "저장하는 중" : reflection ? "다시 저장" : "저장"}</button>
        <span role="status">{saved && "저장했어요."}</span>
      </div>
      {verdict && reflection && reflection === picked && <p className="rp-verdict">{verdict}</p>}
      {children}
    </form>
  );
}
