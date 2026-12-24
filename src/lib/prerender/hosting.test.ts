import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * firebase.json의 응답 머리글 규칙을 확인한다. 정적 HTML은 dist/<주소>/index.html로 나가므로
 * "/index.html"에만 no-cache를 주면 걸리지 않는다. 그러면 배포 뒤에도 옛 HTML이 지워진 옛 자산을 가리킨다.
 */

interface Rule {
  source: string;
  headers: { key: string; value: string }[];
}

const ROOT = path.resolve(import.meta.dirname, "../../..");
const hosting = JSON.parse(readFileSync(path.join(ROOT, "firebase.json"), "utf8")).hosting as {
  headers: Rule[];
  rewrites: Record<string, unknown>[];
  trailingSlash?: boolean;
  cleanUrls?: boolean;
};

/** Hosting의 글롭과 같게 본다: 맨 앞의 !는 뒤집기, 빗금으로 시작하지 않는 규칙은 어느 깊이에서나 맞는다. */
function matches(source: string, requestPath: string): boolean {
  if (source.startsWith("!")) return !matches(source.slice(1), requestPath);
  return path.posix.matchesGlob(requestPath, source.startsWith("/") ? source : `/${source}`);
}

/** 요청 경로에 붙는 머리글. 여러 규칙이 걸리면 뒤 규칙이 같은 이름을 덮는다. */
function headersFor(requestPath: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rule of hosting.headers) {
    if (!matches(rule.source, requestPath)) continue;
    for (const header of rule.headers) out[header.key] = header.value;
  }
  return out;
}

const cache = (requestPath: string) => headersFor(requestPath)["Cache-Control"];

test("HTML 문서는 어느 주소로 나가든 다시 확인하게 한다", () => {
  const documents = [
    "/", "/index.html", "/glossary", "/glossary/per", "/learn/etf", "/courses/track-tax-accounts", "/guide/what-is-etf", "/academy/cert-lab",
    "/privacy", "/glossary/per/index.html", "/glossary/per/",
    // 정적 HTML이 없어 함께 쓰는 틀(index.html)을 받는 주소
    "/today", "/me", "/admin", "/funds/069500", "/no/such/page",
  ];
  for (const document of documents) assert.equal(cache(document), "no-cache", document);
});

test("지문이 붙은 자산은 길게 둔다", () => {
  for (const asset of ["/assets/index-BVspgwk8.js", "/assets/index-BNfw-IRl.css", "/assets/mascot-a1b2c3.png", "/assets/chunks/x.js"]) {
    assert.equal(cache(asset), "public, max-age=31536000, immutable", asset);
  }
});

test("API 응답의 캐시 머리글은 건드리지 않는다", () => {
  for (const api of ["/api/learning/tree", "/api/glossary/terms/per", "/api/events", "/api/auth/session"]) assert.equal(cache(api), undefined, api);
});

test("이름이 바뀌지 않는 파일은 다시 확인하고, 그림은 한 시간 둔다", () => {
  for (const file of ["/theme-init.js", "/tradingview-chart.js", "/tradingview-chart.html", "/robots.txt", "/sitemap.xml", "/manifest.webmanifest"]) {
    assert.equal(cache(file), "no-cache", file);
  }
  for (const image of ["/favicon.svg", "/icons/app-512.png", "/brand/mascot-hero.png", "/images/finance-campus.webp", "/images/share.png"]) assert.equal(cache(image), "max-age=3600", image);
});

test("보안 머리글 규칙은 그대로다", () => {
  const [security] = hosting.headers;
  assert.equal(security.source, "**");
  assert.deepEqual(security.headers.map(header => header.key), [
    "Strict-Transport-Security", "X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Content-Security-Policy",
  ]);
  for (const requestPath of ["/", "/glossary/per", "/assets/index.js", "/api/learning/tree", "/icons/app-512.png"]) {
    const headers = headersFor(requestPath);
    assert.equal(headers["X-Frame-Options"], "DENY", requestPath);
    assert.equal(headers["X-Content-Type-Options"], "nosniff", requestPath);
    assert.ok(headers["Content-Security-Policy"].includes("script-src 'self'"), requestPath);
    assert.ok(headers["Strict-Transport-Security"], requestPath);
  }
  // 차트를 담는 문서만 같은 출처의 iframe을 허용한다(기존 동작).
  assert.equal(headersFor("/tradingview-chart.html")["X-Frame-Options"], "SAMEORIGIN");
});

test("정적 HTML은 빗금 없는 주소로 나가고, 없는 주소는 앱이 받는다", () => {
  // false면 /glossary/per가 glossary/per/index.html을 바로 주고, 빗금이 붙은 주소는 빗금 없는 쪽으로 돌린다.
  assert.equal(hosting.trailingSlash, false);
  assert.equal(hosting.cleanUrls, undefined);
  assert.deepEqual(hosting.rewrites, [
    { source: "/api/**", run: { serviceId: "naran-backend", region: "asia-northeast3" } },
    { source: "**", destination: "/index.html" },
  ]);
});
