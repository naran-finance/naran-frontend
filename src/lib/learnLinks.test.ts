import assert from "node:assert/strict";
import { test } from "node:test";
import { conceptPath, coursePath, currentPath, reviewPath } from "./learnLinks.ts";

test("개념 주소는 /learn/<slug>이고 과정 안에서는 과정을 함께 넘긴다", () => {
  assert.equal(conceptPath("risk-return"), "/learn/risk-return");
  assert.equal(conceptPath("risk-return", "track-foundations"), "/learn/risk-return?course=track-foundations");
  assert.equal(coursePath("securities-intro"), "/courses/securities-intro");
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
