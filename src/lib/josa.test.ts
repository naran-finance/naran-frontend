import assert from "node:assert/strict";
import { test } from "node:test";
import { finalConsonant, josa, withJosa } from "./josa.ts";

test("받침이 있으면 닫힌 꼴, 없으면 열린 꼴을 고른다", () => {
  assert.equal(withJosa("구분", "이에요/예요"), "구분이에요");
  assert.equal(withJosa("주식", "이에요/예요"), "주식이에요");
  assert.equal(withJosa("채권 금리", "이에요/예요"), "채권 금리예요");
  assert.equal(withJosa("배당", "은/는"), "배당은");
  assert.equal(withJosa("금리", "은/는"), "금리는");
  assert.equal(withJosa("환율", "을/를"), "환율을");
  assert.equal(withJosa("지수", "을/를"), "지수를");
  assert.equal(withJosa("펀드", "이/가"), "펀드가");
});

test("와/과는 어느 순서로 적어도 같다", () => {
  assert.equal(withJosa("30,000,000원", "와/과"), "30,000,000원과");
  assert.equal(withJosa("30,000,000원", "과/와"), "30,000,000원과");
  assert.equal(withJosa("주가", "와/과"), "주가와");
});

test("으로/로는 ㄹ 받침에 로를 쓴다", () => {
  assert.equal(withJosa("서울", "으로/로"), "서울로");
  assert.equal(withJosa("부산", "으로/로"), "부산으로");
  assert.equal(withJosa("제주", "으로/로"), "제주로");
  assert.equal(withJosa("7", "으로/로"), "7로");
});

test("숫자는 읽는 소리로 고른다", () => {
  assert.equal(withJosa("3", "이/가"), "3이");
  assert.equal(withJosa("2", "이/가"), "2가");
  assert.equal(withJosa("10", "은/는"), "10은");
  assert.equal(withJosa("1,000", "을/를"), "1,000을");
  assert.equal(withJosa("5", "와/과"), "5와");
  assert.equal(withJosa("0", "은/는"), "0은");
  assert.equal(withJosa("3%", "은/는"), "3%는");
  assert.equal(withJosa("4.14", "이/가"), "4.14가");
});

test("영문자와 끝의 문장부호", () => {
  assert.equal(withJosa("ETF", "은/는"), "ETF는");
  assert.equal(withJosa("PER", "은/는"), "PER은");
  assert.equal(withJosa("총보수(TER)", "을/를"), "총보수(TER)을");
  assert.equal(withJosa("‘분산’", "이/가"), "‘분산’이");
});

test("알 수 없으면 닫힌 꼴을 쓰고, 받침 번호를 돌려준다", () => {
  assert.equal(josa("", "은/는"), "은");
  assert.equal(finalConsonant("가"), 0);
  assert.equal(finalConsonant("갈"), 8);
  assert.equal(finalConsonant("…"), null);
});
