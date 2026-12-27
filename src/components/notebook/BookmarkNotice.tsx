import { useEffect, useRef } from "react";
import { useToast } from "../../hooks/useToast";
import { onBookmarkNotice } from "./tellBookmark";

/** 책갈피를 담지 못했거나 이 기기에만 담았다고 잠깐 알리는 자리. 앱에 하나만 둔다. */
export default function BookmarkNotice() {
  const { show, node } = useToast();
  const latest = useRef(show);
  useEffect(() => { latest.current = show; });
  useEffect(() => onBookmarkNotice(text => latest.current(text)), []);
  return node;
}
