import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_CHARS, charCount, cleanArticle, isClutter, looksLikeHtml, pastedText, textFromHtml } from "./clean.ts";

test("문단을 살리고 빈 줄과 겹친 빈칸을 정리한다", () => {
  const raw = "  첫 문단입니다.   금리가  올랐습니다.  \r\n\r\n\r\n\r\n둘째 문단입니다.\n\n\t\n셋째\u00a0문단입니다.";
  assert.deepEqual(cleanArticle(raw).paragraphs, ["첫 문단입니다. 금리가 올랐습니다.", "둘째 문단입니다.", "셋째 문단입니다."]);
});

test("딸려 온 단추 글과 안내 줄을 빼고 몇 줄을 뺐는지 알려 준다", () => {
  const raw = [
    "한국은행이 기준금리를 그대로 두었다.",
    "광고",
    "공유하기",
    "글자크기 설정",
    "입력 2026.01.02 09:00",
    "물가가 아직 높다는 판단이다.",
    "▶ 관련기사 더 보기",
    "관련 기사",
    "-----",
    "ⓒ 예시일보 무단 전재 및 재배포 금지",
  ].join("\n");
  const cleaned = cleanArticle(raw);
  assert.deepEqual(cleaned.paragraphs, ["한국은행이 기준금리를 그대로 두었다.", "물가가 아직 높다는 판단이다."]);
  assert.equal(cleaned.removed, 8);
});

test("빼지 않고 보기를 고르면 빈 줄만 정리한다", () => {
  const cleaned = cleanArticle("본문입니다.\n\n광고\n공유하기", false);
  assert.deepEqual(cleaned.paragraphs, ["본문입니다.", "광고", "공유하기"]);
  assert.equal(cleaned.removed, 0);
});

test("본문에 든 같은 낱말은 빼지 않는다", () => {
  assert.equal(isClutter("광고"), true);
  assert.equal(isClutter("광고 매출이 크게 늘었다."), false);
  assert.equal(isClutter("구독"), true);
  assert.equal(isClutter("구독 경제가 커지고 있다."), false);
  assert.equal(isClutter("다음"), true);
  assert.equal(isClutter("다음 회의는 2월에 열린다."), false);
  assert.equal(isClutter("댓글 12"), true);
  assert.equal(isClutter("3.5%"), true);
  assert.equal(isClutter("금리 3.5%"), false);
});

test("긴 줄은 저작권이라는 말이 들어 있어도 본문으로 본다", () => {
  const line = "저작권자의 허락 없이 음원을 쓰는 일이 늘면서 음악 회사들의 매출이 줄었다는 분석이 나왔고, 업계는 정부와 국회에 하루빨리 대책을 마련해 달라고 요구했다고 밝혔다.";
  assert.ok(line.length > 80);
  assert.equal(isClutter(line), false);
});

test("폭에 맞춰 줄이 끊긴 글은 빈 줄로 나뉜 덩어리를 한 문단으로 잇는다", () => {
  const raw = [
    "한국은행이 기준금리를 연 3.50%로 그대로 두기로",
    "했다. 물가 오름세가 느려졌지만 아직 목표보다",
    "높다는 판단에서다. 시장에서는 하반기에 금리를",
    "내릴 수 있다는 기대가 나온다.",
    "",
    "원/달러 환율은 장 초반 오르다가 오후 들어",
    "내림세로 돌아섰다. 수입 물가에 부담이 줄어들",
    "것이라는 전망도 있다.",
  ].join("\n");
  const cleaned = cleanArticle(raw);
  assert.equal(cleaned.paragraphs.length, 2);
  assert.ok(cleaned.paragraphs[0].startsWith("한국은행이 기준금리를 연 3.50%로 그대로 두기로 했다."));
  assert.ok(cleaned.paragraphs[1].endsWith("줄어들 것이라는 전망도 있다."));
});

test("보통 글은 줄마다 한 문단이다", () => {
  const raw = "첫 문단은 여기서 끝납니다.\n둘째 문단도 여기서 끝납니다.\n셋째 문단입니다.";
  assert.equal(cleanArticle(raw).paragraphs.length, 3);
});

test("너무 긴 글은 자르고 자른 글자 수를 알려 준다", () => {
  const cleaned = cleanArticle("가".repeat(MAX_CHARS + 123));
  assert.equal(charCount(cleaned.paragraphs), MAX_CHARS);
  assert.equal(cleaned.cut, 123);
  assert.equal(cleanArticle("짧은 글").cut, 0);
});

test("빈 글은 빈 문단 목록이다", () => {
  assert.deepEqual(cleanArticle("  \n\n \t ").paragraphs, []);
  assert.deepEqual(cleanArticle("").paragraphs, []);
});

test("HTML에서는 글자만 꺼내고 문단 태그는 줄바꿈으로 바꾼다", () => {
  const html = "<div><h1>제목</h1><p>첫 <b>문단</b>입니다.</p><p>둘째&nbsp;문단 &amp; 끝&#33;</p><ul><li>하나</li><li>둘</li></ul></div>";
  assert.deepEqual(cleanArticle(textFromHtml(html)).paragraphs, ["제목", "첫 문단입니다.", "둘째 문단 & 끝!", "하나", "둘"]);
});

test("스크립트와 스타일, 주석의 내용은 버리고 태그는 글자로 남기지 않는다", () => {
  const html = "<p>본문</p><script>alert('x')</script><style>p{color:red}</style><!-- 숨은 글 --><img src=x onerror=alert(1)><a href=\"javascript:alert(1)\">링크 글</a>";
  const text = textFromHtml(html);
  assert.equal(/alert|color|숨은|onerror|javascript|</.test(text), false);
  assert.deepEqual(cleanArticle(text).paragraphs, ["본문", "링크 글"]);
});

test("글자로 붙여 넣은 것이 있으면 그것을 쓰고, HTML 원문이면 글자만 꺼낸다", () => {
  assert.equal(pastedText("그냥 글", "<p>다른 글</p>"), "그냥 글");
  assert.equal(cleanArticle(pastedText("", "<p>첫 문단</p><p>둘째 문단</p>")).paragraphs.length, 2);
  assert.deepEqual(cleanArticle(pastedText("<p>첫 문단</p><p>둘째 문단</p>", "")).paragraphs, ["첫 문단", "둘째 문단"]);
  assert.equal(pastedText("  ", "  "), "");
});

test("부등호가 든 보통 글은 HTML로 보지 않는다", () => {
  assert.equal(looksLikeHtml("PER < 10 이고 ROE > 15 인 회사"), false);
  assert.equal(looksLikeHtml("<p>하나</p>"), true);
  assert.equal(pastedText("a < b 이고 b > c", ""), "a < b 이고 b > c");
});
