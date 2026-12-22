import { Link } from "react-router-dom";
import { ACADEMY_WORLDS } from "../../content/securitiesAcademy";
import { useMembership } from "../../context/MembershipContext";
import Icon from "../Icon";
import { countCorrect } from "./format";

/** 초급에서 고급까지 단계 목록. 고른 단계는 주소(?step=)에 있다. */
export default function StepList({ current }: { current: string }) {
  const { quizzes } = useMembership();
  return (
    <nav className="ac-steps" aria-label="단계">
      <ol>
        {ACADEMY_WORLDS.map((step, index) => {
          const total = step.quizzes.length;
          const correct = countCorrect(step.quizzes, quizzes);
          return (
            <li key={step.id}>
              <Link to={{ search: `?step=${step.id}` }} aria-current={step.id === current ? "true" : undefined}>
                <strong>{index + 1}단계. {step.title}</strong>
                <span>{step.level}, {correct === 0 ? `${total}문제` : correct < total ? `${total}문제 중 ${correct}문제 맞힘` : "모두 맞힘"}</span>
                {correct === total && <Icon name="check" size={18} />}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
