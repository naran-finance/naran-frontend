import assert from "node:assert/strict";
import { test } from "node:test";
import { dayRange, predictLine, priceKind, quantKind, rateLabel, replayLine, roundKind, sampleName, startTurn, stockLabel, tallyLabel } from "./labRecord.ts";

test("시세의 출처를 모르면 예시라고도 실제라고도 적지 않는다", () => {
  assert.equal(priceKind("SAMPLE"), "예시 자료");
  assert.equal(priceKind("PUBLIC_DATA"), "실제 자료");
  assert.equal(priceKind("NONE"), "자료 준비 중");
  assert.equal(priceKind(null), null);
});

test("예측 챌린지는 받아 둔 기록이 있을 때만 실제 자료라고 적는다", () => {
  assert.equal(roundKind(true, "예시 자료"), "실제 자료");
  assert.equal(roundKind(false, "예시 자료"), "예시 자료");
  assert.equal(roundKind(null, "예시 자료"), null);
});

test("시장 국면은 지어낸 자료일 때만 예시 자료라고 적는다", () => {
  assert.equal(quantKind(null), null);
  assert.equal(quantKind({ hasData: false, dataSource: "EMPTY" }), "자료 준비 중");
  assert.equal(quantKind({ hasData: true, dataSource: "SYNTHETIC_FIXTURE" }), "예시 자료");
  assert.equal(quantKind({ hasData: true, dataSource: "KRX" }), "실제 자료");
});

test("복기 기록은 마친 것과 하던 것을 나눠 적는다", () => {
  assert.equal(replayLine([]), "아직 해 본 적이 없어요");
  assert.equal(replayLine([{ status: "IN_PROGRESS" }]), "하던 복기가 1개 있어요");
  assert.equal(replayLine([{ status: "COMPLETED" }, { status: "COMPLETED" }, { status: "COMPLETED" }]), "3번 마쳤어요");
  assert.equal(replayLine([{ status: "COMPLETED" }, { status: "IN_PROGRESS" }]), "1번 마쳤고, 하던 복기가 1개 있어요");
});

test("예측 기록은 열 번을 채우기 전에는 정답률을 적지 않는다", () => {
  assert.equal(predictLine({ total: 0, rate: null, minForRate: 10 }), "아직 푼 적이 없어요");
  assert.equal(predictLine({ total: 6, rate: null, minForRate: 10 }), "6번 풀었어요. 10번을 채우면 정답률을 보여 드려요");
  assert.equal(predictLine({ total: 23, rate: 69.6, minForRate: 10 }), "23번 풀었고 정답률은 69.6%예요");
});

test("정답률은 늘 소수 첫째 자리까지 적는다", () => {
  assert.equal(rateLabel(69.6), "69.6%");
  assert.equal(rateLabel(70), "70.0%");
  assert.equal(rateLabel(0), "0.0%");
});

test("맞힌 수는 몇 번 중 몇 번으로 적는다", () => {
  assert.equal(tallyLabel({ total: 9, correct: 7 }), "9번 중 7번");
  assert.equal(tallyLabel({ total: 1, correct: 0 }), "1번 중 0번");
  assert.equal(tallyLabel({ total: 0, correct: 0 }), "아직 없음");
});

test("다음 차례는 이 기기와 계정 가운데 더 많이 푼 쪽 다음이다", () => {
  assert.equal(startTurn(0), 1);
  assert.equal(startTurn(6), 7);
  assert.equal(startTurn(6, 23), 24);
  assert.equal(startTurn(30, 23), 31);
  assert.equal(startTurn(-3, 0), 1);
});

test("예시 상품 이름은 앞의 예시만 뗀다", () => {
  assert.equal(sampleName("예시 미국배당성장 월배당"), "미국배당성장 월배당");
  assert.equal(sampleName("예시  선진국"), "선진국");
  assert.equal(sampleName("국내대표200"), "국내대표200");
  assert.equal(sampleName("예시형 상품"), "예시형 상품");
});

test("예시 시세의 기간은 며칠째인지로 적는다", () => {
  assert.equal(dayRange(10), "1일째부터 10일째까지");
  assert.equal(dayRange(5), "1일째부터 5일째까지");
  assert.equal(dayRange(1), "1일째");
});

test("예시 종목 코드는 예시 종목 몇 번으로 바꾸고 실제 코드는 그대로 둔다", () => {
  assert.equal(stockLabel("SYN-01"), "예시 종목 1");
  assert.equal(stockLabel("SYN-12"), "예시 종목 12");
  assert.equal(stockLabel("005930"), "005930");
  assert.equal(stockLabel("SYNC"), "SYNC");
});
