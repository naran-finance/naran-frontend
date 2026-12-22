import { useRef, useState } from "react";

/** 되돌릴 수 없는 일의 단추. 누르면 무엇이 사라지는지 알리고 그 자리에서 한 번 더 묻는다. */
export default function ConfirmButton({ label, question, confirm, disabled, onConfirm }: {
  label: string;
  question: string;
  confirm: string;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    setAsking(false);
    button.current?.focus();
  };
  return (
    <>
      <button ref={button} type="button" className="btn btn-secondary btn-small" aria-expanded={asking} disabled={disabled} onClick={() => setAsking(value => !value)}>{label}</button>
      {asking && (
        <div className="ad-confirm">
          <p role="alert">{question}</p>
          <button type="button" className="btn btn-danger btn-small" disabled={disabled} onClick={() => { close(); onConfirm(); }}>{confirm}</button>
          <button type="button" className="btn btn-secondary btn-small" onClick={close}>그만두기</button>
        </div>
      )}
    </>
  );
}
