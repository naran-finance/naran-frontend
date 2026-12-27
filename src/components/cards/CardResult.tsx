import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../../api/client";
import type { GlossaryTermSummary } from "../../api/types";
import { useLoad } from "../../hooks/useLoad";
import type { Answer } from "../../lib/cards/deck";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import { QuizSheet } from "../glossary/GlossaryQuiz";
import type { Catalog } from "../glossary/terms";
import Notice from "../ui/Notice";
import type { SaveState } from "./useUnsure";

/** 한 묶음을 다 넘긴 뒤. 헷갈린 말을 뜻과 함께 다시 보여 주고, 다시 넘기기와 확인 문제로 잇는다. */
export default function CardResult({ answers, terms, catalog, member, save, onRetrySave, left, onAgain, onNext, onRestart, home, from }: {
  answers: Answer[];
  terms: GlossaryTermSummary[];
  catalog: Catalog;
  member: boolean;
  save: SaveState;
  onRetrySave: () => void;
  /** 이 묶음에서 이어서 넘길 카드 수 */
  left: number;
  onAgain: () => void;
  onNext: () => void;
  onRestart: () => void;
  home: string;
  /** 말을 골라 온 화면. 돌아가는 길을 보여 준다. */
  from: "/reader" | null;
}) {
  const { pathname, search } = useLocation();
  const title = useRef<HTMLHeadingElement>(null);
  const [asked, setAsked] = useState(false);
  const slugs = terms.map(term => term.slug);
  const quiz = useLoad(asked ? slugs.join(",") : null, () => api.getGlossaryQuizForTerms(slugs));
  const of = (known: boolean) => terms.filter(term => answers.some(answer => answer.slug === term.slug && answer.known === known));
  const unsure = of(false);
  const known = of(true);

  // 카드가 사라지고 결과가 나오면 화면 낭독기와 자판이 결과에서 이어지게 한다.
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);

  return (
    <div className="fc-done">
      <h2 ref={title} tabIndex={-1}>
        {unsure.length === 0 ? `${terms.length}장을 모두 알고 있어요` : `${terms.length}장 가운데 ${unsure.length}장이 헷갈렸어요`}
      </h2>
      <div className="fc-bar" aria-hidden="true">
        {known.length > 0 && <i className="is-know" style={{ flexGrow: known.length }} />}
        {unsure.length > 0 && <i className="is-unsure" style={{ flexGrow: unsure.length }} />}
      </div>
      <p className="fc-tally"><span>알아요 <strong>{known.length}</strong></span><span>헷갈려요 <strong>{unsure.length}</strong></span></p>

      {save === "failed" && <LoadError message={member ? "헷갈린 말을 복습 일정에 넣지 못했어요." : "헷갈린 말을 이 브라우저에 남기지 못했어요."} onRetry={onRetrySave} />}
      {unsure.length > 0 && save === "saved" && (member
        ? <Notice tone="good">헷갈린 말을 복습 일정에 넣었어요. 내일부터 다시 나오고, 확인 문제에서 맞히면 틀린 문제에서 빠져요.</Notice>
        : (
          <Notice action={<Link className="btn btn-secondary btn-small" to="/login" state={{ from: pathname + search }}>로그인</Link>}>
            헷갈린 말을 이 브라우저에 남겨 두었어요. 내일부터 오늘의 복습에 나와요. 로그인하면 내 계정의 복습 일정으로 옮길 수 있어요.
          </Notice>
        ))}

      <div className="btn-row fc-next">
        {unsure.length > 0 && <button type="button" className="btn btn-primary" onClick={onAgain}>헷갈린 것만 다시</button>}
        {left > 0 && <button type="button" className={unsure.length > 0 ? "btn btn-secondary" : "btn btn-primary"} onClick={onNext}>다음 {left}장</button>}
        {left === 0 && <button type="button" className="btn btn-secondary" onClick={onRestart}>처음부터 다시</button>}
        {from ? <Link className="btn btn-secondary" to={from}>읽던 글로 돌아가기</Link> : <Link className="btn btn-secondary" to={home}>다른 묶음</Link>}
      </div>

      {unsure.length > 0 && <Words title="헷갈린 말" terms={unsure} />}
      {known.length > 0 && <Words title="안다고 한 말" terms={known} />}

      <section className="fc-quiz" aria-labelledby="fc-quiz-title">
        <h3 id="fc-quiz-title">정말 외웠는지 확인해 보기</h3>
        {!asked ? (
          <>
            <p>방금 넘긴 말로 만든 문제 {terms.length}개예요. 뜻을 읽고 알맞은 말을 골라요.</p>
            <button type="button" className="btn btn-secondary" onClick={() => setAsked(true)}>확인 문제 풀기</button>
          </>
        ) : quiz.failed ? <LoadError message="확인 문제를 불러오지 못했어요." onRetry={quiz.reload} />
          : !quiz.data ? <PageSkeleton rows={3} variant="article" label="확인 문제를 불러오는 중이에요" />
          : quiz.data.questions.length === 0 ? <div className="empty"><p>이 말들로 낼 수 있는 문제가 아직 없어요.</p></div>
          : <QuizSheet quiz={quiz.data} catalog={catalog} />}
      </section>
    </div>
  );
}

function Words({ title, terms }: { title: string; terms: GlossaryTermSummary[] }) {
  return (
    <section>
      <h3>{title}</h3>
      <ul className="fc-words">
        {terms.map(term => (
          <li key={term.slug}><Link to={`/glossary/${encodeURIComponent(term.slug)}`}>{term.term}</Link><span>{term.definition}</span></li>
        ))}
      </ul>
    </section>
  );
}
