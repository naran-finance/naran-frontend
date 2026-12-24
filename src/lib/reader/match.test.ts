import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLexicon, namesOf } from "./lexicon.ts";
import { findHits, readArticle } from "./match.ts";
import { TERMS } from "./terms.fixture.ts";
import { READER_SAMPLES } from "../../content/readerSamples.ts";

const lexicon = buildLexicon(TERMS);
/** 글에서 찾은 말을 "적힌 말>용어" 꼴로 늘어놓는다. */
const found = (text: string) => findHits(text, lexicon).map(hit => `${hit.surface}>${hit.slug}`);
const slugs = (text: string) => findHits(text, lexicon).map(hit => hit.slug);

test("용어 이름, 풀어 쓴 이름, 영어 약어를 모두 같은 용어로 찾는다", () => {
  assert.deepEqual(found("PER이 낮다"), ["PER>per"]);
  assert.deepEqual(found("주가수익비율이 낮다"), ["주가수익비율>per"]);
  assert.deepEqual(found("상장지수펀드(ETF)에 돈이 몰렸다"), ["상장지수펀드>etf", "ETF>etf"]);
  assert.deepEqual(found("연준은 금리를 묶었다"), ["연준>fomc", "금리>base-rate"]);
});

test("짧은 영어 약어는 대소문자까지 같아야 하고 다른 낱말 속에서는 찾지 않는다", () => {
  assert.deepEqual(slugs("SUPER 세일과 per person, 그리고 Performance"), []);
  assert.deepEqual(slugs("the Fed held rates"), ["fomc"]);
  assert.deepEqual(slugs("she fed the cat"), []);
  assert.deepEqual(slugs("국내 ETFs 시장"), ["etf"]);
  assert.deepEqual(slugs("NETFLIX와 ETFX"), []);
});

test("띄어 쓴 것과 붙여 쓴 것을 같은 말로 본다", () => {
  assert.deepEqual(found("기준 금리를 내렸다"), ["기준 금리>base-rate"]);
  assert.deepEqual(found("기준금리를 내렸다"), ["기준금리>base-rate"]);
  assert.deepEqual(found("국채금리가 올랐다"), ["국채금리>treasury-yield"]);
  assert.deepEqual(found("국채 금리가 올랐다"), ["국채 금리>treasury-yield"]);
  assert.deepEqual(found("레버리지ETF는 위험하다"), ["레버리지ETF>leveraged-etf"]);
});

test("세 글자 이름은 띄어 쓴 다른 말과 섞지 않는다", () => {
  // "시장가"(시장가주문)가 "시장 가격"을 잡으면 안 된다.
  assert.deepEqual(slugs("시장 가격이 올랐다"), []);
  assert.deepEqual(slugs("시장가로 주문을 냈다"), ["market-order"]);
});

test("조사가 붙어도 찾는다", () => {
  for (const text of ["금리가 올랐다", "금리는 그대로다", "금리를 내렸다", "금리의 방향", "금리에 민감하다", "금리로 보면", "금리도 변수다", "금리입니다"]) {
    assert.deepEqual(slugs(text), ["base-rate"], text);
  }
  assert.deepEqual(found("환율이 뛰자 감자를 결정한 회사의 주식")[0], "환율>exchange-rate");
});

test("긴 이름을 먼저 고르고 그 안의 짧은 이름은 따로 잡지 않는다", () => {
  assert.deepEqual(found("국고채금리와 금리"), ["국고채금리>treasury-yield", "금리>base-rate"]);
  assert.deepEqual(found("영업이익률은 영업이익을 매출로 나눈 값"), ["영업이익률>operating-margin", "영업이익>operating-income"]);
  assert.deepEqual(found("코스피200 선물과 코스피"), ["코스피200 선물>futures", "코스피>kospi"]);
});

test("흔한 낱말과 글자가 같은 용어는 둘레의 글을 보고 가린다", () => {
  assert.deepEqual(slugs("감자 가격이 올라 식탁 물가가 걱정이다."), []);
  assert.deepEqual(slugs("회사는 주주총회에서 무상감자를 결정했다."), ["capital-reduction"]);
  assert.deepEqual(slugs("결손을 메우려고 자본금을 줄이는 감자를 단행했다."), ["capital-reduction"]);
  assert.deepEqual(slugs("명절 선물 세트가 잘 팔렸다."), []);
  assert.deepEqual(slugs("원유 선물 가격이 내렸다."), ["futures"]);
  assert.deepEqual(slugs("두 회사는 공급 계약을 체결했다."), []);
  assert.deepEqual(slugs("매수 주문이 바로 체결됐다."), ["execution"]);
});

test("옆 문장의 낱말로는 용어라고 보지 않는다", () => {
  assert.deepEqual(slugs("주식 시장이 쉬는 날이었다. 감자 가격은 올랐다."), []);
});

test("두 글자 이름은 다른 낱말의 한 토막일 때 잡지 않는다", () => {
  assert.deepEqual(slugs("복리후생이 좋은 회사"), []);
  assert.deepEqual(slugs("복리로 굴리면 불어난다"), ["compound-interest"]);
  assert.deepEqual(slugs("대출금리와 금리인상"), ["base-rate", "base-rate"]);
});

