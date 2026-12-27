import type { Announcement, AnnouncementDraft, AnnouncementLevel } from "../api/announcements.ts";

/** 운영 화면의 공지 양식 규칙. 서버가 같은 것을 다시 확인한다(계약: omf-docs/contracts/usage-analytics.md 3절). */
export const TITLE_MAX = 80;
export const BODY_MAX = 2000;
export const LINK_MAX = 200;

const KST_MS = 9 * 3_600_000;

/** 양식이 들고 있는 값. 시각은 datetime-local 입력의 글자이고 한국 시간으로 읽는다. */
export interface AnnouncementForm {
  title: string;
  body: string;
  level: AnnouncementLevel;
  linkTo: string;
  startsAt: string;
  endsAt: string;
  pinned: boolean;
}

/** 새 공지의 처음 값. 지금은 맨 위 띠가 공지가 보이는 유일한 자리라 띠에 올리는 쪽이 기본이다. */
export const NEW_FORM: AnnouncementForm = { title: "", body: "", level: "INFO", linkTo: "", startsAt: "", endsAt: "", pinned: true };

/** 서버가 준 시각을 datetime-local 입력에 넣을 글자로 바꾼다(한국 시간, 분까지). */
export function toKstInput(instant: string | null | undefined): string {
  const time = instant ? Date.parse(instant) : Number.NaN;
  return Number.isNaN(time) ? "" : new Date(time + KST_MS).toISOString().slice(0, 16);
}

/** datetime-local 입력의 글자(한국 시간)를 서버에 보낼 시각으로 바꾼다. 비었거나 읽지 못하면 null이다. */
export function fromKstInput(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value.trim());
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1).map(part => Number(part ?? 0));
  const time = Date.UTC(year, month - 1, day, hour, minute, second) - KST_MS;
  return Number.isNaN(time) ? null : new Date(time).toISOString().replace(".000Z", "Z");
}

export function toForm(item: Announcement): AnnouncementForm {
  return {
    title: item.title,
    body: item.body ?? "",
    level: item.level,
    linkTo: item.linkTo ?? "",
    startsAt: toKstInput(item.startsAt),
    endsAt: toKstInput(item.endsAt),
    pinned: item.pinned,
  };
}

/** 서버에 보낼 모양. 제목은 한 줄로, 빈 주소와 빈 시각은 null로 보낸다. */
export function toDraft(form: AnnouncementForm): AnnouncementDraft {
  return {
    title: form.title.replace(/[\r\n\t]+/g, " ").trim(),
    body: form.body.trim(),
    level: form.level,
    linkTo: form.linkTo.trim() || null,
    startsAt: fromKstInput(form.startsAt),
    endsAt: fromKstInput(form.endsAt),
    pinned: form.pinned,
  };
}

/**
 * 공지에 붙일 수 있는 주소인지. 서비스 안의 경로만 된다.
 * 브라우저가 다른 사이트로 읽는 //host와 역슬래시, 빈칸과 제어 글자, 경로 가운데의 빈 칸과 점 칸을 막는다.
 */
export function linkAllowed(link: string): boolean {
  if (link.length > LINK_MAX || !link.startsWith("/") || link.startsWith("//")) return false;
  if (/[\\\s\p{Cc}\p{Z}]/u.test(link)) return false;
  const path = link.split(/[?#]/, 1)[0];
  return !path.includes("//") && !path.split("/").some(segment => segment === "." || segment === "..");
}

export type FormErrors = Partial<Record<"title" | "body" | "linkTo" | "endsAt", string>>;

/** 저장하기 전에 고칠 곳. 비어 있으면 보내도 된다. */
export function checkForm(form: AnnouncementForm): FormErrors {
  const draft = toDraft(form);
  const errors: FormErrors = {};
  if (!draft.title) errors.title = "제목을 적어 주세요.";
  else if (draft.title.length > TITLE_MAX) errors.title = `제목은 ${TITLE_MAX}자까지 쓸 수 있어요.`;
  if (draft.body.length > BODY_MAX) errors.body = `내용은 ${BODY_MAX.toLocaleString("ko-KR")}자까지 쓸 수 있어요.`;
  if (draft.linkTo !== null && !linkAllowed(draft.linkTo)) errors.linkTo = "서비스 안의 주소만 쓸 수 있어요. /today처럼 /로 시작하게 적어 주세요.";
  if (draft.startsAt && draft.endsAt && Date.parse(draft.endsAt) <= Date.parse(draft.startsAt)) errors.endsAt = "끝나는 때는 시작하는 때보다 뒤여야 해요.";
  return errors;
}

export type AnnouncementState = "LIVE" | "SCHEDULED" | "ENDED";

/** 지금 방문자에게 보이는지. 시작하는 바로 그때부터 보이고 끝나는 바로 그때부터 보이지 않는다. */
export function announcementState(item: Pick<Announcement, "startsAt" | "endsAt">, now: number): AnnouncementState {
  if (item.endsAt && Date.parse(item.endsAt) <= now) return "ENDED";
  if (item.startsAt && Date.parse(item.startsAt) > now) return "SCHEDULED";
  return "LIVE";
}

/** 공지 하나가 지금 방문자에게 어떻게 보이는지. 띠에 올라간 것, 더 새 공지에 가려진 것, 띠에 올리지 않은 것을 가른다. */
export type Standing = "ON_BAND" | "BEHIND" | "OFF_BAND" | "SCHEDULED" | "ENDED";

/** onBand는 bannerId가 고른 번호다. */
export function standing(item: Announcement, now: number, onBand: number | null): Standing {
  const state = announcementState(item, now);
  if (state !== "LIVE") return state;
  if (item.id === onBand) return "ON_BAND";
  return item.pinned ? "BEHIND" : "OFF_BAND";
}

/** 서버가 방문자에게 한 번에 주는 공지 수 */
const VISIBLE_LIMIT = 20;

/**
 * 지금 맨 위 띠에 올라가는 공지의 번호. 방문자 목록에서 처음 나오는 고정 공지 하나다.
 * 방문자 목록은 보이는 공지를 보이기 시작한 때(정하지 않았으면 만든 때)가 늦은 것부터 스무 건까지 준다.
 */
export function bannerId(items: readonly Announcement[], now: number): number | null {
  const shownAt = (item: Announcement) => Date.parse(item.startsAt ?? item.createdAt);
  const visible = items
    .filter(item => announcementState(item, now) === "LIVE")
    .sort((a, b) => shownAt(b) - shownAt(a) || b.id - a.id)
    .slice(0, VISIBLE_LIMIT);
  return visible.find(item => item.pinned)?.id ?? null;
}
