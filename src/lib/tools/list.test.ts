import { test } from "node:test";
import assert from "node:assert/strict";
import { GROUPS, TOOL_LIST, TOOLS_PATH, findTools, infoOf, nextTools, toolForConcept, toolInfo, toolPath } from "./list.ts";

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

test("계산기는 열두 개이고 묶음마다 하나 이상 있다", () => {
  assert.equal(TOOL_LIST.length, 12);
  for (const group of GROUPS) assert.ok(TOOL_LIST.some(tool => tool.group === group.id), group.name);
});

test("이어서 쓸 계산기는 자기 자신이 아니고, 모두 목록에 있다", () => {
  for (const tool of TOOL_LIST) {
    assert.ok(!tool.next.includes(tool.id), tool.id);
    assert.equal(new Set(tool.next).size, tool.next.length, tool.id);
    const next = nextTools(tool);
    assert.equal(next.length, tool.next.length, `${tool.id}: 없는 계산기를 가리킨다`);
    assert.ok(next.length >= 2, tool.id);
    assert.ok(next.every(item => toolInfo(item.id) === item));
  }
});

test("개념에 맞는 계산기: 그 개념을 앞에 적은 계산기를 고른다", () => {
  assert.equal(toolForConcept("cash")?.id, "deposit-interest");
  assert.equal(toolForConcept("goal-based")?.id, "savings-goal");
  assert.equal(toolForConcept("interest-rates")?.id, "loan-repayment");
  // 예금, 목표 금액 계산기도 복리를 적어 두었지만 맨 앞에 적은 계산기가 먼저다.
  assert.equal(toolForConcept("compounding")?.id, "compound-cost");
  assert.equal(toolForConcept("cost")?.id, "compound-cost");
  assert.equal(toolForConcept("drawdown")?.id, "loss-recovery");
  assert.equal(toolForConcept("behavioral-bias")?.id, "average-price");
  assert.equal(toolForConcept("dividend")?.id, "dividend-after-tax");
  // 예금과 적금도 이 세금을 다루지만, 개념의 예시(배당금 100만 원)와 숫자가 그대로 이어지는 배당 계산기를 건다.
  assert.equal(toolForConcept("interest-dividend-tax")?.id, "dividend-after-tax");
  assert.equal(toolForConcept("bond-price-yield")?.id, "bond-price");
  assert.equal(toolForConcept("duration")?.id, "bond-price");
  assert.equal(toolForConcept("exchange-rates")?.id, "exchange-cost");
  assert.equal(toolForConcept("real-interest-rate")?.id, "real-return");
  assert.equal(toolForConcept("inflation-prices")?.id, "real-return");
  // 주식 매매비용은 환전 비용과 다른 이야기라 걸지 않는다.
  assert.equal(toolForConcept("trading-cost"), null);
  assert.equal(toolForConcept("options"), null);
  assert.equal(toolForConcept(""), null);
});

test("개념에서 이어지지 않는 계산기는 딱 맞는 개념이 없는 적금 이자뿐이다", () => {
  const unreached = TOOL_LIST.filter(tool => !tool.concepts.some(ref => toolForConcept(ref.slug) === tool)).map(tool => tool.id);
  assert.deepEqual(unreached, ["savings-interest"]);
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
  assert.equal(findTools("채권")[0].id, "bond-price");
  assert.equal(findTools("배당")[0].id, "dividend-after-tax");
  assert.equal(findTools(" 예금 이자 ")[0].id, "deposit-interest");
});

test("찾기: 다른 말로도 찾고, 띄어쓰기를 가리지 않는다", () => {
  assert.ok(findTools("원리금균등").some(tool => tool.id === "loan-repayment"));
  assert.ok(findTools("원리금 균등").some(tool => tool.id === "loan-repayment"));
  assert.ok(findTools("1억모으기").some(tool => tool.id === "savings-goal"));
  assert.ok(findTools("정기예금 이자 얼마").some(tool => tool.id === "deposit-interest"));
  assert.equal(findTools("평단")[0].id, "average-price");
  assert.equal(findTools("대환대출")[0].id, "loan-refinance");
  assert.equal(findTools("환율 우대")[0].id, "exchange-cost");
  assert.equal(findTools("물가")[0].id, "real-return");
  assert.equal(findTools("반토막")[0].id, "loss-recovery");
});

test("찾기: 빈 말이면 모두, 없는 말이면 아무것도 주지 않는다", () => {
  assert.equal(findTools("").length, TOOL_LIST.length);
  assert.equal(findTools("   ").length, TOOL_LIST.length);
  assert.deepEqual(findTools("zzzz"), []);
});
