import { questionPath, notePath } from "./certNotes.ts";
import { conceptPath } from "./learnLinks.ts";

/** 책갈피와 메모를 붙이는 곳(omf-docs/contracts/notebook.md). 새 화면에 붙이려면 서버의 TargetType과 여기에 한 줄씩 더한다. */
export type StudyType = "CONCEPT" | "TERM" | "CERT_QUESTION" | "CERT_NOTE" | "MARKET_SERIES" | "COMMUNITY_POST";

/** 무엇에 대한 것인가. 종류와 번호로 가리킨다. */
export interface StudyRef { type: StudyType; key: string }

const KINDS: Record<StudyType, { name: string; href: (key: string) => string }> = {
  CONCEPT: { name: "개념", href: key => conceptPath(key) },
  TERM: { name: "용어", href: key => `/glossary/${encodeURIComponent(key)}` },
  CERT_QUESTION: { name: "투운사 문제", href: questionPath },
  CERT_NOTE: { name: "핵심 정리", href: notePath },
  MARKET_SERIES: { name: "시장 지표", href: key => `/market/${encodeURIComponent(key)}` },
  COMMUNITY_POST: { name: "커뮤니티 글", href: key => `/community/${encodeURIComponent(key)}` },
};

export const STUDY_TYPES = Object.keys(KINDS) as StudyType[];
export const isStudyType = (value: unknown): value is StudyType => typeof value === "string" && Object.hasOwn(KINDS, value);
export const studyName = (type: StudyType) => KINDS[type].name;
export const studyHref = ({ type, key }: StudyRef) => KINDS[type].href(key);
/** 목록과 저장소에서 하나를 가리키는 글자 */
export const studyId = ({ type, key }: StudyRef) => `${type}/${key}`;
