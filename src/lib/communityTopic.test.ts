import assert from "node:assert/strict";
import { test } from "node:test";
import { topicAskHref, topicFrom, topicHeading, topicHref, topicKind, topicListHref, topicPostHref } from "./communityTopic.ts";

const params = (query: string) => new URLSearchParams(query);

test("주제는 종류마다 배우는 화면의 주소가 다르다", () => {
  assert.equal(topicHref({ type: "CONCEPT", key: "etf" }), "/learn/etf");
  assert.equal(topicHref({ type: "TERM", key: "etf" }), "/glossary/etf");
  assert.equal(topicHref({ type: "COURSE", key: "track-economy" }), "/courses/track-economy");
});

test("투운사 문항은 문항 하나를 여는 주소가 없어 투운사 첫 화면으로 간다", () => {
  assert.equal(topicHref({ type: "CERT_QUESTION", key: "am-s2-03" }), "/academy/cert-lab/questions/am-s2-03");
});

test("주제로 거른 목록과 주제를 묶은 글쓰기의 주소를 만든다", () => {
  assert.equal(topicListHref({ type: "TERM", key: "etf" }), "/community?topicType=TERM&topicKey=etf");
  assert.equal(topicAskHref({ type: "CERT_QUESTION", key: "am-s2-03" }), "/community?write=1&topicType=CERT_QUESTION&topicKey=am-s2-03");
  assert.equal(topicPostHref({ type: "TERM", key: "etf" }, "post-1"), "/community?topicType=TERM&topicKey=etf&post=post-1");
});

test("만든 주소를 다시 읽으면 같은 주제가 나온다", () => {
  for (const topic of [{ type: "CONCEPT", key: "leveraged-etf" }, { type: "CERT_QUESTION", key: "am-s3-113" }] as const) {
    assert.deepEqual(topicFrom(params(topicListHref(topic).split("?")[1])), topic);
    assert.deepEqual(topicFrom(params(topicAskHref(topic).split("?")[1])), topic);
  }
});

test("종류와 키가 함께 있고 꼴이 맞을 때만 주제로 읽는다", () => {
  assert.deepEqual(topicFrom(params("topicType=TERM&topicKey=etf")), { type: "TERM", key: "etf" });
  assert.equal(topicFrom(params("topicType=TERM")), null);
  assert.equal(topicFrom(params("topicKey=etf")), null);
  assert.equal(topicFrom(params("topicType=term&topicKey=etf")), null);
  assert.equal(topicFrom(params("topicType=NOPE&topicKey=etf")), null);
  assert.equal(topicFrom(params("topicType=toString&topicKey=etf")), null);
  assert.equal(topicFrom(params("")), null);
});

test("주소로 들어온 키에 slug에 쓰지 않는 글자가 있으면 주제로 읽지 않는다", () => {
  for (const key of ["", "../admin", "a b", "etf?x=1", "한글", "-etf", "a".repeat(121)]) {
    assert.equal(topicFrom(new URLSearchParams({ topicType: "TERM", topicKey: key })), null, key);
  }
  assert.deepEqual(topicFrom(new URLSearchParams({ topicType: "TERM", topicKey: "a".repeat(120) })), { type: "TERM", key: "a".repeat(120) });
});

test("질문 칸의 제목은 종류에 맞게 부르고, 글이 있을 때만 수를 붙인다", () => {
  assert.equal(topicHeading("CONCEPT", 3), "이 개념의 질문 3개");
  assert.equal(topicHeading("TERM", 0), "이 용어의 질문");
  assert.equal(topicHeading("CERT_QUESTION", 1), "이 문항의 질문 1개");
  assert.equal(topicHeading("COURSE", 1234), "이 과정의 질문 1,234개");
});

test("칩의 머리말은 커뮤니티에서 봐도 어디 것인지 알 수 있는 말이다", () => {
  assert.equal(topicKind("TERM"), "용어");
  assert.equal(topicKind("CONCEPT"), "개념");
  assert.equal(topicKind("CERT_QUESTION"), "투운사");
  assert.equal(topicKind("COURSE"), "과정");
});
