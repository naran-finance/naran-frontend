import { test } from "node:test";
import assert from "node:assert/strict";
import { GROUPS, TOOL_LIST, TOOLS_PATH, findTools, infoOf, nextTools, toolInfo, toolPath } from "./list.ts";

test("계산기 이름과 주소는 겹치지 않고, 주소는 영문 소문자와 붙임표다", () => {
  assert.equal(new Set(TOOL_LIST.map(tool => tool.id)).size, TOOL_LIST.length);
  assert.equal(new Set(TOOL_LIST.map(tool => tool.name)).size, TOOL_LIST.length);
  for (const tool of TOOL_LIST) assert.match(tool.id, /^[a-z]+(-[a-z]+)*$/);
  assert.equal(toolPath("deposit-interest"), `${TOOLS_PATH}/deposit-interest`);
});

test("모든 계산기는 묶음 하나에 들어 있다", () => {
  const groups = new Set(GROUPS.map(group => group.id));
  for (const tool of TOOL_LIST) assert.ok(groups.has(tool.group), tool.id);
});

test("목록의 글은 비어 있지 않고 가운데 점을 쓰지 않는다", () => {
  for (const tool of TOOL_LIST) {
    for (const text of [tool.name, tool.short, tool.description, tool.invite, ...tool.keywords]) {
      assert.ok(text.trim().length > 0, tool.id);
      assert.ok(!text.includes("·"), `${tool.id}: ${text}`);
    }
    assert.ok(tool.description.length <= 120, `${tool.id} 설명이 길다(${tool.description.length}자)`);
    assert.ok(tool.concepts.length > 0 && tool.terms.length > 0, tool.id);
    for (const ref of [...tool.concepts, ...tool.terms]) assert.match(ref.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
});

test("이어서 쓸 계산기는 자기 자신이 아니고, 있는 것만 돌려준다", () => {
  for (const tool of TOOL_LIST) {
    assert.ok(!tool.next.includes(tool.id), tool.id);
    const next = nextTools(tool);
    assert.ok(next.length > 0, tool.id);
    assert.ok(next.every(item => toolInfo(item.id) === item));
  }
});

test("없는 계산기를 찾으면 null이고, 정의가 찾으면 던진다", () => {
  assert.equal(toolInfo("nope"), null);
  assert.equal(toolInfo(undefined), null);
  assert.throws(() => infoOf("nope"), /목록/);
  assert.equal(infoOf("loan-repayment").group, "borrow");
});

test("찾기: 이름이 맞는 것이 먼저 나온다", () => {
  assert.equal(findTools("적금")[0].id, "savings-interest");
  assert.equal(findTools("대출")[0].id, "loan-repayment");
  assert.equal(findTools(" 예금 이자 ")[0].id, "deposit-interest");
});

test("찾기: 다른 말로도 찾고, 띄어쓰기를 가리지 않는다", () => {
  assert.ok(findTools("원리금균등").some(tool => tool.id === "loan-repayment"));
  assert.ok(findTools("원리금 균등").some(tool => tool.id === "loan-repayment"));
  assert.ok(findTools("1억모으기").some(tool => tool.id === "savings-goal"));
  assert.ok(findTools("정기예금 이자 얼마").some(tool => tool.id === "deposit-interest"));
});

test("찾기: 빈 말이면 모두, 없는 말이면 아무것도 주지 않는다", () => {
  assert.equal(findTools("").length, TOOL_LIST.length);
  assert.equal(findTools("   ").length, TOOL_LIST.length);
  assert.deepEqual(findTools("zzzz"), []);
});
