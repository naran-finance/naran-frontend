import assert from "node:assert/strict";
import { test } from "node:test";
import { afterPass, dayText, drawableType, figureLabel, sectionOfTab, sectionsOf, type SectionFacts } from "./conceptView.ts";

const everything: SectionFacts = { picture: true, hasExample: true, figure: "LINE", keyPoints: 3, hasMyth: true, checklist: 3, terms: 2, quizCount: 3, hasExperiment: true, more: 4 };
const nothing: SectionFacts = { picture: false, hasExample: false, figure: null, keyPoints: 0, hasMyth: false, checklist: 0, terms: 0, quizCount: 0, hasExperiment: false, more: 0 };

test("구역은 읽는 차례대로 나온다", () => {
  assert.deepEqual(sectionsOf(everything).map(section => section.id), ["read", "figure", "example", "data", "points", "myth", "check", "terms", "quiz", "try", "more"]);
  assert.equal(sectionsOf(everything).find(section => section.id === "quiz")?.label, "확인 문제 3개");
});

test("내용이 없는 구역은 만들지 않는다", () => {
  assert.deepEqual(sectionsOf(nothing), [{ id: "read", label: "설명" }]);
  // 숫자로 보기와 딸린 자료가 없는 개념: 개념 그림과 확인 문제, 숫자 실험만 있다.
  const plain = sectionsOf({ ...nothing, picture: true, keyPoints: 3, hasMyth: true, checklist: 3, quizCount: 2, hasExperiment: true });
  assert.deepEqual(plain.map(section => section.id), ["read", "figure", "points", "myth", "check", "quiz", "try"]);
});

test("그림 구역의 이름은 그림의 종류를 따른다", () => {
  assert.equal(figureLabel("BARS"), "차트로 보기");
  assert.equal(figureLabel("LINE"), "차트로 보기");
  assert.equal(figureLabel("TABLE"), "표로 보기");
  assert.equal(figureLabel("STEPS"), "순서로 보기");
  assert.equal(figureLabel("COMPARE"), "나란히 보기");
  // 모르는 종류에는 개념 그림의 이름("그림으로 보기")을 쓰지 않는다.
  assert.equal(figureLabel("DIAGRAM"), "자료로 보기");
  assert.equal(sectionsOf({ ...nothing, figure: "TABLE" })[1].label, "표로 보기");
});

test("옛 주소의 탭은 같은 이름의 구역으로 보낸다", () => {
  assert.equal(sectionOfTab("quiz"), "quiz");
  assert.equal(sectionOfTab("try"), "try");
  assert.equal(sectionOfTab("read"), null);
  assert.equal(sectionOfTab(null), null);
});

test("확인한 날은 우리말 날짜로 적는다", () => {
  assert.equal(dayText("2026-12-24"), "2026년 12월 24일");
  assert.equal(dayText("2026-01-05"), "2026년 1월 5일");
  assert.equal(dayText("2026-13-01"), null);
  assert.equal(dayText("2026-12-24T09:00:00Z"), null);
  assert.equal(dayText(""), null);
  assert.equal(dayText(null), null);
});

const next = { slug: "bond-price-yield", title: "채권 가격과 금리" };
const left = { slug: "mmf", title: "MMF와 단기자금" };

test("통과하면 과정 순서의 다음 개념으로 보낸다", () => {
  assert.deepEqual(afterPass(next, null), { kind: "next", ...next });
  assert.deepEqual(afterPass(next, { passed: 5, total: 22, next: left }), { kind: "next", ...next });
});

test("과정의 개념을 모두 통과했으면 다음 개념이 있어도 마쳤다고 알린다", () => {
  assert.deepEqual(afterPass(next, { passed: 22, total: 22, next: null }), { kind: "finished" });
  assert.deepEqual(afterPass(null, { passed: 22, total: 22, next: null }), { kind: "finished" });
});

test("순서의 마지막인데 남은 개념이 있으면 그 개념으로 보낸다", () => {
  assert.deepEqual(afterPass(null, { passed: 20, total: 22, next: left }), { kind: "resume", ...left, left: 2 });
});

test("순서의 마지막이고 진도를 모르면 끝이라고만 알린다", () => {
  assert.deepEqual(afterPass(null, null), { kind: "end" });
  assert.deepEqual(afterPass(null, { passed: 0, total: 0, next: null }), { kind: "end" });
});

test("그릴 값이 있는 그림만 그린다", () => {
  assert.equal(drawableType({ type: "BARS", labels: ["가"], series: [{ name: "값", values: [1] }] }), "BARS");
  assert.equal(drawableType({ type: "LINE", labels: ["가", "나"], series: [{ name: "값", values: [1, 2] }] }), "LINE");
  assert.equal(drawableType({ type: "TABLE", columns: ["가"], rows: [["1"]] }), "TABLE");
  assert.equal(drawableType({ type: "STEPS", items: [{ title: "가", body: "나" }] }), "STEPS");
  assert.equal(drawableType({ type: "COMPARE", columns: [{ title: "가", points: [] }, { title: "나", points: ["다"] }] }), "COMPARE");
});

test("모르는 종류이거나 값이 비었으면 그리지 않는다", () => {
  assert.equal(drawableType(null), null);
  assert.equal(drawableType(undefined), null);
  assert.equal(drawableType("BARS"), null);
  assert.equal(drawableType({ type: "PIE", labels: ["가"], series: [{ name: "값", values: [1] }] }), null);
  assert.equal(drawableType({ type: "BARS", labels: [], series: [{ name: "값", values: [1] }] }), null);
  assert.equal(drawableType({ type: "BARS", labels: ["가"], series: [] }), null);
  assert.equal(drawableType({ type: "LINE", labels: ["가"], series: [{ name: "값" }] }), null);
  assert.equal(drawableType({ type: "LINE", labels: ["가"], series: [{ name: "값", values: [null] }] }), null);
  assert.equal(drawableType({ type: "TABLE", columns: ["가"], rows: [] }), null);
  assert.equal(drawableType({ type: "TABLE", columns: ["가"], rows: ["글"] }), null);
  assert.equal(drawableType({ type: "STEPS", items: [] }), null);
  assert.equal(drawableType({ type: "COMPARE", columns: [{ title: "가" }] }), null);
});
