import { useState, type FormEvent } from "react";
import { certReviewApi, type ReviewDetail, type ReviewVerdict } from "../../api/certReview";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { DIFFICULTY_LABEL } from "../cert/certText";
import Choices from "../cert/Choices";
import References from "../cert/References";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import { STATUS_LABELS, STATUS_TONES } from "./certReview";
import Loaded from "./Loaded";
import { stampLabel } from "./text";

const VERDICTS: { value: ReviewVerdict; label: string }[] = [
  { value: "APPROVED", label: "맞아요" },
  { value: "NEEDS_FIX", label: "고쳐야 해요" },
];
const NOTE_MAX = 1000;

/** 문항 하나를 정답, 해설, 근거와 함께 보고 판정한다. */
export default function CertQuestion({ id, onJudged }: { id: string; onJudged: (text: string) => void }) {
  const detail = useLoad(id, () => certReviewApi.detail(id));
  return (
    <Loaded from={detail} what="문항을" variant="article">
      {item => (
        <article className="ad-cert">
          <header className="ad-head">
            <h2>{item.topic}</h2>
            <Tag tone={STATUS_TONES[item.status]}>{STATUS_LABELS[item.status]}</Tag>
            <p className="ad-note">
              <span>{item.id}</span><span>{item.unitName}</span><span>{DIFFICULTY_LABEL[item.difficulty]}</span>
              {item.calculation && <span>정답을 프로그램이 따로 계산해 맞춰 본 문항</span>}
            </p>
          </header>
          <h3>{item.prompt}</h3>
          <Choices format={item.format} choices={item.choices} selected={null} correct={item.correctChoiceId} onChoose={() => undefined} />
          <div className="ct-explanation">
            <p>{item.explanation}</p>
            <p><strong>기억할 점</strong> {item.keyTakeaway}</p>
          </div>
          <References items={item.references} open />
          {item.history.length > 0 && (
            <section className="ad-history">
              <h3>지금까지의 판정</h3>
              <ul>
                {item.history.map(record => (
                  <li key={record.createdAt}>
                    <strong>{record.verdict === "APPROVED" ? "맞아요" : "고쳐야 해요"}</strong>
                    <span>{record.reviewer}</span>
                    <span>{stampLabel(record.createdAt)}</span>
                    {!record.current && <span>내용이 바뀌기 전의 판정</span>}
                    {record.note && <span>{record.note}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Judge key={item.contentHash} item={item} onJudged={onJudged} onStale={detail.reload} />
        </article>
      )}
    </Loaded>
  );
}

function Judge({ item, onJudged, onStale }: { item: ReviewDetail; onJudged: (text: string) => void; onStale: () => void }) {
  const [verdict, setVerdict] = useState<ReviewVerdict>("APPROVED");
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  const fix = verdict === "NEEDS_FIX";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await certReviewApi.review(item.id, { contentHash: item.contentHash, verdict, note: note.trim() || null });
      onJudged(`${item.id} 문항을 "${fix ? "고쳐야 해요" : "맞아요"}"로 적었어요.`);
    });
  };
  return (
    <form className="ad-judge" onSubmit={submit} aria-busy={busy}>
      <Segmented label="판정" options={VERDICTS} value={verdict} onChange={setVerdict} />
      <label>
        <span className="field-label">{fix ? "무엇을 고쳐야 하나요?" : "남길 말(선택)"}</span>
        <textarea className="field-input" rows={fix ? 3 : 2} value={note} maxLength={NOTE_MAX} required={fix} placeholder={fix ? "틀린 곳과 맞는 내용, 그렇게 본 조문을 적어 주세요" : undefined} onChange={event => setNote(event.target.value)} />
      </label>
      {error && <p className="error-text" role="alert">{error} <button type="button" className="ad-link" onClick={onStale}>문항 다시 불러오기</button></p>}
      <button type="submit" className="btn btn-primary" disabled={busy || (fix && !note.trim())}>{busy ? "저장하는 중…" : "저장하고 다음 문항"}</button>
    </form>
  );
}
