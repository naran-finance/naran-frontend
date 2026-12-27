import { guestAnswerCount, moveGuestAnswers } from "../lib/guestDaily";
import type { AccountNotice } from "../context/AuthContext";
import { GUEST_BOOKMARKS_KEY, MAX_GUEST_BOOKMARKS } from "../lib/bookmarks";
import { isStudyType, type StudyRef } from "../lib/studyItem";
import { MAX_UNSURE, UNSURE_KEY } from "../lib/cards/unsure";
import { request, type AssetClass, type WealthHoldingInput } from "./client";

/**
 * 비회원 때 이 브라우저에 쌓은 기록을 로그인한 계정으로 옮긴다(omf-docs/contracts/oauth-and-guest-sync.md).
 * 사용자가 로그인 화면에서 고른 종류만 보내고, 서버가 저장했다고 답한 것만 브라우저에서 지운다.
 */
const WRONG_NOTES_KEY = "naran.cert.am.wrongNotes.v1";
const HOLDINGS_KEY = "naran.wealth.localHoldings.v1";
const CHOICE_KEY = "naran.guestSync.choice.v1";
const MAX_WRONG_NOTES = 200;
const MAX_HOLDINGS = 50;
/** 병합이 늦어져도 로그인 뒤 이동을 오래 붙잡지 않는다. */
const TIMEOUT_MS = 5_000;

export interface GuestSyncChoice {
  daily: boolean;
  wrongNotes: boolean;
  unsureTerms: boolean;
  bookmarks: boolean;
  holdings: boolean;
}

export interface GuestDataSummary {
  /** 오늘의 학습에서 오늘 답한 문항 수 */
  daily: number;
  wrongNotes: number;
  /** 단어 카드에서 헷갈린다고 고른 용어 수 */
  unsureTerms: number;
  bookmarks: number;
  holdings: number;
}

export interface GuestSyncResponse {
  wrongNotes: { received: number; imported: number; kept: number; ignored: number };
  holdings: { received: number; imported: number; kept: number; notSaved: number[] };
  unsureTerms: { received: number; imported: number; kept: number; ignored: number };
  bookmarks: { received: number; imported: number; kept: number; ignored: number };
}

interface GuestRows<T> {
  /** 읽은 시점의 원문. 전송하는 사이 다른 탭이 바꿨는지 비교하는 데 쓴다. */
  raw: string | null;
  rows: unknown[];
  /** 전송할 값과 원본 배열에서의 위치. */
  items: { index: number; value: T }[];
}

const ASSET_CLASSES = new Set<string>([
  "KR_EQUITY", "US_EQUITY", "BOND", "CASH", "GOLD", "ALTERNATIVE",
] satisfies AssetClass[]);

function readRows<T>(key: string, limit: number, convert: (row: Record<string, unknown>) => T | null): GuestRows<T> {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return { raw, rows: [], items: [] };
    const items: GuestRows<T>["items"] = [];
    parsed.forEach((row: unknown, index) => {
      const value = row && typeof row === "object" ? convert(row as Record<string, unknown>) : null;
      if (value !== null && items.length < limit) items.push({ index, value });
    });
    return { raw, rows: parsed, items };
  } catch {
    return { raw: null, rows: [], items: [] };
  }
}

const readWrongNotes = () => readRows(WRONG_NOTES_KEY, MAX_WRONG_NOTES, row =>
  typeof row.questionId === "string"
    ? { questionId: row.questionId, selectedChoiceId: typeof row.selectedChoiceId === "string" ? row.selectedChoiceId : null }
    : null);

const readHoldings = () => readRows<WealthHoldingInput>(HOLDINGS_KEY, MAX_HOLDINGS, row => {
  const assetClass = typeof row.assetClass === "string" ? row.assetClass.toUpperCase() : "";
  const amountKrw = Number(row.amountKrw);
  const annualFeePct = Number(row.annualFeePct);
  if (typeof row.ticker !== "string" || !row.ticker.trim() || !ASSET_CLASSES.has(assetClass)) return null;
  if (!Number.isFinite(amountKrw) || !Number.isFinite(annualFeePct)) return null;
  return {
    ticker: row.ticker.slice(0, 32),
    assetName: typeof row.assetName === "string" ? row.assetName.slice(0, 120) : "",
    assetClass: assetClass as AssetClass,
    amountKrw,
    annualFeePct,
    linkSource: row.linkSource === "CSV" ? "CSV" : "MANUAL",
  };
});

