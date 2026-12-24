import { createContext, useState } from "react";

/** 가리고 외우기의 상태. round는 한 번에 가리거나 보일 때마다 늘어, 하나씩 눌러 둔 것을 처음으로 되돌린다. */
export interface Cover {
  on: boolean;
  shown: boolean;
  round: number;
}

export const CoverContext = createContext<Cover>({ on: false, shown: true, round: 0 });

export function useCover() {
  const [cover, setCover] = useState<Cover>({ on: false, shown: false, round: 0 });
  const change = (next: Partial<Pick<Cover, "on" | "shown">>) => setCover(before => ({ on: next.on ?? before.on, shown: next.shown ?? false, round: before.round + 1 }));
  return { cover, change };
}
