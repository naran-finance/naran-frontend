import { useState } from "react";
import "../../styles/ask-ai.css";

/**
 * 이용자가 쓰는 AI에 붙여 넣을 질문을 복사해 준다(문장은 lib/aiPrompt.ts). 나란은 그 문장을 어디에도 보내지 않는다.
 * 무엇이 복사되는지 먼저 볼 수 있게 펼치는 칸을 함께 둔다.
 */
export default function AskAi({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");
  const [open, setOpen] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("blocked");
      setOpen(true);
    }
  }

  return (
    <aside className="ask-ai" aria-label="쓰시는 AI에게 물어보기">
      <div className="ask-ai-head">
        <p><strong>더 궁금하면 쓰시는 AI에게 물어보세요</strong><span>이 내용으로 만든 질문을 복사해 드려요. 나란이 대신 보내지는 않아요.</span></p>
        <button type="button" className="btn btn-secondary btn-small" onClick={() => void copy()}>질문 복사하기</button>
      </div>
      <p className="ask-ai-state" role="status">
        {state === "copied" && "복사했어요. 쓰시는 AI에 붙여 넣으세요. 답이 틀릴 수 있으니 이 화면의 설명과 견줘 보세요."}
        {state === "blocked" && "브라우저가 복사를 막았어요. 아래 글자를 직접 골라 복사해 주세요."}
      </p>
      <details className="fold" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
        <summary>복사할 질문 보기</summary>
        <pre tabIndex={0} aria-label="복사할 질문">{text}</pre>
      </details>
    </aside>
  );
}
