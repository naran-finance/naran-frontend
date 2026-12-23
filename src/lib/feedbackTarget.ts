/** 의견이 가리키는 문항이나 글. 의견 내용에 함께 적어 두고, 운영 화면은 같은 모양을 읽어 그 문항이나 글로 잇는다. */
export interface FeedbackTarget {
  kind: "question" | "post";
  id: string;
}

/** 문항 번호는 짧아 맨 앞에, 글 번호는 길어 맨 뒤에 둔다. 의견 목록에는 첫 줄이 보인다. */
export const withTarget = ({ kind, id }: FeedbackTarget, message: string): string =>
  kind === "question" ? `[문항 ${id}] ${message}` : `${message}\n\n[커뮤니티 글 ${id}]`;

export function targetIn(message: string): FeedbackTarget | null {
  const question = /^\[문항 ([\w-]+)\]/.exec(message)?.[1];
  if (question) return { kind: "question", id: question };
  const post = /\n\[커뮤니티 글 ([\w-]+)\]$/.exec(message)?.[1];
  return post ? { kind: "post", id: post } : null;
}
