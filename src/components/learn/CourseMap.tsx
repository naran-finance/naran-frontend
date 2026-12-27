import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import type { CourseDetail } from "../../api/courses";
import type { CourseConceptStep, CourseStage } from "../../api/types";
import { useWidth } from "../../hooks/useWidth";
import { buildMap, columnsFor, snake, type MapNode, type MapStage, type PathCell } from "../../lib/courseMap";
import { conceptPath } from "../../lib/learnLinks";
import Icon from "../Icon";
import Tag from "../ui/Tag";

/**
 * 과정 지도. 단계가 구역이고 개념이 길 위의 마디다. 통과한 마디와 거기까지의 길이 진도 색으로 채워지고,
 * 다음 차례 하나만 강조한다. 잠그지 않아서 어느 마디든 열 수 있다.
 * 넓은 화면에서는 왼쪽 큰길에서 단계마다 길이 갈라져 오른쪽으로 가고, 좁은 화면에서는 세로 한 줄 길이 된다.
 */
export default function CourseMap({ course }: { course: CourseDetail }) {
  const [box, width] = useWidth();
  const cols = columnsFor(width);
  const counted = course.progress !== null;
  // 비회원에게는 진도 없이 시작할 마디만 알려 준다.
  const nextSlug = course.progress ? course.progress.next?.slug ?? null : course.stages[0]?.concepts[0]?.slug ?? null;
  const stages = buildMap<CourseConceptStep, CourseStage>(course.stages, nextSlug, counted);
  const started = (course.progress?.passed ?? 0) > 0;

  return (
    <div ref={box} className={`cmap ${cols === 1 ? "is-line" : "is-grid"}`} style={{ "--cmap-cols": cols } as CSSProperties}>
      <ol className="cmap-stages">
        {stages.map((item, index) => (
          <Stage
            key={item.stage.id}
            item={item}
            order={index + 1}
            fed={index > 0 && stages[index - 1].done}
            cols={cols}
            courseId={course.id}
            counted={counted}
            started={started}
          />
        ))}
      </ol>
    </div>
  );
}

function Stage({ item, order, fed, cols, courseId, counted, started }: {
  item: MapStage<CourseStage, CourseConceptStep>;
  order: number;
  /** 앞 단계를 모두 통과해 큰길이 여기까지 채워졌는지 */
  fed: boolean;
  cols: number;
  courseId: string;
  counted: boolean;
  started: boolean;
}) {
  const { stage, nodes } = item;
  const cells = cols > 1 ? snake(nodes.length, cols) : null;
  const open = nodes[0]?.inFilled ?? false;
  const state = `${item.done ? " is-done" : ""}${item.now ? " is-now" : ""}${fed ? " is-fed" : ""}${open ? " is-open" : ""}`;
  return (
    <li className={`cmap-stage${state}`}>
      <section aria-labelledby={`stage-${stage.id}`}>
        <div className="cmap-head">
          <span className="cmap-mark" aria-hidden="true">{item.done ? <Icon name="check" size={20} /> : order}</span>
          <div>
            <h2 id={`stage-${stage.id}`}>{order}단계. {stage.title}</h2>
            <p>{stage.goal}</p>
          </div>
          {counted && <span className="cmap-count">{nodes.length}개 중 {item.passed}개 통과</span>}
        </div>
        <ol className="cmap-path">
          {nodes.map((node, at) => <Node key={node.step.slug} node={node} cell={cells?.[at]} courseId={courseId} counted={counted} started={started} />)}
        </ol>
      </section>
    </li>
  );
}

function Node({ node, cell, courseId, counted, started }: {
  node: MapNode<CourseConceptStep>;
  cell: PathCell | undefined;
  courseId: string;
  counted: boolean;
  started: boolean;
}) {
  const { step, state } = node;
  const road = `${node.inFilled ? " in-filled" : ""}${node.outFilled ? " out-filled" : ""}${cell ? ` enter-${cell.enter} exit-${cell.exit}` : ""}`;
  return (
    <li className={`cmap-node is-${state}${road}`} style={cell ? { gridRow: cell.row, gridColumn: cell.col } : undefined}>
      <span className="cmap-dot" aria-hidden="true">{state === "passed" ? <Icon name="check" size={20} /> : node.number}</span>
      <div className="cmap-text">
        <Link to={conceptPath(step.slug, { course: courseId })}>{step.title}</Link>
        <p>{step.summary}</p>
        <p className="cmap-meta">
          {state === "passed" && <Tag tone="good">통과</Tag>}
          {state === "next" && <Tag tone="warn">{started ? "다음 차례" : "여기서 시작"}</Tag>}
          {state === "todo" && counted && <span className="sr-only">아직 통과하지 않음</span>}
          <span>확인 문제 {step.quizCount}개</span>
          {state !== "passed" && step.bestScore !== null && <span>최고 {step.bestScore}점</span>}
        </p>
      </div>
    </li>
  );
}
