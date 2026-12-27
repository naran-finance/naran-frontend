import { onRecordsCleared } from "../personalRecords";

/**
 * 기사 읽기에 붙여 넣은 글을 이 탭의 메모리에만 잠깐 든다.
 * 용어를 자세히 보러 갔다가 돌아와도 글이 남아 있게 하려는 것이고, 브라우저 저장소나 서버에는 남기지 않는다.
 * 탭을 닫거나 새로 고치면 사라지고, 로그아웃해도 지운다.
 */
export interface ReaderText {
  /** 붙여 넣은 그대로의 글 */
  raw: string;
  /** 광고와 안내 줄을 뺄지 */
  tidy: boolean;
  /** 예시 글이면 그 번호 */
  sampleId: string | null;
  /** 눌러서 뜻을 열어 본 용어 */
  opened: string[];
}

export interface ReaderSession {
  /** 입력 칸에 적어 둔 글 */
  draft: string;
  /** 읽고 있는 글. 없으면 입력 칸을 보여 준다. */
  reading: ReaderText | null;
}

const EMPTY: ReaderSession = { draft: "", reading: null };
let held = EMPTY;

export const readerSession = {
  get: (): ReaderSession => held,
  set(next: ReaderSession) { held = next; },
};

// 같은 기기를 쓰는 다음 사람에게 앞사람이 읽던 글이 보이지 않게 한다.
onRecordsCleared(() => { held = EMPTY; });
