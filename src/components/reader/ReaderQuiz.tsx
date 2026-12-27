import { useState } from "react";
import { api } from "../../api/client";
import { useLoad } from "../../hooks/useLoad";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import { QuizSheet } from "../glossary/GlossaryQuiz";
import type { Catalog } from "../glossary/terms";
import type { FoundTerm } from "./ReaderView";
import "../../styles/glossary.css";

/** 한 번에 내는 문제 수. 글에 용어가 많아도 금방 풀 수 있는 만큼만 낸다. */
const QUIZ_SIZE = 10;

/**
 * 이 글에 나온 말로 푸는 확인 문제. 용어 사전에 있는 문제를 그대로 쓴다.
 * 서버에는 글에서 찾은 용어가 무엇인지만 보내고 글은 보내지 않는다.
 */
export default function ReaderQuiz({ found, opened, catalog }: { found: FoundTerm[]; opened: string[]; catalog: Catalog }) {
  const [asked, setAsked] = useState<{ slugs: string[]; round: number } | null>(null);
  const quiz = useLoad(asked ? `${asked.round}/${asked.slugs.join(",")}` : null, () => api.getGlossaryQuizForTerms(asked?.slugs ?? []));

  // 눌러서 뜻을 본 말부터 낸다. 모르던 말일 가능성이 높다.
  const pick = () => {
    const slugs = found.map(item => item.slug);
    return [...slugs.filter(slug => opened.includes(slug)), ...slugs.filter(slug => !opened.includes(slug))].slice(0, QUIZ_SIZE);
  };
  const start = () => setAsked(before => ({ slugs: pick(), round: (before?.round ?? 0) + 1 }));
  const size = Math.min(found.length, QUIZ_SIZE);

  return (
    <section className="rd-block" aria-labelledby="rd-quiz-title">
      <h2 id="rd-quiz-title">다 읽었다면 확인 문제를 풀어 보세요</h2>
      {!asked ? (
        <>
          <p>뜻을 읽고 알맞은 말을 고르는 문제예요. 눌러서 뜻을 본 말부터 {size}문제를 내요. 문제를 받을 때는 글에서 찾은 용어가 무엇인지만 서버로 보내고, 붙여 넣은 글은 보내지 않아요.</p>
          <button type="button" className="btn btn-primary" onClick={start}>이 글에 나온 말로 확인 문제 풀기</button>
        </>
      ) : quiz.failed ? <LoadError message="확인 문제를 불러오지 못했어요." onRetry={quiz.reload} />
        : !quiz.data ? <PageSkeleton rows={3} variant="article" label="확인 문제를 불러오는 중이에요" />
        : quiz.data.questions.length === 0 ? <div className="empty"><p>이 글에 나온 말로 낼 수 있는 문제가 아직 없어요.</p></div>
        : (
          <>
            <QuizSheet key={asked.round} quiz={quiz.data} catalog={catalog} />
            <button type="button" className="btn btn-secondary btn-small" onClick={start}>처음부터 다시 풀기</button>
          </>
        )}
    </section>
  );
}
