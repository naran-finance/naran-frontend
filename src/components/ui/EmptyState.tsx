import type { ReactNode } from "react";
import Mascot, { type MascotPose } from "../platform/Mascot";

/**
 * 보여 줄 것이 아직 없을 때. 도란 한 마리, 제목, 한두 줄 설명, 다음에 할 일 단추.
 * 숫자가 주인공인 화면에는 pose를 null로 줘서 도란 없이 쓴다.
 */
export default function EmptyState({ pose = "empty", title, children, action, level = 2, bare = false }: {
  pose?: MascotPose | null;
  title: string;
  children?: ReactNode;
  /** 단추나 링크. 여러 개면 조각으로 묶어 준다. */
  action?: ReactNode;
  level?: 1 | 2 | 3;
  /** 테두리와 바탕 없이. 이미 카드 안이거나 화면 전체를 차지할 때 쓴다. */
  bare?: boolean;
}) {
  const Heading = level === 1 ? "h1" : level === 3 ? "h3" : "h2";
  return (
    <div className={`empty-state${bare ? " is-bare" : ""}`}>
      {pose && <Mascot pose={pose} width={level === 1 ? 148 : 112} />}
      <Heading>{title}</Heading>
      {children && <p>{children}</p>}
      {action && <div className="btn-row">{action}</div>}
    </div>
  );
}
