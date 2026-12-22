import Icon from "./Icon";
import "../styles/diagnosis.css";

const STEPS = [
  { id: "start", label: "시작" },
  { id: "question", label: "질문" },
  { id: "result", label: "결과" },
  { id: "explore", label: "상품 종류" },
] as const;

/** 성향 진단에서 지금 어디인지와 다음이 무엇인지. 진단에 딸린 화면의 제목 바로 아래에 놓는다. */
export default function Stepper({ current }: { current: (typeof STEPS)[number]["id"] }) {
  return (
    <ol className="dg-steps" aria-label="진단 순서">
      {STEPS.map(({ id, label }, index) => (
        <li key={id} aria-current={id === current ? "step" : undefined}>
          {index > 0 && <Icon name="next" size={16} />}
          {label}
        </li>
      ))}
    </ol>
  );
}
