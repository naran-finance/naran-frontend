import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import type { ReplayDecisionRequest, ReplayOption } from "../../api/types";
import Segmented from "../ui/Segmented";
import { plain } from "./words";

const MIN_REASON = 10;
const LEVELS = ["1", "2", "3", "4", "5"].map(value => ({ value, label: value }));

/** 지금 보이는 자료만으로 비중과 근거를 정하는 칸. 확정하면 서버가 다음 구간을 연다. 예시 시나리오와 실제 장면이 함께 쓴다. */
export default function DecisionForm({ title, question, choice, hint, step, last, positions, tags: choices, onSend, onStale }: {
  title: string;
  question: string;
  /** 고르지 않았을 때 알려 줄 이름 */
  choice: string;
  /** 이유 칸에 옅게 적는 말 */
  hint: string;
  step: number;
  /** 이번이 마지막 판단인지 */
  last: boolean;
  positions: ReplayOption[];
  tags: ReplayOption[];
  onSend: (payload: ReplayDecisionRequest) => Promise<void>;
  /** 다른 창에서 먼저 확정했을 때 지금 상태를 다시 읽는다. */
  onStale: () => Promise<void>;
}) {
  const [position, setPosition] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [rationale, setRationale] = useState("");
  const [confidence, setConfidence] = useState("3");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const written = rationale.trim().length;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const missing = [
      position === "" && choice,
      tags.length === 0 && "보고 정한 것",
      written < MIN_REASON && `이유 ${MIN_REASON}자 이상`,
    ].filter(Boolean);
    if (missing.length > 0) {
      setError(`아직 정하지 않은 것이 있어요: ${missing.join(", ")}`);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSend({ step, position, rationale: rationale.trim(), tags, confidence: Number(confidence) });
      setPosition("");
      setTags([]);
      setRationale("");
      setConfidence("3");
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409) {
        setError(await onStale().then(
          () => "다른 창에서 이미 확정한 판단이에요. 지금 차례로 바꿨고, 적던 내용은 그대로 있어요.",
          () => "다른 창에서 이미 확정한 판단이에요. 화면을 새로 고쳐 주세요.",
        ));
      } else {
        setError(reason instanceof ApiError ? reason.message : "판단을 저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel rp-form" onSubmit={submit} noValidate aria-labelledby="rp-form-title">
      <h2 id="rp-form-title">{title}</h2>
      <fieldset>
        <legend>{question}</legend>
        <div className="rp-choices">
          {positions.map(option => (
            <label key={option.value} className="rp-choice">
              <input type="radio" name="position" value={option.value} checked={position === option.value} onChange={() => setPosition(option.value)} />
              {plain(option.label)}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>무엇을 보고 정했나요? <span>여러 개를 골라도 돼요.</span></legend>
        <div className="rp-choices is-wrap">
          {choices.map(option => (
            <label key={option.value} className="rp-choice">
              <input
                type="checkbox"
                value={option.value}
                checked={tags.includes(option.value)}
                onChange={event => setTags(before => (event.target.checked ? [...before, option.value] : before.filter(tag => tag !== option.value)))}
              />
              {plain(option.label)}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="field-label" htmlFor="rp-reason">왜 그렇게 정했나요?</label>
        <textarea
          id="rp-reason"
          className="field-input"
          rows={4}
          maxLength={1000}
          value={rationale}
          onChange={event => setRationale(event.target.value)}
          placeholder={hint}
          aria-describedby="rp-reason-hint"
        />
        <p className="rp-hint" id="rp-reason-hint">{written < MIN_REASON ? `${MIN_REASON}자 이상 적어 주세요. 지금 ${written}자예요.` : `${written}자 적었어요.`}</p>
      </div>
      <fieldset>
        <legend>얼마나 확신하나요? <span>1은 거의 모름, 5는 매우 확신이에요.</span></legend>
        <Segmented label="확신 정도" options={LEVELS} value={confidence} onChange={setConfidence} disabled={saving} />
      </fieldset>
      <div className="rp-submit">
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? "확정하는 중" : last ? "확정하고 끝까지 보기" : "확정하고 이어서 보기"}
        </button>
        <p className="rp-hint">확정하면 고칠 수 없어요.</p>
      </div>
    </form>
  );
}
