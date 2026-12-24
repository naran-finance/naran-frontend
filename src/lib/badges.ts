import type { IconName } from "../components/Icon";
import type { CatTone } from "../components/ui/tone";
import { withJosa } from "./josa.ts";

/** 배지를 화면에 늘어놓는 묶음. 차례대로 보여 준다. */
export const BADGE_GROUPS = [
  { id: "daily", title: "오늘의 학습" },
  { id: "steady", title: "꾸준히" },
  { id: "concept", title: "개념" },
  { id: "cert", title: "투운사" },
  { id: "lab", title: "실험실" },
  { id: "mark", title: "레벨과 기념" },
  { id: "etc", title: "그 밖의 배지" },
] as const;

export type BadgeGroupId = (typeof BADGE_GROUPS)[number]["id"];

export interface BadgeLook {
  group: BadgeGroupId;
  icon: IconName;
  tone: CatTone;
  /** 아직 얻지 못한 사람에게 보여 줄 조건. 모르는 배지면 null이고 서버가 준 설명을 쓴다. */
  condition: string | null;
}

const times = (count: number | null, first: string, many: (count: number) => string) =>
  count === null || count === 1 ? first : many(count);

/**
 * 배지 코드에서 묶음, 그림, 얻는 조건을 정한다. 이름과 얻은 뒤의 설명은 서버가 준 것을 쓴다.
 * 서버의 설명은 "…했어요"로 끝나 얻지 못한 배지에 붙이면 어색해서 조건 문장만 여기 둔다.
 * 코드는 종류와 기준 수를 밑줄로 이은 꼴이다(DAILY_10, WEEK_GOAL_4). 모르는 코드는 "그 밖의 배지"에 넣는다.
 */
export function badgeLook(code: string): BadgeLook {
  const [, family = "", tail] = /^([A-Z_]+?)(?:_(\d+))?$/.exec(code) ?? [];
  const count = tail ? Number(tail) : null;
  switch (family) {
    case "DAILY":
      return { group: "daily", icon: "calendar", tone: "teal", condition: times(count, "오늘의 학습을 처음 마치면 받아요.", n => `오늘의 학습을 ${n}번 마치면 받아요.`) };
    case "PERFECT_DAY":
      return { group: "daily", icon: "check", tone: "teal", condition: "오늘의 학습 다섯 문제를 모두 맞히면 받아요." };
    case "STREAK":
      return { group: "steady", icon: "fire", tone: "rose", condition: `${count ?? 1}일을 이어서 학습하면 받아요.` };
    case "WEEK_GOAL":
      return { group: "steady", icon: "target", tone: "rose", condition: times(count, "한 주 목표를 처음 채우면 받아요.", n => `한 주 목표를 ${n}번 채우면 받아요.`) };
    case "CONCEPT":
      return { group: "concept", icon: "book", tone: "moss", condition: times(count, "개념 확인 문제를 처음 통과하면 받아요.", n => `개념 ${n}개의 확인 문제를 통과하면 받아요.`) };
    case "CERT":
      return { group: "cert", icon: "doc", tone: "slate", condition: `투운사 문제를 ${count ?? 1}개 맞히면 받아요.` };
    case "EXAM":
      return { group: "cert", icon: "time", tone: "slate", condition: times(count, "투운사 모의고사를 처음 내면 받아요.", n => `투운사 모의고사를 ${n}번 내면 받아요.`) };
    case "EXAM_PASS":
      return { group: "cert", icon: "shield", tone: "slate", condition: "투운사 모의고사에서 합격선을 넘으면 받아요." };
    case "REPLAY":
      return { group: "lab", icon: "replay", tone: "ochre", condition: times(count, "차트 복기를 처음 마치면 받아요.", n => `차트 복기를 ${n}번 마치면 받아요.`) };
    case "PREDICT":
      return { group: "lab", icon: "line", tone: "ochre", condition: `예측 챌린지를 ${count ?? 1}판 하면 받아요.` };
    case "LEVEL":
      return { group: "mark", icon: "award", tone: "plum", condition: `${withJosa(`레벨 ${count ?? 1}`, "이/가")} 되면 받아요.` };
    case "FIRST_ACORN":
      return { group: "mark", icon: "seed", tone: "plum", condition: "도토리를 처음 얻으면 받아요." };
    case "BETA":
      return { group: "mark", icon: "gift", tone: "plum", condition: "베타 기간에 가입하면 받아요." };
    default:
      return { group: "etc", icon: "award", tone: "slate", condition: null };
  }
}

/** 묶음 순서대로 나눈다. 묶음 안에서는 서버가 준 순서를 지킨다. 빈 묶음은 뺀다. */
export function groupBadges<T extends { code: string }>(badges: T[]): { id: BadgeGroupId; title: string; badges: T[] }[] {
  return BADGE_GROUPS
    .map(group => ({ ...group, badges: badges.filter(badge => badgeLook(badge.code).group === group.id) }))
    .filter(group => group.badges.length > 0);
}
