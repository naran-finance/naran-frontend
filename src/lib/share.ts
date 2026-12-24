import { track } from "./usage";
import { shareKind } from "./usagePath";

/** 휴대폰에서는 공유 창을 열고, 컴퓨터에서는 글을 복사한다. 돌려준 문장이 있으면 화면에 잠깐 띄운다. */
export async function share(text: string, path: string): Promise<string | null> {
  const url = `${window.location.origin}${path}`;
  track("share", { kind: shareKind(path) });
  if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ text, url });
      return null;
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") return null;
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "복사했어요. 원하는 곳에 붙여 넣으세요.";
  } catch {
    return "복사하지 못했어요.";
  }
}
