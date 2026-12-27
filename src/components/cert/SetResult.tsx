import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import type { CertGradedItem, CertQuestionItem, CertSubjectCode } from "../../api/types";
import { useAuth } from "../../context/AuthContext";
import { scrollBehavior } from "../../lib/motion";
import Notice from "../ui/Notice";
import ReviewList from "./ReviewList";
import { countOutcomes, outcomeOf } from "./gradedItems";
import ReviewChapters from "./notes/ReviewChapters";

/** 누르면 다른 묶음이 열리는 링크 */
export interface SetLink {
  to: { search: string };
  onClick: () => void;
}

interface UnitScore {
  code: string;
  subject: CertSubjectCode;
  name: string;
  total: number;
  correct: number;
}

/** 채점 응답에는 단원이 없어 받은 문제의 단원으로 묶는다. 많이 틀린 단원이 먼저 온다. */
function scoreByUnit(questions: CertQuestionItem[], graded: Record<string, CertGradedItem>): UnitScore[] {
  const units = new Map<string, UnitScore>();
  for (const question of questions) {
    const item = graded[question.id];
    if (!item) continue;
    const unit = units.get(question.unit) ?? { code: question.unit, subject: question.subject, name: question.unitName, total: 0, correct: 0 };
    unit.total += 1;
    if (item.correct) unit.correct += 1;
    units.set(question.unit, unit);
  }
  return [...units.values()].sort((a, b) => (b.total - b.correct) - (a.total - a.correct) || a.correct / a.total - b.correct / b.total);
}

/** 한 묶음을 마친 뒤의 결과. 점수, 단원별 결과, 문제별 해설 순서로 보여 준다. */
export default function SetResult({ questions, graded, saved, unit, nextSet, linkToUnit, onResume, onShuffle, onOpenWrongNotes }: {
  questions: CertQuestionItem[];
  graded: Record<string, CertGradedItem>;
  /** 푼 답을 서버가 모두 계정에 기록했는지 */
  saved: boolean;
  /** 지금 고른 단원. 전체면 "ALL" */
  unit: string;
  nextSet: SetLink | null;
  linkToUnit: (unit: { code: string; subject: CertSubjectCode }) => SetLink;
  onResume: () => void;
  onShuffle: () => void;
  onOpenWrongNotes: () => void;
}) {
  const { pathname, search } = useLocation();
  const { isAuthenticated } = useAuth();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
  }, []);

  const items = questions.flatMap((question, index) => (graded[question.id] ? [{ number: index + 1, item: graded[question.id] }] : []));
  // 한꺼번에 채점하면 답하지 않은 문제도 채점된다. 점수에서는 틀린 것이지만 오답 복습에는 들어가지 않는다.
  const { correct, wrong, unanswered } = countOutcomes(items);
  const left = questions.length - items.length;
  const units = scoreByUnit(questions, graded);

  return (
    <div className="ct-result">
      <h2 ref={title} tabIndex={-1}>{items.length}문제 중 {correct}문제를 맞혔어요</h2>
      <p>
        정답률 {Math.round((correct / items.length) * 100)}%예요.
        {unanswered > 0 && ` 답하지 않은 ${unanswered}문제는 틀린 것으로 셌지만 오답 복습에는 넣지 않았어요.`}
        {left > 0 ? ` 아직 안 푼 문제가 ${left}개 있어요.` : !nextSet && " 이 조건에서는 마지막 묶음이에요."}
      </p>
      <div className="ct-actions">
        {left > 0 ? <button type="button" className="btn btn-primary" onClick={onResume}>이어서 풀기</button>
          : nextSet ? <Link className="btn btn-primary" {...nextSet}>다음 묶음 풀기</Link>
          : <button type="button" className="btn btn-primary" onClick={onShuffle}>새로 섞어 풀기</button>}
        {left > 0 && nextSet && <Link className="btn btn-secondary" {...nextSet}>다음 묶음 풀기</Link>}
        {wrong > 0 && <button type="button" className="btn btn-secondary" onClick={onOpenWrongNotes}>오답 복습</button>}
      </div>
      {saved ? <p className="ct-note">푼 기록을 계정에 저장했어요.</p>
        : isAuthenticated ? <p className="ct-note">로그인하기 전에 푼 답은 계정의 푼 기록에 들어가지 않았어요.</p> : (
        <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: pathname + search }}>로그인</Link>}>
          {wrong > 0 && "틀린 문제는 이 브라우저에만 남아요. "}로그인하고 풀면 기록이 계정에 저장돼요.
        </Notice>
      )}

      {(units.length > 1 || units[0].code !== unit) && (
        <section className="section" aria-labelledby="ct-units-title">
          <div className="section-head"><h2 id="ct-units-title">단원별 결과</h2></div>
          <ul className="rows ct-units">
            {units.map(item => (
              <li key={item.code}>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.total}문제 중 {item.correct}문제 맞음</p>
                </div>
                {item.correct < item.total && <Link className="btn btn-secondary btn-small" {...linkToUnit(item)}>이 단원 더 풀기</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <ReviewChapters wrongIds={items.filter(({ item }) => outcomeOf(item) === "WRONG").map(({ item }) => item.questionId)} />
      <ReviewList items={items} />
    </div>
  );
}
