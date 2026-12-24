import assert from "node:assert/strict";
import { test } from "node:test";
import type { DailyQuestion } from "../api/daily.ts";
import { maskTerm, recapOf, unmaskTerm } from "./dailyRecap.ts";

test("용어 이름과 이름을 이루는 낱말을 가린다", () => {
  assert.equal(maskTerm("가격과 상관없이 정해진 날 정해진 금액을 꾸준히 투자하는 방법.", "적립식 투자"), "가격과 상관없이 정해진 날 정해진 금액을 꾸준히 ○○하는 방법.");
  assert.equal(maskTerm("과거에 하락이 여러 번 멈춘 가격대(지지선)와 상승이 여러 번 막힌 가격대(저항선).", "지지선, 저항선"),
    "과거에 하락이 여러 번 멈춘 가격대(○○○)와 상승이 여러 번 막힌 가격대(○○○).");
  // 가리는 글자는 많아야 네 개다.
  assert.equal(maskTerm("상장지수펀드는 거래소에서 사고판다.", "상장지수펀드"), "○○○○는 거래소에서 사고판다.");
  assert.equal(maskTerm("빌린 돈의 비율.", "부채비율"), "빌린 돈의 비율.");
});

test("해설에서 용어 이름과 가리기 전의 뜻풀이를 되찾는다", () => {
  const explanation = "‘적립식 투자’: 가격과 상관없이 정해진 날 정해진 금액을 꾸준히 투자하는 방법. 한 번에 사지 않고 나눠 사면 평균 매입 단가가 고르게 된다.";
  assert.deepEqual(unmaskTerm("가격과 상관없이 정해진 날 정해진 금액을 꾸준히 ○○하는 방법.", explanation), {
    term: "적립식 투자",
    definition: "가격과 상관없이 정해진 날 정해진 금액을 꾸준히 투자하는 방법.",
  });
});

test("가린 낱말이 네 글자보다 길거나 뜻풀이 끝에 있어도 되찾는다", () => {
  assert.deepEqual(unmaskTerm("주가지수를 따라가도록 만든 ○○○○", "‘상장지수펀드’: 주가지수를 따라가도록 만든 상장지수펀드 거래소에 상장되어 있다."), {
    term: "상장지수펀드",
    definition: "주가지수를 따라가도록 만든 상장지수펀드",
  });
  assert.deepEqual(unmaskTerm("꾸준히 나눠 사는 ○○○○", "‘적립식 투자’: 꾸준히 나눠 사는 적립식 투자 설명이 이어진다."), {
    term: "적립식 투자",
    definition: "꾸준히 나눠 사는 적립식 투자",
  });
});

test("가린 글자가 없으면 받은 글이 그대로 뜻풀이다", () => {
  assert.deepEqual(unmaskTerm("배당을 받을 주주를 확정하는 날.", "‘배당기준일’: 배당을 받을 주주를 확정하는 날. 이날 주주명부에 있어야 한다."), {
    term: "배당기준일",
    definition: "배당을 받을 주주를 확정하는 날.",
  });
});

test("뜻풀이를 못 찾으면 해설의 첫 문장을 쓰고, 해설 꼴이 다르면 null이다", () => {
  assert.deepEqual(unmaskTerm("전혀 다른 ○○ 글", "‘환매’: 펀드를 돈으로 바꾸는 것. 며칠이 걸린다."), { term: "환매", definition: "펀드를 돈으로 바꾸는 것." });
  assert.equal(unmaskTerm("○○ 설명", "머리가 없는 해설"), null);
});

function question(change: Partial<DailyQuestion>): DailyQuestion {
  return {
    id: "q1", kind: "TERM", review: false, topic: "용어", prompt: "다음 설명에 맞는 용어는 무엇인가요?", passage: null,
    choices: [{ id: "a", text: "보기 가" }, { id: "b", text: "보기 나" }],
    result: {
      selectedChoiceId: "a", correctChoiceId: "b", correct: false, note: null, explanation: "", takeaway: "", references: [],
      link: { label: "용어 자세히 보기", to: "/glossary/x" },
    },
    ...change,
  };
}

test("용어를 고르는 문제는 용어 이름과 가리지 않은 뜻풀이를 보여 준다", () => {
  const item = question({
    passage: "가격과 상관없이 정해진 날 정해진 금액을 꾸준히 ○○하는 방법.",
    choices: [{ id: "a", text: "거치식 투자" }, { id: "b", text: "적립식 투자" }],
  });
  item.result!.explanation = "‘적립식 투자’: 가격과 상관없이 정해진 날 정해진 금액을 꾸준히 투자하는 방법. 나눠 사면 단가가 고르게 된다.";
  assert.deepEqual(recapOf(item), { title: "적립식 투자", detail: "가격과 상관없이 정해진 날 정해진 금액을 꾸준히 투자하는 방법." });
});

test("뜻을 고르는 문제는 정답 보기의 가린 글자를 풀어 보여 준다", () => {
  const item = question({
    prompt: "‘지지선, 저항선’의 뜻으로 맞는 것은 무엇인가요?",
    choices: [{ id: "a", text: "다른 뜻풀이" }, { id: "b", text: "하락이 멈춘 가격대(○○○)와 상승이 막힌 가격대(○○○)." }],
  });
  item.result!.explanation = "‘지지선, 저항선’: 하락이 멈춘 가격대(지지선)와 상승이 막힌 가격대(저항선). 차트를 읽는 기본이다.";
  assert.deepEqual(recapOf(item), { title: "지지선, 저항선", detail: "하락이 멈춘 가격대(지지선)와 상승이 막힌 가격대(저항선)." });
});

test("개념과 투운사 문제는 정답과 문제를 보여 준다", () => {
  const item = question({ kind: "CONCEPT", prompt: "어느 쪽이 더 싼가요?", choices: [{ id: "a", text: "A펀드" }, { id: "b", text: "비교할 수 없다" }] });
  assert.deepEqual(recapOf(item), { title: "비교할 수 없다", detail: "어느 쪽이 더 싼가요?" });
});

test("해설 꼴이 달라 용어를 못 찾으면 받은 글을 그대로 둔다", () => {
  const item = question({ passage: "가린 ○○ 글", choices: [{ id: "a", text: "가" }, { id: "b", text: "나" }] });
  item.result!.explanation = "머리가 없는 해설";
  assert.deepEqual(recapOf(item), { title: "나", detail: "가린 ○○ 글" });
});
