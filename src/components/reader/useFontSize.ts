import { useState } from "react";

export type FontSize = "m" | "l" | "xl";

export const FONT_SIZES: { value: FontSize; label: string }[] = [
  { value: "m", label: "보통" },
  { value: "l", label: "크게" },
  { value: "xl", label: "아주 크게" },
];

/** 기기 설정이라 로그아웃해도 남긴다(lib/personalRecords.ts의 DEVICE_KEYS). */
const KEY = "naran.reader.fontSize.v1";

function read(): FontSize {
  try {
    const saved = localStorage.getItem(KEY);
    return FONT_SIZES.find(item => item.value === saved)?.value ?? "m";
  } catch {
    return "m";
  }
}

/** 기사 읽기의 글자 크기. 고른 크기를 이 브라우저에 남겨 다음에도 같은 크기로 연다. */
export function useFontSize() {
  const [size, setSize] = useState<FontSize>(read);
  const change = (next: FontSize) => {
    setSize(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* 남기지 못해도 이번에는 고른 크기로 보인다. */
    }
  };
  return [size, change] as const;
}
