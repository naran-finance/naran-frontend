/**
 * 이 브라우저의 저장소에 두는 키의 목록. 사람의 기록과 기기 설정으로 나눈다.
 * 사람의 기록은 로그아웃하거나 탈퇴할 때 지운다. 같은 기기를 쓰는 다음 사람에게 앞사람의 기록이 보이지 않게 하려는 것이다.
 * 새 키를 만들면 여기 한쪽에 넣고 처리방침(content/legal.ts) 11항에도 적는다. 빠뜨리면 personalRecords.test.ts가 실패한다.
 */

/** 로그아웃과 탈퇴 때 지우는 키. 마침표로 끝나면 그 앞머리로 시작하는 키를 모두 뜻한다. */
export const PERSONAL_KEYS = [
  "finmate.user",
  "finmate.accessToken",
  "finmate.watch",
  "finmate.compare",
  "finmate.recent",
  "naran.academy.",
  "naran.predict.stats.v1",
  "naran.daily.guest.v1",
  "naran.cert.am.mockExam.v1",
  "naran.cert.am.practice.v1",
  "naran.cert.am.readNotes.v1",
  "naran.cert.am.wrongNotes.v1",
  "naran.wealth.localHoldings.v1",
  "naran.diagnosis.draft.v1",
  "naran.glossary.unsure.v1",
  "naran.guestSync.choice.v1",
  "naran.tools.v1",
  "naran.bookmarks.v1",
  "naran.note.drafts.v1",
];

/** 남겨 두는 키. 기기 설정, 이미 본 안내의 표시, 탭을 닫으면 사라지는 기술용 임시 값이다. */
export const DEVICE_KEYS = [
  "finmate.theme",
  "naran.announcements.closed.v1",
  "naran.welcome.skipped.v1",
  "naran.oauth.pending.v1",
  "naran.usage.v1",
  "naran.reader.fontSize.v1",
  "naran.dock.v1",
];

export const isPersonal = (key: string) => PERSONAL_KEYS.some(known => (known.endsWith(".") ? key.startsWith(known) : key === known));

const CLEARED = "naran:records-cleared";

type Store = Pick<Storage, "length" | "key" | "removeItem">;

/** 저장소 하나에서 사람의 기록만 지운다. */
export function removePersonal(store: Store): void {
  const keys = Array.from({ length: store.length }, (_, index) => store.key(index) ?? "");
  for (const key of keys) if (isPersonal(key)) store.removeItem(key);
}

function clearHere() {
  for (const open of [() => localStorage, () => sessionStorage]) {
    try {
      removePersonal(open());
    } catch {
      /* 저장소를 쓸 수 없으면 남은 기록도 없다. */
    }
  }
  window.dispatchEvent(new Event(CLEARED));
}

// 탭마다 따로 있는 저장소(sessionStorage)와 열어 둔 화면의 값은 그 탭만 지울 수 있어 다른 탭에도 알린다.
const others = typeof window !== "undefined" && typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CLEARED) : null;
others?.addEventListener("message", clearHere);

/** 이 브라우저에 남은 사람의 기록을 지우고, 열려 있는 화면과 다른 탭에도 알린다. */
export function clearPersonalRecords(): void {
  if (typeof window === "undefined") return;
  clearHere();
  others?.postMessage(null);
}

/** 기록을 지웠다는 신호를 듣는다. 듣기를 그만둘 때 부를 함수를 돌려준다. */
export function onRecordsCleared(listener: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(CLEARED, listener);
  return () => window.removeEventListener(CLEARED, listener);
}
