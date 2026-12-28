import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, firstLook, gapLine, orderProblem, priceChoices, route, startPrice } from "./model.ts";

const market = {
  symbol: "900001", name: "가상전자", minPrice: 9950, maxPrice: 10050, tick: 10, maxQuantity: 150,
  asks: [{ price: 10000, quantity: 30 }, { price: 10010, quantity: 50 }],
  bids: [{ price: 9990, quantity: 30 }],
};
const book = (filled: number) => ({ filled, averagePrice: "0", nextIncoming: 1 });

test("보낸 쪽과 일어난 일을 구분해 말한다", () => {
  assert.equal(route({ from: "BROKER", fate: "LOST" }), "증권사에서 거래소로");
  assert.equal(route({ from: "VENUE", fate: "EVENT" }), "거래소");
  assert.equal(route({ from: null, fate: "EVENT" }), "회선");
});

test("장부가 어긋난 만큼만 알린다", () => {
  assert.equal(gapLine({ broker: book(80), venue: book(80) }), null);
  assert.match(gapLine({ broker: book(0), venue: book(30) }) ?? "", /30주/);
});

test("수량은 한도 안의 정수만 받는다", () => {
  for (const wrong of ["", "0", "151", "1.5", "-3", "열"]) assert.notEqual(orderProblem(wrong, market), "", wrong);
  for (const right of ["1", "150"]) assert.equal(orderProblem(right, market), "", right);
});

test("가격은 호가단위로 고르고, 첫 가격은 둘째 호가다", () => {
  const prices = priceChoices(market);
  assert.equal(prices.length, 11);
  assert.equal(prices[0], 10050);
  assert.equal(prices.at(-1), 9950);
  assert.equal(startPrice("BUY", market), 10010);
  assert.equal(startPrice("SELL", market), 9990);
});

test("고장이 난 단계부터 펼친다", () => {
  assert.equal(firstLook([{ fate: "ARRIVED" }, { fate: "EVENT" }, { fate: "LOST" }]), 2);
  assert.equal(firstLook([{ fate: "ARRIVED" }]), 0);
  assert.equal(clock(710), "0.71초");
});
