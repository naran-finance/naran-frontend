import assert from "node:assert/strict";
import { test } from "node:test";
import { conceptPath, courseHome, coursePath, currentPath, legacyConceptPath, pickCourse, pickResume, pickStart, reviewPath } from "./learnLinks.ts";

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

const row = (id: string, kind: string, order: number, passedCount: number, total: number, lastStudiedAt: string | null) => ({
  id, kind, order, passedCount,
  percent: Math.round((passedCount / total) * 100),
  nextConcept: passedCount < total ? { slug: `${id}-next` } : null,
  lastStudiedAt,
});

test("이어서 배울 과정은 가장 최근에 공부한 진행 중 과정이다", () => {
  const courses = [
    row("track-securities", "TRACK", 10, 2, 6, "2026-12-20T01:00:00Z"),
    row("track-economy", "TRACK", 60, 1, 13, "2026-12-23T01:00:00Z"),
    row("track-tax-accounts", "TRACK", 80, 0, 12, null),
  ];
  assert.equal(pickResume(courses)?.id, "track-economy");
});

test("공부한 때가 같으면 더 많이 채운 과정을 고른다", () => {
  const at = "2026-12-23T01:00:00Z";
  const courses = [
    row("track-securities", "TRACK", 10, 5, 6, at),
    row("securities-intro", "PATH", 100, 5, 18, at),
  ];
  assert.equal(pickResume(courses)?.id, "track-securities");
  assert.equal(pickResume([row("track-securities", "TRACK", 10, 6, 6, at), courses[1]])?.id, "securities-intro");
});

test("성향별 교과서는 내 것만 이어서 배울 과정에 든다", () => {
  const at = "2026-12-23T01:00:00Z";
  const courses = [
    row("roadmap-stable", "ROADMAP", 210, 3, 11, at),
    row("roadmap-neutral", "ROADMAP", 230, 2, 11, at),
  ];
  assert.equal(pickResume(courses), null);
  assert.equal(pickResume(courses, "roadmap-neutral")?.id, "roadmap-neutral");
});

test("통과한 것이 없으면 이어서 배울 과정이 없고 입문 경로를 권한다", () => {
  const courses = [
    row("track-securities", "TRACK", 10, 0, 6, null),
    row("securities-intro", "PATH", 100, 0, 18, null),
  ];
  assert.equal(pickResume(courses), null);
  assert.equal(pickStart(courses)?.id, "securities-intro");
});

test("마친 과정만 있으면 아직 손대지 않은 맨 앞 과정을 권한다", () => {
  const at = "2026-12-23T01:00:00Z";
  const courses = [
    row("track-securities", "TRACK", 10, 6, 6, at),
    row("track-foundations", "TRACK", 20, 0, 20, null),
    row("securities-intro", "PATH", 100, 18, 18, at),
  ];
  assert.equal(pickResume(courses), null);
  assert.equal(pickStart(courses)?.id, "track-foundations");
  assert.equal(pickStart([courses[0], courses[2]]), null);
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
