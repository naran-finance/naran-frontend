import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMIT_MS, SETTLE_MS, SIDE_WAIT_MS, revealAfter, type CoverSigns } from "./bakedCover.ts";

/** 앱이 화면 코드를 불러오는 중: 제목도 없고 불러오는 표시만 있다. */
const LOADING: CoverSigns = { heading: false, lost: false, busy: true, pending: true, mainLoaded: false, unreachable: false, overdue: false };
const signs = (over: Partial<CoverSigns>): CoverSigns => ({ ...LOADING, ...over });
const TERM = "/glossary/terms/per";

test("앱이 화면을 그리기 전에는 정적 본문을 둔다", () => {
  assert.equal(revealAfter(TERM, LOADING), null);
  assert.equal(revealAfter("", LOADING), null);
  // 내용이 든 응답이 먼저 와도 화면이 아직 없으면 기다린다.
  assert.equal(revealAfter(TERM, signs({ mainLoaded: true })), null);
});

test("내용이 든 응답을 받아 화면이 그려지면 바꾼다", () => {
  assert.equal(revealAfter(TERM, signs({ heading: true, busy: false, pending: false, mainLoaded: true })), COMMIT_MS);
  // 다른 요청이 아직 오가도 내용은 이미 있다.
  assert.equal(revealAfter(TERM, signs({ heading: true, busy: false, pending: true, mainLoaded: true })), COMMIT_MS);
  // 화면의 다른 구역이 불러오는 중이면 조금 더 기다려 준다.
  assert.equal(revealAfter(TERM, signs({ heading: true, busy: true, mainLoaded: true })), SIDE_WAIT_MS);
});

test("응답 없이 그리는 화면은 제목이 그려지면 바꾼다", () => {
  assert.equal(revealAfter("", signs({ heading: true, busy: false, pending: false })), COMMIT_MS);
  assert.equal(revealAfter("", signs({ heading: true, busy: false, pending: true })), COMMIT_MS);
});

test("서버가 깨어나는 동안에는 뼈대 그림 대신 정적 본문을 둔다", () => {
  // 제목은 그렸지만 내용을 기다리는 중이다.
  assert.equal(revealAfter(TERM, signs({ heading: true, busy: true, pending: true })), null);
  assert.equal(revealAfter(TERM, signs({ heading: true, busy: true, pending: true, overdue: true })), null);
});

test("서버에 닿지 못했으면 오류 안내로 바꾸지 않는다", () => {
  const failed = signs({ heading: true, busy: false, pending: false, unreachable: true });
  assert.equal(revealAfter(TERM, failed), null);
  assert.equal(revealAfter(TERM, { ...failed, overdue: true }), null);
  // 화면 제목이 없는 채로 오래 지나도 마찬가지다.
  assert.equal(revealAfter(TERM, signs({ busy: false, pending: false, unreachable: true, overdue: true })), null);
});

test("내용이 든 응답을 못 봤어도 앱이 조용하고 서버에 닿으면 잠깐 지켜보고 바꾼다", () => {
  // 화면이 다른 API를 쓰게 바뀌었거나, 서버가 그런 것은 없다고 답했을 때다.
  assert.equal(revealAfter(TERM, signs({ heading: true, busy: false, pending: false })), SETTLE_MS);
  assert.equal(revealAfter(TERM, signs({ heading: true, busy: false, pending: true })), null);
});

test("앱이 없는 화면이나 오류 화면을 그렸으면 바꾸지 않는다", () => {
  assert.equal(revealAfter(TERM, signs({ heading: true, lost: true, busy: false, pending: false })), null);
  assert.equal(revealAfter("", signs({ heading: true, lost: true, busy: false, pending: false, mainLoaded: true, overdue: true })), null);
});

test("오래 지났는데 화면 제목을 찾지 못하면, 앱이 조용할 때 바꾼다", () => {
  assert.equal(revealAfter(TERM, signs({ busy: false, pending: false, overdue: true })), COMMIT_MS);
  assert.equal(revealAfter(TERM, signs({ busy: false, pending: false })), null);
  assert.equal(revealAfter(TERM, signs({ busy: true, pending: false, overdue: true })), null);
  assert.equal(revealAfter(TERM, signs({ busy: false, pending: true, overdue: true })), null);
});
