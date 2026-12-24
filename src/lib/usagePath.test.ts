import assert from "node:assert/strict";
import { test } from "node:test";
import { refHost, searchKind, shareKind, usagePath } from "./usagePath.ts";

test("주소에서 물음표와 샵 뒤가 떨어진다", () => {
  assert.equal(usagePath("/glossary?q=삼성전자"), "/glossary");
  assert.equal(usagePath("/glossary/per?from=search#quiz"), "/glossary/per");
  assert.equal(usagePath("/reset-password?token=abc.def.ghi"), "/reset-password");
  assert.equal(usagePath("/verify-email#token=secret"), "/verify-email");
  assert.equal(usagePath("/"), "/");
  assert.equal(usagePath("/today/"), "/today");
});

test("용어, 개념, 과정, 상품의 이름은 그대로 남는다", () => {
  assert.equal(usagePath("/glossary/price-to-earnings-ratio"), "/glossary/price-to-earnings-ratio");
  assert.equal(usagePath("/learn/kospi200-futures"), "/learn/kospi200-futures");
  assert.equal(usagePath("/courses/track-tax-accounts"), "/courses/track-tax-accounts");
  assert.equal(usagePath("/funds/069500"), "/funds/069500");
  assert.equal(usagePath("/funds/SMP014"), "/funds/SMP014");
  assert.equal(usagePath("/academy/cert-lab"), "/academy/cert-lab");
});

test("사람마다 다른 번호는 틀 이름으로 바뀐다", () => {
  assert.equal(usagePath("/result/3f2c1a9e-6b7d-4c1e-9f00-aa11bb22cc33"), "/result/:assessmentId");
  assert.equal(usagePath("/explore/12345"), "/explore/:assessmentId");
  assert.equal(usagePath("/replay/3f2c1a9e-6b7d-4c1e-9f00-aa11bb22cc33?step=2"), "/replay/:sessionId");
  assert.equal(usagePath("/product/88"), "/product/:productId");
  assert.equal(usagePath("/community/4021"), "/community/:postId");
  assert.equal(usagePath("/somewhere/3f2c1a9e-6b7d-4c1e-9f00-aa11bb22cc33"), "/somewhere/:id");
});

test("이름처럼 보이지 않는 칸은 싣지 않는다", () => {
  assert.equal(usagePath("/invite/minsu@example.com"), "/invite/:id");
  assert.equal(usagePath("/glossary/%EC%82%BC%EC%84%B1%EC%A0%84%EC%9E%90"), "/glossary/:id");
  assert.equal(usagePath("/glossary/삼성전자 주가"), "/glossary/:id");
  assert.equal(usagePath("/reset-password/eyJhbGciOiJIUzI1NiJ9a8f3k2j5h7g9"), "/reset-password/:id");
  assert.equal(usagePath("/call/01012345678"), "/call/:id");
  assert.equal(usagePath("/x/a.b"), "/x/:id");
  for (const leaked of ["minsu", "example.com", "삼성", "eyJ", "0101234"]) {
    for (const raw of ["/invite/minsu@example.com", "/glossary/삼성전자", "/t/eyJhbGciOiJIUzI1NiJ9a8f3k2j5h7g9", "/call/01012345678"]) {
      assert.ok(!usagePath(raw)?.includes(leaked), `${raw}에서 ${leaked}가 새면 안 된다`);
    }
  }
});

test("운영 화면과 서비스 밖 주소는 보내지 않는다", () => {
  assert.equal(usagePath("/admin"), null);
  assert.equal(usagePath("/admin/cert?tab=queue"), null);
  assert.equal(usagePath("//evil.example/path"), null);
  assert.equal(usagePath("https://example.com/x"), null);
  assert.equal(usagePath(""), null);
  assert.equal(usagePath("/administrator"), "/administrator");
});

test("주소는 120자를 넘지 않는다", () => {
  const long = `/${Array.from({ length: 40 }, () => "abcde").join("/")}`;
  assert.ok(long.length > 120);
  assert.equal(usagePath(long)?.length, 120);
});

test("들어온 곳은 호스트 이름만 남고 검색어는 떨어진다", () => {
  assert.equal(refHost("https://search.naver.com/search.naver?query=삼성전자+주가", "naran.example"), "search.naver.com");
  assert.equal(refHost("https://www.Google.com/search?q=per+뜻", "naran.example"), "google.com");
  assert.equal(refHost("https://m.blog.naver.com/someone/223000000000", "naran.example"), "m.blog.naver.com");
});

test("우리 서비스에서 온 것과 주소가 아닌 것은 들어온 곳으로 적지 않는다", () => {
  assert.equal(refHost("https://naran.example/glossary?q=per", "naran.example"), undefined);
  assert.equal(refHost("https://www.naran.example/", "naran.example:443"), undefined);
  assert.equal(refHost("http://localhost:5173/today", "localhost:5173"), undefined);
  assert.equal(refHost("", "naran.example"), undefined);
  assert.equal(refHost("android-app://com.example.app/", "naran.example"), undefined);
  assert.equal(refHost("not a url", "naran.example"), undefined);
  assert.equal(refHost(`https://${"a".repeat(41)}.example/`, "naran.example"), undefined);
});

test("검색 결과의 종류는 정해 둔 이름만 나오고 검색어를 담지 않는다", () => {
  assert.equal(searchKind("/glossary/per"), "term");
  assert.equal(searchKind("/learn/etf-basics"), "concept");
  assert.equal(searchKind("/learn?concept=etf-basics"), "concept");
  assert.equal(searchKind("/funds/069500"), "fund");
  assert.equal(searchKind("/guide/first-etf"), "guide");
  assert.equal(searchKind("/glossary?q=삼성전자"), "more");
  assert.equal(searchKind("/funds?q=minsu%40example.com"), "more");
  assert.equal(searchKind("/glossary"), "page");
  assert.equal(searchKind("/glossary/cards"), "page");
  assert.equal(searchKind("/learn"), "page");
  assert.equal(searchKind("/today"), "page");
  assert.equal(searchKind(null), "page");
});

test("공유한 것의 종류는 주소의 첫 칸이다", () => {
  assert.equal(shareKind("/today"), "today");
  assert.equal(shareKind("/community/4021"), "community");
  assert.equal(shareKind("/glossary/per?x=1"), "glossary");
  assert.equal(shareKind("/"), "home");
  assert.equal(shareKind("/minsu@example.com"), "home");
});
