import { ABOUT_LEAD } from "../content/about.ts";
import { GUIDES } from "../content/guides.ts";
import { SERIES_COPY } from "../content/marketSeries.ts";
import { toolInfo } from "./tools/list.ts";

/**
 * 검색 결과와 공유 미리 보기에 나오는 화면 제목과 설명.
 * 브라우저(PageTitle)와 빌드할 때 만드는 정적 HTML(scripts/prerender.mjs)이 같은 값을 쓴다.
 * 개수처럼 내용이 늘면 달라지는 값은 여기 적지 않는다.
 */

export const SITE_NAME = "나란";
export const HOME_TITLE = "나란, 하루 5문제로 배우는 금융";
/** index.html의 설명과 같은 문장이다. */
export const SITE_DESCRIPTION =
  "하루 5문제와 해설로 금융 용어와 개념을 익히고, 가려진 차트로 판단을 연습하는 교육 서비스예요. 매매를 권하지 않아요.";
/** 공유 미리 보기의 큰 그림. index.html의 태그와 같은 값이다. 그림은 scripts/share-image.mjs로 만든다. */
export const SHARE_IMAGE = { path: "/images/share.png", width: 1200, height: 630, alt: "나란, 하루 5문제로 배우는 금융. 도토리를 든 다람쥐 도란" };
/** 틀(index.html)에 적힌 공유 그림의 주소를 절대 주소로 바꾼다. 미리 보기를 만드는 쪽은 상대 주소를 읽지 못하는 곳이 많다. */
export const withShareOrigin = (page: string, site: string | null) =>
  site ? page.replaceAll(`content="${SHARE_IMAGE.path}"`, () => `content="${site}${SHARE_IMAGE.path}"`) : page;

export interface PageMeta {
  /** 브라우저 탭과 검색 결과에 나오는 제목 전체 */
  title: string;
  description: string;
}

export const pageTitle = (name: string) => `${name} | ${SITE_NAME}`;

/** 주소에 쓰는 이름. 영문 소문자와 숫자를 하이픈으로 이은 것만 받는다. */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugOk = (value: unknown): value is string => typeof value === "string" && value.length <= 120 && SLUG.test(value);

/** 설명 한 토막. 줄바꿈과 겹친 빈칸을 정리하고, 길면 문장이 끝나는 곳이나 낱말 사이에서 자른다. */
export function brief(text: string, max = 150): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const head = flat.slice(0, max);
  const sentence = head.lastIndexOf(". ");
  if (sentence >= max * 0.4) return head.slice(0, sentence + 1);
  const word = head.lastIndexOf(" ");
  return `${head.slice(0, word > max * 0.4 ? word : max - 1).trim()}…`;
}

/** 문장 끝 부호가 없는 토막에 마침표를 붙인다. 짧은 구를 문장과 이어 붙일 때 쓴다. */
export const closed = (value: string) => (value === "" || /[.!?…]$/.test(value) ? value : `${value}.`);

