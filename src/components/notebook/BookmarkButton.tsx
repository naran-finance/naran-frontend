import { useBookmarks } from "../../hooks/useBookmarks";
import type { StudyRef } from "../../lib/studyItem";
import Icon from "../Icon";
import { tellBookmark } from "./tellBookmark";
import "../../styles/notebook.css";

const FAILED = "책갈피를 바꾸지 못했어요. 잠시 뒤 다시 눌러 주세요.";

/**
 * 한 번 누르면 담기고 다시 누르면 빠지는 단추. 배우는 화면 어디에나 종류와 번호만 주면 붙는다.
 * 비회원이 담은 것은 이 기기에 남고 가입할 때 옮길 수 있다.
 */
export default function BookmarkButton({ type, itemKey, label }: {
  type: StudyRef["type"];
  itemKey: string;
  /** 지금 이름. 비회원의 목록에 이 이름으로 보인다. */
  label: string;
}) {
  const { items, failed, guest, has, set } = useBookmarks();
  const on = has({ type, key: itemKey });

  function press() {
    set({ type, key: itemKey, label }, !on).then(
      () => { if (guest && !on) tellBookmark("이 기기에 담았어요. 가입하면 계정으로 옮길 수 있어요."); },
      (error: unknown) => tellBookmark(error instanceof Error && error.message ? error.message : FAILED),
    );
  }
  return (
    <button type="button" className="btn btn-secondary btn-small nb-mark" aria-pressed={on} disabled={!items && !failed} onClick={press}>
      <Icon name={on ? "bookmarked" : "bookmark"} size={16} />{on ? "책갈피에 담음" : "책갈피에 담기"}
    </button>
  );
}
