import assert from "node:assert/strict";
import { test } from "node:test";
import { conceptPath, courseHome, coursePath, currentPath, legacyConceptPath, pickCourse, reviewPath } from "./learnLinks.ts";

test("개념과 과정 주소를 만든다", () => {
  assert.equal(conceptPath("risk-return"), "/learn/risk-return");
  assert.equal(conceptPath("risk-return", { course: "track-foundations" }), "/learn/risk-return?course=track-foundations");
  assert.equal(conceptPath("risk-return", { course: null, section: "quiz" }), "/learn/risk-return#quiz");
  assert.equal(conceptPath("a b", { course: "c/d", section: "quiz" }), "/learn/a%20b?course=c%2Fd#quiz");
  assert.equal(coursePath("securities-intro"), "/courses/securities-intro");
});

test("옛 개념 주소는 나머지 조건을 지킨 채 새 주소로 바뀐다", () => {
  assert.equal(legacyConceptPath("?concept=risk-return"), "/learn/risk-return");
  assert.equal(legacyConceptPath("?concept=risk-return&tab=quiz"), "/learn/risk-return?tab=quiz");
  assert.equal(legacyConceptPath("?tab=try&concept=bond-price-yield"), "/learn/bond-price-yield?tab=try");
  assert.equal(legacyConceptPath(""), null);
  assert.equal(legacyConceptPath("?q=금리"), null);
  assert.equal(legacyConceptPath("?concept="), null);
});

const spots = [
  { courseId: "securities-intro", kind: "PATH" },
  { courseId: "track-foundations", kind: "TRACK" },
  { courseId: "roadmap-starter", kind: "ROADMAP" },
];

test("개념 화면은 주소에 적힌 과정을 따르고, 없으면 첫 주제별 과정을 따른다", () => {
  assert.equal(pickCourse(spots, "roadmap-starter")?.courseId, "roadmap-starter");
  assert.equal(pickCourse(spots, null)?.courseId, "track-foundations");
  assert.equal(pickCourse(spots, "없는-과정")?.courseId, "track-foundations");
  assert.equal(pickCourse([spots[0], spots[2]])?.courseId, "securities-intro");
  assert.equal(pickCourse([], "track-foundations"), null);
});

test("성향별 교과서는 내게 맞춘 순서 화면으로 돌아간다", () => {
  assert.equal(courseHome(spots[1]), "/courses/track-foundations");
  assert.equal(courseHome(spots[2]), "/courses/mine");
});

test("다시 볼 것은 개념, 용어, 투운사 과목에 맞는 화면으로 보낸다", () => {
  assert.equal(reviewPath("CONCEPT", "liquidation"), "/learn/liquidation");
  assert.equal(reviewPath("TERM", "order-book"), "/glossary/order-book");
  assert.equal(reviewPath("CERT", "cert:am-s1"), "/academy/cert-lab?subject=S1");
});

test("서버가 준 옛 개념 주소만 새 주소로 바꾼다", () => {
  assert.equal(currentPath("/learn?concept=risk-return"), "/learn/risk-return");
  assert.equal(currentPath("/learn?concept=risk-return&tab=quiz"), "/learn/risk-return?tab=quiz");
  assert.equal(currentPath("/learn?tab=quiz&concept=risk-return"), "/learn/risk-return?tab=quiz");
  assert.equal(currentPath("/glossary/order-book"), "/glossary/order-book");
  assert.equal(currentPath("/academy/cert-lab?subject=S1"), "/academy/cert-lab?subject=S1");
  assert.equal(currentPath("/learn"), "/learn");
  assert.equal(currentPath("/learn/risk-return"), "/learn/risk-return");
});
