import { useRef, type ClipboardEvent } from "react";
import { READER_SAMPLES, SAMPLE_NOTICE } from "../../content/readerSamples";
import { MAX_CHARS, pastedText } from "../../lib/reader/clean";
import Notice from "../ui/Notice";

const count = (value: number) => value.toLocaleString("ko-KR");

/** 읽을 글을 붙여 넣는 칸과 처음 온 사람을 위한 예시 글. */
export default function ReaderInput({ draft, onDraft, onRead }: {
  draft: string;
  onDraft: (text: string) => void;
  /** sampleId는 예시 글을 골랐을 때만 있다. */
  onRead: (raw: string, sampleId: string | null) => void;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const filled = draft.trim() !== "";

  // 글자 꼴 없이 HTML만 든 붙여넣기는 글자만 꺼내 넣는다. 보통은 브라우저가 글자 꼴을 함께 줘서 그대로 둔다.
  function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const plain = event.clipboardData.getData("text/plain");
    const html = event.clipboardData.getData("text/html");
    if (plain.trim() || !html.trim()) return;
    event.preventDefault();
    const { selectionStart, selectionEnd } = event.currentTarget;
    onDraft(draft.slice(0, selectionStart) + pastedText("", html) + draft.slice(selectionEnd));
  }

  return (
    <div className="rd-write">
      <form className="rd-form" onSubmit={event => { event.preventDefault(); if (filled) onRead(draft, null); }}>
        <label>
          <span className="field-label">읽을 글</span>
          <textarea
            ref={area}
            className="field-input"
            rows={10}
            value={draft}
            onChange={event => onDraft(event.target.value)}
            onPaste={paste}
            placeholder="경제 기사나 궁금한 문장을 여기에 붙여 넣어 주세요."
            aria-describedby="rd-count rd-private"
          />
        </label>
        <p id="rd-count" className="rd-count">
          {count(draft.length)}자{draft.length > MAX_CHARS && `. 글이 길어서 앞의 ${count(MAX_CHARS)}자만 읽어요.`}
        </p>
        <div className="btn-row">
          <button type="submit" className="btn btn-primary" disabled={!filled}>용어 찾기</button>
          {draft !== "" && <button type="button" className="btn btn-secondary" onClick={() => { onDraft(""); area.current?.focus(); }}>지우기</button>}
        </div>
        <div id="rd-private">
          <Notice>
            <strong>붙여 넣은 글은 서버로 보내지 않아요.</strong> 이 브라우저 안에서만 용어를 찾고 어디에도 저장하지 않아요. 탭을 닫거나 새로 고치면 글이 사라져요.
          </Notice>
        </div>
      </form>

      <section className="section" aria-labelledby="rd-samples">
        <div className="section-head">
          <h2 id="rd-samples">예시 글로 먼저 해 보기</h2>
          <p>{SAMPLE_NOTICE}</p>
        </div>
        <ul className="rd-samples">
          {READER_SAMPLES.map(sample => (
            <li key={sample.id}>
              <button type="button" onClick={() => onRead(sample.body, sample.id)}>
                <small>{sample.topic}</small>
                <strong>{sample.title}</strong>
                <span>{sample.lead}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
