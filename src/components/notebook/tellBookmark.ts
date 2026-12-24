type Listener = (text: string) => void;
const listeners = new Set<Listener>();

/** 책갈피를 눌러 생긴 일을 알린다. 누른 단추는 목록에서 사라질 수 있어 화면 전체에 하나 있는 자리(BookmarkNotice)가 보여 준다. */
export const tellBookmark = (text: string) => { for (const listener of listeners) listener(text); };

export function onBookmarkNotice(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
