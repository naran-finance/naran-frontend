/**
 * 과정 지도의 계산: 마디의 상태, 이어진 길에서 채울 구간, 넓은 화면에서 길이 꺾이는 자리.
 * 통과 여부는 서버가 준 값만 쓴다. 여기서는 어디를 어떻게 그릴지만 정한다.
 */
export type NodeState = "passed" | "next" | "todo";

interface StepLike {
  slug: string;
  status: string | null;
}

interface StageLike<S extends StepLike> {
  concepts: S[];
}

export interface MapNode<S> {
  step: S;
  /** 과정 전체에서 몇 번째인지(1부터) */
  number: number;
  state: NodeState;
  /** 앞 마디에서 이 마디로 오는 길을 채울지 */
  inFilled: boolean;
  /** 이 마디에서 다음 마디로 가는 길을 채울지 */
  outFilled: boolean;
}

export interface MapStage<T, S> {
  stage: T;
  nodes: MapNode<S>[];
  passed: number;
  /** 단계의 개념을 모두 통과했는지 */
  done: boolean;
  /** 다음 차례 개념이 든 단계인지 */
  now: boolean;
}

/**
 * 단계와 개념에 지도의 상태를 붙인다.
 * 길은 통과한 마디에서 다음 마디(통과했거나 다음 차례)까지만 채운다. 건너뛰어 통과한 마디는 채우되 길은 잇지 않는다.
 *
 * @param nextSlug 다음 차례로 강조할 개념. 없으면 null.
 * @param counted  진도를 세는지. 비회원은 false라서 아무것도 채우지 않는다.
 */
export function buildMap<S extends StepLike, T extends StageLike<S>>(stages: T[], nextSlug: string | null, counted: boolean): MapStage<T, S>[] {
  const flat = stages.flatMap(stage => stage.concepts);
  const nextIndex = nextSlug === null ? -1 : flat.findIndex(step => step.slug === nextSlug);
  const passed = (index: number) => counted && flat[index]?.status === "PASSED";
  const reached = (index: number) => counted && (passed(index) || index === nextIndex);
  const linked = (from: number) => from >= 0 && from + 1 < flat.length && passed(from) && reached(from + 1);

  let offset = 0;
  return stages.map(stage => {
    const start = offset;
    offset += stage.concepts.length;
    const nodes = stage.concepts.map((step, at): MapNode<S> => {
      const index = start + at;
      return {
        step,
        number: index + 1,
        state: passed(index) ? "passed" : index === nextIndex ? "next" : "todo",
        inFilled: index === 0 ? reached(0) : linked(index - 1),
        outFilled: linked(index),
      };
    });
    const passedCount = nodes.filter(node => node.state === "passed").length;
    return {
      stage,
      nodes,
      passed: passedCount,
      done: nodes.length > 0 && passedCount === nodes.length,
      now: nodes.some(node => node.state === "next"),
    };
  });
}

export interface PathCell {
  /** 줄과 칸. 1부터 센다. */
  row: number;
  col: number;
  /** 앞 마디에서 들어오는 쪽. turn은 앞 마디가 그린 굽은 길로 들어온다. */
  enter: "start" | "left" | "right" | "turn";
  /** 다음 마디로 나가는 쪽 */
  exit: "end" | "left" | "right" | "turn-right" | "turn-left";
}

/**
 * 한 단계의 마디를 여러 줄에 뱀처럼 놓는다. 첫 줄은 왼쪽에서 오른쪽, 다음 줄은 오른쪽에서 왼쪽으로 가고
 * 줄 끝에서 아래로 꺾인다. 읽는 차례(문서 순서)는 그대로 두고 놓는 자리만 정한다.
 */
export function snake(count: number, perRow: number): PathCell[] {
  const width = Math.max(1, Math.floor(perRow));
  return Array.from({ length: Math.max(0, count) }, (_, index): PathCell => {
    const row = Math.floor(index / width);
    const at = index % width;
    const forward = row % 2 === 0;
    const last = index === count - 1;
    return {
      row: row + 1,
      col: forward ? at + 1 : width - at,
      enter: index === 0 ? "start" : at === 0 ? "turn" : forward ? "left" : "right",
      exit: last ? "end" : at === width - 1 ? (forward ? "turn-right" : "turn-left") : forward ? "right" : "left",
    };
  });
}

/** 지도 폭에 맞는 한 줄의 마디 수. 1이면 세로 한 줄 길로 그린다. */
export function columnsFor(width: number): number {
  return width >= 940 ? 4 : width >= 660 ? 3 : 1;
}
