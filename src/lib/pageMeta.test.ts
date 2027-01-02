import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GUIDES } from "../content/guides.ts";
import {
  HOME_TITLE, SHARE_IMAGE, SITE_DESCRIPTION, brief, cleanPath, closed, conceptMeta, courseMeta, indexedPath, responseMeta, siteOrigin, slugOk, staticMeta, termMeta, pageOfResponse, withShareOrigin } from "./pageMeta.ts";

test("주소에 쓰는 이름은 영문 소문자, 숫자, 하이픈만 받는다", () => {
  for (const ok of ["per", "etf-premium-discount", "k200", "track-tax-accounts"]) assert.equal(slugOk(ok), true, ok);
  for (const bad of ["", "PER", "a b", "a/b", "../etc", "a.html", "-a", "a-", "a--b", "한글", "a".repeat(121), null, 3]) assert.equal(slugOk(bad), false, String(bad));
});

test("설명은 빈칸을 정리하고 길면 문장 끝이나 낱말 사이에서 자른다", () => {
  assert.equal(brief("  짧은\n\n설명   입니다. "), "짧은 설명 입니다.");
  const long = `${"가나다라 ".repeat(12)}끝났다. ${"마바사아 ".repeat(30)}`;
  const cut = brief(long, 100);
  assert.ok(cut.endsWith("끝났다."), cut);
  const noStop = brief("낱말 ".repeat(80), 100);
  assert.ok(noStop.length <= 100 && noStop.endsWith("…") && !noStop.endsWith(" …"), noStop);
  assert.equal(brief("붙여쓴글".repeat(60), 50).length, 50);
});

test("토막을 이어 붙일 때 문장 끝 부호가 없으면 마침표를 붙인다", () => {
  assert.equal(closed("거래소에서 거래되는 펀드 지분"), "거래소에서 거래되는 펀드 지분.");
  assert.equal(closed("이미 끝난 문장이다."), "이미 끝난 문장이다.");
  assert.equal(closed("정말?"), "정말?");
  assert.equal(closed(""), "");
});

test("용어 응답으로 제목과 설명을 만든다", () => {
  assert.deepEqual(termMeta({ term: "PER", fullName: "주가수익비율", definition: "주가가 주당순이익의 몇 배인지 나타내는 지표", explanation: "가장 먼저 보는 숫자다." }), {
    title: "PER(주가수익비율) 뜻 | 나란",
    description: "주가가 주당순이익의 몇 배인지 나타내는 지표. 가장 먼저 보는 숫자다.",
  });
  assert.equal(termMeta({ term: "배당", fullName: "배당", definition: "이익을 나눠 주는 것." })?.title, "배당 뜻 | 나란");
  assert.equal(termMeta({ term: "배당" }), null);
  assert.equal(termMeta(null), null);
  assert.equal(termMeta("글자"), null);
});

test("개념과 과정 응답으로 제목과 설명을 만든다", () => {
  assert.deepEqual(conceptMeta({ title: "ETF", summary: "거래소에서 거래되는 펀드 지분", oneLiner: "펀드의 구조에 주식의 거래 방식을 더한 상품이다." }), {
    title: "ETF | 나란",
    description: "거래소에서 거래되는 펀드 지분. 펀드의 구조에 주식의 거래 방식을 더한 상품이다.",
  });
  assert.equal(conceptMeta({ title: "ETF" })?.description, SITE_DESCRIPTION);
  assert.equal(conceptMeta({ summary: "제목이 없다" }), null);
  assert.equal(courseMeta({ title: "세금과 계좌", summary: "세금이 언제 붙는지 살펴봅니다." })?.title, "세금과 계좌 과정 | 나란");
  assert.equal(courseMeta({ title: "증권투자 입문 과정" })?.title, "증권투자 입문 과정 | 나란");
  assert.equal(courseMeta({ title: "증권 교과서" })?.title, "증권 교과서 | 나란");
  assert.equal(courseMeta({}), null);
});

test("주소만으로 정해지는 화면의 제목과 설명", () => {
  assert.deepEqual(staticMeta("/"), { title: HOME_TITLE, description: SITE_DESCRIPTION });
  assert.equal(staticMeta("/glossary/")?.title, "금융 용어 사전 | 나란");
  assert.equal(staticMeta("/privacy")?.title, "개인정보 처리방침 | 나란");
  assert.equal(staticMeta("/reader")?.title, "경제 기사 읽기 | 나란");
  assert.equal(staticMeta("/glossary/cards")?.title, "금융 용어 단어 카드 | 나란");
  const guide = GUIDES[0];
  assert.equal(staticMeta(`/guide/${guide.slug}`)?.title, `${guide.title} | 나란`);
  assert.equal(staticMeta("/guide/no-such-guide"), null);
  // 계산기는 목록이 코드에 있어 주소만으로 정한다.
  assert.equal(staticMeta("/tools")?.title, "금융 계산기 | 나란");
  assert.equal(staticMeta("/tools/deposit-interest")?.title, "예금 이자 계산기 | 나란");
  assert.ok((staticMeta("/tools/loan-repayment")?.description.length ?? 0) > 40);
  assert.equal(staticMeta("/tools/no-such-tool"), null);
  // 주문 통신 실험은 링크로 나눌 때 제 이름과 설명이 보이게 여기서 정한다.
  assert.equal(staticMeta("/protocol")?.title, "주문 통신 실험 | 나란");
  // 응답을 받아야 아는 화면과 정적 HTML을 만들지 않는 화면은 여기서 정하지 않는다.
  assert.equal(staticMeta("/glossary/per"), null);
  assert.equal(staticMeta("/today"), null);
});

