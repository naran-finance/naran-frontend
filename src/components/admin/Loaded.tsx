import type { ReactNode } from "react";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";

/** useLoad가 돌려주는 자료 하나 */
export interface Source<T> {
  data: T | null;
  failed: boolean;
  reload: () => void;
}

/** 불러오는 중, 실패, 다시 읽다 실패한 경우를 같은 모양으로 보여 주고 자료가 있으면 내용을 그린다. */
export default function Loaded<T>({ from, what, rows, variant, children }: {
  from: Source<T>;
  /** 조사까지 붙인 이름. 예: "의견을" */
  what: string;
  rows?: number;
  variant?: "list" | "article" | "split";
  children: (data: T) => ReactNode;
}) {
  if (from.data === null) {
    return from.failed
      ? <LoadError message={`${what} 불러오지 못했어요.`} onRetry={from.reload} />
      : <PageSkeleton rows={rows} variant={variant} label={`${what} 불러오는 중입니다`} />;
  }
  return (
    <>
      {from.failed && <div className="ad-notice"><LoadError message={`${what} 새로 불러오지 못해 앞서 받은 내용을 보여 드려요.`} onRetry={from.reload} /></div>}
      {children(from.data)}
    </>
  );
}
