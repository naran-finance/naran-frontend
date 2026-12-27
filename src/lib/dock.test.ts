import assert from "node:assert/strict";
import { test } from "node:test";
import { SECTIONS } from "../content/nav.ts";
import { dockChanged, dockFor, dockMark } from "./dock.ts";
import { FOCUS_OPTIONS } from "./goal.ts";

test("아래 메뉴는 목표마다 네 구역이고 모두 있는 구역이다", () => {
  const known = new Set<string>(SECTIONS.map(section => section.id));
  for (const { value } of FOCUS_OPTIONS) {
    const ids = dockFor(value);
    assert.equal(new Set(ids).size, 4, value);
    assert.ok(ids.every(id => known.has(id)), value);
    assert.equal(ids[0], "today", value);
  }
});

test("투운사는 투운사를 고른 사람에게만, 실험실은 판단 연습을 고른 사람에게만 자리를 준다", () => {
  for (const { value } of FOCUS_OPTIONS) {
    assert.equal(dockFor(value).includes("cert"), value === "CERT");
    assert.equal(dockFor(value).includes("lab"), value === "LAB");
  }
});

test("비회원과 모르는 목표는 기초의 차례를 쓴다", () => {
  assert.equal(dockFor(null), dockFor("BASICS"));
  assert.equal(dockFor("SOMETHING"), dockFor("BASICS"));
});

test("차례가 달라졌을 때만 알린다", () => {
  assert.equal(dockChanged(null, dockFor("BASICS")), false);
  assert.equal(dockChanged(null, dockFor("CERT")), true);
  assert.equal(dockChanged(dockMark(dockFor("CERT")), dockFor("CERT")), false);
  assert.equal(dockChanged(dockMark(dockFor("CERT")), dockFor("BASICS")), true);
});