const readUnsureTerms = () => readRows(UNSURE_KEY, MAX_UNSURE, row => (typeof row.slug === "string" ? row.slug : null));

const readBookmarks = () => readRows<StudyRef>(GUEST_BOOKMARKS_KEY, MAX_GUEST_BOOKMARKS, row =>
  (isStudyType(row.type) && typeof row.key === "string" ? { type: row.type, key: row.key } : null));

export function readGuestSummary(): GuestDataSummary {
  return {
    daily: guestAnswerCount(), wrongNotes: readWrongNotes().items.length,
    unsureTerms: readUnsureTerms().items.length, bookmarks: readBookmarks().items.length, holdings: readHoldings().items.length,
  };
}

/** 저장소를 못 쓰는 환경에서도 같은 탭의 이메일 로그인은 동작하도록 메모리에도 둔다. */
let memoryChoice: GuestSyncChoice | null = null;

/** 로그인이나 가입을 누를 때마다 다시 저장한다. 제공자 화면을 다녀와도 유지되도록 탭 저장소에 둔다. */
export function saveGuestSyncChoice(choice: GuestSyncChoice) {
  memoryChoice = choice;
  try {
    sessionStorage.setItem(CHOICE_KEY, JSON.stringify(choice));
  } catch {
    /* 메모리 값만 쓴다. */
  }
}

/** 선택은 한 번만 쓴다. 고른 적이 없으면 null이고 아무것도 보내지 않는다. */
function takeChoice(): GuestSyncChoice | null {
  let choice = memoryChoice;
  memoryChoice = null;
  try {
    const parsed = JSON.parse(sessionStorage.getItem(CHOICE_KEY) ?? "null") as Partial<GuestSyncChoice> | null;
    sessionStorage.removeItem(CHOICE_KEY);
    if (parsed) {
      choice = {
        daily: parsed.daily === true, wrongNotes: parsed.wrongNotes === true,
        unsureTerms: parsed.unsureTerms === true, bookmarks: parsed.bookmarks === true, holdings: parsed.holdings === true,
      };
    }
  } catch {
    /* 메모리 값만 쓴다. */
  }
  return choice;
}

/** 보낸 뒤 원문이 그대로일 때만 정리한다. 바뀌었으면 남겨 두며, 다시 보내도 서버에서 중복되지 않는다. */
function clearSent<T>(key: string, source: GuestRows<T>, remaining: unknown[]) {
  try {
    if (localStorage.getItem(key) !== source.raw) return;
    if (remaining.length > 0) localStorage.setItem(key, JSON.stringify(remaining));
    else localStorage.removeItem(key);
  } catch {
    /* 지우지 못해도 서버 기록에는 영향이 없다. */
  }
}

function withoutSent<T>(source: GuestRows<T>, notSaved: number[] = []): unknown[] {
  const keep = new Set(notSaved);
  const sent = new Set(source.items.filter((_, order) => !keep.has(order)).map(item => item.index));
  return source.rows.filter((_, index) => !sent.has(index));
}

const NOTHING: GuestSyncResponse = {
  wrongNotes: { received: 0, imported: 0, kept: 0, ignored: 0 },
  holdings: { received: 0, imported: 0, kept: 0, notSaved: [] },
  unsureTerms: { received: 0, imported: 0, kept: 0, ignored: 0 },
  bookmarks: { received: 0, imported: 0, kept: 0, ignored: 0 },
};

