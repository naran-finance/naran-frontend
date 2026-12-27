import { useMemo, useState, type FormEvent } from "react";
import { feedbackApi } from "../../api/feedback";
import { useAction } from "../../hooks/useAction";
import type { Lexicon } from "../../lib/reader/lexicon";
import { MAX_WORD, MAX_WORDS, suggestionMessage, tidyWord, uniqueWords, unknownWords } from "../../lib/reader/unknown";
import Modal from "../ui/Modal";
import Notice from "../ui/Notice";

/**
 * 용어 사전에 없는 말을 알려 주는 곳. 글에 여러 번 나온 말을 후보로 보여 주고 직접 적을 수도 있다.
 * 보내는 것은 사용자가 고르고 확인한 낱말뿐이다. 붙여 넣은 글은 보내지 않는다(omf-docs/contracts/feedback.md).
 */
export default function SuggestWords({ paragraphs, lexicon }: { paragraphs: string[]; lexicon: Lexicon }) {
  const candidates = useMemo(() => unknownWords(paragraphs, lexicon).map(item => item.word), [paragraphs, lexicon]);
  const [added, setAdded] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [sent, setSent] = useState(0);
  const { busy, error, setError, run } = useAction();

  const shown = uniqueWords([...candidates, ...added]);
  const words = uniqueWords(picked);
  const full = words.length >= MAX_WORDS;
  const toggle = (word: string) => setPicked(before => (before.includes(word) ? before.filter(item => item !== word) : [...before, word]));

  function add(event: FormEvent) {
    event.preventDefault();
    const word = tidyWord(typed);
    if (!word) return;
    if (!shown.includes(word)) setAdded(before => [...before, word]);
    if (!picked.includes(word)) setPicked(before => [...before, word]);
    setTyped("");
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const count = words.length;
    const ok = await run(() => feedbackApi.send({ kind: "SUGGESTION", message: suggestionMessage(words), pagePath: "/reader" }));
    if (!ok) return;
    setConfirming(false);
    setPicked([]);
    setSent(count);
  }

  return (
    <section className="rd-block" aria-labelledby="rd-suggest-title">
      <h2 id="rd-suggest-title">용어 사전에 없는 말이 있었나요?</h2>
      <p>알려 주시면 사전에 넣을지 살펴볼게요. 고른 낱말만 보내고, 붙여 넣은 글은 보내지 않아요.</p>
      {shown.length > 0 && (
        <div className="rd-words" role="group" aria-label={candidates.length > 0 ? "이 글에 여러 번 나왔지만 사전에 없는 말" : "알려 줄 낱말"}>
          {shown.map(word => (
            <button key={word} type="button" aria-pressed={picked.includes(word)} disabled={full && !picked.includes(word)} onClick={() => toggle(word)}>{word}</button>
          ))}
        </div>
      )}
      <form className="rd-add" onSubmit={add}>
        <label className="sr-only" htmlFor="rd-word">알려 줄 낱말</label>
        <input id="rd-word" className="field-input" value={typed} onChange={event => setTyped(event.target.value)} maxLength={MAX_WORD} placeholder="낱말을 직접 적어도 돼요" autoComplete="off" />
        <button type="submit" className="btn btn-secondary btn-small" disabled={!tidyWord(typed) || full}>더하기</button>
      </form>
      <button type="button" className="btn btn-secondary" disabled={words.length === 0} onClick={() => { setError(null); setSent(0); setConfirming(true); }}>
        {words.length === 0 ? "알려 줄 낱말을 골라 주세요" : `낱말 ${words.length}개 알려 주기`}
      </button>
      {sent > 0 && <Notice tone="good">낱말 {sent}개를 잘 받았어요. 고마워요.</Notice>}

      {confirming && (
        <Modal labelledBy="rd-send-title" onClose={() => { if (!busy) setConfirming(false); }}>
          <form onSubmit={send}>
            <h2 id="rd-send-title">이 낱말을 보낼까요?</h2>
            <p>아래 낱말만 운영자에게 보내요. 붙여 넣은 글은 보내지 않아요.</p>
            <ul className="rd-send">{words.map(word => <li key={word}>{word}</li>)}</ul>
            {error && <p className="error-text" role="alert">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setConfirming(false)}>취소</button>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "보내는 중" : "보내기"}</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
