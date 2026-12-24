/** 분류 색 여섯 가지. 값은 base.css의 --cat-이름, --cat-이름-bg에 있다. */
export const CAT_TONES = ["slate", "teal", "moss", "ochre", "rose", "plum"] as const;
export type CatTone = (typeof CAT_TONES)[number];

/** 순서대로 돌아가며 분류 색을 고른다. 목록에 색을 입힐 때 쓴다. */
export const catTone = (index: number): CatTone => CAT_TONES[((index % CAT_TONES.length) + CAT_TONES.length) % CAT_TONES.length];
