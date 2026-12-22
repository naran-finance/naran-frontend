import { useState } from "react";

/** 선 모양의 이름. 1~4는 상품을 구분할 때, up과 down은 상품 하나의 오르내림을 보일 때 쓴다. */
export type LineTone = "1" | "2" | "3" | "4" | "up" | "down";

export interface Line {
  key: string;
  label: string;
  tone: LineTone;
  points: { date: string; value: number }[];
}

const TONES: LineTone[] = ["1", "2", "3", "4"];

/** 상품마다 선 모양을 하나씩 정한다. 하나를 빼도 남은 상품의 모양은 그대로다. */
export function useLineTones(codes: string[]): Record<string, LineTone> {
  const [tones, setTones] = useState<Record<string, LineTone>>({});
  if (codes.every(code => tones[code])) return tones;
  const next = Object.fromEntries(codes.filter(code => tones[code]).map(code => [code, tones[code]]));
  for (const code of codes) next[code] ??= TONES.find(tone => !Object.values(next).includes(tone)) ?? "4";
  setTones(next);
  return next;
}
