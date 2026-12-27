import type { NotebookHas, NotebookItem, NotebookQuery } from "../api/notebook";
import { STUDY_TYPES, isStudyType, studyHref, studyName } from "./studyItem.ts";

/** 서버가 받는 찾는 말의 길이(NotebookService.MAX_QUERY_LENGTH) */
const MAX_QUERY = 50;

const HAS: NotebookHas[] = ["ALL", "NOTE", "BOOKMARK"];

/** 주소에서 내 노트의 조건을 읽는다. 모르는 값은 전체로 본다. */
export function readNotebookQuery(params: URLSearchParams): NotebookQuery {
  const type = params.get("type");
  const has = params.get("has")?.toUpperCase();
  return {
    type: isStudyType(type) ? type : "ALL",
    has: HAS.find(item => item === has) ?? "ALL",
    q: (params.get("q") ?? "").trim().slice(0, MAX_QUERY),
    sort: params.get("sort") === "ADDED" ? "ADDED" : "UPDATED",
  };
}

/** 이어 받은 쪽을 붙인다. 받는 사이에 고쳐서 차례가 바뀐 것은 두 번 보이지 않게 뺀다. */
export function appendItems(shown: NotebookItem[], more: NotebookItem[]): NotebookItem[] {
  const seen = new Set(shown.map(item => `${item.type}/${item.key}`));
  return [...shown, ...more.filter(item => !seen.has(`${item.type}/${item.key}`))];
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * 메모 전부를 글 파일(.md)로 만든다. 종류마다 묶고, 메모마다 제목과 원래 화면의 주소를 단다.
 * 메모는 쓴 그대로 둔다. 줄을 바꾼 곳은 어느 앱에서 열어도 바뀌어 보이게 줄 끝에 빈칸 두 개를 단다.
 */
export function notesMarkdown(items: Pick<NotebookItem, "type" | "key" | "title" | "gone" | "note">[], origin: string, today: string): string {
  const written = items.filter(item => item.note);
  const lines = ["# 내 메모", "", `${today}에 내려받았어요. 메모 ${written.length.toLocaleString("ko-KR")}개예요.`];
  for (const type of STUDY_TYPES) {
    const group = written.filter(item => item.type === type);
    if (group.length === 0) continue;
    lines.push("", `## ${studyName(type)}`);
    for (const item of group) {
      lines.push("", `### ${oneLine(item.title)}`, "", item.gone ? "원래 글이 없어졌어요." : `<${origin}${studyHref(item)}>`, "");
      const body = item.note!.body.trimEnd().split(/\r\n|\r|\n/);
      lines.push(...body.map((line, index) => (line.trim() && body[index + 1]?.trim() ? `${line.trimEnd()}  ` : line.trimEnd())));
    }
  }
  return `${lines.join("\n")}\n`;
}
