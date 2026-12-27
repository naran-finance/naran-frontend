import { test } from "node:test";
import assert from "node:assert/strict";
import { TOOLS, compute, exampleOf, findTool } from "./defs.ts";
import { initialValues, shown } from "./fields.ts";
import { TOOL_LIST } from "./list.ts";
import type { Outcome, ToolDef, Values } from "./types.ts";

/** 결과에 깨진 숫자가 섞이지 않았는지, 그림과 표의 칸 수가 맞는지 본다. */
function sound(tool: ToolDef, values: Values, outcome: Outcome | null) {
  const where = `${tool.id} ${JSON.stringify(values)}`;
  assert.ok(outcome, `${where}: 결과가 없다`);
  const text = JSON.stringify(outcome);
  for (const bad of ["NaN", "Infinity", "undefined", "null", "·"]) assert.ok(!text.includes(bad), `${where}: 결과에 ${bad}`);
  assert.ok(outcome.sentence.length > 10, where);
  assert.ok(outcome.stats.length >= 2 && outcome.stats.length <= 6, where);
  assert.ok(outcome.steps.length > 0, where);
  const { figure } = outcome;
  assert.ok(figure.labels.length > 0 && figure.labels.length <= 61, `${where}: 그림의 점 ${figure.labels.length}개`);
  assert.ok(figure.series.length > 0 && figure.series.length <= 4, where);
  for (const series of figure.series) {
    assert.equal(series.values.length, figure.labels.length, `${where}: ${series.name}`);
    assert.ok(series.values.every(Number.isFinite), `${where}: ${series.name}`);
  }
  for (const table of outcome.tables ?? []) {
    assert.ok(table.rows.every(row => row.length === table.columns.length), `${where}: ${table.title}`);
  }
}

test("정의의 차례와 이름은 목록과 같다", () => {
  assert.deepEqual(TOOLS.map(tool => tool.id), TOOL_LIST.map(tool => tool.id));
  for (const tool of TOOLS) assert.equal(findTool(tool.id), tool);
  assert.equal(findTool("nope"), null);
  assert.equal(findTool(undefined), null);
});

test("계산기마다 설명 글이 갖춰져 있다", () => {
  for (const tool of TOOLS) {
    assert.ok(tool.lead.length > 0, tool.id);
    assert.ok(tool.method.length > 0, tool.id);
    assert.ok(tool.myths.length >= 2 && tool.myths.length <= 3, `${tool.id}: 오해 ${tool.myths.length}가지`);
    const text = JSON.stringify([tool.lead, tool.method, tool.myths, tool.fields]);
    assert.ok(!text.includes("·"), `${tool.id}: 가운데 점`);
    assert.equal(new Set(tool.fields.map(field => field.id)).size, tool.fields.length, tool.id);
    for (const field of tool.fields) assert.match(field.id, /^[a-z]+$/, `${tool.id}.${field.id}`);
  }
});

test("가정한 값에는 까닭이 적혀 있다", () => {
  for (const tool of TOOLS) {
    for (const field of tool.fields) {
      if (field.kind === "number" && field.assumed !== undefined) assert.ok(field.assumed.length > 10, `${tool.id}.${field.id}`);
    }
  }
});

test("처음 값으로 계산한 결과가 온전하다", () => {
  for (const tool of TOOLS) sound(tool, initialValues(tool.fields), exampleOf(tool));
});

test("칸마다 가장 작은 값과 가장 큰 값을 넣어도 결과가 온전하다", () => {
  for (const tool of TOOLS) {
    const base = initialValues(tool.fields);
    const low: Values = { ...base };
    const high: Values = { ...base };
    for (const field of tool.fields) {
      if (field.kind === "number") {
        low[field.id] = field.min;
        high[field.id] = field.max;
        for (const value of [field.min, field.max]) {
          const values = { ...base, [field.id]: value };
          sound(tool, values, compute(tool, values));
        }
      }
      if (field.kind === "choice") {
        for (const option of field.options) {
          const values = { ...base, [field.id]: option.value };
          sound(tool, values, compute(tool, values));
          sound(tool, { ...low, [field.id]: option.value }, compute(tool, { ...low, [field.id]: option.value }));
          sound(tool, { ...high, [field.id]: option.value }, compute(tool, { ...high, [field.id]: option.value }));
        }
      }
    }
    sound(tool, low, compute(tool, low));
    sound(tool, high, compute(tool, high));
  }
});

test("잘못된 값이 하나라도 있으면 계산하지 않는다", () => {
  for (const tool of TOOLS) {
    const base = initialValues(tool.fields);
    const first = tool.fields.find(field => field.kind === "number" && shown(field, base));
    assert.ok(first && first.kind === "number", tool.id);
    assert.equal(compute(tool, { ...base, [first.id]: Number.NaN }), null);
    assert.equal(compute(tool, { ...base, [first.id]: first.max * 10 + 1 }), null);
  }
});
