/**
 * 커뮤니티 글을 묶는 배우는 내용(주제)의 주소를 만든다. 계약은 omf-docs/contracts/community-safety.md의 "주제".
 *
 * 주제는 종류와 키로 가리킨다. 키는 차례로 개념 slug, 용어 slug, 투운사 문항 ID, 과정 id다.
 * 같은 slug가 개념에도 있고 용어에도 있어서(etf 등) 종류 없이 키만으로는 가리킬 수 없다.
 */
import { conceptPath, coursePath } from "./learnLinks.ts";

export type TopicType = "CONCEPT" | "TERM" | "CERT_QUESTION" | "COURSE";

export interface TopicKey {
  type: TopicType;
  key: string;
}

/** 화면에서 주제의 종류를 부르는 말. noun은 그 화면에서("이 문항의 질문"), kind는 커뮤니티의 칩에서("투운사 CAPM과 베타") 쓴다. */
const NAMES: Record<TopicType, { noun: string; kind: string }> = {
  CONCEPT: { noun: "개념", kind: "개념" },
  TERM: { noun: "용어", kind: "용어" },
  CERT_QUESTION: { noun: "문항", kind: "투운사" },
  COURSE: { noun: "과정", kind: "과정" },
};

/** 주제 칩의 머리말. 글 목록에서 "용어 ETF"처럼 이름 앞에 붙는다. */
export const topicKind = (type: TopicType) => NAMES[type].kind;

/** 주소에 실어도 되는 키. slug와 문항 ID에 쓰는 글자만 받는다. 서버의 길이 제한(120자)과 같다. */
const KEY = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;

const isTopicType = (value: string | null): value is TopicType => value !== null && Object.hasOwn(NAMES, value);

/** 주소의 topicType, topicKey. 둘 다 있고 꼴이 맞을 때만 주제로 본다. */
export function topicFrom(params: URLSearchParams): TopicKey | null {
  const type = params.get("topicType");
  const key = params.get("topicKey") ?? "";
  return isTopicType(type) && KEY.test(key) ? { type, key } : null;
}

/**
 * 주제를 배우는 화면. 투운사 문항은 문항 하나를 여는 주소가 없어 투운사 첫 화면으로 보낸다.
 */
export function topicHref({ type, key }: TopicKey): string {
  switch (type) {
    case "CONCEPT": return conceptPath(key);
    case "TERM": return `/glossary/${encodeURIComponent(key)}`;
    case "COURSE": return coursePath(key);
    case "CERT_QUESTION": return "/academy/cert-lab";
  }
}

const query = ({ type, key }: TopicKey) => `topicType=${type}&topicKey=${encodeURIComponent(key)}`;

/** 그 주제의 글만 거른 커뮤니티 목록 */
export const topicListHref = (topic: TopicKey) => `/community?${query(topic)}`;

/** 그 주제를 묶은 채 여는 글쓰기. 로그인하고 돌아올 주소로도 쓴다. */
export const topicAskHref = (topic: TopicKey) => `/community?write=1&${query(topic)}`;

/** 그 주제의 글 하나. 글에서 목록으로 돌아가면 그 주제로 거른 목록이 나온다. */
export const topicPostHref = (topic: TopicKey, postId: string) => `${topicListHref(topic)}&post=${encodeURIComponent(postId)}`;

/** "이 개념의 질문 3개". 글이 없으면 수를 붙이지 않는다. */
export const topicHeading = (type: TopicType, total: number) =>
  `이 ${NAMES[type].noun}의 질문${total > 0 ? ` ${total.toLocaleString("ko-KR")}개` : ""}`;
