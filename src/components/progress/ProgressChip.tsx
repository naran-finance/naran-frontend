import { Link } from "react-router-dom";
import { useProgress } from "../../context/progressValue";
import Acorn from "./Acorn";
import LevelRing from "./LevelRing";
import "../../styles/progress.css";

const number = (value: number) => value.toLocaleString("ko-KR");

/**
 * 머리글의 계정 단추 옆에 두는 레벨과 도토리 수. 누르면 내 학습으로 간다. 좁은 화면에서는 숨기고 계정 메뉴 안에 같은 내용을 둔다.
 * 보이는 것은 숫자 둘뿐이라 이름은 숨긴 글로 따로 적고, 그림과 숫자는 화면 낭독기가 한 번 더 읽지 않게 가린다.
 */
export default function ProgressChip() {
  const { summary } = useProgress();
  if (!summary) return null;
  const { level, points } = summary;
  return (
    <Link className="gnb-progress" to="/me" title={`레벨 ${level.number} ${level.title}`}>
      <span className="sr-only">레벨 {level.number} {level.title}, 도토리 {number(points)}개. 내 학습 보기</span>
      <span className="gnb-progress-look" aria-hidden="true">
        <LevelRing summary={summary} size={30} />
        <span className="gnb-progress-points"><Acorn size={16} />{number(points)}</span>
      </span>
    </Link>
  );
}

/** 계정 메뉴 안의 한 줄. 좁은 화면에서만 보인다. */
export function ProgressMenuLine({ onNavigate }: { onNavigate: () => void }) {
  const { summary } = useProgress();
  if (!summary) return null;
  const { level, points } = summary;
  return (
    <Link className="gnb-menu-progress" to="/me" onClick={onNavigate}>
      <span>레벨 {level.number} {level.title}</span>
      <span className="gnb-progress-points"><Acorn size={16} /><span className="sr-only">도토리</span>{number(points)}</span>
    </Link>
  );
}