function describe({ wrongNotes, holdings, unsureTerms, bookmarks }: GuestSyncResponse, daily: { moved: number; skipped: number }): AccountNotice {
  const imported = [
    daily.moved > 0 && `오늘의 학습 ${daily.moved}문제`,
    wrongNotes.imported > 0 && `오답 ${wrongNotes.imported}문항`,
    unsureTerms.imported > 0 && `헷갈린 용어 ${unsureTerms.imported}개`,
    bookmarks.imported > 0 && `책갈피 ${bookmarks.imported}개`,
    holdings.imported > 0 && `보유 자산 ${holdings.imported}건`,
  ].filter(Boolean).join(", ");
  const kept = wrongNotes.kept + holdings.kept + unsureTerms.kept + bookmarks.kept;
  const left = daily.skipped + wrongNotes.ignored + unsureTerms.ignored + bookmarks.ignored + holdings.notSaved.length;
  const text = [
    imported ? `이 브라우저의 기록을 계정으로 옮겼어요(${imported}).` : "이 브라우저의 기록을 확인했지만 계정에 새로 더한 것은 없어요.",
    daily.skipped > 0 && `오늘의 학습 답 ${daily.skipped}개는 계정의 오늘 문제와 달라 옮기지 않았어요.`,
    kept > 0 && `계정에 이미 있던 ${kept}건은 계정 기록을 그대로 두었어요.`,
    wrongNotes.ignored > 0 && `지금 문항과 맞지 않는 오답 ${wrongNotes.ignored}건은 옮기지 않았어요.`,
    unsureTerms.ignored > 0 && `지금 사전에 없는 용어 ${unsureTerms.ignored}개는 옮기지 않았어요.`,
    bookmarks.ignored > 0 && `원래 글이 없어졌거나 담을 수 있는 수를 넘은 책갈피 ${bookmarks.ignored}개는 옮기지 않았어요.`,
    holdings.notSaved.length > 0 && `저장 한도를 넘거나 값이 맞지 않는 자산 ${holdings.notSaved.length}건은 이 브라우저에 남겨 두었어요.`,
  ].filter(Boolean).join(" ");
  return { tone: imported && left === 0 ? "good" : "warn", text };
}

/** 로그인 직후 한 번 부른다. 실패해도 예외를 던지지 않으며, 알릴 말이 없으면 null을 돌려준다. */
export async function syncGuestData(): Promise<AccountNotice | null> {
  const choice = takeChoice();
  if (!choice) return null;
  const wrongNotes = choice.wrongNotes ? readWrongNotes() : null;
  const unsureTerms = choice.unsureTerms ? readUnsureTerms() : null;
  const bookmarks = choice.bookmarks ? readBookmarks() : null;
  const holdings = choice.holdings ? readHoldings() : null;
  const hasRows = !!wrongNotes?.items.length || !!unsureTerms?.items.length || !!bookmarks?.items.length || !!holdings?.items.length;
  const hasDaily = choice.daily && guestAnswerCount() > 0;
  if (!hasRows && !hasDaily) return null;
  try {
    const [result, daily] = await Promise.all([
      hasRows ? request<GuestSyncResponse>("/me/guest-sync", {
        method: "POST",
        body: JSON.stringify({
          wrongNotes: wrongNotes?.items.map(item => item.value) ?? [],
          holdings: holdings?.items.map(item => item.value) ?? [],
          unsureTerms: unsureTerms?.items.map(item => item.value) ?? [],
          bookmarks: bookmarks?.items.map(item => item.value) ?? [],
        }),
        skipAuthHandler: true,
        timeoutMs: TIMEOUT_MS,
      }) : NOTHING,
      hasDaily ? moveGuestAnswers(TIMEOUT_MS) : { moved: 0, skipped: 0 },
    ]);
    const notice = describe(result, daily);
    if (wrongNotes) clearSent(WRONG_NOTES_KEY, wrongNotes, withoutSent(wrongNotes));
    if (unsureTerms) clearSent(UNSURE_KEY, unsureTerms, withoutSent(unsureTerms));
    if (bookmarks) clearSent(GUEST_BOOKMARKS_KEY, bookmarks, withoutSent(bookmarks));
    if (holdings) clearSent(HOLDINGS_KEY, holdings, withoutSent(holdings, result.holdings.notSaved));
    return notice;
  } catch {
    return { tone: "danger", text: "로그인은 됐지만 이 브라우저의 기록은 옮기지 못했어요. 기록은 그대로 남아 있으니 다음에 로그인할 때 다시 옮길 수 있어요." };
  }
}
