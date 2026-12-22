import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import type { CertGradedItem, CertOverviewResponse } from "../../api/types";
import { useLoad } from "../../hooks/useLoad";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import PracticeFilters from "./PracticeFilters";
import PracticeSet, { type SetProgress } from "./PracticeSet";
import type { SetLink } from "./SetResult";
import SubjectList from "./SubjectList";
import { readPracticeQuery, withConditions } from "./practiceQuery";

const newSeed = () => Math.floor(Math.random() * 1_000_000) + 1;

/**
 * 조건을 골라 문제를 한 묶음씩 푼다. 조건과 몇 번째 묶음인지는 주소에 있고,
 * 같은 번호(seed)로 부르면 순서가 같아 다음 묶음에 앞 문제가 다시 나오지 않는다.
 */
export default function Practice({ active, overview, overviewFailed, onGraded, onOpenWrongNotes }: {
  /** 다른 탭을 보는 동안에는 풀던 답이 사라지지 않게 숨겨 두기만 한다. */
  active: boolean;
  overview: CertOverviewResponse | null;
  overviewFailed: boolean;
  onGraded: (items: CertGradedItem[]) => void;
  onOpenWrongNotes: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const query = readPracticeQuery(params, overview?.units);
  const [order, setOrder] = useState(() => query.seed ?? newSeed());
  /** 묶음마다 풀던 답. 조건을 잘못 바꿨거나 뒤로 갔을 때 이어서 푼다. */
  const [progress] = useState(() => new Map<string, SetProgress>());
  const jump = useRef(false);

  const seed = query.seed ?? order;
  const keyOf = (from: URLSearchParams) => {
    const { subject, unit, format, difficulty, size, seed: fixed, page } = readPracticeQuery(from, overview?.units);
    return [subject, unit, format, difficulty, size, fixed ?? order, page].join("|");
  };
  // 주소로 받은 단원이 있는 단원인지는 과목 정보를 읽은 뒤에야 안다.
  const key = query.unit !== "ALL" && !overview && !overviewFailed ? null : keyOf(params);
  const set = useLoad(key, () => api.getCertQuestions({
    subject: query.subject, unit: query.unit, format: query.format, difficulty: query.difficulty, limit: query.size, page: query.page - 1, seed,
  }));

  const change = (changes: Record<string, string>) => setParams(before => withConditions(before, changes), { replace: true });
  const shuffle = () => { setOrder(newSeed()); change({}); };
  const linkTo = (next: URLSearchParams): SetLink => ({
    to: { search: next.toString() },
    // 단추로 연 묶음은 전에 풀었더라도 처음부터 푼다.
    onClick: () => { progress.delete(keyOf(next)); jump.current = true; },
  });
  const nextParams = new URLSearchParams(params);
  nextParams.set("seed", String(seed));
  nextParams.set("page", String(query.page + 1));

  return (
    <div className="ct-tab" hidden={!active}>
      <PracticeFilters query={query} overview={overview} onChange={change} onShuffle={shuffle} />
      {set.failed ? <LoadError message="문제를 불러오지 못했어요." onRetry={set.reload} />
        : !set.data || !key ? <PageSkeleton variant="article" label="문제를 불러오는 중입니다" />
        : set.data.questions.length === 0 ? (
          <div className="empty">
            <p>{set.data.totalMatched === 0 ? "이 조건에 맞는 문제가 아직 없어요. 형식이나 난이도를 바꿔 보세요." : "이 조건의 문제는 여기까지예요."}</p>
            {set.data.totalMatched === 0
              ? <button type="button" className="btn btn-secondary" onClick={() => change({ unit: "ALL", format: "ALL", difficulty: "ALL" })}>조건 지우기</button>
              : <button type="button" className="btn btn-secondary" onClick={() => change({})}>첫 묶음부터 풀기</button>}
          </div>
        ) : (
          <PracticeSet
            key={key}
            set={set.data}
            query={query}
            active={active}
            kept={progress.get(key)}
            onKeep={value => progress.set(key, value)}
            jump={jump}
            nextSet={set.data.hasNext ? linkTo(nextParams) : null}
            linkToUnit={unit => linkTo(withConditions(params, { subject: unit.subject, unit: unit.code, format: "ALL", difficulty: "ALL" }))}
            onGradingChange={grading => setParams(before => { const next = new URLSearchParams(before); next.set("grading", grading); return next; }, { replace: true })}
            onGraded={onGraded}
            onShuffle={shuffle}
            onOpenWrongNotes={onOpenWrongNotes}
          />
        )}
      {overview && <SubjectList overview={overview} current={query.subject} linkTo={subject => linkTo(withConditions(params, { subject, unit: "ALL" }))} />}
    </div>
  );
}
