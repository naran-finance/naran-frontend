import type { AdminConcept, AdminConceptContent, AdminQuizItem } from "../../api/types";

export const LEVELS = [
  { value: "1", label: "1 큰 갈래" },
  { value: "2", label: "2 핵심 개념" },
  { value: "3", label: "3 세부 개념" },
];

export const QUIZ_MAX = 10;
export const OPTION_MIN = 3;
export const OPTION_MAX = 6;

/** 문항의 이름(id)은 복습 기록과 이어져 있어, 한 번 저장한 문항은 바꾸지 못한다. key는 화면에서 문항을 구분하는 값이다. */
export interface QuizForm extends AdminQuizItem {
  key: string;
  isNew: boolean;
}

/** 입력칸에 적힌 그대로의 개념. 문단과 항목은 줄바꿈까지 적힌 대로 들고 있다가 저장할 때 나눈다. */
export interface ConceptForm extends Omit<AdminConceptContent, "parent" | "order" | "explanation" | "keyPoints" | "checklist" | "diagramKey" | "simulationId" | "quiz"> {
  parent: string;
  order: string;
  explanation: string;
  keyPoints: string;
  checklist: string;
  /** 구조 그림이 없으면 빈 글 */
  diagramKey: string;
  simulationId: string;
  quiz: QuizForm[];
}

export const conceptForm = ({ content }: AdminConcept): ConceptForm => ({
  title: content.title,
  summary: content.summary,
  oneLiner: content.oneLiner,
  level: content.level,
  parent: content.parent ?? "",
  order: String(content.order),
  explanation: content.explanation.join("\n\n"),
  keyPoints: content.keyPoints.join("\n"),
  misconception: content.misconception,
  checklist: content.checklist.join("\n"),
  diagramKey: content.diagramKey ?? "",
  simulationId: content.simulationId ?? "",
  sourceName: content.sourceName,
  sourceUrl: content.sourceUrl,
  quiz: content.quiz.map(item => ({ ...item, key: item.id, isNew: false })),
});

const split = (text: string, by: RegExp) => text.split(by).map(part => part.trim()).filter(Boolean);
const paragraphs = (text: string) => split(text, /\n\s*\n/);
const lines = (text: string) => split(text, /\n/);

export const conceptContent = (form: ConceptForm): AdminConceptContent => ({
  ...form,
  parent: form.level === 1 ? null : form.parent || null,
  order: Number(form.order),
  explanation: paragraphs(form.explanation),
  keyPoints: lines(form.keyPoints),
  checklist: lines(form.checklist),
  diagramKey: form.diagramKey || null,
  simulationId: form.simulationId || null,
  quiz: form.quiz.map(({ id, prompt, difficulty, options, takeaway }) => ({ id, prompt, difficulty, options, takeaway })),
});

const PARTS_MAX = 8;
const LISTS = [
  { name: "explanation", label: "설명", unit: "문단", max: 2000, parts: paragraphs },
  { name: "keyPoints", label: "기억할 점", unit: "줄", max: 300, parts: lines },
  { name: "checklist", label: "실제 상품에서 확인할 것", unit: "줄", max: 300, parts: lines },
] as const;

/** 한 칸에 여럿을 적는 입력칸은 브라우저가 길이를 검사하지 못한다. 서버의 제한과 같은 기준으로 저장하기 전에 알려 준다. */
export function problemIn(form: ConceptForm): string | null {
  for (const { name, label, unit, max, parts } of LISTS) {
    const all = parts(form[name]);
    if (all.length === 0) return `${label}을 적어 주세요.`;
    if (all.length > PARTS_MAX) return `${label}은 ${PARTS_MAX}${unit}까지 적을 수 있어요. 지금은 ${all.length}${unit}이에요.`;
    const long = all.findIndex(part => part.length > max);
    if (long >= 0) return `${label}의 ${long + 1}번째 ${unit}이 너무 길어요. 한 ${unit}에 ${max}자까지 적을 수 있어요.`;
  }
  return null;
}

let made = 0;

/**
 * 새 문항. 이름은 개념의 주소 이름에 번호를 붙여 짓는다. 뺀 문항의 번호를 다시 쓰면 그 문항의 복습 기록이 새 문항에 붙으므로
 * 지금까지 쓴 번호(used)보다 큰 번호를 고른다.
 */
export function blankQuiz(slug: string, used: string[]): QuizForm {
  const number = Math.max(0, ...used.map(id => Number(/-q(\d+)$/.exec(id)?.[1] ?? 0))) + 1;
  made += 1;
  return {
    key: `new-${made}`, isNew: true, id: `${slug}-q${number}`, prompt: "", difficulty: "BASIC", takeaway: "",
    options: Array.from({ length: OPTION_MIN }, (_, index) => ({ label: "", correct: index === 0, rationale: "" })),
  };
}
