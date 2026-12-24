import { useContext, useState } from "react";
import { splitKeys } from "../../../lib/certNotes";
import { CoverContext } from "./cover";

/** 외울 말이 든 글. 그냥 읽을 때는 진하게, 가리고 외울 때는 눌러야 보이는 칸으로 나온다. */
export default function KeyText({ text }: { text: string }) {
  const { on, shown, round } = useContext(CoverContext);
  return splitKeys(text).map((part, index) => !part.key ? part.text
    : on ? <Word key={`${round}:${index}`} text={part.text} open={shown} />
    : <strong key={index}>{part.text}</strong>);
}

function Word({ text, open }: { text: string; open: boolean }) {
  const [seen, setSeen] = useState(open);
  return (
    <button
      type="button"
      className={seen ? "cn-word is-open" : "cn-word"}
      aria-label={seen ? `${text}, 다시 가리기` : "가린 말 보기"}
      onClick={() => setSeen(!seen)}
    >
      <span>{text}</span>
    </button>
  );
}
