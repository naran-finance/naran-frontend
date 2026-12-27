import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMap, columnsFor, snake } from "./courseMap.ts";

const step = (slug: string, status: string | null = null) => ({ slug, status });
const course = (...stages: ReturnType<typeof step>[][]) => stages.map(concepts => ({ concepts }));

test("통과한 마디에서 다음 차례까지 길을 채운다", () => {
  const map = buildMap(course(
    [step("a", "PASSED"), step("b", "PASSED"), step("c", "IN_PROGRESS")],
    [step("d", "NOT_STARTED")],
  ), "c", true);
  const nodes = map.flatMap(stage => stage.nodes);
  assert.deepEqual(nodes.map(node => node.state), ["passed", "passed", "next", "todo"]);
  assert.deepEqual(nodes.map(node => node.number), [1, 2, 3, 4]);
  assert.deepEqual(nodes.map(node => node.inFilled), [true, true, true, false]);
  assert.deepEqual(nodes.map(node => node.outFilled), [true, true, false, false]);
  assert.deepEqual(map.map(stage => [stage.passed, stage.done, stage.now]), [[2, false, true], [0, false, false]]);
});

test("나가는 길과 다음 마디로 들어오는 길은 늘 같이 채워진다", () => {
  const nodes = buildMap(course(
    [step("a", "PASSED"), step("b", "NOT_STARTED")],
    [step("c", "PASSED"), step("d", "PASSED"), step("e", "NOT_STARTED")],
  ), "b", true).flatMap(stage => stage.nodes);
  for (let index = 0; index + 1 < nodes.length; index++) assert.equal(nodes[index].outFilled, nodes[index + 1].inFilled);
  // 건너뛰어 통과한 c는 채우지만 b에서 오는 길은 잇지 않는다. d에서 e로 가는 길도 e가 다음 차례가 아니라 비운다.
  assert.deepEqual(nodes.map(node => node.inFilled), [true, true, false, true, false]);
  assert.equal(nodes[4].outFilled, false);
});

test("아무것도 통과하지 않은 회원은 첫 마디까지만 채운다", () => {
  const nodes = buildMap(course([step("a", "NOT_STARTED"), step("b", "NOT_STARTED")]), "a", true).flatMap(stage => stage.nodes);
  assert.deepEqual(nodes.map(node => node.state), ["next", "todo"]);
  assert.deepEqual(nodes.map(node => node.inFilled), [true, false]);
});

test("비회원은 시작할 마디만 표시하고 길은 채우지 않는다", () => {
  const map = buildMap(course([step("a"), step("b")], [step("c")]), "a", false);
  const nodes = map.flatMap(stage => stage.nodes);
  assert.deepEqual(nodes.map(node => node.state), ["next", "todo", "todo"]);
  assert.ok(nodes.every(node => !node.inFilled && !node.outFilled));
  assert.deepEqual(map.map(stage => stage.done), [false, false]);
});

test("모두 통과하면 단계가 끝난 것으로 본다", () => {
  const map = buildMap(course([step("a", "PASSED"), step("b", "PASSED")], [step("c", "PASSED")]), null, true);
  assert.deepEqual(map.map(stage => stage.done), [true, true]);
  assert.deepEqual(map.flatMap(stage => stage.nodes).map(node => node.outFilled), [true, true, false]);
});

test("마디가 한 줄에 들어가면 왼쪽에서 오른쪽으로 놓는다", () => {
  assert.deepEqual(snake(3, 4), [
    { row: 1, col: 1, enter: "start", exit: "right" },
    { row: 1, col: 2, enter: "left", exit: "right" },
    { row: 1, col: 3, enter: "left", exit: "end" },
  ]);
});

test("줄이 차면 아래로 꺾여 반대 방향으로 간다", () => {
  const cells = snake(8, 4);
  assert.deepEqual(cells.map(cell => `${cell.row}:${cell.col}`), ["1:1", "1:2", "1:3", "1:4", "2:4", "2:3", "2:2", "2:1"]);
  assert.equal(cells[3].exit, "turn-right");
  assert.equal(cells[4].enter, "turn");
  assert.equal(cells[4].exit, "left");
  assert.equal(cells[5].enter, "right");
  assert.equal(cells[7].exit, "end");
  const third = snake(9, 4);
  assert.equal(third[7].exit, "turn-left");
  assert.deepEqual([third[8].row, third[8].col, third[8].enter, third[8].exit], [3, 1, "turn", "end"]);
});

test("줄 끝에서 과정이 끝나면 꺾지 않는다", () => {
  assert.equal(snake(4, 4)[3].exit, "end");
  assert.deepEqual(snake(0, 4), []);
});

test("폭이 좁으면 세로 한 줄로 그린다", () => {
  assert.equal(columnsFor(1200), 4);
  assert.equal(columnsFor(720), 3);
  assert.equal(columnsFor(358), 1);
});
