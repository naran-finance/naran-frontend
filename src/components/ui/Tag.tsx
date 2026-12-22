import type { ReactNode } from "react";

/** 지금 상태를 알리는 작은 표시. 분류나 머리말은 상자 없이 글자로 쓴다. */
export default function Tag({ tone, children }: { tone?: "good" | "warn" | "danger"; children: ReactNode }) {
  return <span className={tone ? `tag is-${tone}` : "tag"}>{children}</span>;
}
