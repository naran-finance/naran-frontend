import type { CertQuestionItem, CertReference, CertSubjectCode } from "../../api/types";
import { pageLabel } from "../../content/nav";

export const DIFFICULTY_LABEL: Record<CertQuestionItem["difficulty"], string> = {
  BASIC: "쉬움",
  INTERMEDIATE: "보통",
  ADVANCED: "어려움",
};

/** 조문 원문과 시행일을 보여 주는 자료인지 */
export const isLaw = ({ kind }: Pick<CertReference, "kind">) => kind === "LAW" || kind === "RULE";
export const dayOf = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("ko-KR", { timeZone: "UTC", dateStyle: "long" });

export const subjectNumber = (code: CertSubjectCode) => `${code.slice(1)}과목`;
/** 과목 제목(1과목 금융상품과 세제). 정식 이름에는 이미 "제1과목"이 들어 있어 번호는 짧은 이름에만 붙인다. */
export const subjectTitle = (subject: { code: CertSubjectCode; shortName: string }) => `${subjectNumber(subject.code)} ${subject.shortName}`;

/** 단계별 퀴즈 안의 게임. 서버가 함께 주는 이름에 이 낱말이 있으면 그 게임을 바로 연다. */
const GAMES = [
  { word: "판정", search: "?tab=offers", name: "투자 사기 가려내기" },
  { word: "레버리지", search: "?tab=games&game=leverage", name: "레버리지 10일" },
  { word: "옵션", search: "?tab=games&game=options", name: "옵션 손익" },
  { word: "선물", search: "?tab=games&game=futures", name: "선물 손익" },
  { word: "파생", search: "?tab=games", name: "미니게임" },
];

/** 문제에서 배운 것을 이어서 해 볼 화면. 서버가 주는 이름은 예전 화면 이름이라 보여 주지 않는다. */
export function relatedPage(link: string | null, hint: string | null): { to: string; label: string } | null {
  if (!link) return null;
  const label = pageLabel(link);
  if (!label) return null;
  const game = link === "/academy" && GAMES.find(item => hint?.includes(item.word));
  return game ? { to: link + game.search, label: `${label}의 ${game.name}` } : { to: link, label };
}