/** 정적 HTML을 만드는 화면 가운데 주소만으로 제목과 설명이 정해지는 것 */
const FIXED: Record<string, PageMeta> = {
  "/": { title: HOME_TITLE, description: SITE_DESCRIPTION },
  "/courses": {
    title: pageTitle("금융 개념 과정"),
    description: "금융 개념을 주제별 과정으로 묶었어요. 순서대로 읽고 확인 문제로 이해했는지 확인해요.",
  },
  "/learn": {
    title: pageTitle("전체 개념"),
    description: "나란에서 배울 수 있는 금융 개념을 한눈에 볼 수 있어요. 개념마다 쉬운 설명과 확인 문제가 있어요.",
  },
  "/glossary": {
    title: pageTitle("금융 용어 사전"),
    description: "주식과 금융 용어를 쉬운 말로 풀었어요. 뜻, 계산식, 예시, 헷갈리기 쉬운 점을 함께 볼 수 있어요.",
  },
  "/glossary/cards": {
    title: pageTitle("금융 용어 단어 카드"),
    description: "금융 용어를 카드로 넘기며 외워요. 뜻을 보고 말을 떠올린 다음 뒤집어 확인하고, 헷갈린 말만 다시 볼 수 있어요. 가입하지 않아도 쓸 수 있어요.",
  },
  "/reader": {
    title: pageTitle("경제 기사 읽기"),
    description: "경제 기사를 붙여 넣으면 금융 용어에 밑줄을 긋고 그 자리에서 뜻과 예시를 풀어 줘요. 붙여 넣은 글은 서버로 보내지 않아요.",
  },
  "/protocol": {
    title: pageTitle("주문 통신 실험"),
    description: "가상 주문을 보내 증권사와 거래소가 주고받는 FIX 4.4 전문을 차례로 봐요. 메시지가 사라지거나 깨지는 상황을 골라, 양쪽 기록이 다시 맞는 과정을 확인해요.",
  },
  "/tools": {
    title: pageTitle("금융 계산기"),
    description: "예금과 적금 이자, 대출 상환, 투자 비용, 환전 비용을 가입 없이 바로 계산해요. 계산식과 자주 하는 오해를 함께 볼 수 있어요.",
  },
  "/guide": {
    title: pageTitle("ETF 가이드"),
    description: "ETF를 처음 고를 때 알아 두면 좋은 구조와 비용 이야기예요.",
  },
  "/about": {
    title: pageTitle("서비스 소개"),
    description: `${ABOUT_LEAD} 매매 주문을 받지 않고 종목을 권하지 않아요.`,
  },
  "/academy/cert-lab": {
    title: pageTitle("투자자산운용사 시험 대비 문제"),
    description: "투자자산운용사(투운사) 시험 범위를 과목별 문제와 모의고사로 연습해요. 채점하면 문항마다 근거로 삼은 조문과 해설을 볼 수 있어요.",
  },
  "/academy/cert-lab/notes": {
    title: pageTitle("투자자산운용사 핵심 정리"),
    description: "투자자산운용사(투운사) 시험에서 꼭 외울 것, 헷갈리는 것의 비교표, 자주 나오는 함정을 단원별로 짧게 정리했어요. 항목마다 근거로 삼은 조문과 자료를 볼 수 있어요.",
  },
  "/academy/cert-lab/formulas": {
    title: pageTitle("투자자산운용사 공식집"),
    description: "투자자산운용사(투운사) 시험의 계산 공식을 모았어요. 기호의 뜻, 언제 쓰는지, 숫자를 넣어 끝까지 푼 예, 단위와 부호에서 틀리기 쉬운 곳을 함께 봐요.",
  },
  "/market": {
    title: pageTitle("시장 지표"),
    description: "환율, 미국 금리, 미국 물가가 지금 얼마이고 한 달 전, 1년 전과 얼마나 다른지 봐요. 지표마다 출처와 기준일을 적어요.",
  },
  "/market/calendar": {
    title: pageTitle("경제 일정"),
    description: "금리 결정과 물가, 성장 발표가 언제인지 한국 시각으로 보여 드려요. 무엇을 발표하고 왜 기다리는지 먼저 읽고, 달력 파일로 받아 둘 수 있어요.",
  },
  ...Object.fromEntries(SERIES_COPY.map(series => [`/market/${series.id}`, {
    title: pageTitle(`${series.name} 추이`),
    description: `${series.short} 1년부터 수십 년까지의 값을 그림과 표로 보고, 읽는 법을 배워요.`,
  }])),
  "/terms": { title: pageTitle("이용약관"), description: "나란을 쓰는 규칙을 적었어요." },
  "/privacy": { title: pageTitle("개인정보 처리방침"), description: "나란이 받는 정보와 그 정보를 지키는 방법을 적었어요." },
};

/** 목록이 있는 화면과 그 아래 상세 화면의 주소 머리 */
const DETAIL_BASES = ["/courses", "/learn", "/glossary", "/guide", "/tools", "/academy/cert-lab/notes"] as const;
/** 과정 주소 자리에 있지만 계정마다 내용이 다른 화면 */
const PERSONAL = new Set(["/courses/mine"]);

/** 단원 정리와 같은 자리에 있지만 단원이 아닌 API */
const NOTE_APIS = new Set(["search", "progress"]);

/** 끝의 빗금을 뗀 경로. 맨 위는 "/"로 둔다. */
export const cleanPath = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : "/");

/** 상세 화면이면 목록 주소와 이름을 돌려준다. */
function detailOf(path: string): { base: (typeof DETAIL_BASES)[number]; slug: string } | null {
  for (const base of DETAIL_BASES) {
    if (!path.startsWith(`${base}/`)) continue;
    const slug = path.slice(base.length + 1);
    return slugOk(slug) && !PERSONAL.has(path) ? { base, slug } : null;
  }
  return null;
}

/**
 * 검색에 올리는 화면이면 대표 주소(canonical)로 쓸 경로를, 아니면 null을 돌려준다. 정적 HTML을 만드는 화면과 같다.
 * 여기에 없는 화면에는 대표 주소를 달지 않는다. 물음표 뒤가 내용을 정하는 화면까지 한 주소로 묶이면 안 된다.
 */
export function indexedPath(pathname: string): string | null {
  const path = cleanPath(pathname);
  if (path in FIXED) return path;
  const detail = detailOf(path);
  // 계산기는 목록이 코드에 있어 없는 주소를 바로 가려낸다. 넣은 값(물음표 뒤)이 달라도 같은 화면이라 한 주소로 묶는다.
  if (detail?.base === "/tools") return toolInfo(detail.slug) ? path : null;
  return detail ? path : null;
}

