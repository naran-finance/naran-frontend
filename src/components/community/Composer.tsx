import { useState, type FormEvent } from "react";
import { useAction } from "../../hooks/useAction";
import { getDoranEmoticonMeta, type DoranEmoticonCode } from "../DoranEmoticon";
import StickerField from "./StickerField";
import type { Message } from "./community";

/** 짧은 글과 스티커를 함께 보내는 칸. 댓글은 여러 줄, 대화는 한 줄이라 Enter로 바로 보낸다. */
export default function Composer({ label, placeholder, maxLength, oneLine, initial, submitLabel, onSend, onCancel }: {
  label: string;
  placeholder: string;
  maxLength: number;
  oneLine?: boolean;
  /** 이미 올린 것을 고칠 때 처음 내용 */
  initial?: { body: string; stickerCode: string | null };
  submitLabel: string;
  onSend: (message: Message) => Promise<void>;
  onCancel?: () => void;
}) {
  const [body, setBody] = useState(initial?.body ?? "");
  const [sticker, setSticker] = useState<DoranEmoticonCode | null>(getDoranEmoticonMeta(initial?.stickerCode ?? "")?.code ?? null);
  const { busy, error, setError, run } = useAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!body.trim() && !sticker) {
      setError("내용을 적거나 스티커를 골라 주세요.");
      return;
    }
    void run(async () => {
      await onSend({ body: body.trim(), stickerCode: sticker });
      setBody("");
      setSticker(null);
    });
  }

  const field = { className: "field-input", value: body, maxLength, placeholder, "aria-label": label, autoFocus: initial !== undefined };
  return (
    <form className="cm-composer" onSubmit={submit}>
      {oneLine
        ? <input {...field} type="text" autoComplete="off" onChange={event => setBody(event.target.value)} />
        : <textarea {...field} rows={3} onChange={event => setBody(event.target.value)} />}
      <div className="cm-under">
        <StickerField value={sticker} onChange={setSticker} />
        <div className="cm-send">
          {onCancel && <button type="button" className="btn btn-secondary btn-small" disabled={busy} onClick={onCancel}>취소</button>}
          <button type="submit" className="btn btn-primary btn-small" disabled={busy}>{busy ? "보내는 중" : submitLabel}</button>
        </div>
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      <p className="cm-hint">종목 추천, 투자 권유, 리딩방 홍보, 개인정보는 올리지 말아 주세요.</p>
    </form>
  );
}