test("검색에 올리는 화면만 대표 주소를 갖는다", () => {
  assert.equal(cleanPath("/glossary/per/"), "/glossary/per");
  assert.equal(cleanPath("/"), "/");
  for (const path of ["/", "/courses", "/learn", "/glossary", "/reader", "/guide", "/about", "/protocol", "/market", "/terms", "/privacy", "/academy/cert-lab", "/academy/cert-lab/notes", "/academy/cert-lab/notes/bond", "/academy/cert-lab/formulas"]) assert.equal(indexedPath(path), path);
  assert.equal(indexedPath("/glossary/per/"), "/glossary/per");
  assert.equal(indexedPath("/learn/etf"), "/learn/etf");
  assert.equal(indexedPath("/courses/track-tax-accounts"), "/courses/track-tax-accounts");
  assert.equal(indexedPath("/tools"), "/tools");
  assert.equal(indexedPath("/tools/savings-interest/"), "/tools/savings-interest");
  assert.equal(indexedPath("/tools/no-such-tool"), null);
  for (const path of ["/today", "/me", "/admin", "/login", "/settings", "/courses/mine", "/funds/069500", "/learn/Bad_Slug", "/glossary/a/b", "/nope", "/academy/cert-lab/questions/am-s1-03"]) {
    assert.equal(indexedPath(path), null, path);
  }
});

test("지금 보는 화면의 응답일 때만 제목을 바꾼다", () => {
  const term = { term: "PER", definition: "주가를 주당순이익으로 나눈 값." };
  assert.equal(responseMeta("/glossary/per", "/glossary/terms/per", term)?.title, "PER 뜻 | 나란");
  assert.equal(responseMeta("/glossary/per/", "/glossary/terms/per", term)?.title, "PER 뜻 | 나란");
  assert.equal(responseMeta("/glossary/pbr", "/glossary/terms/per", term), null);
  assert.equal(responseMeta("/glossary", "/glossary/terms", { terms: [] }), null);
  assert.equal(responseMeta("/learn/etf", "/learning/concepts/etf", { title: "ETF" })?.title, "ETF | 나란");
  assert.equal(responseMeta("/learn/etf", "/learning/tree", { roots: [] }), null);
  assert.equal(responseMeta("/courses/track-basics", "/learning/courses/track-basics", { title: "기초" })?.title, "기초 과정 | 나란");
  assert.equal(responseMeta("/courses/track-basics", "/me/courses/track-basics", { title: "기초" })?.title, "기초 과정 | 나란");
  assert.equal(responseMeta("/courses/mine", "/me/courses/mine", { title: "내 과정" }), null);
  assert.equal(responseMeta("/academy/cert-lab/notes/bond", "/cert/asset-manager/notes/bond", { name: "채권", asks: ["듀레이션을 물어요."] })?.title, "채권 핵심 정리 | 나란");
  assert.equal(responseMeta("/today", "/daily/today", { title: "오늘" }), null);
});

test("SITE_URL에서 사이트 주소만 꺼낸다", () => {
  assert.equal(siteOrigin("https://naran.example/"), "https://naran.example");
  assert.equal(siteOrigin(" https://naran.example/some/path?x=1 "), "https://naran.example");
  assert.equal(siteOrigin("http://localhost:5173"), "http://localhost:5173");
  for (const bad of [undefined, "", "   ", "naran.example", "ftp://naran.example", "javascript:alert(1)"]) assert.equal(siteOrigin(bad), null, String(bad));
});

test("상세 응답의 경로에서 그 내용을 보여 주는 화면을 찾는다", () => {
  assert.equal(pageOfResponse("/glossary/terms/per"), "/glossary/per");
  assert.equal(pageOfResponse("/learning/concepts/etf"), "/learn/etf");
  assert.equal(pageOfResponse("/learning/courses/track-basics"), "/courses/track-basics");
  assert.equal(pageOfResponse("/me/courses/track-basics"), "/courses/track-basics");
  assert.equal(pageOfResponse("/cert/asset-manager/notes/bond"), "/academy/cert-lab/notes/bond");
  for (const other of ["/cert/asset-manager/notes", "/cert/asset-manager/notes/search", "/cert/asset-manager/notes/progress", "/glossary/terms", "/learning/concepts/etf/quiz", "/me/courses", "/community/posts/1"]) assert.equal(pageOfResponse(other), null);
});

const INDEX = readFileSync(new URL("../../index.html", import.meta.url), "utf8");

test("공유 그림은 1200x630 PNG이고 300KB보다 작다", () => {
  const file = readFileSync(new URL(`../../public${SHARE_IMAGE.path}`, import.meta.url));
  assert.equal(file.toString("latin1", 1, 4), "PNG");
  assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [SHARE_IMAGE.width, SHARE_IMAGE.height]);
  assert.deepEqual([SHARE_IMAGE.width, SHARE_IMAGE.height], [1200, 630]);
  assert.ok(file.length < 300 * 1024, String(file.length));
});

test("index.html의 공유 그림 태그는 같은 값이고 사이트 주소가 있으면 절대 주소가 된다", () => {
  const tags = (origin: string) => [
    `<meta property="og:image" content="${origin}${SHARE_IMAGE.path}" />`,
    `<meta property="og:image:width" content="${SHARE_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${SHARE_IMAGE.height}" />`,
    `<meta property="og:image:alt" content="${SHARE_IMAGE.alt}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  for (const tag of tags("")) assert.ok(INDEX.includes(tag), tag);
  const out = withShareOrigin(INDEX, siteOrigin("https://naran.example/"));
  for (const tag of tags("https://naran.example")) assert.ok(out.includes(tag), tag);
  assert.equal(withShareOrigin(out, "https://naran.example"), out);
  assert.equal(withShareOrigin(INDEX, null), INDEX);
});