/** SITE_URL에서 사이트 주소(https://이름)만 꺼낸다. 비었거나 http(s) 주소가 아니면 null이다. */
export function siteOrigin(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

/** 주소만 보고 정할 수 있는 제목과 설명. 모르는 주소면 null이다. */
export function staticMeta(pathname: string): PageMeta | null {
  const path = cleanPath(pathname);
  if (path in FIXED) return FIXED[path];
  const detail = detailOf(path);
  if (detail?.base === "/tools") {
    const tool = toolInfo(detail.slug);
    return tool ? toolMeta(tool) : null;
  }
  if (detail?.base !== "/guide") return null;
  const guide = GUIDES.find(item => item.slug === detail.slug);
  return guide ? guideMeta(guide) : null;
}

export function toolMeta(tool: { name: string; description: string }): PageMeta {
  return { title: pageTitle(tool.name), description: brief(tool.description) };
}

export function guideMeta(guide: { title: string; lead: string }): PageMeta {
  return { title: pageTitle(guide.title), description: brief(guide.lead) };
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** 용어 상세 응답(GET /glossary/terms/{slug})으로 만든다. 모양이 다르면 null이다. */
export function termMeta(term: unknown): PageMeta | null {
  const body = term as { term?: unknown; fullName?: unknown; definition?: unknown; explanation?: unknown } | null;
  const name = text(body?.term);
  const definition = text(body?.definition);
  if (!name || !definition) return null;
  const full = text(body?.fullName);
  return {
    title: pageTitle(`${name}${full && full !== name ? `(${full})` : ""} 뜻`),
    description: brief([definition, text(body?.explanation)].filter(Boolean).map(closed).join(" ")),
  };
}

/** 개념 상세 응답(GET /learning/concepts/{slug})으로 만든다. */
export function conceptMeta(concept: unknown): PageMeta | null {
  const body = concept as { title?: unknown; summary?: unknown; oneLiner?: unknown } | null;
  const title = text(body?.title);
  if (!title) return null;
  const line = [text(body?.summary), text(body?.oneLiner)].filter(Boolean).map(closed).join(" ");
  return { title: pageTitle(title), description: brief(line || SITE_DESCRIPTION) };
}

/** 과정 응답(GET /learning/courses/{id})으로 만든다. 같은 이름의 개념과 헷갈리지 않게 과정이라고 붙인다. */
export function courseMeta(course: unknown): PageMeta | null {
  const body = course as { title?: unknown; summary?: unknown } | null;
  const title = text(body?.title);
  if (!title) return null;
  return {
    title: pageTitle(/(과정|교과서)$/.test(title) ? title : `${title} 과정`),
    description: brief(text(body?.summary) || SITE_DESCRIPTION),
  };
}

/** 단원 정리 응답(GET /cert/asset-manager/notes/{slug})으로 만든다. */
export function chapterMeta(chapter: unknown): PageMeta | null {
  const body = chapter as { name?: unknown; asks?: unknown } | null;
  const name = text(body?.name);
  if (!name) return null;
  const asks = Array.isArray(body?.asks) ? body.asks.map(text).filter(Boolean).join(" ") : "";
  return { title: pageTitle(`${name} 핵심 정리`), description: brief(asks || SITE_DESCRIPTION) };
}

/** 상세 응답의 API 경로(물음표 앞까지)를 그 내용을 보여 주는 화면의 주소로 바꾼다. 상세 응답이 아니면 null이다. */
export function pageOfResponse(apiPath: string): string | null {
  const note = /^\/cert\/asset-manager\/notes\/([^/]+)$/.exec(apiPath)?.[1];
  if (note) return slugOk(note) && !NOTE_APIS.has(note) ? `/academy/cert-lab/notes/${note}` : null;
  const match = /^\/(glossary\/terms|learning\/concepts|learning\/courses|me\/courses)\/([^/]+)$/.exec(apiPath);
  if (!match) return null;
  const base = match[1] === "glossary/terms" ? "/glossary" : match[1] === "learning/concepts" ? "/learn" : "/courses";
  return slugOk(match[2]) ? `${base}/${match[2]}` : null;
}

/**
 * 상세 화면이 받은 응답으로 제목과 설명을 정한다. 지금 보는 화면의 응답이 아니면 null이다.
 * apiPath는 물음표 앞까지의 API 경로다.
 */
export function responseMeta(pathname: string, apiPath: string, body: unknown): PageMeta | null {
  const detail = detailOf(cleanPath(pathname));
  if (!detail) return null;
  const { base, slug } = detail;
  if (base === "/glossary" && apiPath === `/glossary/terms/${slug}`) return termMeta(body);
  if (base === "/learn" && apiPath === `/learning/concepts/${slug}`) return conceptMeta(body);
  if (base === "/academy/cert-lab/notes" && apiPath === `/cert/asset-manager/notes/${slug}`) return chapterMeta(body);
  if (base === "/courses" && (apiPath === `/learning/courses/${slug}` || apiPath === `/me/courses/${slug}`)) return courseMeta(body);
  return null;
}
