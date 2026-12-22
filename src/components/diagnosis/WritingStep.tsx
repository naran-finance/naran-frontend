import type { RefObject } from "react";

const MAX_LENGTH = 1000;
const MIN_LENGTH = 8;

/** 투자에 대한 생각을 글로 덧붙이는 마지막 단계. 건너뛰어도 등급은 같다. 글은 서버에서 모델이 읽기만 하고 남기지 않는다. */
export default function WritingStep({ titleRef, questionCount, text, onText, busy, onBack, onSubmit }: {
  titleRef: RefObject<HTMLHeadingElement | null>;
  questionCount: number;
  text: string;
  onText: (text: string) => void;
  busy: boolean;
  onBack: () => void;
  onSubmit: (writing?: string) => void;
}) {
  const writing = text.trim();
  return (
    <>
      <h2 ref={titleRef} tabIndex={-1} aria-describedby="dg-step">투자에 대한 생각을 적어 볼까요?</h2>
      <p id="dg-writing-help">
        손실이 나면 어떨지, 돈이 언제 필요한지, 무엇이 걱정되는지 편하게 적어 주세요. 모델이 글을 읽고 설문 답과 다른 점이 있는지, 무엇부터 배우면 좋을지 알려 드려요.
        성향 등급은 앞의 질문 {questionCount}개로만 정해요.
      </p>
      <label className="field-label" htmlFor="dg-writing">내 생각(선택)</label>
      <textarea
        id="dg-writing"
        className="field-input"
        value={text}
        onChange={event => onText(event.target.value)}
        maxLength={MAX_LENGTH}
        rows={6}
        disabled={busy}
        aria-describedby="dg-writing-help dg-writing-privacy"
        placeholder="예: 작년에 펀드로 손해를 본 뒤로 겁이 많아졌어요. 3년 안에 집 계약금으로 쓸 돈이라 크게 잃고 싶지 않아요."
      />
      <div className="dg-hint">
        <p id="dg-writing-privacy">적은 글은 저장하지 않아요. 모델이 짐작한 성향, 관심사, 확신하는 정도만 이번 진단 기록에 남아요.</p>
        <span>{writing.length > 0 && writing.length < MIN_LENGTH ? `${MIN_LENGTH}자부터 함께 낼 수 있어요` : `${text.length} / ${MAX_LENGTH}`}</span>
      </div>
      {/* 적은 글이 없으면 건너뛰기가 다음 할 일이므로 그 단추를 주 단추로 둔다. */}
      <div className="dg-move">
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={onBack}>이전</button>
        <button type="button" className={`btn ${writing ? "btn-secondary" : "btn-primary"}`} disabled={busy} onClick={() => onSubmit()}>건너뛰고 제출</button>
        {writing && <button type="button" className="btn btn-primary" disabled={busy || writing.length < MIN_LENGTH} onClick={() => onSubmit(writing)}>함께 제출하기</button>}
      </div>
      <p className="dg-wait" role="status">{busy && "결과를 만들고 있어요. 길면 30초쯤 걸려요."}</p>
    </>
  );
}