test("다른 이름에 섞인 넓은 말은 밑줄을 긋지 않는다", () => {
  // 기업가치, EV, PE, 이익률, 디스카운트, 정정, 취소는 사전의 "다른 이름"이지만 그 용어만 가리키는 말이 아니다.
  assert.deepEqual(slugs("기업가치가 올랐다는 EV 업계와 PE 업계의 평가"), []);
  assert.deepEqual(slugs("이익률이 낮아 디스카운트를 받았다"), []);
  assert.deepEqual(slugs("예약을 취소하고 날짜를 정정했다"), []);
});

test("두 용어가 똑같이 쓰는 이름은 어느 쪽인지 알 수 없어 쓰지 않는다", () => {
  assert.deepEqual(slugs("곱버스에 몰린 돈"), []);
  assert.equal(namesOf(TERMS.find(term => term.slug === "inverse-etf")!).some(name => name.key === "곱버스"), true);
});

test("숫자 가운데에서 시작하는 말은 잡지 않는다", () => {
  assert.deepEqual(slugs("수익률 1.10년물 기준"), []);
  assert.deepEqual(slugs("국고채 10년물 금리"), ["treasury-yield", "base-rate"]);
});

test("같은 용어가 여러 번 나오면 처음 것에만 밑줄을 긋고 횟수는 모두 센다", () => {
  const reading = readArticle(["금리가 올랐다. 금리가 또 올랐다.", "기준금리는 그대로다. PER은 낮다."], lexicon);
  const marked = reading.paragraphs.flat().filter(piece => piece.slug);
  assert.deepEqual(marked.map(piece => `${piece.text}>${piece.slug}`), ["금리>base-rate", "PER>per"]);
  assert.deepEqual(reading.found, [
    { slug: "base-rate", surface: "금리", count: 3, paragraph: 0 },
    { slug: "per", surface: "PER", count: 1, paragraph: 1 },
  ]);
});

test("조각을 이어 붙이면 원래 글과 똑같다", () => {
  const paragraphs = ["연준이 금리를 묶자 원/달러 환율이 내렸다.", "", "용어가 하나도 없는 문단입니다."];
  const reading = readArticle(paragraphs, lexicon);
  assert.deepEqual(reading.paragraphs.map(row => row.map(piece => piece.text).join("")), paragraphs);
});

test("예시 글 네 편에서 용어를 찾는다", () => {
  for (const sample of READER_SAMPLES) {
    const reading = readArticle(sample.body.split(/\n+/).filter(Boolean), lexicon);
    assert.ok(reading.found.length >= 2, `${sample.id}: ${reading.found.map(item => item.surface).join(", ")}`);
  }
});

test("1만 자가 넘는 글도 곧바로 끝낸다", () => {
  const sentence = "한국은행이 기준 금리를 묶자 국고채금리가 내리고 원/달러 환율은 올랐다. 감자 가격도 올랐고 PER이 낮은 회사의 주식에 매수 주문이 체결됐다. ";
  const paragraphs = Array.from({ length: 40 }, (_, index) => sentence.repeat(4) + index);
  const length = paragraphs.reduce((sum, text) => sum + text.length, 0);
  assert.ok(length > 10_000, String(length));
  readArticle(paragraphs, lexicon);
  const started = performance.now();
  const reading = readArticle(paragraphs, lexicon);
  const took = performance.now() - started;
  // 평소에는 몇 밀리초다. 느린 기계에서도 한 화면을 그리는 동안 끝나야 하므로 넉넉히 잡는다.
  assert.ok(took < 300, `${took.toFixed(1)}ms`);
  assert.equal(reading.found.find(item => item.slug === "base-rate")?.count, 160);
  assert.equal(reading.paragraphs.flat().filter(piece => piece.slug === "base-rate").length, 1);
});

test("이름이 아주 많아도 글 길이에 비례해서만 느려진다", () => {
  // 한글 음절을 골고루 써서 서로 다른 이름 3천 개를 만든다.
  const syllable = (index: number) => String.fromCharCode(0xac00 + (index * 588 + 28 * (index % 21)) % 11172);
  const many = Array.from({ length: 3000 }, (_, index) => ({ slug: `t${index}`, term: `${syllable(index)}${syllable(index * 7 + 3)}지표${index}` }));
  const big = buildLexicon([...TERMS, ...many]);
  assert.ok(big.size > 3000);
  const text = `${many[12].term}와 금리, ${many[2999].term} 그리고 `.repeat(700);
  assert.ok(text.length > 10_000);
  findHits(text, big);
  const started = performance.now();
  const hits = findHits(text, big);
  const took = performance.now() - started;
  assert.ok(took < 300, `${took.toFixed(1)}ms`);
  assert.equal(hits.filter(hit => hit.slug === "t12").length, 700);
  assert.equal(hits.filter(hit => hit.slug === "t2999").length, 700);
});
