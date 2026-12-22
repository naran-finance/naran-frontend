import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ACADEMY_WORLDS } from "../../content/securitiesAcademy";
import { useMembership } from "../../context/MembershipContext";
import Icon from "../Icon";
import Score from "./Score";
import Step from "./Step";
import StepList from "./StepList";
import { countCorrect } from "./format";

const QUIZZES = ACADEMY_WORLDS.flatMap(step => step.quizzes);

/**
 * 왼쪽에서 단계를 고르고 오른쪽에서 푼다. 고른 단계는 주소(?step=)에 남고, 없으면 아직 다 맞히지 못한 첫 단계를 연다.
 * 좁은 화면에서는 목록과 문제를 따로 보여 준다.
 */
export default function StepQuiz() {
  const [params] = useSearchParams();
  const { quizzes } = useMembership();
  // 푸는 도중에 다음 단계로 넘어가 버리지 않게 처음 열 때 한 번만 정한다.
  const [first] = useState(() => ACADEMY_WORLDS.find(step => countCorrect(step.quizzes, quizzes) < step.quizzes.length) ?? ACADEMY_WORLDS[0]);
  const picked = ACADEMY_WORLDS.find(step => step.id === params.get("step"));
  const step = picked ?? first;
  const at = ACADEMY_WORLDS.indexOf(step);
  const [round, setRound] = useState(0);

  const area = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const place = `${step.id} ${picked ? "읽기" : "목록"}`;
  const shown = useRef(place);
  // 단계를 바꾸면 새 단계의 제목부터 보여 준다. 이미 보이면 화면을 움직이지 않는다.
  useEffect(() => {
    if (shown.current === place || !area.current) return;
    shown.current = place;
    body.current?.focus({ preventScroll: true });
    const { top } = area.current.getBoundingClientRect();
    if (top < 60 || top > window.innerHeight / 2) area.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [place]);

  return (
    <>
      <Score correct={countCorrect(QUIZZES, quizzes)} total={QUIZZES.length} onReset={() => setRound(value => value + 1)} />
      <div ref={area} className={picked ? "ac-learn is-reading" : "ac-learn"}>
        <StepList current={step.id} />
        <div ref={body} className="ac-step" tabIndex={-1}>
          <Link className="page-back ac-back" to={{ search: "" }}><Icon name="prev" size={18} />단계 목록</Link>
          <Step key={`${step.id} ${round}`} step={step} number={at + 1} next={ACADEMY_WORLDS[at + 1]} />
        </div>
      </div>
    </>
  );
}
