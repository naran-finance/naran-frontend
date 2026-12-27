import { useEffect, useRef, useState } from "react";
import { useNavigationType, useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import type { CertGradedItem, CertOverviewResponse } from "../../api/types";
import { useBookmarks } from "../../hooks/useBookmarks";
import { useLoad } from "../../hooks/useLoad";
import { clearPractice, readPractice, resumable, savePractice, worthKeeping, type SetProgress } from "../../lib/practiceDraft";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import PracticeFilters from "./PracticeFilters";
import PracticeSet from "./PracticeSet";
import SavedOnly from "./SavedOnly";
import type { SetLink } from "./SetResult";
import SubjectList from "./SubjectList";
import ChapterOnly from "./notes/ChapterOnly";
import { conditionsOf, readPracticeQuery, withConditions } from "./practiceQuery";

const newSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

/**
 * 조건을 골라 문제를 한 묶음씩 푼다. 조건과 몇 번째 묶음인지는 주소에 있고,
 * 같은 번호(seed)로 부르면 순서가 같아 다음 묶음에 앞 문제가 다시 나오지 않는다.
 * 질문하러 다른 화면에 다녀오면 이 탭에 남겨 둔 풀이(lib/practiceDraft)로 같은 자리에서 이어 푼다.
 */
export default function Practice({ owner, active, overview, overviewFailed, onGraded, onOpenWrongNotes }: {
  /** 로그인한 회원의 번호. 바뀌면 key로 새로 그려 앞사람의 풀이를 들고 있지 않게 한다. */
  owner: string | null;
  /** 다른 탭을 보는 동안에는 풀던 답이 사라지지 않게 숨겨 두기만 한다. */
  active: boolean;
  overview: CertOverviewResponse | null;
  overviewFailed: boolean;
  onGraded: (items: CertGradedItem[]) => void;
  onOpenWrongNotes: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const query = readPracticeQuery(params, overview?.units);
  const cameBack = useNavigationType() === "POP";
  const [draft] = useState(() => {
    const saved = readPractice(owner);
    return saved && resumable(saved, cameBack) ? saved : null;
  });
  const [order, setOrder] = useState(() => query.seed ?? draft?.seed ?? newSeed());
  /** 묶음마다 풀던 답. 조건을 잘못 바꿨거나 뒤로 갔을 때 이어서 푼다. */
  const [progress] = useState(() => new Map<string, SetProgress>(draft ? [[draft.set, draft.progress]] : []));
  const jump = useRef(false);
  const bookmarks = useBookmarks();
  /** 책갈피한 문제만 풀 때의 문항. 푸는 사이에 책갈피를 빼도 차례가 밀리지 않게 시작할 때의 것을 쓴다. */
  const [picked, setPicked] = useState<string[] | null>(null);
  if (!query.saved && picked) setPicked(null);
  if (query.saved && !picked && bookmarks.items) setPicked(bookmarks.items.filter(item => item.type === "CERT_QUESTION").map(item => item.key));

  // 조건 없이 이 화면을 열었으면(메뉴, 글의 문항 표시) 풀던 묶음의 조건으로 옮긴다. 조건이 있는 주소로 왔으면 그 조건을 따른다.
  const [resumeAt, setResumeAt] = useState(() => (draft && draft.search !== "" && conditionsOf(params) === "" ? draft.search : null));
  if (resumeAt !== null && conditionsOf(params) !== "") setResumeAt(null);
  useEffect(() => {
    if (resumeAt === null) return;
    setParams(before => {
      const next = new URLSearchParams(resumeAt);
      const tab = before.get("tab");
      if (tab) next.set("tab", tab);
      return next;
    }, { replace: true });
  }, [resumeAt, setParams]);

  const seed = query.seed ?? order;
  const keyOf = (from: URLSearchParams) => {
    const { subject, unit, chapter, saved, format, difficulty, size, seed: fixed, page } = readPracticeQuery(from, overview?.units);
    if (saved) return ["saved", size, fixed ?? order, page].join("|");
    return [subject, unit, format, difficulty, size, fixed ?? order, page, ...(chapter === "ALL" ? [] : [chapter])].join("|");
  };
  // 주소로 받은 단원이 있는 단원인지는 과목 정보를 읽은 뒤에야 안다.
  const key = resumeAt !== null || (query.saved && !picked?.length) || (query.unit !== "ALL" && !overview && !overviewFailed) ? null : keyOf(params);
  const set = useLoad(key, () => (query.saved && picked) ? api.getPickedCertQuestions({ questionIds: picked, limit: query.size, page: query.page - 1, seed }) : api.getCertQuestions({
    subject: query.subject, unit: query.unit, chapter: query.chapter, format: query.format, difficulty: query.difficulty, limit: query.size, page: query.page - 1, seed,
  }));

  const change = (changes: Record<string, string>) => setParams(before => withConditions(before, changes), { replace: true });
  const keep = (value: SetProgress, graded: boolean) => {
    if (!key) return;
    progress.set(key, value);
    // 채점한 답은 화면을 떠난 뒤에도 온다. 그 사이 로그아웃했거나 다른 묶음을 풀고 있으면 남기지 않는다.
    if (graded && readPractice(owner)?.set !== key) return;
    if (worthKeeping(value)) savePractice({ owner, search: conditionsOf(params), seed, set: key, progress: value });
  };
  const shuffle = () => { clearPractice(); setOrder(newSeed()); setPicked(null); change({}); };
  const linkTo = (next: URLSearchParams): SetLink => ({
    to: { search: next.toString() },
    // 단추로 연 묶음은 전에 풀었더라도 처음부터 푼다.
    onClick: () => { clearPractice(); progress.delete(keyOf(next)); jump.current = true; },
  });
  const nextParams = new URLSearchParams(params);
  nextParams.set("seed", String(seed));
  nextParams.set("page", String(query.page + 1));

  return (
    <div className="ct-tab" hidden={!active}>
      {query.saved ? <SavedOnly count={picked?.length ?? null} onShuffle={shuffle} onClear={() => change({ unit: "ALL" })} />
        : <PracticeFilters query={query} overview={overview} onChange={change} onShuffle={shuffle} />}
      {query.chapter !== "ALL" && <ChapterOnly slug={query.chapter} onClear={() => change({ unit: "ALL" })} />}
      {query.saved && !picked && bookmarks.failed ? <LoadError message="책갈피를 불러오지 못했어요." onRetry={bookmarks.reload} />
        : query.saved && picked?.length === 0 ? <div className="empty"><p>아직 책갈피한 문제가 없어요. 문제를 풀고 해설 아래에서 책갈피에 담아 보세요.</p></div>
        : set.failed ? <LoadError message="문제를 불러오지 못했어요." onRetry={set.reload} />
        : !set.data || !key ? <PageSkeleton variant="article" label="문제를 불러오는 중이에요" />
        : set.data.questions.length === 0 ? (
          <div className="empty">
            <p>{set.data.totalMatched === 0 ? query.saved ? "책갈피한 문제가 지금은 나오지 않아요. 내용을 고치는 중이거나 없어진 문제예요." : "이 조건에 맞는 문제가 아직 없어요. 형식이나 난이도를 바꿔 보세요." : "이 조건의 문제는 여기까지예요."}</p>
            {set.data.totalMatched === 0
              ? <button type="button" className="btn btn-secondary" onClick={() => change({ unit: "ALL", format: "ALL", difficulty: "ALL" })}>{query.saved ? "전체 문제 풀기" : "조건 지우기"}</button>
              : <button type="button" className="btn btn-secondary" onClick={() => change({})}>첫 묶음부터 풀기</button>}
          </div>
        ) : (
          <PracticeSet
            key={key}
            set={set.data}
            query={query}
            active={active}
            kept={progress.get(key)}
            onKeep={keep}
            jump={jump}
            nextSet={set.data.hasNext ? linkTo(nextParams) : null}
            linkToUnit={unit => linkTo(withConditions(params, { subject: unit.subject, unit: unit.code, format: "ALL", difficulty: "ALL" }))}
            onGradingChange={grading => setParams(before => { const next = new URLSearchParams(before); next.set("grading", grading); return next; }, { replace: true })}
            onGraded={onGraded}
            onShuffle={shuffle}
            onOpenWrongNotes={onOpenWrongNotes}
          />
        )}
      {overview && !query.saved && <SubjectList overview={overview} current={query.subject} linkTo={subject => linkTo(withConditions(params, { subject, unit: "ALL" }))} />}
    </div>
  );
}
